import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { formatDashboardNumber } from "../../utils/dashboard-format";

/**
 * Completion Trends copy (UI-D05-A).
 *
 * This lives beside the chart instead of in `src/utils/dashboard-strings.ts`
 * because the D05-A authorization covers `CompletionTrendChart/**` only. The
 * reusable product vocabulary (`task`/`tasks`) is still taken from the shared
 * strings so the wording cannot drift from the rest of the Dashboard.
 *
 * Every sentence here describes the real payload: `GET /dashboard/trends`
 * returns one bucket per calendar day with an explicit integer count, so the
 * copy can speak about a day and a count without inventing anything.
 */
const unit = (value: number): string =>
  `${formatDashboardNumber(value)} ${
    value === 1 ? DASHBOARD_STRINGS.units.task : DASHBOARD_STRINGS.units.tasks
  }`;

export const COMPLETION_TREND_STRINGS = {
  summaryHeading: (days: number) => `Completion trend, last ${formatDashboardNumber(days)} days.`,
  summaryPopulated: (total: number) => `${unit(total)} completed in the selected window.`,
  summaryAllZero: "No tasks were completed in the selected window.",
  bucket: (dateLabel: string, value: number) => `${dateLabel}: ${unit(value)} completed.`,
  /**
   * Tooltip row label (UI-D05-C3-B5).
   *
   * The tooltip prints the bucket's own date and, beneath it, one label/value
   * row. There is exactly one series - a completed-task count - so there is
   * exactly one row. A status breakdown cannot be printed: the endpoint returns
   * no historical status composition, and inventing one would be a second,
   * unsupported series.
   */
  tooltipMetricLabel: (value: number) => (value === 1 ? "Task completed" : "Tasks completed"),
  emptyTitle: "No trend data for this period",
  emptyMessage:
    "Daily completion counts appear here once tasks are completed in the selected window.",
  unavailableTitle: "Completion trend unavailable",
  unavailableMessage:
    "The trend response contained values that cannot be displayed, so no chart is shown.",
} as const;
