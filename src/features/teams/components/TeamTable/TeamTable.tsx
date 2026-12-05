"use client";

import Link from "next/link";
import { canEditTeam, canReassignTeamAdmin } from "@/lib/auth/permissions";
import type { OperixViewer } from "@/types/auth";
import { formatDisplayDate } from "@/utils/date";
import type { TeamDirectoryDetail } from "../../hooks/use-team-directory-details";
import type { Team } from "../../types/team.types";

export const teamPanel =
  "min-w-0 rounded-[12px] border border-line bg-elevated dark:bg-linear-to-b dark:from-subtle dark:to-elevated";
export const teamControl =
  "inline-flex min-h-9 items-center justify-center gap-2 rounded-[9px] border border-line bg-field px-2.5 text-sm font-medium text-ink hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand";

export function TeamGlyph({
  kind = "layers",
  size = 22,
}: {
  kind?: "layers" | "people" | "active" | "overdue";
  size?: number;
}) {
  const paths = {
    layers: "m12 2 10 5.5L12 13 2 7.5 12 2ZM2 12l10 5.5L22 12M2 16.5 12 22l10-5.5",
    people:
      "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9M16 3a4 4 0 0 1 0 8M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
    active: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM7 12l3 3 7-7",
    overdue: "M12 3 2 20h20L12 3Zm0 6v4m0 3v.5",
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

export interface TeamTableProps {
  teams: Team[];
  details: ReadonlyMap<string, TeamDirectoryDetail>;
  viewer: OperixViewer;
  onEdit: (team: Team) => void;
  onReassign: (team: Team) => void;
}

const count = (value: number | undefined) => value?.toLocaleString() ?? "—";

export const TeamTable = ({ teams, details, viewer, onEdit, onReassign }: TeamTableProps) => (
  <ul aria-label="Team directory" className="grid min-w-0 gap-3 @min-[43rem]:grid-cols-2">
    {teams.map((team, index) => {
      const info = details.get(team.id);
      const initials = info?.leadName
        ?.trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0])
        .join("")
        .toUpperCase();
      return (
        <li key={team.id} className={`${teamPanel} flex flex-col gap-3 p-3.5 sm:p-4`}>
          <header className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                className={`grid size-10 shrink-0 place-items-center rounded-[9px] border text-brand ${index % 2 ? "border-line bg-subtle" : "border-brand/25 bg-brand/10"}`}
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
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-full border border-line bg-subtle text-xs font-semibold text-brand"
              >
                {initials || <TeamGlyph kind="people" size={17} />}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-semibold wrap-anywhere text-ink">
                  {info?.leadName ?? "Name unavailable"}
                </p>
                <p className="text-xs text-ink-secondary">Assigned Admin</p>
              </div>
            </div>
            <dl className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
              <div>
                <dt className="text-ink-secondary">Members</dt>
                <dd className="mt-0.5 font-semibold tabular-nums text-ink">
                  {count(info?.memberCount)}
                </dd>
              </div>
              <div>
                <dt className="text-ink-secondary">Active tasks</dt>
                <dd className="mt-0.5 font-semibold tabular-nums text-ink">
                  {count(info?.activeTasks)}
                </dd>
              </div>
              <div>
                <dt className="text-ink-secondary">Overdue</dt>
                <dd
                  className={`mt-0.5 font-semibold tabular-nums ${info?.overdueTasks ? "text-critical" : "text-ink"}`}
                >
                  {count(info?.overdueTasks)}
                </dd>
              </div>
            </dl>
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
