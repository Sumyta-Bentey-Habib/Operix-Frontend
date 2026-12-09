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
 * Team card directory (UI-FIDELITY-P2-B).
 *
 * Mirrors the approved reference composition: an icon well and Team name, the
 * assigned Admin, member/objective counts and a load bar with a state chip.
 *
 * Two things are deliberately honest rather than decorative:
 *
 * - The bar shows a **measured overdue share** of the Team's active tasks, not a
 *   capacity or utilisation percentage. Operix has no capacity model, so a
 *   fabricated "72% workload" would be a lie; `overdue / active` is real.
 * - The chip is derived from the same rule ("has overdue work"), so it can never
 *   disagree with the numbers next to it.
 *
 * When the page holds a single Team the card expands to the full width and lays
 * its authentic fields out in columns instead of leaving one small card stranded
 * in half the workspace. Multiple Teams use the reference's two-column grid.
 */
export const TeamTable = ({ teams, viewer, onEdit, onReassign }: TeamTableProps) => {
  const single = teams.length === 1;

  return (
    <ul
      aria-label="Team directory"
      className={`grid min-w-0 gap-3 ${single ? "" : "@min-[48rem]:grid-cols-2"}`}
    >
      {teams.map((team, index) => {
        const active = team.activeTasks;
        const overdue = team.overdueTasks;
        const onTrack = Math.max(active - overdue, 0);
        const overdueShare = active > 0 ? Math.round((overdue / active) * 100) : null;
        const atRisk = overdue > 0;
        const initials = initialsOf(team.adminName);

        return (
          <li
            key={team.id}
            className={`${teamPanel} flex flex-col gap-3.5 p-3.5 sm:p-4 ${single ? "@min-[52rem]:p-5" : ""}`}
          >
            <header className="flex flex-wrap items-start justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className={`grid size-10 shrink-0 place-items-center rounded-[10px] border text-brand ${
                    index % 2 ? "border-line bg-subtle" : "border-brand/25 bg-brand/10"
                  }`}
                >
                  <TeamGlyph size={21} />
                </span>
                <div className="min-w-0">
                  <h2 className="text-base leading-tight font-semibold text-balance wrap-anywhere text-ink">
                    {team.name}
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    Created {formatDisplayDate(team.createdAt)}
                  </p>
                </div>
              </div>
              <Link className={teamControl} href={`/teams/${team.id}`}>
                View
              </Link>
            </header>

            <div
              className={`grid min-w-0 gap-3.5 ${
                single
                  ? "@min-[52rem]:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)_minmax(0,1.15fr)] @min-[52rem]:items-center"
                  : ""
              }`}
            >
              {/* Assigned Admin */}
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  aria-hidden="true"
                  className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-subtle text-xs font-semibold text-brand"
                >
                  {initials || <TeamGlyph kind="people" size={17} />}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold wrap-anywhere text-ink">
                    {team.adminName ?? "Admin unavailable"}
                  </p>
                  <p className="text-xs text-ink-secondary">Team Admin</p>
                </div>
              </div>

              {/* Counts */}
              <dl className="grid grid-cols-3 gap-x-3 text-xs">
                <div className="min-w-0">
                  <dt className="flex items-center gap-1 text-ink-secondary">
                    <TeamGlyph kind="people" size={13} />
                    Members
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular-nums text-ink">
                    {team.memberCount.toLocaleString()}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="flex items-center gap-1 text-ink-secondary">
                    <TeamGlyph kind="objective" size={13} />
                    Objectives
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular-nums text-ink">
                    {team.objectiveCount.toLocaleString()}
                  </dd>
                </div>
                <div className="min-w-0">
                  <dt className="flex items-center gap-1 text-ink-secondary">
                    <TeamGlyph kind="active" size={13} />
                    Active
                  </dt>
                  <dd className="mt-0.5 text-sm font-semibold tabular-nums text-ink">
                    {active.toLocaleString()}
                  </dd>
                </div>
              </dl>

              {/* Measured overdue share + state chip */}
              <div className="min-w-0">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="text-ink-secondary">Overdue share</span>
                  <span className="font-semibold tabular-nums text-ink">
                    {overdueShare === null ? "—" : `${overdueShare}%`}
                  </span>
                </div>
                <div
                  role="img"
                  aria-label={
                    active === 0
                      ? "No active tasks"
                      : `${overdue} of ${active} active tasks are overdue`
                  }
                  className="mt-1.5 flex h-2 overflow-hidden rounded-full bg-subtle"
                >
                  <span
                    aria-hidden="true"
                    className="h-full bg-brand/30"
                    style={{ width: `${active > 0 ? (onTrack / active) * 100 : 0}%` }}
                  />
                  <span
                    aria-hidden="true"
                    className="h-full bg-critical"
                    style={{ width: `${active > 0 ? (overdue / active) * 100 : 0}%` }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-ink-secondary tabular-nums">
                    {active === 0 ? "No active tasks" : `${active} active`}
                  </span>
                  <span
                    data-team-state={atRisk ? "overdue" : "clear"}
                    title={
                      atRisk
                        ? `${overdue} overdue task${overdue === 1 ? "" : "s"}`
                        : "No overdue tasks"
                    }
                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-bold ${
                      atRisk
                        ? "border-critical/45 bg-critical/10 text-critical"
                        : "border-positive/45 bg-positive/10 text-positive"
                    }`}
                  >
                    {atRisk ? "At risk" : "On track"}
                  </span>
                </div>
              </div>
            </div>

            <footer className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle pt-2.5">
              <span className="text-xs tabular-nums text-ink-secondary">
                Updated {formatDisplayDate(team.updatedAt)}
              </span>
              {(canEditTeam(viewer) || canReassignTeamAdmin(viewer)) && (
                <div className="flex flex-wrap gap-1.5">
                  {canEditTeam(viewer) && (
                    <button type="button" className={teamControl} onClick={() => onEdit(team)}>
                      Edit
                    </button>
                  )}
                  {canReassignTeamAdmin(viewer) && (
                    <button type="button" className={teamControl} onClick={() => onReassign(team)}>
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
