import type { Task } from "@/features/tasks/types/task.types";
import type {
  DashboardOverviewResponse,
  DashboardTrendsResponse,
  DashboardTrendDays,
  DashboardWorkloadResponse,
} from "../../types/dashboard.types";
import type { DashboardTopContributorsState } from "../../hooks/use-dashboard-top-contributors";
import { SuperAdminDashboard } from "./SuperAdminDashboard";
import { AdminDashboard } from "./AdminDashboard";
import { MemberDashboard } from "./MemberDashboard";

export const DashboardOverviewContent = ({
  overview,
  workload,
  tasks,
  trends,
  trendLoading,
  days,
  setDays,
  topContributors,
}: {
  overview: DashboardOverviewResponse;
  workload?: DashboardWorkloadResponse | null;
  tasks?: Task[] | null;
  trends: DashboardTrendsResponse | null;
  trendLoading?: boolean;
  days: DashboardTrendDays;
  setDays: (days: DashboardTrendDays) => void;
  topContributors?: DashboardTopContributorsState;
}) => {
  switch (overview.role) {
    case "SUPER_ADMIN":
      return (
        <SuperAdminDashboard
          overview={overview}
          workload={workload}
          tasks={tasks}
          trends={trends}
          trendLoading={trendLoading}
          days={days}
          setDays={setDays}
          topContributors={topContributors}
        />
      );
    case "ADMIN":
      return (
        <AdminDashboard
          overview={overview}
          workload={workload}
          tasks={tasks}
          trends={trends}
          trendLoading={trendLoading}
          days={days}
          setDays={setDays}
          topContributors={topContributors}
        />
      );
    case "MEMBER":
      return (
        <MemberDashboard
          overview={overview}
          workload={workload}
          tasks={tasks}
          trends={trends}
          trendLoading={trendLoading}
          days={days}
          setDays={setDays}
          topContributors={topContributors}
        />
      );
  }
};
