import { ReportsIcon } from "@/components/icons";
import type { ReportStatusCounts } from "../../types/dashboard.types";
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
 * Management Reports Breakdown (UI-D05-VP5-D2).
 *
 * Presentation only. The five workflow statuses, their order, the counts and the
 * denominator all come unchanged from `breakdown-cards.helpers`; this component
 * decides the card surface and the row composition and nothing else.
 */
export const ManagementReportStatusBreakdown = ({ counts }: { counts: ReportStatusCounts }) => {
  const total = calculateTotal(REPORT_STATUSES, counts);

  return (
    <BreakdownPanel
      id="reports"
      title={DASHBOARD_STRINGS.charts.managementReportsBreakdown}
      subtitle={DASHBOARD_STRINGS.charts.managementReportsSubtitle}
      icon={<ReportsIcon size={24} />}
      viewHref="/reports"
    >
      {REPORT_STATUSES.map((status) => {
        const { count, pct } = calculateCountAndPercentage(counts[status], total);
        const color = STATUS_COLOR_MAP[status] ?? DEFAULT_FALLBACK_COLOR;

        return (
          <BreakdownProgressRow
            key={status}
            label={formatDashboardStatusLabel(status)}
            count={count}
            pct={pct}
            color={color}
          />
        );
      })}
    </BreakdownPanel>
  );
};
