"use client";

import Link from "next/link";
import { OperixLoading } from "@/components/ui/OperixLoading";
import type { ActivityRecord } from "@/features/activities/types/activity.types";
import { formatActivityCode } from "@/features/activities/utils/activity-display";
import {
  formatRecentActivityTime,
  resolveRecentActivityPresentation,
  type RecentActivityKind,
} from "@/features/dashboard/components/RecentFeed/recent-activity.helpers";
import { MemberKpiGlyph, type MemberKpiGlyphKind } from "./member-kpi-glyphs";
import { MemberKpiPanelShell } from "./MemberKpiPanelShell";
import { memberKpiMuted } from "./member-kpi-surface";

const KIND_GLYPH: Record<RecentActivityKind, MemberKpiGlyphKind> = {
  security: "alert",
  approved: "check",
  rejected: "alert",
  document: "tasks",
  report: "chart",
  task: "tasks",
  people: "people",
  generic: "pulse",
};

const KIND_WELL: Record<RecentActivityKind, string> = {
  security: "border-caution/30 bg-caution/10 text-caution",
  approved: "border-positive/30 bg-positive/10 text-positive",
  rejected: "border-critical/30 bg-critical/10 text-critical",
  document: "border-line bg-field text-ink-secondary",
  report: "border-brand/25 bg-brand-soft text-brand",
  task: "border-brand/25 bg-brand-soft text-brand",
  people: "border-line bg-field text-ink-secondary",
  generic: "border-line bg-field text-ink-secondary",
};

export const RecentActivityPanel = ({
  activities,
  loading,
  error,
  asOf,
}: {
  activities: ActivityRecord[];
  loading: boolean;
  error: boolean;
  asOf: string | null;
}) => {
  const now = asOf ? new Date(asOf).getTime() : Number.NaN;

  return (
    <MemberKpiPanelShell
      glyph="pulse"
      title="Recent Activity"
      note="Your latest task-related activity."
      className="@min-[68rem]:min-h-[262px]"
      action={
        <Link
          href="/activity"
          className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full border border-line bg-field px-2.5 text-[11px] font-semibold text-ink transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
        >
          View all
          <MemberKpiGlyph kind="arrow-right" size={13} />
        </Link>
      }
    >
      {loading ? (
        <div className="flex flex-1 items-center justify-center py-6">
          <OperixLoading variant="inline" message="Loading activity…" />
        </div>
      ) : error ? (
        <p className={`flex flex-1 items-center justify-center py-6 text-center ${memberKpiMuted}`}>
          Activity is unavailable right now.
        </p>
      ) : activities.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1 py-6 text-center">
          <p className="text-[12.5px] font-semibold text-ink">No activity yet</p>
          <p className={memberKpiMuted}>Task events will appear here as your work moves.</p>
        </div>
      ) : (
        <ul className="flex flex-1 flex-col justify-center divide-y divide-line-subtle">
          {activities.map((activity) => {
            const presentation = resolveRecentActivityPresentation({
              action: activity.action,
              entityType: activity.entityType,
            });
            const time = formatRecentActivityTime(activity.createdAt, now);
            const actor = activity.actor?.name ?? "System";

            return (
              <li key={activity.id} className="flex min-w-0 items-center gap-2.5 py-2">
                <span
                  aria-hidden="true"
                  className={`grid size-8 shrink-0 place-items-center rounded-[9px] border ${KIND_WELL[presentation.kind]}`}
                >
                  <MemberKpiGlyph kind={KIND_GLYPH[presentation.kind]} size={15} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[12px] leading-tight font-semibold text-ink">
                    {formatActivityCode(activity.action)}
                  </p>
                  <p className="mt-0.5 truncate text-[10.5px] leading-tight text-ink-secondary">
                    {actor} · {formatActivityCode(activity.entityType)}
                  </p>
                </div>
                {time.label && (
                  <time
                    dateTime={time.iso ?? undefined}
                    title={time.absolute ?? undefined}
                    className="shrink-0 text-[10.5px] whitespace-nowrap text-ink-muted"
                  >
                    {time.label}
                  </time>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </MemberKpiPanelShell>
  );
};
