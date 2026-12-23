"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal } from "@/components/ui/Modal";
import { useAuth } from "@/context/AuthContext";
import { dashboardApi } from "../../api/dashboard.api";
import type { AdminRiskTeam } from "../../types/dashboard.types";
import { getOrCreateLoginSessionId } from "@/features/auth/utils/login-session";

const RISK_POLL_MS = 60_000;
const HANDLED_KEY_PREFIX = "operix.risk-alert";

const readHandled = (key: string): string[] => {
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((value): value is string => typeof value === "string")
      : [];
  } catch {
    return [];
  }
};

const writeHandled = (key: string, values: string[]) => {
  try {
    window.sessionStorage.setItem(key, JSON.stringify(values.slice(-50)));
  } catch {
    // Storage unavailability must not block the alert or navigation.
  }
};

/**
 * Login risk alert for an Admin whose currently administered Team(s) are at
 * risk. Risk is computed by the backend from the canonical overdue rule.
 *
 * The backend persists a stable episode id per Team risk episode. Each episode
 * is presented at most once per browser login session; dismissing or navigating
 * within the session does not re-open the same episode, while a new episode or
 * a later login can present again. Members and Super Admins never mount this UI.
 */
export const LoginRiskAlert = () => {
  const { viewer, hydrationStatus } = useAuth();
  const router = useRouter();
  const [teams, setTeams] = useState<AdminRiskTeam[]>([]);
  const [open, setOpen] = useState(false);
  const requestIdRef = useRef(0);

  const checkRisk = useCallback(
    async (signal?: AbortSignal) => {
      if (!viewer || viewer.role !== "ADMIN" || hydrationStatus !== "AUTHENTICATED") {
        return;
      }
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      try {
        const response = await dashboardApi.getAtRiskTeams({ signal });
        if (signal?.aborted || requestIdRef.current !== requestId) return;
        const active = response.teams.filter((team) => team.atRisk && team.episodeId);
        if (active.length === 0) return;

        const sessionId = getOrCreateLoginSessionId();
        const storageKey = `${HANDLED_KEY_PREFIX}:${viewer.userId}:${sessionId}`;
        const handled = readHandled(storageKey);
        const hasNewEpisode = active.some((team) => !handled.includes(team.episodeId));
        if (!hasNewEpisode) return;

        const nextHandled = [...new Set([...handled, ...active.map((team) => team.episodeId)])];
        writeHandled(storageKey, nextHandled);
        setTeams(active);
        setOpen(true);
      } catch {
        // Risk alert failure never blocks authentication or navigation.
      }
    },
    [hydrationStatus, viewer],
  );

  useEffect(() => {
    if (!viewer || viewer.role !== "ADMIN" || hydrationStatus !== "AUTHENTICATED") {
      return;
    }
    let controller = new AbortController();
    const kickoff = window.setTimeout(() => {
      void checkRisk(controller.signal);
    }, 0);
    const interval = window.setInterval(() => {
      controller.abort();
      controller = new AbortController();
      void checkRisk(controller.signal);
    }, RISK_POLL_MS);
    return () => {
      window.clearTimeout(kickoff);
      window.clearInterval(interval);
      controller.abort();
    };
  }, [checkRisk, hydrationStatus, viewer]);

  if (
    !open ||
    teams.length === 0 ||
    !viewer ||
    viewer.role !== "ADMIN" ||
    hydrationStatus !== "AUTHENTICATED"
  ) {
    return null;
  }

  const single = teams.length === 1;
  const title = single
    ? "Action Required — Your Team Has Overdue Tasks"
    : "Action Required — Your Teams Have Overdue Tasks";
  const summary = single
    ? `Your Team currently has ${teams[0]!.overdueTasks} overdue ${
        teams[0]!.overdueTasks === 1 ? "Task" : "Tasks"
      }. Please review the outstanding assignments and coordinate with your Members.`
    : `Your Teams currently have overdue Tasks. Please review the outstanding assignments and coordinate with your Members.`;

  return (
    <Modal open={open} title={title} description={summary} onClose={() => setOpen(false)}>
      <div className="flex flex-col gap-3 text-sm text-ink">
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {teams.map((team) => (
            <li
              key={`${team.id}:${team.episodeId}`}
              data-risk-team={team.id}
              className="rounded-[10px] border border-critical/35 bg-critical/10 px-3 py-2"
            >
              <p className="m-0 text-sm font-semibold text-ink">{team.name}</p>
              <p className="mt-0.5 mb-0 text-xs text-ink-secondary tabular-nums">
                {team.overdueTasks} overdue {team.overdueTasks === 1 ? "Task" : "Tasks"}
                {team.activeTasks > 0
                  ? ` of ${team.activeTasks} active ${team.activeTasks === 1 ? "Task" : "Tasks"}`
                  : ""}
                {team.overduePercent !== null ? ` · ${team.overduePercent}% overdue` : ""}
              </p>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="inline-flex min-h-9 items-center justify-center rounded-[9px] border border-line bg-field px-3 py-1.5 text-sm font-semibold text-ink hover:bg-hover focus-visible:outline-2 focus-visible:outline-brand"
          >
            Dismiss
          </button>
          <button
            type="button"
            data-autofocus
            onClick={() => {
              setOpen(false);
              router.push("/tasks?overdue=1");
            }}
            className="inline-flex min-h-9 items-center justify-center rounded-[9px] border border-brand bg-brand px-3 py-1.5 text-sm font-semibold text-ink-onbrand hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-brand"
          >
            View Overdue Tasks
          </button>
        </div>
      </div>
    </Modal>
  );
};
