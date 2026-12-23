import type { ActivityRecord } from "@/features/activities/types/activity.types";
import type { OperixNotification } from "@/features/notifications/types/notification.types";
import type {
  PerformanceMetricContext,
  PerformanceMetrics,
  StatusCounts,
  WorkloadMetrics,
} from "@/features/performance/types/performance.types";
import type { UserRole, UserStatus } from "@/types/auth";
import type { PaginationMeta } from "@/types/pagination";

export type DashboardTrendDays = 7 | 30 | 90;

export const DASHBOARD_TREND_DAYS: DashboardTrendDays[] = [7, 30, 90];

export type DashboardManagementReportStatus =
  "DRAFT" | "SUBMITTED" | "UNDER_REVIEW" | "REVISION_REQUIRED" | "APPROVED";

export type ReportStatusCounts = Record<DashboardManagementReportStatus, number>;

export interface ManagementReportBreakdown {
  period: string;
  start: string;
  endExclusive: string;
  timezone: string;
  total: number;
  counts: ReportStatusCounts;
}

export interface AdminRiskTeam {
  id: string;
  name: string;
  overdueTasks: number;
  activeTasks: number;
  overduePercent: number | null;
  atRisk: boolean;
  episodeId: string;
  episodeStartedAt: string;
  lastEvaluatedAt: string;
}

export interface AdminRiskTeamsResponse {
  teams: AdminRiskTeam[];
  generatedAt: string;
}

export interface DashboardContext {
  role: UserRole;
  asOf: string;
}

interface DashboardOverviewBase {
  role: UserRole;
  context: DashboardContext;
}

export interface SuperAdminOverviewKpis {
  totalAdmins: number;
  totalMembers: number;
  /**
   * The Super Admin overview response does not include a team count. `null`
   * records that absence honestly; a real count needs a backend field or an
   * approved composed request (UI-D04-B1, P-1).
   */
  totalTeams: number | null;
  totalTasks: number;
  activeTasks: number;
  completedTasks: number;
  cancelledTasks: number;
  overdueTasks: number;
  /** Not supplied for this role; `null` rather than a fabricated 0. */
  dueSoonTasks: number | null;
  taskReviewQueue: number;
  revisionRequiredTasks: number;
  completionRate: number | null;
  onTimeRate: number | null;
  averageCompletionMinutes: number | null;
  pendingManagementReports: number;
  revisionRequiredManagementReports: number;
}

export interface AdminOverviewKpis {
  scopedTeams: number;
  scopedMembers: number;
  totalTasks: number;
  activeTasks: number;
  completedTasks: number;
  overdueTasks: number;
  dueSoonTasks: number;
  taskReviewQueue: number;
  revisionRequiredTasks: number;
  completionRate: number | null;
  onTimeRate: number | null;
  averageCompletionMinutes: number | null;
  myDraftReports: number;
  mySubmittedReports: number;
  myRevisionRequiredReports: number;
}

export interface MemberOverviewKpis {
  myTotalTasks: number;
  myActiveTasks: number;
  myCompletedTasks: number;
  myOverdueTasks: number;
  myDueSoonTasks: number;
  myRevisionRequiredTasks: number;
  completionRate: number | null;
  onTimeRate: number | null;
  averageCompletionMinutes: number | null;
  unreadNotificationCount: number;
}

export interface SuperAdminDashboardOverview extends DashboardOverviewBase {
  role: "SUPER_ADMIN";
  kpis: SuperAdminOverviewKpis;
  taskStatusCounts: StatusCounts;
  managementReportStatusCounts: ReportStatusCounts;
  managementReportBreakdown?: ManagementReportBreakdown;
  recentActivity: ActivityRecord[];
}

export interface AdminDashboardOverview extends DashboardOverviewBase {
  role: "ADMIN";
  kpis: AdminOverviewKpis;
  taskStatusCounts: StatusCounts;
  recentActivity: ActivityRecord[];
}

export interface MemberDashboardOverview extends DashboardOverviewBase {
  role: "MEMBER";
  kpis: MemberOverviewKpis;
  taskStatusCounts: StatusCounts;
  recentNotifications: OperixNotification[];
}

export type DashboardOverviewResponse =
  SuperAdminDashboardOverview | AdminDashboardOverview | MemberDashboardOverview;

export interface MemberMonthlyThroughput {
  assigned: number;
  completed: number;
  onTime: number;
  overdueCreated: number;
}

export interface TeamMonthlyThroughput {
  assigned: number;
  completed: number;
  reviewsCompleted: number;
}

export interface TeamWorkloadRow {
  teamId: string;
  teamName: string;
  adminId: string;
  memberCount?: number;
  activeMemberCount?: number;
  activeTasks: number;
  overdueTasks: number;
  reviewQueueTasks?: number;
  revisionRequiredTasks?: number;
  statusCounts?: Record<string, number>;
  monthly?: TeamMonthlyThroughput;
  /** Legacy normalized shape still read by the breakdown helpers. */
  workload?: WorkloadMetrics;
}

export interface MemberWorkloadIdentity {
  id: string;
  name: string;
  employeeId: string | null;
  designation: string | null;
  teamId: string | null;
  teamName: string | null;
}

export interface MemberWorkloadRow {
  member: MemberWorkloadIdentity;
  workload: WorkloadMetrics;
  performance?: PerformanceMetrics;
  monthly?: MemberMonthlyThroughput;
}

export interface PaginatedMemberWorkload {
  data: MemberWorkloadRow[];
  meta: PaginationMeta;
}

export interface AdminTeamSummaryWorkload {
  teamId: string | null;
  teamName: string | null;
  workload: WorkloadMetrics;
}

interface DashboardWorkloadBase {
  role: UserRole;
  context: PerformanceMetricContext;
}

export interface SuperAdminDashboardWorkload extends DashboardWorkloadBase {
  role: "SUPER_ADMIN";
  byTeam: TeamWorkloadRow[];
  byMember: PaginatedMemberWorkload;
}

export interface AdminDashboardWorkload extends DashboardWorkloadBase {
  role: "ADMIN";
  teamSummary: AdminTeamSummaryWorkload;
  byMember: PaginatedMemberWorkload;
}

export interface MemberDashboardWorkload extends DashboardWorkloadBase {
  role: "MEMBER";
  self: MemberWorkloadRow;
}

export type DashboardWorkloadResponse =
  SuperAdminDashboardWorkload | AdminDashboardWorkload | MemberDashboardWorkload;

export interface CompletionTrendPoint {
  date: string;
  completedTasks: number;
}

export interface DashboardTrendsResponse {
  context: PerformanceMetricContext;
  days: DashboardTrendDays;
  completionTrend: CompletionTrendPoint[];
}

export interface DashboardWorkloadQuery {
  page?: number;
  limit?: number;
}

export interface DashboardTrendQuery {
  days: DashboardTrendDays;
  /**
   * Optional Team window (UI-KPI-T1). The server resolves it against the
   * caller's Team scope; a Member is rejected and an out-of-scope Team is 404.
   */
  teamId?: string;
}

/* ==========================================================================
   Top Contributors (UI-D05-C3-B3)
   ==========================================================================
   Mirrors `GET /dashboard/top-contributors` exactly. `memberId` is the stored
   public identifier, never the internal id, and a MEMBER payload carries no
   `rank` field at all, so no ordering can be read out of it.
   ========================================================================== */

export type DashboardTopContributorScope = "ORGANIZATION" | "TEAM" | "SELF";

export interface DashboardTopContributorWindow {
  key: string;
  days: number;
  /** Local business midnight, converted to UTC. */
  start: string;
  endExclusive: string;
}

export interface DashboardTopContributorPolicy {
  key: string;
  version: number;
  minimumCompletedTasks: number;
}

export interface DashboardTopContributorContribution {
  completedTasks: number;
  onTimeCompletedTasks: number;
  completedWithDeadline: number;
  revisionsRequested: number;
}

export interface DashboardTopContributorEntry extends DashboardTopContributorContribution {
  /** Position in the ranked list (1..3), already sorted by the backend. */
  rank: number;
  memberId: string;
  name: string;
  status: UserStatus;
  teamName: string | null;
}

export interface DashboardTopContributorsResponse {
  role: UserRole;
  context: DashboardContext;
  window: DashboardTopContributorWindow;
  policy: DashboardTopContributorPolicy;
  scope: DashboardTopContributorScope;
  /** Complete eligible population, counted before the three-place limit. */
  eligibleMemberCount: number;
  entries: DashboardTopContributorEntry[];
  self: DashboardTopContributorContribution | null;
}

/**
 * Previous-period executive counts (UI-FIDELITY-P2-C).
 *
 * Reconstructed server-side from the task status log and terminal timestamps.
 * `windowDays` is fixed by the backend, and `previous` describes the instant
 * `context.asOf - windowDays`. The client only derives a delta when the matching
 * previous denominator is greater than zero.
 */
export interface DashboardKpiComparisonCounts {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  overdueTasks: number;
}

export interface DashboardKpiComparisonResponse {
  role: UserRole;
  context: DashboardContext;
  windowDays: number;
  baselineAt: string;
  previous: DashboardKpiComparisonCounts;
}
