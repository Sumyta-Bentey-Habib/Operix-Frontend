"use client";

import type { ReactNode } from "react";
import { formatDisplayDate } from "@/utils/date";
import type { Team } from "../../types/team.types";
import { TeamDetailGlyph } from "./team-detail-glyphs";
import { initialsOf } from "./team-detail-metrics";
import { TeamDetailPanel } from "./TeamDetailPanel";
import { teamDetailControl, teamDetailMuted } from "./team-detail-surface";

/**
 * Supported Team metadata only. Parent Unit, Team Type, Team Lead and
 * Description from the reference have no backend fields, so they are omitted
 * instead of being fabricated.
 */
export const TeamInformationPanel = ({
  team,
  adminName,
  memberCount,
  activeMemberCount,
  state,
  canEdit,
  onEdit,
}: {
  team: Team;
  adminName: string | null;
  memberCount: number | null;
  activeMemberCount: number | null;
  state: "loading" | "ready" | "error";
  canEdit: boolean;
  onEdit: () => void;
}) => {
  const adminValue =
    state === "ready"
      ? (adminName ?? "Not assigned")
      : state === "loading"
        ? "Loading…"
        : "Unavailable";
  const memberValue =
    state === "ready" && memberCount !== null && activeMemberCount !== null
      ? `${memberCount} total · ${activeMemberCount} active`
      : state === "loading"
        ? "Loading…"
        : "Unavailable";
  const muted = state !== "ready";

  return (
    <TeamDetailPanel
      glyph="info"
      title="Team Information"
      busy={state === "loading"}
      action={
        canEdit ? (
          <button type="button" className={teamDetailControl} onClick={onEdit}>
            <TeamDetailGlyph kind="edit" size={13} />
            Edit
          </button>
        ) : undefined
      }
    >
      <dl className="m-0 flex min-w-0 flex-1 flex-col">
        <InfoRow label="Team Name" value={<span className="wrap-anywhere">{team.name}</span>} />
        <InfoRow
          label="Team Admin"
          value={
            state === "ready" && adminName ? (
              <span className="inline-flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className="grid size-6 shrink-0 place-items-center rounded-full border border-brand/25 bg-brand-soft text-[9px] font-bold text-brand"
                >
                  {initialsOf(adminName)}
                </span>
                <span className="truncate font-semibold text-ink">{adminName}</span>
              </span>
            ) : (
              <span className={muted ? teamDetailMuted : "text-ink"}>{adminValue}</span>
            )
          }
        />
        <InfoRow
          label="Members"
          value={
            <span className={muted ? teamDetailMuted : "tabular-nums text-ink"}>{memberValue}</span>
          }
        />
        <InfoRow
          label="Created On"
          value={
            <span className="inline-flex items-center gap-1.5 tabular-nums text-ink">
              <TeamDetailGlyph kind="calendar" size={13} className="text-ink-secondary" />
              {formatDisplayDate(team.createdAt)}
            </span>
          }
        />
        <InfoRow
          label="Last Updated"
          value={
            <span className="inline-flex items-center gap-1.5 tabular-nums text-ink">
              <TeamDetailGlyph kind="clock" size={13} className="text-ink-secondary" />
              {formatDisplayDate(team.updatedAt)}
            </span>
          }
        />
      </dl>
    </TeamDetailPanel>
  );
};

const InfoRow = ({ label, value }: { label: string; value: ReactNode }) => (
  <div className="grid min-w-0 flex-1 grid-cols-[104px_minmax(0,1fr)] items-center gap-x-3 border-b border-line-subtle py-2.5 first:pt-0 last:border-b-0 last:pb-0 @min-[44rem]:grid-cols-[124px_minmax(0,1fr)]">
    <dt className="m-0 text-[11.5px] leading-snug font-medium text-ink-secondary">{label}</dt>
    <dd className="m-0 min-w-0 text-[12px] leading-snug text-ink">{value}</dd>
  </div>
);
