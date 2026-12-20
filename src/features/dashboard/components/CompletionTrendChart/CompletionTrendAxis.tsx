import { formatDashboardNumber } from "../../utils/dashboard-format";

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
 * correspond to a real task count, and the reference's percentage ticks would be
 * a different measure entirely.
 */
export const CompletionTrendAxis = ({ maxValue }: CompletionTrendAxisProps) => (
  <div
    className="col-start-1 row-start-2 flex flex-col items-end justify-between pr-1.5"
    aria-hidden="true"
  >
    {maxValue > 0 ? (
      <>
        <span
          data-trend-axis-tick=""
          className="text-[0.8rem] leading-none font-medium text-ink-secondary tabular-nums max-[480px]:text-[0.62rem]"
        >
          {formatDashboardNumber(maxValue)}
        </span>
        <span
          data-trend-axis-tick=""
          className="text-[0.8rem] leading-none font-medium text-ink-secondary tabular-nums max-[480px]:text-[0.62rem]"
        >
          0
        </span>
      </>
    ) : null}
  </div>
);

// Backward-compatible alias
export { CompletionTrendAxis as TrendAxis };
export type { CompletionTrendAxisProps as TrendAxisProps };
