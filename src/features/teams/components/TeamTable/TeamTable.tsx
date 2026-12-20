"use client";

import Link from "next/link";
import { canEditTeam, canReassignTeamAdmin } from "@/lib/auth/permissions";
import type { OperixViewer } from "@/types/auth";
import { formatDisplayDate } from "@/utils/date";
import type { Team, TeamDirectoryRow } from "../../types/team.types";

export const teamPanel =
  "min-w-0 rounded-[12px] border border-line bg-elevated dark:bg-linear-to-b dark:from-subtle dark:to-elevated";
export const teamControl =
  "inline-flex min-h-9 items-center justify-center gap-2 rounded-[9px] border border-line bg-field px-2.5 text-sm font-medium text-ink hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand";

/**
 * Quiet accent ladder for the Team icon wells (UI-TEAMS-T2).
 *
 * The reference varies the well colour per card. The hue is selected from the
 * Team's own id, so it is stable across filtering, paging and re-renders - it is
 * decoration, never data.
 */
const TEAM_ACCENTS = [
  "border-violet-500/25 bg-violet-500/10 text-violet-600 dark:text-violet-300",
  "border-amber-500/25 bg-amber-500/10 text-amber-600 dark:text-amber-300",
  "border-sky-500/25 bg-sky-500/10 text-sky-600 dark:text-sky-300",
  "border-emerald-500/25 bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
] as const;

const accentFor = (id: string) => {
  let hash = 0;
  for (let index = 0; index < id.length; index += 1) {
    hash = (hash * 31 + id.charCodeAt(index)) >>> 0;
  }
  return TEAM_ACCENTS[hash % TEAM_ACCENTS.length];
};

export function TeamGlyph({
  kind = "layers",
  size = 22,
}: {
  kind?: "layers" | "people" | "active" | "overdue" | "objective";
  size?: number;
}) {
  const paths = {
    layers: "m12 2 10 5.5L12 13 2 7.5 12 2ZM2 12l10 5.5L22 12M2 16.5 12 22l10-5.5",
    people:
      "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9M16 3a4 4 0 0 1 0 8M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
    active: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM7 12l3 3 7-7",
    overdue: "M12 3 2 20h20L12 3Zm0 6v4m0 3v.5",
    objective:
      "M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 12m-4.5 0a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0M12 12h.01",
  };
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[kind]} />
    </svg>
  );
}

const initialsOf = (name: string | null | undefined) =>
  name
    ?.trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase() ?? "";

export interface TeamTableProps {
  teams: TeamDirectoryRow[];
  viewer: OperixViewer;
  onEdit: (team: Team) => void;
  onReassign: (team: Team) => void;
}

/**
 * Team card directory (UI-FIDELITY-P2-B, refined in UI-TEAMS-T2).
 *
 * Mirrors the approved reference composition: a tinted icon well and Team name,
 * the assigned Admin beside compact Members / Objectives / Active counts, then a
 * measured load row and a state chip.
 *
 * Two things are deliberately honest rather than decorative:
 *
 * - The bar shows a **measured overdue share** of the Team's active tasks, not a
 *   capacity or utilisation percentage. Operix has no capacity model, so a
 *   fabricated "72% workload" would be a lie; `overdue / active` is real.
 * - The chip is derived from the same rule ("has overdue work"), so it can never
 *   disagree with the numbers next to it. Zero overdue renders as an empty track,
 *   a positive `0%` and the green "On track" chip - never a full alarming bar.
 *
 * The grid always keeps the reference's two-column desktop rhythm, including
 * when the page holds a single Team. One card occupies one column instead of
 * stretching across the workspace; mobile remains one column.
 */
export const TeamTable = ({ teams, viewer, onEdit, onReassign }: TeamTableProps) => {
  const fillDesktopHeight = teams.length > 2;
  return (
    <ul
      aria-label="Team directory"
      className={`grid min-w-0 gap-4 @min-[48rem]:grid-cols-2 ${
        fillDesktopHeight ? "@min-[48rem]:flex-1 @min-[48rem]:auto-rows-fr" : ""
      }`}
    >
      {teams.map((team) => {
        const active = team.activeTasks;
        const overdue = team.overdueTasks;
        const overdueShare = active > 0 ? Math.round((overdue / active) * 100) : null;
        const atRisk = overdue > 0;
        const initials = initialsOf(team.adminName);

        return (
          <li key={team.id} className={`${teamPanel} flex h-full flex-col gap-3 p-4`}>
            <header className="flex items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={`grid size-13 shrink-0 place-items-center rounded-[13px] border ${accentFor(team.id)}`}
                >
                  <TeamGlyph size={24} />
                </span>
                <div className="min-w-0">
                  <h2 className="text-lg leading-tight font-semibold text-balance wrap-anywhere text-ink">
                    {team.name}
                  </h2>
                  <p className="mt-1 text-xs text-ink-secondary">
                    Created {formatDisplayDate(team.createdAt)}
                  </p>
                </div>
              </div>
              <Link className={`${teamControl} min-h-8 px-2.5 text-xs`} href={`/teams/${team.id}`}>
                View
              </Link>
            </header>

            <div className="flex min-w-0 items-start justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-subtle text-xs font-semibold text-brand"
                >
                  {initials || <TeamGlyph kind="people" size={18} />}
                </span>
                <div className="min-w-0">
                  <p className="text-sm leading-tight font-semibold wrap-anywhere text-ink">
                    {team.adminName ?? "Admin unavailable"}
                  </p>
                  <p className="mt-0.5 text-xs text-ink-secondary">Team Admin</p>
                </div>
              </div>

              <ul aria-label={`${team.name} metrics`} className="shrink-0 space-y-1">
                <li className="flex items-center gap-1.5 text-xs text-ink-secondary">
                  <TeamGlyph kind="people" size={13} />
                  <span className="font-semibold tabular-nums text-ink">
                    {team.memberCount.toLocaleString()}
                  </span>
                  <span>Members</span>
                </li>
                <li className="flex items-center gap-1.5 text-xs text-ink-secondary">
                  <TeamGlyph kind="objective" size={13} />
                  <span className="font-semibold tabular-nums text-ink">
                    {team.objectiveCount.toLocaleString()}
                  </span>
                  <span>Objectives</span>
                </li>
                <li className="flex items-center gap-1.5 text-xs text-ink-secondary">
                  <TeamGlyph kind="active" size={13} />
                  <span className="font-semibold tabular-nums text-ink">
                    {active.toLocaleString()}
                  </span>
                  <span>Active</span>
                </li>
              </ul>
            </div>

            <div className="mt-auto">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="min-w-14 text-xs text-ink-secondary tabular-nums">
                  {active === 0
                    ? "No active tasks"
                    : overdue > 0
                      ? `${overdue} overdue`
                      : "No overdue"}
                </span>
                <div
                  role="img"
                  aria-label={
                    active === 0
                      ? "No active tasks"
                      : `${overdue} of ${active} active tasks are overdue`
                  }
                  className="flex h-1.5 min-w-16 flex-1 overflow-hidden rounded-full bg-subtle"
                >
                  {overdue > 0 && (
                    <span
                      aria-hidden="true"
                      className="h-full bg-critical"
                      style={{ width: `${(overdue / active) * 100}%` }}
                    />
                  )}
                </div>
                <span
                  className={`w-9 text-right text-sm font-semibold tabular-nums ${
                    overdueShare === null
                      ? "text-ink-muted"
                      : overdue > 0
                        ? "text-critical"
                        : "text-positive"
                  }`}
                >
                  {overdueShare === null ? "—" : `${overdueShare}%`}
                </span>
                <span
                  data-team-state={atRisk ? "overdue" : "clear"}
                  title={
                    atRisk
                      ? `${overdue} overdue task${overdue === 1 ? "" : "s"}`
                      : "No overdue tasks"
                  }
                  className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-bold ${
                    atRisk
                      ? "border-critical/45 bg-critical/10 text-critical"
                      : "border-positive/45 bg-positive/10 text-positive"
                  }`}
                >
                  {atRisk ? "At risk" : "On track"}
                </span>
              </div>
            </div>

            <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle pt-2.5">
              <span className="text-[11px] tabular-nums text-ink-secondary">
                Updated {formatDisplayDate(team.updatedAt)}
              </span>
              {(canEditTeam(viewer) || canReassignTeamAdmin(viewer)) && (
                <div className="flex flex-wrap gap-1.5">
                  {canEditTeam(viewer) && (
                    <button
                      type="button"
                      className={`${teamControl} min-h-8 px-2.5 text-xs`}
                      onClick={() => onEdit(team)}
                    >
                      Edit
                    </button>
                  )}
                  {canReassignTeamAdmin(viewer) && (
                    <button
                      type="button"
                      className={`${teamControl} min-h-8 px-2.5 text-xs`}
                      onClick={() => onReassign(team)}
                    >
                      Reassign Admin
                    </button>
                  )}
                </div>
              )}
            </footer>
          </li>
        );
      })}
    </ul>
  );
};
