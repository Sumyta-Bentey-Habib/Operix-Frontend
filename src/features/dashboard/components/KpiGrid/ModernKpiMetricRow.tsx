import type { ModernKpiMetricItem } from "./KpiGrid.types";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { isDashboardUnavailable } from "../../utils/dashboard-format";
import styles from "./KpiGrid.module.css";

export interface ModernKpiMetricRowProps {
  metric: ModernKpiMetricItem;
}

export const ModernKpiMetricRow = ({ metric }: ModernKpiMetricRowProps) => {
  const color = metric.color ?? "var(--primary-emerald)";
  const unavailable = isDashboardUnavailable(metric.value);

  return (
    <div className={styles.modernKpiItem}>
      <div className={styles.modernKpiItemLeft}>
        <span
          className={styles.modernKpiDot}
          style={{
            backgroundColor: color,
            /* No emphasis glow on a value that is not available. */
            boxShadow: unavailable ? "none" : `0 0 8px ${color}80`,
          }}
          aria-hidden="true"
        />
        <span className={styles.modernKpiItemLabel}>{metric.label}</span>
      </div>
      {unavailable ? (
        <strong
          className={`${styles.modernKpiItemValue} ${styles.modernKpiItemValueUnavailable}`}
          title={DASHBOARD_STRINGS.unavailable.explanation}
        >
          <span aria-hidden="true">{DASHBOARD_STRINGS.unavailable.value}</span>
          <span className="sr-only">{DASHBOARD_STRINGS.unavailable.explanation}</span>
        </strong>
      ) : (
        <strong className={styles.modernKpiItemValue}>{metric.value}</strong>
      )}
    </div>
  );
};
