import type { DashboardTrendDays, CompletionTrendPoint } from "../../types/dashboard.types";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { formatTrendBucketDate, formatDashboardNumber } from "../../utils/dashboard-format";
import {
  calculateBarPercent,
  getTrendLabelStep,
  getTrendSubtitle,
  isTrendLabelVisible,
  readTrendSeries,
  shouldShowTrendValues,
} from "./CompletionTrendChart.helpers";
import { COMPLETION_TREND_STRINGS } from "./CompletionTrendChart.strings";
import { CompletionTrendDaysSelector } from "./CompletionTrendDaysSelector";
import { CompletionTrendEmptyOverlay } from "./CompletionTrendEmptyOverlay";
import { CompletionTrendGridLines } from "./CompletionTrendGridLines";
import { CompletionTrendAxis } from "./CompletionTrendAxis";
import { CompletionTrendBarColumn } from "./CompletionTrendBarColumn";
import { useCompletionTrendLabelWidth } from "./useCompletionTrendLabelWidth";

export { CompletionTrendDaysSelector } from "./CompletionTrendDaysSelector";
export type { CompletionTrendDaysSelectorProps } from "./CompletionTrendDaysSelector";
export { CompletionTrendEmptyOverlay } from "./CompletionTrendEmptyOverlay";
export { CompletionTrendGridLines } from "./CompletionTrendGridLines";
export { CompletionTrendAxis } from "./CompletionTrendAxis";
export type { CompletionTrendAxisProps } from "./CompletionTrendAxis";
export { CompletionTrendBarColumn } from "./CompletionTrendBarColumn";
export type { CompletionTrendBarColumnProps } from "./CompletionTrendBarColumn";
export * from "./CompletionTrendChart.helpers";
export { COMPLETION_TREND_STRINGS } from "./CompletionTrendChart.strings";

export { CompletionTrendDaysSelector as TrendDaysSelector } from "./CompletionTrendDaysSelector";
export { CompletionTrendEmptyOverlay as TrendEmptyOverlay } from "./CompletionTrendEmptyOverlay";
export { CompletionTrendGridLines as TrendGridLines } from "./CompletionTrendGridLines";
export { CompletionTrendBarColumn as TrendBarColumn } from "./CompletionTrendBarColumn";

const TrendHeaderIcon = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
    <polyline points="17 6 23 6 23 12" />
  </svg>
);

export interface CompletionTrendChartProps {
  points: CompletionTrendPoint[] | null;
  loading?: boolean;
  days?: DashboardTrendDays;
  onDaysChange?: (days: DashboardTrendDays) => void;
}

/**
 * Completion Trends (UI-D05-A, restyled in UI-D05-C3-B5).
 *
 * Data contract, verified against `Operix-Backend`:
 * `GET /api/v1/dashboard/trends?days=7|30|90` returns `{ role, context,
 * completionTrend }`, where `completionTrend` is one bucket per calendar day in
 * the requested window, zero-filled by the backend. There is a single series
 * (completed task count per day), so there is no legend and no second axis.
 * B5 is a presentation batch and does not touch that contract: every bar is
 * still `completedTasks`, drawn against the window maximum.
 *
 * Presentation rules:
 * - no interpolation, averaging or back-filling: only real buckets are drawn;
 * - a zero bucket draws no bar, and an all-zero window says so in words;
 * - an unreadable payload is reported as unavailable instead of drawn;
 * - the visual chart is `aria-hidden`; the same dataset is exposed as text.
 *
 * Styling is Tailwind CSS v4 utilities, matching the two neighbouring panels of
 * the analytics row (`TopContributorsPanel`, `StatusPieChart`): same surface,
 * radius, padding, header plate and hover. The legacy
 * `CompletionTrendChart.module.css` is no longer read here; it is left on disk
 * untouched for a separate cleanup, exactly as `KpiGrid.module.css` was after
 * C1c.
 */
export const CompletionTrendChart = ({
  points,
  days,
  onDaysChange,
  loading,
}: CompletionTrendChartProps) => {
  const series = readTrendSeries(points);
  const bucketCount = series.points.length;
  const allZero = series.totalCompleted === 0;
  const showValues = shouldShowTrendValues(bucketCount) && !allZero;

  /*
   * UI-D05-C1a: the number of date labels is bounded by the measured axis width
   * as well as by the window length, so 30- and 90-day anchors stay legible
   * instead of colliding on a narrow card. Unmeasured (`null`) keeps the
   * width-independent budget used by the desktop axis.
   */
  const { labelRowRef, labelRowWidth } = useCompletionTrendLabelWidth();
  const labelStep = getTrendLabelStep(bucketCount, labelRowWidth);

  /* One gutter for the value row, the bars and the date row, so a label always
     sits over the bar it describes. Dense windows keep a hairline gap. */
  const columnGapClass = showValues ? "gap-2 max-[480px]:gap-1" : "gap-0.5";

  /* Exactly one font-size utility per density, so no two base-size utilities can
     compete in the compiled sheet. */
  const dateLabelSizeClass = showValues ? "text-[0.8rem]" : "text-[0.7rem]";

  const subtitle = (
    <p className="mt-0.5 text-[0.8rem] leading-[1.4] text-ink-secondary">
      {series.isValid
        ? getTrendSubtitle(series.totalCompleted, bucketCount)
        : DASHBOARD_STRINGS.charts.completionTrendsSubtitle}
    </p>
  );

  return (
    <div
      data-completion-trend=""
      className={[
        "flex min-w-0 flex-col gap-3 overflow-hidden rounded-[16px] border border-line p-[18px] pb-3.5",
        "bg-linear-to-br from-elevated to-subtle shadow-[var(--card-shadow)] dark:border-line-strong",
        "transition-[border-color,box-shadow] duration-200 hover:border-line-strong hover:shadow-[0_10px_24px_rgba(0,0,0,0.25)]",
        "motion-reduce:transition-none",
        "max-[768px]:rounded-2xl max-[768px]:p-4",
      ].join(" ")}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-start gap-[18px] max-[768px]:gap-3">
          {/* UI-D05-VP5-E1-R1: bare glyph beside the heading, per the owner
              reference - no plate, no tint, no glow. It inherits `text-ink` so it is
              white in dark and ink in light, matching the reference exactly. */}
          <span
            className="flex size-6 shrink-0 items-center justify-center text-ink"
            aria-hidden="true"
          >
            <TrendHeaderIcon />
          </span>
          <div className="min-w-0">
            <h3 className="m-0 text-[1.08rem] leading-snug font-bold tracking-[-0.01em] text-ink">
              {DASHBOARD_STRINGS.charts.completionTrends}
            </h3>
            {subtitle}
          </div>
        </div>
        {days && onDaysChange ? (
          <CompletionTrendDaysSelector days={days} onChange={onDaysChange} />
        ) : null}
      </div>

      {!series.isValid ? (
        <div
          data-trend-state={loading ? "loading" : "unavailable"}
          aria-busy={loading || undefined}
          className="flex min-h-[176px] flex-1 flex-col items-center justify-center gap-1.5 rounded-[14px] border border-dashed border-line bg-subtle p-[18px] text-center max-[768px]:min-h-[150px]"
        >
          <p className="m-0 text-[0.9rem] font-bold text-ink">
            {loading ? "Loading completion trend…" : COMPLETION_TREND_STRINGS.unavailableTitle}
          </p>
          <p className="m-0 max-w-[52ch] text-[0.8rem] leading-[1.5] text-ink-secondary">
            {!loading && COMPLETION_TREND_STRINGS.unavailableMessage}
          </p>
        </div>
      ) : bucketCount === 0 ? (
        <div
          data-trend-state="empty"
          className="flex min-h-[176px] flex-1 flex-col items-center justify-center gap-1.5 rounded-[14px] border border-dashed border-line bg-subtle p-[18px] text-center max-[768px]:min-h-[150px]"
        >
          <p className="m-0 text-[0.9rem] font-bold text-ink">
            {COMPLETION_TREND_STRINGS.emptyTitle}
          </p>
          <p className="m-0 max-w-[52ch] text-[0.8rem] leading-[1.5] text-ink-secondary">
            {COMPLETION_TREND_STRINGS.emptyMessage}
          </p>
        </div>
      ) : (
        <>
          {/* The same dataset as text: the visual chart below is decorative. */}
          <div className="sr-only">
            <p>{COMPLETION_TREND_STRINGS.summaryHeading(bucketCount)}</p>
            <p>
              {allZero
                ? COMPLETION_TREND_STRINGS.summaryAllZero
                : COMPLETION_TREND_STRINGS.summaryPopulated(series.totalCompleted)}
            </p>
            {allZero ? null : (
              <ul>
                {series.points.map((point) => (
                  <li key={point.date}>
                    {COMPLETION_TREND_STRINGS.bucket(
                      formatTrendBucketDate(point.date),
                      point.completedTasks,
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="relative flex min-h-0 flex-1 flex-col justify-center" aria-hidden="true">
            <div
              data-trend-density={showValues ? "roomy" : "dense"}
              className={[
                // UI-LAYOUT-G1: the desktop cap is gone so the plot takes the
                // height the row is given on a tall viewport; the narrow-screen
                // caps stay, where height is content-driven anyway.
                "my-auto grid min-h-0 w-full flex-1 grid-cols-[1.75rem_minmax(0,1fr)]",
                "grid-rows-[auto_minmax(165px,1fr)_auto] gap-x-2",
                "max-[768px]:max-h-[280px] max-[768px]:grid-rows-[auto_minmax(150px,1fr)_auto]",
                "max-[480px]:max-h-[240px] max-[480px]:grid-cols-[1.4rem_minmax(0,1fr)]",
              ].join(" ")}
            >
              {showValues ? (
                <div className={`col-start-2 row-start-1 flex min-h-[1.1rem] ${columnGapClass}`}>
                  {series.points.map((point) => (
                    <span
                      key={point.date}
                      data-trend-value-label=""
                      className={[
                        "min-w-0 flex-1 text-center text-[0.7rem] leading-[1.2] font-bold tabular-nums",
                        point.completedTasks > 0 ? "text-brand" : "text-ink-muted",
                      ].join(" ")}
                    >
                      {formatDashboardNumber(point.completedTasks)}
                    </span>
                  ))}
                </div>
              ) : null}

              <CompletionTrendAxis maxValue={series.maxValue} />

              <div className="relative col-start-2 row-start-2 flex items-end">
                <CompletionTrendGridLines />
                {allZero ? <CompletionTrendEmptyOverlay /> : null}
                <div className={`relative z-[1] flex h-full w-full items-end ${columnGapClass}`}>
                  {series.points.map((point, index) => (
                    <CompletionTrendBarColumn
                      key={point.date}
                      point={point}
                      heightPercent={calculateBarPercent(point.completedTasks, series.maxValue)}
                      index={index}
                      bucketCount={bucketCount}
                    />
                  ))}
                </div>
              </div>

              <div
                ref={labelRowRef}
                className={`col-start-2 row-start-3 mt-1.5 flex ${columnGapClass}`}
              >
                {series.points.map((point, index) => (
                  <span
                    key={point.date}
                    data-trend-label-slot={point.date}
                    className="relative h-[1.05rem] min-w-0 flex-1"
                  >
                    {isTrendLabelVisible(index, bucketCount, labelStep) ? (
                      <span
                        data-trend-label=""
                        data-trend-label-date={point.date}
                        className={[
                          "pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 whitespace-nowrap",
                          "leading-[1.2] font-medium text-ink tabular-nums",
                          dateLabelSizeClass,
                          "max-[480px]:text-[0.6rem]",
                        ].join(" ")}
                      >
                        {formatTrendBucketDate(point.date)}
                      </span>
                    ) : null}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
