"use client";

import { OperixLoading } from "@/components/ui/OperixLoading";
import {
  buildDonutArcs,
  buildStatusDistribution,
  formatCount,
  formatPercent,
  type KpiTone,
} from "@/features/performance/components/KpiShared";
import { formatPerformanceWindow } from "@/features/performance/utils/performance-format";
import type { TeamPerformanceResponse } from "@/features/performance/types/performance.types";
import { TeamDetailPanel } from "./TeamDetailPanel";
import { teamDetailMuted, teamDetailRetry } from "./team-detail-surface";

const SIZE = 148;
const STROKE = 20;
const RADIUS = (SIZE - STROKE) / 2;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

const strokeToneClass: Record<KpiTone, string> = {
  positive: "stroke-positive",
  critical: "stroke-critical",
  caution: "stroke-caution",
  brand: "stroke-brand",
  "brand-soft": "stroke-brand/45",
  neutral: "stroke-ink-muted",
};

const dotToneClass: Record<KpiTone, string> = {
  positive: "bg-positive",
  critical: "bg-critical",
  caution: "bg-caution",
  brand: "bg-brand",
  "brand-soft": "bg-brand/45",
  neutral: "bg-ink-muted",
};

/**
 * All-time Team task performance. The snapshot is explicitly ALL_TIME, so the
 * panel is labelled All time and never as a month window. The donut plots the
 * real status mix; the centre prints the server completion rate (or an absence
 * marker when no eligible tasks exist).
 */
export const TeamPerformancePanel = ({
  data,
  state,
  onRetry,
}: {
  data: TeamPerformanceResponse | null;
  state: "loading" | "ready" | "error";
  onRetry: () => void;
}) => {
  const distribution =
    data && state === "ready" ? buildStatusDistribution(data.workload.statusCounts) : null;
  const arcs = distribution ? buildDonutArcs(distribution.segments, CIRCUMFERENCE) : [];
  const completionRate = data?.performance.completionRate ?? null;
  const windowLabel = data
    ? formatPerformanceWindow(data.metricContext.performanceWindow)
    : "All time";

  return (
    <TeamDetailPanel
      glyph="chart"
      title="Team Performance"
      note="All-time team task outcomes."
      busy={state === "loading"}
      action={
        data && state === "ready" ? (
          <span className="shrink-0 rounded-full border border-line bg-field px-2 py-0.5 text-[10px] font-semibold text-ink-secondary">
            {windowLabel}
          </span>
        ) : undefined
      }
    >
      {state === "loading" ? (
        <div className="flex flex-1 items-center justify-center py-6">
          <OperixLoading variant="inline" message="Loading performance…" />
        </div>
      ) : state === "error" || !data || !distribution ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6">
          <p role="alert" className={`text-center ${teamDetailMuted}`}>
            Team performance is unavailable right now.
          </p>
          <button type="button" className={teamDetailRetry} onClick={onRetry}>
            Retry
          </button>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          <div className="flex flex-1 flex-wrap items-center gap-x-4 gap-y-2">
            <div className="relative shrink-0">
              <svg
                role="img"
                aria-label={`Team completion rate ${formatPercent(completionRate)}. ${distribution.total} tasks in total: ${distribution.segments
                  .map(
                    (segment) =>
                      `${segment.label} ${segment.count} (${Math.round(segment.share)}%)`,
                  )
                  .join(", ")}.`}
                width={SIZE}
                height={SIZE}
                viewBox={`0 0 ${SIZE} ${SIZE}`}
                className="h-auto w-[100px]"
                data-team-performance-donut=""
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
                <p className="m-0 text-[1.35rem] leading-none font-bold tabular-nums text-ink">
                  {formatPercent(completionRate)}
                </p>
                <p className="m-0 mt-0.5 text-[9.5px] leading-none font-medium text-ink-secondary">
                  Task Completion
                </p>
              </div>
            </div>

            <ul className="m-0 min-w-0 flex-1 list-none space-y-1 p-0">
              {distribution.segments.map((segment) => (
                <li key={segment.key} className="flex items-center gap-2 text-[11px]">
                  <span
                    aria-hidden="true"
                    className={`size-2 shrink-0 rounded-full ${dotToneClass[segment.tone]}`}
                  />
                  <span className="min-w-0 flex-1 truncate font-medium text-ink-secondary">
                    {segment.label}
                  </span>
                  <span className="shrink-0 text-right tabular-nums">
                    <span className="font-semibold text-ink">{formatCount(segment.count)}</span>
                    <span className="ml-2 inline-block w-9 text-ink-secondary">
                      {formatPercent(segment.share)}
                    </span>
                  </span>
                </li>
              ))}
              {distribution.total === 0 && (
                <li className={teamDetailMuted}>No tasks assigned to this Team yet.</li>
              )}
            </ul>
          </div>

          <div className="grid shrink-0 grid-cols-2 gap-x-4 border-t border-line-subtle pt-2 text-[11px]">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-ink-secondary">Total Tasks</span>
              <span className="font-bold tabular-nums text-ink">
                {formatCount(data.performance.totalTasks)}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-ink-secondary">Overdue</span>
              <span className="font-bold tabular-nums text-ink">
                {formatCount(data.workload.overdueTasks)}
                <span className="ml-1 font-medium text-ink-secondary">
                  / {formatCount(data.workload.activeTasks)} active
                </span>
              </span>
            </div>
          </div>
        </div>
      )}
    </TeamDetailPanel>
  );
};
