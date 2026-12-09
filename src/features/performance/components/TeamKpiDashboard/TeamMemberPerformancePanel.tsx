"use client";

import { OperixLoading } from "@/components/ui/OperixLoading";
import {
  KpiPanelShell,
  formatCount,
  formatPercent,
  memberKpiMuted,
  type KpiTone,
} from "../KpiShared";
import type { TeamMemberRow } from "./team-kpi-metrics";

const chipToneClass: Record<KpiTone, string> = {
  positive: "border-positive/30 bg-positive/10 text-positive",
  critical: "border-critical/30 bg-critical/10 text-critical",
  caution: "border-caution/30 bg-caution/10 text-caution",
  brand: "border-brand/30 bg-brand/10 text-brand",
  "brand-soft": "border-line bg-field text-ink-secondary",
  neutral: "border-line bg-field text-ink-secondary",
};

const rateTone = (row: TeamMemberRow): KpiTone => {
  if (row.completionRate === null) return "neutral";
  if (row.completionRate >= 80) return "positive";
  if (row.completionRate >= 50) return "caution";
  return "critical";
};

/**
 * Complete Team membership, ordered by measured completed tasks.
 *
 * The population is the whole authorised Team (never a page sample), so the
 * ordering is a measurement. It is a contribution ordering, not a performance
 * score: the note states the basis and no weighting is applied.
 */
export const TeamMemberPerformancePanel = ({
  members,
  loading,
  error,
  onRetry,
}: {
  members: TeamMemberRow[] | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}) => {
  const rows = members ?? [];

  return (
    <KpiPanelShell
      glyph="people"
      title="Team Member Performance"
      note="Everyone in this Team, by completed tasks."
      className="@min-[68rem]:max-h-[275px] @min-[68rem]:min-h-[275px] min-[1700px]:max-h-none! min-[1700px]:min-h-0!"
      action={
        members ? (
          <span className="shrink-0 rounded-full border border-line bg-field px-2 py-0.5 text-[10px] font-semibold tabular-nums text-ink-secondary">
            {formatCount(members.length)} {members.length === 1 ? "member" : "members"}
          </span>
        ) : undefined
      }
    >
      {loading ? (
        <div className="flex flex-1 items-center justify-center py-6">
          <OperixLoading variant="inline" message="Loading members…" />
        </div>
      ) : error || !members ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6">
          <p className={`text-center ${memberKpiMuted}`}>
            Member performance is unavailable right now.
          </p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex h-7 items-center rounded-full border border-line bg-field px-2.5 text-[11px] font-semibold text-ink hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
          >
            Retry
          </button>
        </div>
      ) : rows.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1 py-6 text-center">
          <p className="text-[12.5px] font-semibold text-ink">No members yet</p>
          <p className={memberKpiMuted}>This Team has no assigned members.</p>
        </div>
      ) : (
        <ul
          aria-label="Team members ordered by completed tasks"
          tabIndex={0}
          className="relative min-h-0 flex-1 space-y-0.5 overflow-y-auto pr-1 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
        >
          {rows.map((row) => {
            const tone = rateTone(row);
            return (
              <li
                key={row.id}
                className="flex min-w-0 items-center gap-2 rounded-md px-1 py-1 hover:bg-hover"
                data-team-member={row.id}
              >
                <span
                  aria-hidden="true"
                  className="grid size-[26px] shrink-0 place-items-center rounded-full border border-brand/25 bg-brand-soft text-[9.5px] font-bold text-brand"
                >
                  {row.initials}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11.5px] leading-tight font-semibold text-ink">
                    {row.name}
                  </p>
                  <p className="truncate text-[10px] leading-tight text-ink-secondary">
                    {row.designation ?? "No designation"}
                  </p>
                </div>
                <div
                  className="hidden h-[5px] w-14 shrink-0 overflow-hidden rounded-full bg-line @min-[52rem]:block"
                  {...(row.share === null
                    ? { "aria-hidden": true as const }
                    : {
                        role: "progressbar" as const,
                        "aria-label": `${row.name} task completion`,
                        "aria-valuemin": 0,
                        "aria-valuemax": 100,
                        "aria-valuenow": Math.round(row.share),
                        "aria-valuetext": formatPercent(row.completionRate),
                      })}
                >
                  <span
                    className={`block h-full rounded-full ${
                      tone === "positive"
                        ? "bg-positive"
                        : tone === "caution"
                          ? "bg-caution"
                          : tone === "critical"
                            ? "bg-critical"
                            : "bg-line-strong"
                    }`}
                    style={{ width: `${row.share ?? 0}%` }}
                  />
                </div>
                <span className="shrink-0 text-[10px] tabular-nums text-ink-secondary">
                  {formatCount(row.completed)}
                  <span className="text-ink-muted">/{formatCount(row.eligible)}</span>
                </span>
                <span
                  className={`inline-flex h-5 min-w-[40px] shrink-0 items-center justify-center rounded-full border px-1.5 text-[10px] font-semibold tabular-nums ${chipToneClass[tone]}`}
                >
                  {formatPercent(row.completionRate)}
                </span>
                <span className="sr-only">{row.description}</span>
              </li>
            );
          })}
        </ul>
      )}
    </KpiPanelShell>
  );
};
