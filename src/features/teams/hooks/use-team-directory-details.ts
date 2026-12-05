"use client";

import { useEffect, useState } from "react";
import { adminApi } from "@/features/admins/api/admin.api";
import { dashboardApi } from "@/features/dashboard/api/dashboard.api";
import { performanceApi } from "@/features/performance/api/performance.api";
import type { OperixViewer } from "@/types/auth";
import type { Team } from "../types/team.types";

export interface TeamDirectoryDetail {
  leadName?: string;
  memberCount?: number;
  activeTasks?: number;
  overdueTasks?: number;
}

const empty: ReadonlyMap<string, TeamDirectoryDetail> = new Map();

export function useTeamDirectoryDetails(
  teams: Team[],
  viewer: OperixViewer | null,
  ownName: string | null | undefined,
  enabled: boolean,
) {
  const userId = viewer?.userId;
  const role = viewer?.role;
  const key = JSON.stringify([
    userId,
    role,
    viewer?.scope,
    ownName,
    teams.map(({ id, adminId }) => [id, adminId]),
  ]);
  const [result, setResult] = useState<{
    key: string;
    details: ReadonlyMap<string, TeamDirectoryDetail>;
  } | null>(null);

  useEffect(() => {
    if (!enabled || !teams.length || (role !== "SUPER_ADMIN" && role !== "ADMIN")) return;
    const controller = new AbortController();
    const { signal } = controller;

    async function load() {
      const details = new Map<string, TeamDirectoryDetail>();
      const leads = new Map<string, Promise<string | undefined>>();
      const workload =
        role === "SUPER_ADMIN"
          ? dashboardApi.getWorkload({ page: 1, limit: 1 }, { signal }).catch(() => undefined)
          : undefined;
      // Bound concurrent owner and per-Team summary reads to the current page.
      for (let offset = 0; offset < teams.length && !signal.aborted; offset += 4) {
        await Promise.all(
          teams.slice(offset, offset + 4).map(async (team) => {
            if (role === "SUPER_ADMIN") {
              if (!leads.has(team.adminId)) {
                leads.set(
                  team.adminId,
                  adminApi
                    .getById(team.adminId, { signal })
                    .then((response) => response.name || undefined)
                    .catch(() => undefined),
                );
              }
              details.set(team.id, { leadName: await leads.get(team.adminId) });
            } else {
              const data = await performanceApi.getTeam(team.id, { signal }).catch(() => undefined);
              details.set(team.id, {
                leadName: team.adminId === userId ? ownName || undefined : undefined,
                memberCount: data?.team.memberCount,
                activeTasks: data?.workload.activeTasks,
                overdueTasks: data?.workload.overdueTasks,
              });
            }
          }),
        );
      }

      const snapshot = await workload;
      if (snapshot?.role === "SUPER_ADMIN") {
        for (const { teamId, memberCount, activeTasks, overdueTasks } of snapshot.byTeam ?? []) {
          if (details.has(teamId))
            details.set(teamId, { ...details.get(teamId), memberCount, activeTasks, overdueTasks });
        }
      }
      if (!signal.aborted) setResult({ key, details });
    }

    void load();
    return () => controller.abort();
  }, [enabled, key, ownName, role, teams, userId]);

  return result?.key === key && enabled ? result.details : empty;
}
