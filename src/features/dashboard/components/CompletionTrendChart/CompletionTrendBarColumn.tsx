import type { CompletionTrendPoint } from "../../types/dashboard.types";
import { formatDashboardNumber } from "../../utils/dashboard-format";
import {
  TOOLTIP_GAP_PX,
  formatTrendBucketFullDate,
  getTooltipAlignment,
  getTooltipOffset,
} from "./CompletionTrendChart.helpers";
import { COMPLETION_TREND_STRINGS } from "./CompletionTrendChart.strings";

export interface CompletionTrendBarColumnProps {
  point: CompletionTrendPoint;
  /** Bar height as a percentage of the plot (0-100). */
  heightPercent: number;
  /** Bucket position in the window, used only to keep the tooltip inside the plot. */
  index?: number;
  /** Number of buckets in the window, used only for tooltip edge anchoring. */
  bucketCount?: number;
}

/**
 * One day of the trend: a bar measured against the window maximum plus the
 * hover tooltip for that exact bucket (UI-D05-C3-B5).
 *
 * A zero bucket renders no bar at all. A stub would read as "a small number of
 * completed tasks", which is precisely the kind of invented value UI-D04-B1
 * removed from the KPI cards. The tooltip still reports the measured zero.
 *
 * Presentation is Tailwind CSS v4 utilities; the only inline values left are the
 * two pieces of real geometry - the bar's height and the tooltip's offset - both
 * derived from the bucket's count.
 */
export const CompletionTrendBarColumn = ({
  point,
  heightPercent,
  index = 0,
  bucketCount = 1,
}: CompletionTrendBarColumnProps) => {
  const dateLabel = formatTrendBucketFullDate(point.date);
  const align = getTooltipAlignment(index, bucketCount);
  const offset = getTooltipOffset(heightPercent);

  return (
    <div
      data-trend-bucket={point.date}
      data-trend-value={point.completedTasks}
      className="group relative flex h-full min-w-0 flex-1 items-end justify-center"
    >
      {/*
        The tooltip is anchored to the column, not to the bar: a zero day has no
        bar but still has a measured count to report. It is decorative - the same
        dataset is exposed as text - so it stays out of the accessibility tree and
        never intercepts the pointer.
      */}
      <span
        data-trend-tooltip=""
        data-trend-tooltip-align={align}
        style={{ bottom: `calc(${offset}% + ${TOOLTIP_GAP_PX}px)` }}
        aria-hidden="true"
        className={[
          "pointer-events-none invisible absolute z-20 min-w-40 max-[480px]:min-w-36 rounded-[8px] border border-brand/65 bg-elevated px-3 py-2.5 whitespace-nowrap opacity-0",
          "shadow-[0_10px_24px_rgba(0,0,0,0.45)]",
          "transition-opacity duration-150 group-hover:visible group-hover:opacity-100 motion-reduce:transition-none",
          align === "start" ? "left-0" : align === "end" ? "right-0" : "left-1/2 -translate-x-1/2",
        ].join(" ")}
      >
        <span
          data-trend-tooltip-date=""
          className="block text-[0.84rem] leading-[1.2] font-bold text-ink"
        >
          {dateLabel}
        </span>
        <span className="mt-1.5 flex items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-[0.8rem] leading-[1.2] font-medium text-ink">
            <span aria-hidden="true" className="size-2 shrink-0 rounded-[3px] bg-brand" />
            {COMPLETION_TREND_STRINGS.tooltipMetricLabel(point.completedTasks)}
          </span>
          <strong
            data-trend-tooltip-value=""
            className="text-[0.8rem] leading-[1.2] font-bold text-ink tabular-nums"
          >
            {formatDashboardNumber(point.completedTasks)}
          </strong>
        </span>
      </span>

      {point.completedTasks > 0 ? (
        <span
          data-trend-bar=""
          style={{ height: `${heightPercent}%` }}
          className={[
            "block w-full max-w-[51px] rounded-t-[3px]",
            "bg-linear-to-t from-brand-hover via-brand-hover to-brand",
            "shadow-[inset_0_1px_0_0_rgba(255,255,255,0.18)]",
            /*
             * Legibility floor for tiny nonzero counts. It applies only to a real
             * count - a zero bucket draws no element at all - so the floor can
             * never make an empty day look like a small one.
             */
            "min-h-[2px]",
            "transition-[height,filter] duration-300 ease-out group-hover:brightness-110 motion-reduce:transition-none",
          ].join(" ")}
        />
      ) : null}
    </div>
  );
};

// Backward-compatible alias
export { CompletionTrendBarColumn as TrendBarColumn };
export type { CompletionTrendBarColumnProps as TrendBarColumnProps };
