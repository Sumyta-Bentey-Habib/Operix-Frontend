import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { DASHBOARD_METRIC_COLORS, DASHBOARD_METRIC_ITEM_COLORS } from "@/utils/dashboard-colors";
import type {
  AdminDashboardOverview,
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
import { TaskStatusBreakdown, ActivePriorityBreakdown } from "../BreakdownCards/BreakdownCards";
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

export const AdminDashboard = ({
  overview: rawOverview,
  workload,
  tasks,
  trends,
  trendLoading,
  days = 7,
  setDays,
  topContributors,
}: {
  overview: AdminDashboardOverview;
  workload?: DashboardWorkloadResponse | null;
  tasks?: Task[] | null;
  trends?: DashboardTrendsResponse | null;
  trendLoading?: boolean;
  days?: DashboardTrendDays;
  setDays?: (days: DashboardTrendDays) => void;
  topContributors?: DashboardTopContributorsState;
}) => {
  const overview = (normalizeDashboardOverview(rawOverview) ??
    rawOverview) as AdminDashboardOverview;
  const activePriorityCounts = extractActivePriorityCounts(overview, workload, tasks);
  const taskStatusCounts = extractTaskStatusCounts(overview, workload);

  /**
   * UI-D04-A: the Admin overview payload does not contain on-time or average
   * completion metrics. They are shown as unavailable instead of a fabricated 0.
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
          label: DASHBOARD_STRINGS.metrics.reviewQueue,
          value: formatDashboardNumber(overview.kpis.taskReviewQueue),
          color: DASHBOARD_METRIC_ITEM_COLORS.reviewQueue,
        },
      ],
    },
    {
      title: DASHBOARD_STRINGS.cards.managedScope,
      badge: formatDashboardQuantity(
        overview.kpis.scopedTeams,
        DASHBOARD_STRINGS.units.team,
        DASHBOARD_STRINGS.units.teams,
      ),
      badgeType: "purple",
      value: formatDashboardQuantity(
        overview.kpis.scopedMembers,
        DASHBOARD_STRINGS.units.member,
        DASHBOARD_STRINGS.units.members,
      ),
      metrics: [
        {
          label: DASHBOARD_STRINGS.metrics.dueSoon,
          value: formatDashboardNumber(overview.kpis.dueSoonTasks),
          color: DASHBOARD_METRIC_ITEM_COLORS.dueSoon,
        },
        {
          label: DASHBOARD_STRINGS.metrics.revisionRequired,
          value: formatDashboardNumber(overview.kpis.revisionRequiredTasks),
          color: DASHBOARD_METRIC_ITEM_COLORS.revisionRequired,
        },
      ],
    },
    {
      title: DASHBOARD_STRINGS.cards.completionRate,
      badge: DASHBOARD_STRINGS.badges.efficiency,
      badgeType: "emerald",
      // Backed by `scopedCompletionRate`; `null` is "no eligible tasks", not 0%.
      value: formatDashboardRateOrUnavailable(overview.kpis.completionRate),
      metrics: [
        unavailableMetric(DASHBOARD_STRINGS.metrics.onTimeRate),
        unavailableMetric(DASHBOARD_STRINGS.metrics.averageCompletion),
      ],
    },
    {
      title: DASHBOARD_STRINGS.cards.mySubmittedReports,
      badge: DASHBOARD_STRINGS.badges.reports,
      badgeType: "amber",
      value: formatDashboardNumber(overview.kpis.mySubmittedReports),
      /*
       * Review Queue and Revision Required Tasks already appear in cards 1 and 2;
       * repeating them here added no information (UI-D04-A).
       */
      metrics: [
        {
          label: DASHBOARD_STRINGS.metrics.draftReports,
          value: formatDashboardNumber(overview.kpis.myDraftReports),
          color: DASHBOARD_METRIC_ITEM_COLORS.draftReports,
        },
        {
          label: DASHBOARD_STRINGS.metrics.reportsNeedingRevision,
          value: formatDashboardNumber(overview.kpis.myRevisionRequiredReports),
          color: DASHBOARD_METRIC_ITEM_COLORS.reportsNeedingRevision,
        },
      ],
    },
  ];

  return (
    <div className={styles.stack} data-dashboard-overview-content="">
      {/*
       * UI-D05-VP5-A: the primary row is the four executive task-health metrics
       * for this Admin's team scope. The detailed operational cards are preserved
       * below, inside a native disclosure after the analytics and lower panels.
       */}
      <ExecutiveTaskKpiGrid
        kpis={buildExecutiveTaskKpis({
          statusCounts: taskStatusCounts,
          overdueTasks: overview.kpis.overdueTasks,
          scope: "team",
        })}
      />

      <DashboardAnalyticsRow>
        {topContributors ? <TopContributorsPanel state={topContributors} role="ADMIN" /> : null}
        {trends || setDays ? (
          <CompletionTrendChart
            points={trends?.completionTrend ?? null}
            loading={trendLoading}
            days={days}
            onDaysChange={setDays}
          />
        ) : null}
        <TaskStatusBreakdown counts={taskStatusCounts} />
      </DashboardAnalyticsRow>

      <DashboardLowerRow>
        <ActivePriorityBreakdown counts={activePriorityCounts} />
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
