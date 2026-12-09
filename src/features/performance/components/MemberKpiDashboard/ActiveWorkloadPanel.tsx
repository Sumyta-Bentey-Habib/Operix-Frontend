"use client";

import { OperixLoading } from "@/components/ui/OperixLoading";
import { MemberKpiPanelShell } from "./MemberKpiPanelShell";
import { buildPriorityRows, formatCount, type MemberKpiTone } from "./member-kpi-metrics";
import { memberKpiMuted } from "./member-kpi-surface";

const barToneClass: Record<MemberKpiTone, string> = {
  positive: "bg-positive",
  critical: "bg-critical",
  caution: "bg-caution",
  brand: "bg-brand",
  "brand-soft": "bg-brand/45",
  neutral: "bg-line-strong",
};

/**
 * Active workload by priority.
 *
 * This panel takes the reference's middle slot in the bottom row. The reference
 * draws "Targets & Outcomes" there, which needs a member-visible target model the
 * backend does not expose (`/kpi/workspace` is SUPER_ADMIN/ADMIN only), so the
 * slot shows a measured breakdown instead of an invented progress table.
 */
export const ActiveWorkloadPanel = ({
  counts,
  activeTasks,
  loading,
  error,
}: {
  counts: Record<string, number> | null;
  activeTasks: number;
  loading: boolean;
  error: boolean;
}) => {
  const rows = counts ? buildPriorityRows(counts, activeTasks) : [];

  return (
    <MemberKpiPanelShell
      glyph="layers"
      title="Active Workload"
      note="Your open tasks by priority."
      className="@min-[68rem]:min-h-[262px]"
    >
      {loading ? (
        <div className="flex flex-1 items-center justify-center py-6">
          <OperixLoading variant="inline" message="Loading workload…" />
        </div>
      ) : error || !counts ? (
        <p className={`flex flex-1 items-center justify-center py-6 text-center ${memberKpiMuted}`}>
          Workload breakdown is unavailable right now.
        </p>
      ) : activeTasks === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1 py-6 text-center">
          <p className="text-[12.5px] font-semibold text-ink">No active tasks</p>
          <p className={memberKpiMuted}>Nothing is open for you right now.</p>
        </div>
      ) : (
        <ul className="flex flex-1 flex-col justify-center gap-2.5">
          {rows.map((row) => (
            <li key={row.key} className="flex min-w-0 items-center gap-2.5">
              <span className="w-14 shrink-0 text-[11.5px] font-semibold text-ink-secondary">
                {row.label}
              </span>
              <div
                className="h-[7px] min-w-0 flex-1 overflow-hidden rounded-full bg-line"
                role="progressbar"
                aria-label={`${row.label} priority share of active tasks`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(row.share ?? 0)}
                aria-valuetext={`${Math.round(row.share ?? 0)} percent`}
              >
                <span
                  className={`block h-full rounded-full ${barToneClass[row.tone]}`}
                  style={{ width: `${row.share ?? 0}%` }}
                />
              </div>
              <span className="w-8 shrink-0 text-right text-[11.5px] font-semibold tabular-nums text-ink">
                {formatCount(row.count)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </MemberKpiPanelShell>
  );
};
