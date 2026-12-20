import type {
  MemberDashboardOverview,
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
import { TaskStatusBreakdown, ActivePriorityBreakdown } from "../BreakdownCards/BreakdownCards";
import { DashboardRecentNotifications } from "../RecentFeed/RecentFeed";
import { DashboardAnalyticsRow } from "./DashboardAnalyticsRow";
import { DashboardLowerRow } from "./DashboardLowerRow";
import { TopContributorsPanel } from "../TopContributors/TopContributorsPanel";
import type { DashboardTopContributorsState } from "../../hooks/use-dashboard-top-contributors";
import styles from "../DashboardAnalytics.module.css";

import type { Task } from "@/features/tasks/types/task.types";
import type {
  DashboardKpiComparisonResponse,
  DashboardWorkloadResponse,
} from "../../types/dashboard.types";
import {
  extractActivePriorityCounts,
  extractTaskStatusCounts,
} from "../../utils/dashboard-breakdown-helpers";

export const MemberDashboard = ({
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
  overview: MemberDashboardOverview;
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
    rawOverview) as MemberDashboardOverview;
  const activePriorityCounts = extractActivePriorityCounts(overview, workload);
  const taskStatusCounts = extractTaskStatusCounts(overview, workload);

  return (
    <div className={`${styles.stack} flex-1`} data-dashboard-overview-content="">
      {/*
       * UI-D05-VP5-A: the primary row is the four executive task-health metrics
       * for this Member's own tasks. The total is labelled "My Total Tasks" so the
       * card cannot be read as organization-wide, and the scope is also announced
       * to assistive tech. The page ends at the lower operational row.
       */}
      <ExecutiveTaskKpiGrid
        kpis={buildExecutiveTaskKpis({
          statusCounts: taskStatusCounts,
          overdueTasks: overview.kpis.myOverdueTasks,
          scope: "self",
          comparison: kpiComparison ?? null,
          comparisonState: kpiComparisonState,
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
        <ActivePriorityBreakdown counts={activePriorityCounts} loading={workloadLoading} />
        <DashboardRecentNotifications
          notifications={overview.recentNotifications}
          asOf={overview.context.asOf}
        />
      </DashboardLowerRow>
    </div>
  );
};
