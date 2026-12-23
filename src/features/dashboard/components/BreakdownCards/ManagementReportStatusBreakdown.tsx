import { ReportsIcon } from "@/components/icons";
import type { ManagementReportBreakdown, ReportStatusCounts } from "../../types/dashboard.types";
import { formatDashboardStatusLabel } from "../../utils/dashboard-format";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { BreakdownPanel } from "./BreakdownPanel";
import { BreakdownProgressRow } from "./BreakdownProgressRow";
import {
  REPORT_STATUSES,
  STATUS_COLOR_MAP,
  DEFAULT_FALLBACK_COLOR,
  calculateTotal,
  calculateCountAndPercentage,
} from "./breakdown-cards.helpers";

/**
 * Management Reports Breakdown (UI-D05-VP5-D2, PERFORMANCE-INTELLIGENCE-F1).
 *
 * Presentation only. Counts, denominator and the current-month window come from
 * the backend. A measured total of zero is a real answer, so it renders an
 * explanatory empty state instead of five populated 0-row bars.
 */
export const ManagementReportStatusBreakdown = ({
  counts,
  breakdown,
}: {
  counts: ReportStatusCounts;
  breakdown?: ManagementReportBreakdown;
}) => {
  // A missing or partial map is not a measurement, so no row may print a zero.
  const measured = REPORT_STATUSES.every(
    (status) => Number.isInteger(counts?.[status]) && counts[status] >= 0,
  );
  const sum = measured ? calculateTotal(REPORT_STATUSES, counts) : 0;
  const total = breakdown && Number.isFinite(breakdown.total) ? breakdown.total : sum;
  const period = breakdown?.period;
  const subtitle = !measured
    ? DASHBOARD_STRINGS.charts.reportsUnavailable
    : total === 0
      ? `${period ? `${period} · ` : ""}No management reports in this reporting window`
      : `${period ? `${period} · ` : ""}${total.toLocaleString()} report${
          total === 1 ? "" : "s"
        } · share of total`;

  return (
    <BreakdownPanel
      id="reports"
      title={DASHBOARD_STRINGS.charts.managementReportsBreakdown}
      subtitle={subtitle}
      icon={<ReportsIcon size={24} />}
      viewHref="/reports"
      columns={DASHBOARD_STRINGS.charts.reportColumns}
    >
      {measured && total === 0 ? (
        <li
          data-breakdown-empty=""
          className="flex flex-1 list-none flex-col items-center justify-center gap-1 py-4 text-center"
        >
          <p className="m-0 text-[0.86rem] leading-snug font-semibold text-ink">
            No management reports were created{period ? ` in ${period}` : " in this window"}.
          </p>
          <p className="m-0 max-w-[42ch] text-[0.78rem] leading-relaxed text-pretty text-ink-secondary">
            Reports from earlier months remain stored and available under Reports.
          </p>
        </li>
      ) : (
        REPORT_STATUSES.map((status) => {
          const { count, pct } = calculateCountAndPercentage(counts?.[status], total);
          const color = STATUS_COLOR_MAP[status] ?? DEFAULT_FALLBACK_COLOR;

          return (
            <BreakdownProgressRow
              key={status}
              label={formatDashboardStatusLabel(status)}
              count={measured ? count : null}
              pct={pct}
              color={color}
            />
          );
        })
      )}
    </BreakdownPanel>
  );
};
