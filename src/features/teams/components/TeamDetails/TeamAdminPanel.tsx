"use client";

import { OperixLoading } from "@/components/ui/OperixLoading";
import { TeamDetailGlyph } from "./team-detail-glyphs";
import { initialsOf } from "./team-detail-metrics";
import { TeamDetailPanel } from "./TeamDetailPanel";
import { teamDetailCompactControl, teamDetailMuted, teamDetailRetry } from "./team-detail-surface";

/**
 * Current responsible Team Admin. The reference's Team-specific Recent
 * Activity cannot be built because `/activities` has no Team filter, so this
 * slot carries the real Admin identity and membership summary instead.
 */
export const TeamAdminPanel = ({
  adminName,
  memberCount,
  activeMemberCount,
  state,
  canReassign,
  onReassign,
  onRetry,
}: {
  adminName: string | null;
  memberCount: number | null;
  activeMemberCount: number | null;
  state: "loading" | "ready" | "error";
  canReassign: boolean;
  onReassign: () => void;
  onRetry: () => void;
}) => (
  <TeamDetailPanel glyph="shield" title="Team Admin" busy={state === "loading"}>
    {state === "loading" ? (
      <div className="flex flex-1 items-center justify-center py-6">
        <OperixLoading variant="inline" message="Loading Team Admin…" />
      </div>
    ) : state === "error" ? (
      <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6">
        <p role="alert" className={`text-center ${teamDetailMuted}`}>
          Team Admin details are unavailable right now.
        </p>
        <button type="button" className={teamDetailRetry} onClick={onRetry}>
          Retry
        </button>
      </div>
    ) : (
      <>
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-full border border-brand/30 bg-brand-soft text-[11px] font-bold text-brand dark:bg-linear-to-br dark:from-brand/40 dark:to-[#2a1316]"
          >
            {adminName ? initialsOf(adminName) : "—"}
          </span>
          <div className="min-w-0">
            <p className="m-0 truncate text-[13px] leading-tight font-bold text-ink">
              {adminName ?? "Not assigned"}
            </p>
            <p className="m-0 mt-0.5 text-[10.5px] leading-tight text-ink-secondary">
              Responsible Team Admin
            </p>
          </div>
        </div>

        <dl className="m-0 mt-2.5 grid grid-cols-2 gap-3 border-t border-line-subtle pt-2.5">
          <div className="min-w-0">
            <dt className="m-0 text-[10px] leading-tight text-ink-secondary">Members</dt>
            <dd className="m-0 mt-0.5 text-[1.15rem] leading-none font-bold tabular-nums text-ink">
              {memberCount ?? "—"}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="m-0 text-[10px] leading-tight text-ink-secondary">Active members</dt>
            <dd className="m-0 mt-0.5 text-[1.15rem] leading-none font-bold tabular-nums text-ink">
              {activeMemberCount ?? "—"}
            </dd>
          </div>
        </dl>

        {canReassign ? (
          <button
            type="button"
            className={`${teamDetailCompactControl} mt-2.5 w-full`}
            onClick={onReassign}
          >
            <TeamDetailGlyph kind="user-plus" size={13} />
            Reassign Admin
          </button>
        ) : (
          <p className={`m-0 mt-2.5 ${teamDetailMuted}`}>
            Only Super Admins can reassign the Team Admin.
          </p>
        )}
      </>
    )}
  </TeamDetailPanel>
);
