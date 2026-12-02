import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { DASHBOARD_METRIC_COLORS, DASHBOARD_METRIC_ITEM_COLORS } from "@/utils/dashboard-colors";
import type {
  SuperAdminDashboardOverview,
  DashboardTrendsResponse,
  DashboardTrendDays,
} from "../../types/dashboard.types";
import {
  DASHBOARD_UNAVAILABLE,
  formatDashboardNumber,
  formatDashboardQuantity,
  formatDashboardRateOrUnavailable,
} from "../../utils/dashboard-format";
import { normalizeDashboardOverview } from "../../utils/overview-normalizer";
import { ModernKpiGrid } from "../KpiGrid/KpiGrid";
import type { ModernKpiCardData, ModernKpiMetricItem } from "../KpiGrid/KpiGrid";
import { buildExecutiveTaskKpis } from "../KpiGrid/executive-task-kpis";
import { ExecutiveTaskKpiGrid } from "../KpiGrid/ExecutiveTaskKpiGrid";
import { OperationalDetails } from "../KpiGrid/OperationalDetails";
import { CompletionTrendChart } from "../CompletionTrendChart/CompletionTrendChart";
import {
  TaskStatusBreakdown,
  ManagementReportStatusBreakdown,
  ActivePriorityBreakdown,
} from "../BreakdownCards/BreakdownCards";
import { DashboardRecentActivity } from "../RecentFeed/RecentFeed";
import { DashboardAnalyticsRow } from "./DashboardAnalyticsRow";
import { DashboardLowerRow } from "./DashboardLowerRow";
import { TopContributorsPanel } from "../TopContributors/TopContributorsPanel";
import type { DashboardTopContributorsState } from "../../hooks/use-dashboard-top-contributors";
import styles from "../DashboardAnalytics.module.css";

import type { Task } from "@/features/tasks/types/task.types";
import type { DashboardWorkloadResponse } from "../../types/dashboard.types";
import {
  extractActivePriorityCounts,
  extractTaskStatusCounts,
} from "../../utils/dashboard-breakdown-helpers";

export const SuperAdminDashboard = ({
  overview: rawOverview,
  workload,
  tasks,
  trends,
  trendLoading,
  days = 7,
  setDays,
  topContributors,
}: {
  overview: SuperAdminDashboardOverview;
  workload?: DashboardWorkloadResponse | null;
  tasks?: Task[] | null;
  trends?: DashboardTrendsResponse | null;
  trendLoading?: boolean;
  days?: DashboardTrendDays;
  setDays?: (days: DashboardTrendDays) => void;
  topContributors?: DashboardTopContributorsState;
}) => {
  const overview = (normalizeDashboardOverview(rawOverview) ??
    rawOverview) as SuperAdminDashboardOverview;
  const activePriorityCounts = extractActivePriorityCounts(overview, workload, tasks);
  // UI-D05-B: no task-list fallback - `tasks` is a page-1 sample, not a population.
  const taskStatusCounts = extractTaskStatusCounts(overview, workload);

  /**
   * UI-D04-A: the Super Admin overview payload does not contain these metrics.
   * They are rendered as unavailable rather than as a measured zero. A real zero
   * (for example "0 Cancelled Tasks") still renders as 0.
   */
  const unavailableMetric = (label: string): ModernKpiMetricItem => ({
    label,
    value: DASHBOARD_UNAVAILABLE,
    color: DASHBOARD_METRIC_COLORS.mutedGray,
  });

  const modernKpis: ModernKpiCardData[] = [
    {
      title: DASHBOARD_STRINGS.cards.activeWorkload,
      badge: `${DASHBOARD_STRINGS.badges.totalPrefix} ${formatDashboardNumber(overview.kpis.totalTasks)}`,
      badgeType: "blue",
      value: formatDashboardNumber(overview.kpis.activeTasks),
      metrics: [
        {
          label: DASHBOARD_STRINGS.metrics.totalTasks,
          value: formatDashboardNumber(overview.kpis.totalTasks),
          color: DASHBOARD_METRIC_ITEM_COLORS.totalTasks,
        },
        {
          label: DASHBOARD_STRINGS.metrics.completedTasks,
          value: formatDashboardNumber(overview.kpis.completedTasks),
          color: DASHBOARD_METRIC_ITEM_COLORS.completedTasks,
        },
        {
          label: DASHBOARD_STRINGS.metrics.overdueTasks,
          value: formatDashboardNumber(overview.kpis.overdueTasks),
          color: DASHBOARD_METRIC_ITEM_COLORS.overdueTasks,
        },
        {
          label: DASHBOARD_STRINGS.metrics.cancelledTasks,
          value: formatDashboardNumber(overview.kpis.cancelledTasks),
          color: DASHBOARD_METRIC_ITEM_COLORS.cancelledTasks,
        },
      ],
    },
    {
      title: DASHBOARD_STRINGS.cards.operationalScope,
      // No team count is returned for this role, so the badge cannot claim one.
      badge: `${DASHBOARD_UNAVAILABLE} ${DASHBOARD_STRINGS.units.teams}`,
      badgeType: "purple",
      // The headline counts Admins and Members together, so it must not be
      // labelled "Members" (UI-D04-A).
      value: formatDashboardQuantity(
        (overview.kpis.totalAdmins ?? 0) + (overview.kpis.totalMembers ?? 0),
        DASHBOARD_STRINGS.units.person,
        DASHBOARD_STRINGS.units.people,
      ),
      metrics: [
        {
          label: DASHBOARD_STRINGS.metrics.totalAdmins,
          value: formatDashboardNumber(overview.kpis.totalAdmins),
          color: DASHBOARD_METRIC_ITEM_COLORS.totalAdmins,
        },
        {
          label: DASHBOARD_STRINGS.metrics.totalMembers,
          value: formatDashboardNumber(overview.kpis.totalMembers),
          color: DASHBOARD_METRIC_ITEM_COLORS.totalMembers,
        },
      ],
    },
    {
      title: DASHBOARD_STRINGS.cards.completionRate,
      badge: DASHBOARD_STRINGS.badges.quality,
      badgeType: "emerald",
      // `null` means "no eligible tasks yet", not a measured 0% (UI-D04-B1).
      value: formatDashboardRateOrUnavailable(overview.kpis.completionRate),
      metrics: [
        unavailableMetric(DASHBOARD_STRINGS.metrics.onTimeRate),
        unavailableMetric(DASHBOARD_STRINGS.metrics.dueSoon),
        {
          label: DASHBOARD_STRINGS.metrics.revisionRequired,
          value: formatDashboardNumber(overview.kpis.revisionRequiredTasks),
          color: DASHBOARD_METRIC_ITEM_COLORS.revisionRequired,
        },
        unavailableMetric(DASHBOARD_STRINGS.metrics.averageCompletion),
      ],
    },
    {
      title: DASHBOARD_STRINGS.cards.managementReports,
      badge: `${DASHBOARD_STRINGS.badges.pendingPrefix} ${formatDashboardNumber(overview.kpis.pendingManagementReports)}`,
      badgeType: "amber",
      value: formatDashboardNumber(overview.kpis.pendingManagementReports),
      /*
       * Cancelled Tasks and Revision Required already appear in cards 1 and 3.
       * Repeating them here padded the card without adding information.
       */
      metrics: [
        {
          label: DASHBOARD_STRINGS.metrics.reportsNeedingRevision,
          value: formatDashboardNumber(overview.kpis.revisionRequiredManagementReports),
          color: DASHBOARD_METRIC_ITEM_COLORS.reportsNeedingRevision,
        },
        {
          label: DASHBOARD_STRINGS.metrics.reviewQueue,
          value: formatDashboardNumber(overview.kpis.taskReviewQueue),
          color: DASHBOARD_METRIC_ITEM_COLORS.reviewQueue,
        },
      ],
    },
  ];

  return (
    <div className={styles.stack} data-dashboard-overview-content="">
      {/*
       * UI-D05-VP5-A: the primary row is the four executive task-health metrics
       * (Total / Completed / In Progress / Overdue), built from the complete,
       * role-scoped `taskStatusCounts` population. The detailed operational cards
       * are preserved below, inside a native disclosure that sits after the
       * analytics row and the lower panels.
       */}
      <ExecutiveTaskKpiGrid
        kpis={buildExecutiveTaskKpis({
          statusCounts: taskStatusCounts,
          overdueTasks: overview.kpis.overdueTasks,
          scope: "organization",
        })}
      />

      <DashboardAnalyticsRow>
        {topContributors ? (
          <TopContributorsPanel state={topContributors} role="SUPER_ADMIN" />
        ) : null}
        {trends || setDays ? (
          <CompletionTrendChart
            points={trends?.completionTrend ?? null}
            loading={trendLoading}
            days={days}
            onDaysChange={setDays}
          />
        ) : (
          <ManagementReportStatusBreakdown counts={overview.managementReportStatusCounts} />
        )}
        <TaskStatusBreakdown counts={taskStatusCounts} />
      </DashboardAnalyticsRow>

      <DashboardLowerRow>
        {trends || setDays ? (
          <ManagementReportStatusBreakdown counts={overview.managementReportStatusCounts} />
        ) : (
          <ActivePriorityBreakdown counts={activePriorityCounts} />
        )}
        <DashboardRecentActivity
          activities={overview.recentActivity}
          asOf={overview.context.asOf}
        />
      </DashboardLowerRow>

      <OperationalDetails>
        <ModernKpiGrid cards={modernKpis} />
      </OperationalDetails>
    </div>
  );
};
