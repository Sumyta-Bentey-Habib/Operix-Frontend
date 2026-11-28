import type { CSSProperties } from "react";
import type { CompletionTrendPoint } from "../../types/dashboard.types";
import { formatTrendBucketDate } from "../../utils/dashboard-format";
import { COMPLETION_TREND_STRINGS } from "./CompletionTrendChart.strings";
import styles from "./CompletionTrendChart.module.css";

export interface CompletionTrendBarColumnProps {
  point: CompletionTrendPoint;
  /** Bar height as a percentage of the plot (0-100). */
  heightPercent: number;
}

/**
 * One day of the trend: a bar measured against the window maximum plus the
 * hover/focus tooltip for that exact bucket.
 *
 * A zero bucket renders no bar at all. A four-pixel stub would read as "a small
 * number of completed tasks", which is precisely the kind of invented value
 * UI-D04-B1 removed from the KPI cards.
 */
export const CompletionTrendBarColumn = ({
  point,
  heightPercent,
}: CompletionTrendBarColumnProps) => {
  const tooltip = COMPLETION_TREND_STRINGS.tooltip(
    formatTrendBucketDate(point.date),
    point.completedTasks,
  );
  const style = { "--trend-bar-height": `${heightPercent}%` } as CSSProperties;

  return (
    <div
      className={styles.chartColumn}
      style={style}
      data-trend-bucket={point.date}
      data-trend-value={point.completedTasks}
    >
      <span className={styles.chartTooltip}>{tooltip}</span>
      {point.completedTasks > 0 ? (
        <span
          className={styles.chartBar}
          style={{ height: `${heightPercent}%` }}
          data-trend-bar=""
        />
      ) : null}
    </div>
  );
};

// Backward-compatible alias
export { CompletionTrendBarColumn as TrendBarColumn };
export type { CompletionTrendBarColumnProps as TrendBarColumnProps };
