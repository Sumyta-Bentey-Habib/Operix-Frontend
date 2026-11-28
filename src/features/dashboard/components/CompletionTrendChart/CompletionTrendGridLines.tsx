import styles from "./CompletionTrendChart.module.css";

/**
 * Neutral reference lines for the plot: window maximum, midpoint, baseline.
 *
 * The lines are decorative only - the y-axis carries the two labelled values -
 * so they are hidden from assistive technology together with the rest of the
 * visual chart.
 */
export const CompletionTrendGridLines = () => (
  <div className={styles.chartGridLines} aria-hidden="true">
    <div className={styles.chartGridLine} />
    <div className={styles.chartGridLine} />
    <div className={styles.chartGridLine} />
  </div>
);

export { CompletionTrendGridLines as TrendGridLines };
