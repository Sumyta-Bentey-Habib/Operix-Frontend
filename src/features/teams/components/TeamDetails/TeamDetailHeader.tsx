"use client";

import Link from "next/link";
import { canAssignMemberToTeam, canEditTeam, canReassignTeamAdmin } from "@/lib/auth/permissions";
import type { OperixViewer } from "@/types/auth";
import { formatDisplayDate } from "@/utils/date";
import type { Team } from "../../types/team.types";
import { TeamDetailGlyph } from "./team-detail-glyphs";
import { teamDetailControl, teamDetailPrimaryControl } from "./team-detail-surface";

export interface TeamDetailHeaderProps {
  team: Team;
  viewer: OperixViewer;
  adminName: string | null;
  memberCount: number | null;
  summaryLoading: boolean;
  onEdit: () => void;
  onReassign: () => void;
  onAssign: () => void;
}

/**
 * Compact Team identity header: breadcrumb, back link, Team name with real
 * metadata and the authorised management actions. Team status and parent unit
 * from the reference have no backend fields and are deliberately omitted.
 */
export const TeamDetailHeader = ({
  team,
  viewer,
  adminName,
  memberCount,
  summaryLoading,
  onEdit,
  onReassign,
  onAssign,
}: TeamDetailHeaderProps) => {
  const subtitleParts: string[] = [];
  if (adminName) {
    subtitleParts.push(`Admin ${adminName}`);
  } else if (summaryLoading) {
    subtitleParts.push("Loading summary…");
  } else {
    subtitleParts.push("Admin unavailable");
  }
  if (memberCount !== null) {
    subtitleParts.push(`${memberCount} ${memberCount === 1 ? "member" : "members"}`);
  }
  subtitleParts.push(`Created ${formatDisplayDate(team.createdAt)}`);

  return (
    <header className="flex min-w-0 flex-col gap-2" data-team-header="">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px] text-ink-muted">
        <Link href="/teams" className="font-medium hover:text-ink">
          Teams
        </Link>
        <span aria-hidden="true">›</span>
        <span aria-current="page" className="font-semibold text-ink-secondary">
          Team Details
        </span>
      </nav>

      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <Link
            href="/teams"
            aria-label="Back to Teams"
            className="grid size-9 shrink-0 place-items-center rounded-[10px] border border-line bg-elevated text-ink-secondary transition-colors hover:border-line-strong hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
          >
            <TeamDetailGlyph kind="arrow-left" size={17} />
          </Link>
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-[11px] border border-brand/35 bg-brand-soft text-brand dark:bg-linear-to-br dark:from-brand/40 dark:to-[#2a1316]"
          >
            <TeamDetailGlyph kind="people" size={20} />
          </span>
          <div className="min-w-0">
            <h1 className="m-0 truncate text-[1.55rem] leading-tight font-bold tracking-[-0.02em] text-balance text-ink">
              {team.name}
            </h1>
            <p className="m-0 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] leading-snug text-ink-secondary">
              {subtitleParts.map((part, index) => (
                <span key={part} className="inline-flex items-center gap-x-2">
                  {index > 0 && <span aria-hidden="true">·</span>}
                  <span>{part}</span>
                </span>
              ))}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canEditTeam(viewer) && (
            <button type="button" className={teamDetailControl} onClick={onEdit}>
              <TeamDetailGlyph kind="edit" size={14} />
              Edit Team
            </button>
          )}
          {canReassignTeamAdmin(viewer) && (
            <button type="button" className={teamDetailControl} onClick={onReassign}>
              <TeamDetailGlyph kind="shield" size={14} />
              Reassign Admin
            </button>
          )}
          {canAssignMemberToTeam(viewer) && (
            <button type="button" className={teamDetailPrimaryControl} onClick={onAssign}>
              <TeamDetailGlyph kind="user-plus" size={15} />
              Assign Member
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
