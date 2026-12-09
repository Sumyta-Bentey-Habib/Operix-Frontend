"use client";

import { useEffect, useId, useRef, useState } from "react";
import { OperixLoading } from "@/components/ui/OperixLoading";
import {
  DASHBOARD_TREND_DAYS,
  type CompletionTrendPoint,
  type DashboardTrendDays,
} from "@/features/dashboard/types/dashboard.types";
import { MemberKpiPanelShell } from "./MemberKpiPanelShell";
import { buildTrendGeometry } from "./member-kpi-metrics";
import { memberKpiMuted } from "./member-kpi-surface";

const CHART_HEIGHT = 196;

const firstLast = (points: CompletionTrendPoint[]) => {
  const label = (isoDate: string) => {
    const [year, month, day] = isoDate.split("-").map(Number);
    if (!year || !month || !day) return isoDate;
    return new Date(year, month - 1, day).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });
  };
  if (points.length === 0) return null;
  return { from: label(points[0].date), to: label(points[points.length - 1].date) };
};

export const PerformanceTrendPanel = ({
  points,
  days,
  onDaysChange,
  loading,
  error,
  onRetry,
  note = "Tasks you completed per day over the selected window.",
  seriesLabel = "Tasks completed",
  emptyLabel = "No completions in this window.",
}: {
  points: CompletionTrendPoint[];
  days: DashboardTrendDays;
  onDaysChange: (days: DashboardTrendDays) => void;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  /** Scope-neutral copy override (UI-KPI-T1 reuses this panel for a Team). */
  note?: string;
  seriesLabel?: string;
  emptyLabel?: string;
}) => {
  const gradientId = useId();
  const wrapRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = wrapRef.current;
    if (!element) return;

    // jsdom (unit tests) has no ResizeObserver: fall back to a stable width so a
    // real chart is still produced instead of an empty frame.
    if (typeof ResizeObserver === "undefined") {
      setWidth(Math.max(320, element.clientWidth || 640));
      return;
    }

    const observer = new ResizeObserver((entries) => {
      const next = entries[0]?.contentRect.width ?? 0;
      setWidth((previous) => (Math.abs(previous - next) < 1 ? previous : next));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const geometry = buildTrendGeometry(points, width, CHART_HEIGHT);
  const range = firstLast(points);
  const summary =
    !geometry.hasData || !range
      ? "No task completions recorded in the selected window."
      : `Daily tasks completed from ${range.from} to ${range.to}. ${geometry.total} completed in total, with a peak of ${Math.max(...points.map((point) => point.completedTasks))} in one day.`;

  return (
    <MemberKpiPanelShell
      glyph="trend"
      title="Performance Trend"
      note={note}
      className="@min-[62rem]:min-h-[312px]"
      action={
        <div
          role="group"
          aria-label="Trend window"
          className="inline-flex shrink-0 items-center rounded-full border border-line bg-field p-0.5"
        >
          {DASHBOARD_TREND_DAYS.map((option) => {
            const active = option === days;
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => onDaysChange(option)}
                className={`inline-flex h-6 items-center rounded-full px-2.5 text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand ${
                  active ? "bg-brand text-ink-onbrand" : "text-ink-secondary hover:text-ink"
                }`}
              >
                {option} Days
              </button>
            );
          })}
        </div>
      }
    >
      <div className="flex min-h-0 flex-1 flex-col">
        <div
          ref={wrapRef}
          className="relative min-h-0 w-full flex-1"
          style={{ height: CHART_HEIGHT }}
        >
          {loading ? (
            <div className="flex h-full items-center justify-center">
              <OperixLoading variant="inline" message="Loading trend…" />
            </div>
          ) : error ? (
            <div className="flex h-full flex-col items-center justify-center gap-2">
              <p className={memberKpiMuted}>Trend data is unavailable right now.</p>
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex h-7 items-center rounded-full border border-line bg-field px-2.5 text-[11px] font-semibold text-ink hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
              >
                Retry
              </button>
            </div>
          ) : width > 0 ? (
            <svg
              role="img"
              aria-label={summary}
              width={width}
              height={CHART_HEIGHT}
              viewBox={`0 0 ${width} ${CHART_HEIGHT}`}
              className="block overflow-visible"
              data-kpi-trend=""
            >
              <defs>
                <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0%" className="text-brand/45" stopColor="currentColor" />
                  <stop offset="100%" className="text-brand/5" stopColor="currentColor" />
                </linearGradient>
              </defs>

              {geometry.yTicks.map((tick) => (
                <g key={`y-${tick.y}`}>
                  <line
                    x1={32}
                    x2={width - 6}
                    y1={tick.y}
                    y2={tick.y}
                    className="stroke-line"
                    strokeWidth={1}
                  />
                  <text
                    x={tick.x}
                    y={tick.y + 3.5}
                    textAnchor="end"
                    className="fill-ink-muted text-[10px] tabular-nums"
                  >
                    {tick.label}
                  </text>
                </g>
              ))}

              {geometry.hasData && (
                <>
                  <path d={geometry.area} fill={`url(#${gradientId})`} />
                  <path
                    d={geometry.line}
                    fill="none"
                    className="stroke-brand"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  {geometry.points.map((point) => (
                    <circle
                      key={`${point.x}-${point.y}`}
                      cx={point.x}
                      cy={point.y}
                      r={points.length > 45 ? 1.7 : 2.6}
                      className="fill-brand stroke-elevated"
                      strokeWidth={1.4}
                    />
                  ))}
                </>
              )}

              {geometry.xTicks.map((tick) => (
                <text
                  key={`x-${tick.x}`}
                  x={tick.x}
                  y={tick.y}
                  textAnchor="middle"
                  className="fill-ink-muted text-[10px]"
                >
                  {tick.label}
                </text>
              ))}
            </svg>
          ) : null}

          {!loading && !error && !geometry.hasData && (
            <p
              className={`pointer-events-none absolute inset-0 grid place-items-center text-center ${memberKpiMuted}`}
            >
              {emptyLabel}
            </p>
          )}
        </div>

        <div className="mt-1 flex items-center justify-center gap-2 text-[11px] text-ink-secondary">
          <span aria-hidden="true" className="size-2 rounded-full bg-brand" />
          <span>{seriesLabel}</span>
        </div>
      </div>
    </MemberKpiPanelShell>
  );
};
