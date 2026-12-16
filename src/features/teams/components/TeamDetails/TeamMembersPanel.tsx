"use client";

import Link from "next/link";
import { OperixLoading } from "@/components/ui/OperixLoading";
import type { TeamMemberPerformanceResponse } from "@/features/performance/types/performance.types";
import { TeamDetailGlyph } from "./team-detail-glyphs";
import { buildTeamMemberRows } from "./team-detail-metrics";
import { TeamDetailPanel } from "./TeamDetailPanel";
import {
  teamDetailMuted,
  teamDetailRetry,
  teamDetailTextAction,
  teamDetailToneDot,
  teamDetailToneText,
} from "./team-detail-surface";

/**
 * Complete Team member directory from `/performance/teams/:teamId/members`.
 *
 * The endpoint is unpaginated and includes every status, so the panel never
 * calculates totals from a page sample. Ordinary rows are labelled `Member`;
 * the responsible Admin is shown separately (Team Admin panel).
 */
export const TeamMembersPanel = ({
  data,
  loading,
  error,
  onRetry,
  memberCount,
  canAddMember,
  onAddMember,
}: {
  data: TeamMemberPerformanceResponse | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  memberCount: number | null;
  canAddMember: boolean;
  onAddMember: () => void;
}) => {
  const rows = data ? buildTeamMemberRows(data.data) : null;
  const rowCount = rows?.length ?? null;
  const titleCount = memberCount ?? rowCount;
  const title = titleCount !== null ? `Team Members (${titleCount})` : "Team Members";
  const mismatch = memberCount !== null && rowCount !== null && memberCount !== rowCount;

  const footerText = rows
    ? mismatch
      ? `Showing ${rowCount} of ${memberCount} members.`
      : `All ${rowCount} assigned Team ${rowCount === 1 ? "member" : "members"} listed.`
    : loading
      ? "Loading Team members…"
      : "Members unavailable.";

  return (
    <TeamDetailPanel
      id="team-members"
      glyph="people"
      title={title}
      busy={loading}
      action={
        canAddMember ? (
          <button
            type="button"
            className={`${teamDetailTextAction} px-1.5 py-1`}
            onClick={onAddMember}
          >
            <TeamDetailGlyph kind="plus" size={13} />
            Add Member
          </button>
        ) : undefined
      }
    >
      {loading ? (
        <div className="flex flex-1 items-center justify-center py-6">
          <OperixLoading variant="inline" message="Loading members…" />
        </div>
      ) : error || !rows ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6">
          <p role="alert" className={`text-center ${teamDetailMuted}`}>
            Team members are unavailable right now.
          </p>
          <button type="button" className={teamDetailRetry} onClick={onRetry}>
            Retry
          </button>
        </div>
      ) : rows.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1 py-6 text-center">
          <p className="m-0 text-[12.5px] font-semibold text-ink">
            No members are assigned to this Team yet
          </p>
          <p className={teamDetailMuted}>
            {canAddMember
              ? "Use Add Member to assign an active, unassigned Member."
              : "Members assigned to this Team will appear here."}
          </p>
        </div>
      ) : (
        <>
          <div
            role="region"
            aria-label="Team members list"
            tabIndex={0}
            className="relative min-h-0 min-w-0 overflow-y-auto rounded-[9px] border border-line-subtle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand @min-[64rem]:max-h-none @min-[64rem]:shrink @min-[64rem]:basis-[255px] @min-[64rem]:grow"
          >
            <div
              aria-hidden="true"
              className="sticky top-0 z-10 hidden grid-cols-[minmax(0,1.35fr)_minmax(0,0.72fr)_minmax(0,0.88fr)_minmax(0,0.72fr)_auto] gap-x-2 border-b border-line bg-elevated px-2.5 py-1.5 text-[10px] font-bold tracking-[0.06em] text-ink-muted uppercase @min-[48rem]:grid"
            >
              <span>Member</span>
              <span>Role in Team</span>
              <span>Designation</span>
              <span>Status</span>
              <span className="w-7" />
            </div>
            <ul aria-label="Assigned Team members" className="m-0 list-none p-0">
              {rows.map((row) => (
                <li
                  key={row.id}
                  data-team-member-row={row.id}
                  className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 border-b border-line-subtle px-2.5 py-2 last:border-b-0 @min-[48rem]:grid @min-[48rem]:grid-cols-[minmax(0,1.35fr)_minmax(0,0.72fr)_minmax(0,0.88fr)_minmax(0,0.72fr)_auto] @min-[48rem]:gap-x-2 @min-[48rem]:gap-y-0"
                >
                  <div className="flex min-w-0 flex-[1_1_13rem] items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="grid size-7 shrink-0 place-items-center rounded-full border border-line bg-subtle text-[9.5px] font-bold text-brand"
                    >
                      {row.initials}
                    </span>
                    <div className="min-w-0">
                      <p className="m-0 truncate text-[12px] leading-tight font-semibold text-ink">
                        {row.name}
                      </p>
                      <p className="m-0 mt-0.5 truncate text-[10px] leading-tight text-ink-secondary">
                        {row.employeeId ?? "No employee ID"}
                      </p>
                    </div>
                  </div>

                  <span className="order-3 inline-flex w-fit items-center rounded-full border border-line bg-field px-2 py-0.5 text-[10px] font-semibold text-ink-secondary @min-[48rem]:order-none">
                    {row.roleLabel}
                  </span>

                  <p className="order-4 m-0 min-w-0 flex-none truncate text-[11.5px] text-ink-secondary @min-[48rem]:order-none">
                    {row.designation}
                  </p>

                  <p
                    className={`order-2 m-0 ml-auto flex items-center gap-1.5 text-[11px] leading-tight font-semibold @min-[48rem]:order-none @min-[48rem]:ml-0 ${teamDetailToneText[row.statusTone]}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`size-1.5 shrink-0 rounded-full ${teamDetailToneDot[row.statusTone]}`}
                    />
                    {row.statusLabel}
                  </p>

                  <Link
                    href={row.href}
                    className="order-5 inline-flex items-center gap-1 text-[11px] font-semibold text-brand hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand @min-[48rem]:order-none"
                  >
                    View
                  </Link>
                  <span className="sr-only">{row.description}</span>
                </li>
              ))}
            </ul>
          </div>
          <p
            className={`m-0 mt-auto shrink-0 border-t border-line-subtle pt-2.5 ${teamDetailMuted}`}
          >
            {footerText}
          </p>
        </>
      )}
    </TeamDetailPanel>
  );
};
