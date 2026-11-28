import type { DashboardTrendDays } from "../../types/dashboard.types";
import { DASHBOARD_TREND_DAYS } from "../../types/dashboard.types";
import { formatTrendDays } from "../../utils/dashboard-format";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import styles from "./CompletionTrendChart.module.css";

export interface CompletionTrendDaysSelectorProps {
  days: DashboardTrendDays;
  onChange: (days: DashboardTrendDays) => void;
}

/**
 * 7 / 30 / 90 day selector.
 *
 * `role="group"` + `aria-pressed` states the selection without changing the
 * existing request behaviour: `onChange` still calls `setDays`, which still
 * re-fetches `/dashboard/trends?days=N`. Native buttons keep arrow/tab keyboard
 * behaviour and the focus ring is defined in the stylesheet.
 */
export const CompletionTrendDaysSelector = ({
  days,
  onChange,
}: CompletionTrendDaysSelectorProps) => (
  <div
    className={styles.segmentedControl}
    role="group"
    aria-label={DASHBOARD_STRINGS.charts.trendPeriodAria}
  >
    {DASHBOARD_TREND_DAYS.map((option) => {
      const active = option === days;

      return (
        <button
          key={option}
          type="button"
          className={active ? styles.segmentActive : styles.segment}
          aria-pressed={active}
          onClick={() => onChange(option)}
        >
          {formatTrendDays(option)}
        </button>
      );
    })}
  </div>
);

// Backward-compatible alias
export { CompletionTrendDaysSelector as TrendDaysSelector };
export type { CompletionTrendDaysSelectorProps as TrendDaysSelectorProps };
