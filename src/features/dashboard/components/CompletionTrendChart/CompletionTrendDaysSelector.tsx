import type { DashboardTrendDays } from "../../types/dashboard.types";
import { DASHBOARD_TREND_DAYS } from "../../types/dashboard.types";
import { formatTrendDays } from "../../utils/dashboard-format";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";

export interface CompletionTrendDaysSelectorProps {
  days: DashboardTrendDays;
  onChange: (days: DashboardTrendDays) => void;
}

/**
 * 7 / 30 / 90 day selector (UI-D05-C3-B5 restyle).
 *
 * The behaviour is untouched: `onChange` still calls `setDays`, which still
 * re-fetches `/dashboard/trends?days=N`, and `role="group"` + `aria-pressed`
 * still state the selection. Native buttons keep arrow/tab keyboard behaviour.
 *
 * Presentation follows the approved reference: a fully rounded track with a
 * filled brand pill for the active range. The pill's text uses `ink-inverse`,
 * which is white on the light brand red (4.9:1) and black on the dark brand red
 * (5.5:1) - both AA at this size, unlike white on the darker `brand` value.
 */
export const CompletionTrendDaysSelector = ({
  days,
  onChange,
}: CompletionTrendDaysSelectorProps) => (
  <div
    role="group"
    aria-label={DASHBOARD_STRINGS.charts.trendPeriodAria}
    className="ml-auto inline-flex shrink-0 flex-wrap items-center gap-0.5 rounded-full border border-line bg-subtle p-[3px]"
  >
    {DASHBOARD_TREND_DAYS.map((option) => {
      const active = option === days;

      return (
        <button
          key={option}
          type="button"
          aria-pressed={active}
          onClick={() => onChange(option)}
          className={[
            "min-h-7 cursor-pointer rounded-full px-3 text-[0.72rem] leading-none font-bold whitespace-nowrap",
            "transition-colors duration-150 motion-reduce:transition-none",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
            active
              ? "bg-brand text-ink-inverse"
              : "text-ink-secondary hover:bg-hover hover:text-ink",
          ].join(" ")}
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
