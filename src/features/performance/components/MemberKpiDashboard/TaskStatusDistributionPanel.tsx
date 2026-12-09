"use client";

import { OperixLoading } from "@/components/ui/OperixLoading";
import { MemberKpiPanelShell } from "./MemberKpiPanelShell";
import {
  buildDonutArcs,
  buildStatusDistribution,
  formatCount,
  type MemberKpiTone,
} from "./member-kpi-metrics";
import { memberKpiMuted } from "./member-kpi-surface";
import type { StatusCounts } from "@/features/performance/types/performance.types";

const SIZE = 148;
const STROKE = 20;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const strokeToneClass: Record<MemberKpiTone, string> = {
  positive: "stroke-positive",
  critical: "stroke-critical",
  caution: "stroke-caution",
  brand: "stroke-brand",
  "brand-soft": "stroke-brand/45",
  neutral: "stroke-ink-muted",
};

const dotToneClass: Record<MemberKpiTone, string> = {
  positive: "bg-positive",
  critical: "bg-critical",
  caution: "bg-caution",
  brand: "bg-brand",
  "brand-soft": "bg-brand/45",
  neutral: "bg-ink-muted",
};

export const TaskStatusDistributionPanel = ({
  counts,
  loading,
  error,
}: {
  counts: StatusCounts | null;
  loading: boolean;
  error: boolean;
}) => {
  const distribution = counts ? buildStatusDistribution(counts) : null;
  const arcs = distribution ? buildDonutArcs(distribution.segments, CIRCUMFERENCE) : [];
  const empty = !distribution || distribution.total === 0;

  return (
    <MemberKpiPanelShell
      glyph="pie"
      title="Task Status Distribution"
      note="Breakdown of your tasks by current status."
      className="@min-[68rem]:min-h-[262px]"
    >
      {loading ? (
        <div className="flex flex-1 items-center justify-center py-6">
          <OperixLoading variant="inline" message="Loading statuses…" />
        </div>
      ) : error || !distribution ? (
        <p className={`flex flex-1 items-center justify-center py-6 text-center ${memberKpiMuted}`}>
          Status breakdown is unavailable right now.
        </p>
      ) : (
        <div className="flex flex-1 flex-wrap items-center justify-center gap-4 @min-[30rem]:flex-nowrap @min-[30rem]:justify-start">
          <div className="relative shrink-0">
            <svg
              role="img"
              aria-label={`${distribution.total} tasks in total. ${distribution.segments
                .map(
                  (segment) => `${segment.label} ${segment.count} (${Math.round(segment.share)}%)`,
                )
                .join(", ")}.`}
              width={SIZE}
              height={SIZE}
              viewBox={`0 0 ${SIZE} ${SIZE}`}
              className="h-auto w-[126px] @min-[72rem]:w-[144px]"
              data-kpi-donut=""
            >
              <g transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}>
                <circle
                  cx={SIZE / 2}
                  cy={SIZE / 2}
                  r={RADIUS}
                  fill="none"
                  strokeWidth={STROKE}
                  className="stroke-line"
                />
                {arcs.map((arc) => {
                  const segment = distribution.segments.find((item) => item.key === arc.key);
                  if (!segment || segment.count === 0) return null;
                  return (
                    <circle
                      key={arc.key}
                      cx={SIZE / 2}
                      cy={SIZE / 2}
                      r={RADIUS}
                      fill="none"
                      strokeWidth={STROKE}
                      strokeDasharray={arc.dashArray}
                      strokeDashoffset={arc.dashOffset}
                      className={strokeToneClass[arc.tone]}
                    />
                  );
                })}
              </g>
            </svg>
            <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
              <p className="text-[1.6rem] leading-none font-bold tabular-nums text-ink">
                {formatCount(distribution.total)}
              </p>
              <p className="mt-1 text-[10px] leading-none font-medium text-ink-secondary">
                Total Tasks
              </p>
            </div>
          </div>

          <ul className="min-w-0 flex-1 space-y-1.5">
            {distribution.segments.map((segment) => (
              <li key={segment.key} className="flex items-center gap-2 text-[11.5px]">
                <span
                  aria-hidden="true"
                  className={`size-2 shrink-0 rounded-full ${dotToneClass[segment.tone]}`}
                />
                <span className="min-w-0 flex-1 truncate font-medium text-ink-secondary">
                  {segment.label}
                </span>
                <span className="shrink-0 text-right tabular-nums">
                  <span className="font-semibold text-ink">{formatCount(segment.count)}</span>
                  <span className="ml-2 inline-block w-10 text-ink-secondary">
                    {segment.share.toFixed(1)}%
                  </span>
                </span>
              </li>
            ))}
            {empty && <li className={memberKpiMuted}>No tasks assigned yet.</li>}
          </ul>
        </div>
      )}
    </MemberKpiPanelShell>
  );
};
