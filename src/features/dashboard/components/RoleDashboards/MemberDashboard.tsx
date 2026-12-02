import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { DASHBOARD_METRIC_ITEM_COLORS } from "@/utils/dashboard-colors";
import type {
  MemberDashboardOverview,
  DashboardTrendsResponse,
  DashboardTrendDays,
} from "../../types/dashboard.types";
import {
  formatDashboardMinutesOrUnavailable,
  formatDashboardNumber,
  formatDashboardQuantity,
  formatDashboardRateOrUnavailable,
} from "../../utils/dashboard-format";
import { normalizeDashboardOverview } from "../../utils/overview-normalizer";
import { ModernKpiGrid } from "../KpiGrid/KpiGrid";
import type { ModernKpiCardData } from "../KpiGrid/KpiGrid";
import { buildExecutiveTaskKpis } from "../KpiGrid/executive-task-kpis";
import { ExecutiveTaskKpiGrid } from "../KpiGrid/ExecutiveTaskKpiGrid";
import { OperationalDetails } from "../KpiGrid/OperationalDetails";
import { CompletionTrendChart } from "../CompletionTrendChart/CompletionTrendChart";
import { TaskStatusBreakdown, ActivePriorityBreakdown } from "../BreakdownCards/BreakdownCards";
import { DashboardRecentNotifications } from "../RecentFeed/RecentFeed";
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

export const MemberDashboard = ({
  overview: rawOverview,
  workload,
  tasks,
  trends,
  trendLoading,
  days = 7,
  setDays,
  topContributors,
}: {
  overview: MemberDashboardOverview;
  workload?: DashboardWorkloadResponse | null;
  tasks?: Task[] | null;
  trends?: DashboardTrendsResponse | null;
  trendLoading?: boolean;
  days?: DashboardTrendDays;
  setDays?: (days: DashboardTrendDays) => void;
  topContributors?: DashboardTopContributorsState;
}) => {
  const overview = (normalizeDashboardOverview(rawOverview) ??
    rawOverview) as MemberDashboardOverview;
  const activePriorityCounts = extractActivePriorityCounts(overview, workload, tasks);
  const taskStatusCounts = extractTaskStatusCounts(overview, workload);

  /*
   * UI-D04-B2: each backed metric appears exactly once across the band.
   *
   * The previous composition repeated Total Tasks (3 cards), Completed Tasks (3),
   * Due Soon (4) and Overdue Tasks (2), and repeated the revision count inside its
   * own card (headline "N Revisions" plus a "Revision Required" row) - 16 rows of
   * which only 5 carried distinct information.
   *
   * The four cards keep their titles and backed headlines. Supporting rows now give
   * each remaining metric one home:
   *
   *   My Active Tasks  -> Total (badge) + Due Soon (what is coming up)
   *   Task Quality     -> revision headline + Overdue (what already went wrong)
   *   My Performance   -> completion headline + On Time Rate + Completed + Average
   *   Unread Alerts    -> unread headline only
   *
   * The Member overview contract has no second notification metric, so Unread
   * Alerts stays headline-only instead of being padded with unrelated task counts.
   */
  const modernKpis: ModernKpiCardData[] = [
    {
      title: DASHBOARD_STRINGS.cards.myActiveTasks,
      badge: `${DASHBOARD_STRINGS.badges.totalPrefix} ${formatDashboardNumber(overview.kpis.myTotalTasks)}`,
      badgeType: "blue",
      value: formatDashboardNumber(overview.kpis.myActiveTasks),
      metrics: [
        {
          label: DASHBOARD_STRINGS.metrics.dueSoon,
          value: formatDashboardNumber(overview.kpis.myDueSoonTasks),
          color: DASHBOARD_METRIC_ITEM_COLORS.dueSoon,
        },
      ],
    },
    {
      title: DASHBOARD_STRINGS.cards.taskQuality,
      badge: DASHBOARD_STRINGS.badges.quality,
      badgeType: "amber",
      value: formatDashboardQuantity(
        overview.kpis.myRevisionRequiredTasks,
        DASHBOARD_STRINGS.units.revision,
        DASHBOARD_STRINGS.units.revisions,
      ),
      metrics: [
        {
          label: DASHBOARD_STRINGS.metrics.overdueTasks,
          value: formatDashboardNumber(overview.kpis.myOverdueTasks),
          color: DASHBOARD_METRIC_ITEM_COLORS.overdueTasks,
        },
      ],
    },
    {
      title: DASHBOARD_STRINGS.cards.myPerformance,
      badge: DASHBOARD_STRINGS.badges.score,
      badgeType: "emerald",
      /*
       * All three Member performance values are nullable on the backend. `null`
       * means "not enough data to calculate" and must not render as 0 / 0 min;
       * a genuine measured 0 still renders as 0% / 0 min (UI-D04-B1).
       */
      value: formatDashboardRateOrUnavailable(overview.kpis.completionRate),
      metrics: [
        {
          label: DASHBOARD_STRINGS.metrics.onTimeRate,
          value: formatDashboardRateOrUnavailable(overview.kpis.onTimeRate),
          color: DASHBOARD_METRIC_ITEM_COLORS.onTimeRate,
        },
        {
          label: DASHBOARD_STRINGS.metrics.completedTasks,
          value: formatDashboardNumber(overview.kpis.myCompletedTasks),
          color: DASHBOARD_METRIC_ITEM_COLORS.completedTasks,
        },
        {
          label: DASHBOARD_STRINGS.metrics.averageCompletion,
          value: formatDashboardMinutesOrUnavailable(overview.kpis.averageCompletionMinutes),
          color: DASHBOARD_METRIC_ITEM_COLORS.averageCompletion,
        },
      ],
    },
    {
      title: DASHBOARD_STRINGS.cards.unreadAlerts,
      badge: DASHBOARD_STRINGS.badges.inbox,
      badgeType: "purple",
      value: formatDashboardNumber(overview.kpis.unreadNotificationCount),
      metrics: [],
    },
  ];

  return (
    <div className={styles.stack} data-dashboard-overview-content="">
      {/*
       * UI-D05-VP5-A: the primary row is the four executive task-health metrics
       * for this Member's own tasks. The total is labelled "My Total Tasks" so the
       * card cannot be read as organization-wide, and the scope is also announced
       * to assistive tech. The detailed operational cards are preserved below.
       */}
      <ExecutiveTaskKpiGrid
        kpis={buildExecutiveTaskKpis({
          statusCounts: taskStatusCounts,
          overdueTasks: overview.kpis.myOverdueTasks,
          scope: "self",
        })}
      />

      <DashboardAnalyticsRow>
        {topContributors ? <TopContributorsPanel state={topContributors} role="MEMBER" /> : null}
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
        <DashboardRecentNotifications
          notifications={overview.recentNotifications}
          asOf={overview.context.asOf}
        />
      </DashboardLowerRow>

      <OperationalDetails>
        <ModernKpiGrid cards={modernKpis} />
      </OperationalDetails>
    </div>
  );
};
