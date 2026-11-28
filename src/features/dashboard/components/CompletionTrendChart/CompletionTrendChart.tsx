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
import styles from "./CompletionTrendChart.module.css";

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
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18" />
    <polyline points="17 6 23 6 23 12" />
  </svg>
);

export interface CompletionTrendChartProps {
  points: CompletionTrendPoint[];
  days?: DashboardTrendDays;
  onDaysChange?: (days: DashboardTrendDays) => void;
}

/**
 * Completion Trends (UI-D05-A).
 *
 * Data contract, verified against `Operix-Backend`:
 * `GET /api/v1/dashboard/trends?days=7|30|90` returns `{ role, context,
 * completionTrend }`, where `completionTrend` is one bucket per calendar day in
 * the requested window, zero-filled by the backend. There is a single series
 * (completed task count per day), so there is no legend and no second axis.
 *
 * Presentation rules:
 * - no interpolation, averaging or back-filling: only real buckets are drawn;
 * - a zero bucket draws no bar, and an all-zero window says so in words;
 * - an unreadable payload is reported as unavailable instead of drawn;
 * - the visual chart is `aria-hidden`; the same dataset is exposed as text.
 */
export const CompletionTrendChart = ({ points, days, onDaysChange }: CompletionTrendChartProps) => {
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

  const subtitle = (
    <p className={styles.cardSubtitle}>
      {series.isValid
        ? getTrendSubtitle(series.totalCompleted, bucketCount)
        : DASHBOARD_STRINGS.charts.completionTrendsSubtitle}
    </p>
  );

  return (
    <div className={styles.trendCard}>
      <div className={styles.trendCardHeader}>
        <div className={styles.headerTitleGroup}>
          <span className={styles.headerIconWrap} aria-hidden="true">
            <TrendHeaderIcon />
          </span>
          <div className={styles.trendTitleGroup}>
            <h3 className={styles.cardTitle}>{DASHBOARD_STRINGS.charts.completionTrends}</h3>
            {subtitle}
          </div>
        </div>
        {days && onDaysChange ? (
          <CompletionTrendDaysSelector days={days} onChange={onDaysChange} />
        ) : null}
      </div>

      {!series.isValid ? (
        <div className={styles.trendState}>
          <p className={styles.trendStateTitle}>{COMPLETION_TREND_STRINGS.unavailableTitle}</p>
          <p className={styles.trendStateMessage}>{COMPLETION_TREND_STRINGS.unavailableMessage}</p>
        </div>
      ) : bucketCount === 0 ? (
        <div className={styles.trendState}>
          <p className={styles.trendStateTitle}>{COMPLETION_TREND_STRINGS.emptyTitle}</p>
          <p className={styles.trendStateMessage}>{COMPLETION_TREND_STRINGS.emptyMessage}</p>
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

          <div className={styles.chartRegion} aria-hidden="true">
            <div
              className={`${styles.chartScale} ${showValues ? "" : styles.chartScaleDense}`.trim()}
              data-trend-density={showValues ? "roomy" : "dense"}
            >
              {showValues ? (
                <div className={styles.chartValueRow}>
                  {series.points.map((point) => (
                    <span
                      key={point.date}
                      className={`${styles.chartValueSlot} ${
                        point.completedTasks > 0 ? styles.chartValueSlotActive : ""
                      }`.trim()}
                      data-trend-value-label=""
                    >
                      {formatDashboardNumber(point.completedTasks)}
                    </span>
                  ))}
                </div>
              ) : null}

              <CompletionTrendAxis maxValue={series.maxValue} />

              <div className={styles.chartPlot}>
                <CompletionTrendGridLines />
                {allZero ? <CompletionTrendEmptyOverlay /> : null}
                <div className={styles.chartColumns}>
                  {series.points.map((point) => (
                    <CompletionTrendBarColumn
                      key={point.date}
                      point={point}
                      heightPercent={calculateBarPercent(point.completedTasks, series.maxValue)}
                    />
                  ))}
                </div>
              </div>

              <div className={styles.chartLabelRow} ref={labelRowRef}>
                {series.points.map((point, index) => (
                  <span
                    key={point.date}
                    className={styles.chartDateSlot}
                    data-trend-label-slot={point.date}
                  >
                    {isTrendLabelVisible(index, bucketCount, labelStep) ? (
                      <span
                        className={styles.chartDateLabel}
                        data-trend-label=""
                        data-trend-label-date={point.date}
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
