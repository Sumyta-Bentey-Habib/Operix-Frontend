import type {
  SuperAdminDashboardOverview,
  DashboardKpiComparisonResponse,
  DashboardTrendsResponse,
  DashboardTrendDays,
} from "../../types/dashboard.types";
import { normalizeDashboardOverview } from "../../utils/overview-normalizer";
import {
  buildExecutiveTaskKpis,
  type ExecutiveKpiComparisonState,
} from "../KpiGrid/executive-task-kpis";
import { ExecutiveTaskKpiGrid } from "../KpiGrid/ExecutiveTaskKpiGrid";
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
  workloadLoading,
  trends,
  trendLoading,
  days = 7,
  setDays,
  topContributors,
  kpiComparison,
  kpiComparisonState,
}: {
  overview: SuperAdminDashboardOverview;
  workload?: DashboardWorkloadResponse | null;
  tasks?: Task[] | null;
  workloadLoading?: boolean;
  trends?: DashboardTrendsResponse | null;
  trendLoading?: boolean;
  days?: DashboardTrendDays;
  setDays?: (days: DashboardTrendDays) => void;
  topContributors?: DashboardTopContributorsState;
  kpiComparison?: DashboardKpiComparisonResponse | null;
  kpiComparisonState?: ExecutiveKpiComparisonState;
}) => {
  const overview = (normalizeDashboardOverview(rawOverview) ??
    rawOverview) as SuperAdminDashboardOverview;
  const activePriorityCounts = extractActivePriorityCounts(overview, workload);
  // UI-D05-B: no task-list fallback - `tasks` is a page-1 sample, not a population.
  const taskStatusCounts = extractTaskStatusCounts(overview, workload);

  return (
    <div
      className={`${styles.stack} flex-1 min-[1280px]:gap-4! min-[1280px]:[@media(max-height:1000px)]:gap-2.5!`}
      data-dashboard-overview-content=""
    >
      {/*
       * UI-D05-VP5-A: the primary row is the four executive task-health metrics
       * (Total / Completed / In Progress / Overdue), built from the complete,
       * role-scoped `taskStatusCounts` population. The page ends at the lower
       * operational row.
       */}
      <ExecutiveTaskKpiGrid
        kpis={buildExecutiveTaskKpis({
          statusCounts: taskStatusCounts,
          overdueTasks: overview.kpis.overdueTasks,
          scope: "organization",
          comparison: kpiComparison ?? null,
          comparisonState: kpiComparisonState,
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
          <ManagementReportStatusBreakdown
            counts={overview.managementReportStatusCounts}
            breakdown={overview.managementReportBreakdown}
          />
        )}
        <TaskStatusBreakdown counts={taskStatusCounts} />
      </DashboardAnalyticsRow>

      <DashboardLowerRow>
        {trends || setDays ? (
          <ManagementReportStatusBreakdown
            counts={overview.managementReportStatusCounts}
            breakdown={overview.managementReportBreakdown}
          />
        ) : (
          <ActivePriorityBreakdown counts={activePriorityCounts} loading={workloadLoading} />
        )}
        <DashboardRecentActivity
          activities={overview.recentActivity}
          asOf={overview.context.asOf}
        />
      </DashboardLowerRow>
    </div>
  );
};
