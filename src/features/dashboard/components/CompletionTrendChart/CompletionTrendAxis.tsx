import { formatDashboardNumber } from "../../utils/dashboard-format";
import styles from "./CompletionTrendChart.module.css";

export interface CompletionTrendAxisProps {
  /** Window maximum. `0` means the window has no completions, so there is no scale. */
  maxValue: number;
}

/**
 * Y-axis ticks for the completion count.
 *
 * Only two labels are printed - the window maximum and zero - because the plot
 * scale is linear and every bar is measured against that maximum. Intermediate
 * grid lines are left unlabelled on purpose: a rounded middle value would not
 * correspond to a real task count.
 */
export const CompletionTrendAxis = ({ maxValue }: CompletionTrendAxisProps) => (
  <div className={styles.chartYAxis} aria-hidden="true">
    {maxValue > 0 ? (
      <>
        <span className={styles.chartAxisTick} data-trend-axis-tick="">
          {formatDashboardNumber(maxValue)}
        </span>
        <span className={styles.chartAxisTick} data-trend-axis-tick="">
          0
        </span>
      </>
    ) : null}
  </div>
);

// Backward-compatible alias
export { CompletionTrendAxis as TrendAxis };
export type { CompletionTrendAxisProps as TrendAxisProps };
