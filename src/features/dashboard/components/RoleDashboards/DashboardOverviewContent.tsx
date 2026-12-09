import type { Task } from "@/features/tasks/types/task.types";
import type {
  DashboardKpiComparisonResponse,
  DashboardOverviewResponse,
  DashboardTrendsResponse,
  DashboardTrendDays,
  DashboardWorkloadResponse,
} from "../../types/dashboard.types";
import type { DashboardTopContributorsState } from "../../hooks/use-dashboard-top-contributors";
import type { ExecutiveKpiComparisonState } from "../KpiGrid/executive-task-kpis";
import { SuperAdminDashboard } from "./SuperAdminDashboard";
import { AdminDashboard } from "./AdminDashboard";
import { MemberDashboard } from "./MemberDashboard";

export const DashboardOverviewContent = ({
  overview,
  workload,
  tasks,
  workloadLoading,
  trends,
  trendLoading,
  days,
  setDays,
  topContributors,
  kpiComparison,
  kpiComparisonState,
}: {
  overview: DashboardOverviewResponse;
  workload?: DashboardWorkloadResponse | null;
  tasks?: Task[] | null;
  workloadLoading?: boolean;
  trends: DashboardTrendsResponse | null;
  trendLoading?: boolean;
  days: DashboardTrendDays;
  setDays: (days: DashboardTrendDays) => void;
  topContributors?: DashboardTopContributorsState;
  kpiComparison?: DashboardKpiComparisonResponse | null;
  kpiComparisonState?: ExecutiveKpiComparisonState;
}) => {
  switch (overview.role) {
    case "SUPER_ADMIN":
      return (
        <SuperAdminDashboard
          overview={overview}
          workload={workload}
          tasks={tasks}
          workloadLoading={workloadLoading}
          trends={trends}
          trendLoading={trendLoading}
          days={days}
          setDays={setDays}
          topContributors={topContributors}
          kpiComparison={kpiComparison}
          kpiComparisonState={kpiComparisonState}
        />
      );
    case "ADMIN":
      return (
        <AdminDashboard
          overview={overview}
          workload={workload}
          tasks={tasks}
          workloadLoading={workloadLoading}
          trends={trends}
          trendLoading={trendLoading}
          days={days}
          setDays={setDays}
          topContributors={topContributors}
          kpiComparison={kpiComparison}
          kpiComparisonState={kpiComparisonState}
        />
      );
    case "MEMBER":
      return (
        <MemberDashboard
          overview={overview}
          workload={workload}
          tasks={tasks}
          workloadLoading={workloadLoading}
          trends={trends}
          trendLoading={trendLoading}
          days={days}
          setDays={setDays}
          topContributors={topContributors}
          kpiComparison={kpiComparison}
          kpiComparisonState={kpiComparisonState}
        />
      );
  }
};
