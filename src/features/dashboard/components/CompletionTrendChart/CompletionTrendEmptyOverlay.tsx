import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { TrendBarChartIcon } from "@/components/icons";
import styles from "./CompletionTrendChart.module.css";

/**
 * All-zero state.
 *
 * The window is real (the backend returned every bucket) but every bucket is a
 * measured zero. The message is centred over an empty grid; the screen-reader
 * summary states the same fact in words, so this overlay carries no semantics of
 * its own and cannot be reached twice.
 */
export const CompletionTrendEmptyOverlay = () => (
  <div className={styles.chartEmptyOverlay}>
    <div className={styles.chartEmptyBadge}>
      <TrendBarChartIcon />
      <span>{DASHBOARD_STRINGS.charts.noCompletionsPeriod}</span>
    </div>
    <p className={styles.chartEmptyNotice}>{DASHBOARD_STRINGS.charts.trendEmptyNotice}</p>
  </div>
);

// Backward-compatible alias
export { CompletionTrendEmptyOverlay as TrendEmptyOverlay };
