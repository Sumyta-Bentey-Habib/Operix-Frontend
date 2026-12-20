/**
 * In-memory Dashboard fixtures (UI-D04-A).
 *
 * These factories model the ACTUAL `/dashboard/*` backend contracts, not the
 * frontend types. Where the two disagree, the fixture follows the backend and
 * the object is cast once at the boundary - that disagreement is precisely what
 * the Dashboard renders as "unavailable".
 *
 * Nothing here touches a database. These objects are test-only.
 */
import type { TaskPriority, TaskStatus } from "@/features/tasks/types/task.types";
import type {
  AdminDashboardOverview,
  AdminOverviewKpis,
  DashboardOverviewResponse,
  DashboardTopContributorContribution,
  DashboardTopContributorEntry,
  DashboardTopContributorsResponse,
  DashboardTrendsResponse,
  MemberDashboardOverview,
  MemberOverviewKpis,
  SuperAdminDashboardOverview,
  SuperAdminDashboardWorkload,
  SuperAdminOverviewKpis,
} from "@/features/dashboard/types/dashboard.types";

export const fixtureStatusCounts: Record<TaskStatus, number> = {
  PENDING: 1,
  ASSIGNED: 0,
  IN_PROGRESS: 0,
  SUBMITTED: 2,
  UNDER_REVIEW: 0,
  COMPLETED: 10,
  REVISION_REQUIRED: 0,
  RESUBMITTED: 3,
  CANCELLED: 2,
};

export const fixturePriorityCounts: Record<TaskPriority, number> = {
  LOW: 0,
  MEDIUM: 0,
  HIGH: 0,
  URGENT: 0,
};

const SUPER_ADMIN_AS_OF = "2026-08-23T00:00:00.000Z";
const ADMIN_AS_OF = "2026-09-06T00:00:00.000Z";
const MEMBER_AS_OF = "2026-09-07T00:00:00.000Z";

/**
 * Super Admin overview.
 *
 * The backend payload contains no `totalTeams`, `dueSoonTasks`, `onTimeRate` or
 * `averageCompletionMinutes` for this role. They are deliberately absent, so a
 * test can prove the Dashboard does not invent them.
 */
export const makeSuperAdminOverview = (
  kpis: Partial<SuperAdminOverviewKpis> = {},
  overrides: Partial<SuperAdminDashboardOverview> = {},
): SuperAdminDashboardOverview =>
  ({
    role: "SUPER_ADMIN",
    context: { role: "SUPER_ADMIN", asOf: SUPER_ADMIN_AS_OF },
    kpis: {
      totalAdmins: 3,
      totalMembers: 30,
      totalTasks: 100,
      activeTasks: 88,
      completedTasks: 10,
      cancelledTasks: 2,
      overdueTasks: 9,
      taskReviewQueue: 17,
      revisionRequiredTasks: 5,
      pendingManagementReports: 6,
      revisionRequiredManagementReports: 7,
      completionRate: 47.25,
      ...kpis,
    },
    taskStatusCounts: { ...fixtureStatusCounts },
    managementReportStatusCounts: {
      DRAFT: 1,
      SUBMITTED: 2,
      UNDER_REVIEW: 3,
      REVISION_REQUIRED: 4,
      APPROVED: 5,
    },
    recentActivity: [],
    ...overrides,
  }) as unknown as SuperAdminDashboardOverview;

/** Every supported Super Admin metric at zero, still a genuine zero. */
export const makeEmptySuperAdminOverview = (): SuperAdminDashboardOverview =>
  makeSuperAdminOverview({
    totalAdmins: 0,
    totalMembers: 0,
    totalTasks: 0,
    activeTasks: 0,
    completedTasks: 0,
    cancelledTasks: 0,
    overdueTasks: 0,
    taskReviewQueue: 0,
    revisionRequiredTasks: 0,
    pendingManagementReports: 0,
    revisionRequiredManagementReports: 0,
    completionRate: 0,
  });

/** Admin overview. No on-time rate or average completion exists for this role. */
export const makeAdminOverview = (
  kpis: Partial<AdminOverviewKpis> = {},
  overrides: Partial<AdminDashboardOverview> = {},
): AdminDashboardOverview =>
  ({
    role: "ADMIN",
    context: { role: "ADMIN", asOf: ADMIN_AS_OF },
    kpis: {
      scopedTeams: 2,
      scopedMembers: 8,
      totalTasks: 40,
      activeTasks: 22,
      completedTasks: 16,
      overdueTasks: 3,
      dueSoonTasks: 4,
      taskReviewQueue: 5,
      revisionRequiredTasks: 2,
      completionRate: 72.5,
      myDraftReports: 1,
      mySubmittedReports: 3,
      myRevisionRequiredReports: 1,
      ...kpis,
    },
    taskStatusCounts: { ...fixtureStatusCounts },
    recentActivity: [],
    ...overrides,
  }) as unknown as AdminDashboardOverview;

export const makeEmptyAdminOverview = (): AdminDashboardOverview =>
  makeAdminOverview({
    scopedTeams: 0,
    scopedMembers: 0,
    totalTasks: 0,
    activeTasks: 0,
    completedTasks: 0,
    overdueTasks: 0,
    dueSoonTasks: 0,
    taskReviewQueue: 0,
    revisionRequiredTasks: 0,
    completionRate: 0,
    myDraftReports: 0,
    mySubmittedReports: 0,
    myRevisionRequiredReports: 0,
  });

/** Member overview. Every metric here is genuinely provided by the backend. */
export const makeMemberOverview = (
  kpis: Partial<MemberOverviewKpis> = {},
  overrides: Partial<MemberDashboardOverview> = {},
): MemberDashboardOverview =>
  ({
    role: "MEMBER",
    context: { role: "MEMBER", asOf: MEMBER_AS_OF },
    kpis: {
      myTotalTasks: 12,
      myActiveTasks: 4,
      myCompletedTasks: 8,
      myOverdueTasks: 1,
      myDueSoonTasks: 2,
      myRevisionRequiredTasks: 1,
      completionRate: 66.67,
      onTimeRate: 87.5,
      averageCompletionMinutes: 95,
      unreadNotificationCount: 3,
      ...kpis,
    },
    taskStatusCounts: { ...fixtureStatusCounts },
    recentNotifications: [],
    ...overrides,
  }) as unknown as MemberDashboardOverview;

export const makeEmptyMemberOverview = (): MemberDashboardOverview =>
  makeMemberOverview({
    myTotalTasks: 0,
    myActiveTasks: 0,
    myCompletedTasks: 0,
    myOverdueTasks: 0,
    myDueSoonTasks: 0,
    myRevisionRequiredTasks: 0,
    completionRate: 0,
    onTimeRate: 0,
    averageCompletionMinutes: 0,
    unreadNotificationCount: 0,
  });

/** Sparse Super Admin workload: authorized shape, no teams and no members. */
export const makeSparseSuperAdminWorkload = (): SuperAdminDashboardWorkload => ({
  role: "SUPER_ADMIN",
  context: { performanceWindow: "ALL_TIME", asOf: SUPER_ADMIN_AS_OF },
  byTeam: [],
  byMember: {
    data: [],
    meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
  },
});

export const makeTrends = (): DashboardTrendsResponse => ({
  context: { performanceWindow: "ALL_TIME", asOf: SUPER_ADMIN_AS_OF },
  days: 7,
  completionTrend: [
    { date: "2026-08-21", completedTasks: 0 },
    { date: "2026-08-22", completedTasks: 2 },
    { date: "2026-08-23", completedTasks: 1 },
  ],
});

/* ==========================================================================
   Raw backend payload shapes (UI-D04-B1)
   ==========================================================================
   The factories above describe what the components receive after
   normalization. These describe what `GET /dashboard/overview` actually sends -
   copied key-for-key from
   `Operix-Backend/src/modules/dashboard/dashboard.interface.ts`.

   Use these to test the normalizer. The two shapes deliberately disagree:
   - ADMIN renames `totalTeamTasks`/`activeTeamTasks`/`reviewQueueTasks` and
     reports its rate as `scopedCompletionRate`;
   - MEMBER omits every `my*` alias and reports `overdueTasks`/`dueSoonTasks`;
   - both omit `myTotalTasks`/`myCompletedTasks`, which the normalizer derives.
   ========================================================================== */

export type RawSuperAdminKpis = {
  totalAdmins: number;
  totalMembers: number;
  totalTasks: number;
  activeTasks: number;
  completedTasks: number;
  cancelledTasks: number;
  overdueTasks: number;
  taskReviewQueue: number;
  revisionRequiredTasks: number;
  pendingManagementReports: number;
  revisionRequiredManagementReports: number;
  completionRate: number | null;
};

export type RawAdminKpis = {
  totalMembers: number;
  totalTeamTasks: number;
  activeTeamTasks: number;
  completedTasks: number;
  overdueTasks: number;
  reviewQueueTasks: number;
  revisionRequiredTasks: number;
  dueSoonTasks: number;
  scopedCompletionRate: number | null;
  myDraftReports: number;
  mySubmittedReports: number;
  myRevisionRequiredReports: number;
};

export type RawMemberKpis = {
  myActiveTasks: number;
  overdueTasks: number;
  dueSoonTasks: number;
  revisionRequiredTasks: number;
  completedTasks: number;
  completionRate: number | null;
  onTimeRate: number | null;
  averageCompletionMinutes: number | null;
  unreadNotificationCount: number;
};

export const makeRawSuperAdminOverview = (
  kpis: Partial<RawSuperAdminKpis> = {},
): DashboardOverviewResponse =>
  ({
    role: "SUPER_ADMIN",
    context: { role: "SUPER_ADMIN", asOf: SUPER_ADMIN_AS_OF },
    kpis: {
      totalAdmins: 3,
      totalMembers: 30,
      totalTasks: 100,
      activeTasks: 88,
      completedTasks: 10,
      cancelledTasks: 2,
      overdueTasks: 9,
      taskReviewQueue: 17,
      revisionRequiredTasks: 5,
      pendingManagementReports: 6,
      revisionRequiredManagementReports: 7,
      completionRate: 47.25,
      ...kpis,
    },
    taskStatusCounts: { ...fixtureStatusCounts },
    managementReportStatusCounts: {
      DRAFT: 1,
      SUBMITTED: 2,
      UNDER_REVIEW: 3,
      REVISION_REQUIRED: 4,
      APPROVED: 5,
    },
    recentActivity: [],
  }) as unknown as DashboardOverviewResponse;

export const makeRawAdminOverview = (kpis: Partial<RawAdminKpis> = {}): DashboardOverviewResponse =>
  ({
    role: "ADMIN",
    context: { role: "ADMIN", asOf: ADMIN_AS_OF },
    kpis: {
      totalMembers: 8,
      totalTeamTasks: 40,
      activeTeamTasks: 22,
      completedTasks: 16,
      overdueTasks: 3,
      reviewQueueTasks: 5,
      revisionRequiredTasks: 2,
      dueSoonTasks: 4,
      scopedCompletionRate: 72.5,
      myDraftReports: 1,
      mySubmittedReports: 3,
      myRevisionRequiredReports: 1,
      ...kpis,
    },
    taskStatusCounts: { ...fixtureStatusCounts },
    recentActivity: [],
  }) as unknown as DashboardOverviewResponse;

export const makeRawMemberOverview = (
  kpis: Partial<RawMemberKpis> = {},
): DashboardOverviewResponse =>
  ({
    role: "MEMBER",
    context: { role: "MEMBER", asOf: MEMBER_AS_OF },
    kpis: {
      myActiveTasks: 4,
      overdueTasks: 1,
      dueSoonTasks: 2,
      revisionRequiredTasks: 1,
      completedTasks: 8,
      completionRate: 66.67,
      onTimeRate: 87.5,
      averageCompletionMinutes: 95,
      unreadNotificationCount: 3,
      ...kpis,
    },
    taskStatusCounts: { ...fixtureStatusCounts },
    recentNotifications: [],
  }) as unknown as DashboardOverviewResponse;

/* ==========================================================================
   Top Contributors (UI-D05-C3-B3)
   ==========================================================================
   Shapes copied key-for-key from
   `Operix-Backend/src/modules/dashboard/dashboard.interface.ts`
   (`DashboardTopContributorsResponse`). The window instants are ISO strings over
   HTTP.
   ========================================================================== */

const CONTRIBUTOR_WINDOW = {
  key: "LAST_30_DAYS",
  days: 30,
  start: "2026-10-29T18:00:00.000Z",
  endExclusive: "2026-11-28T14:05:00.000Z",
};

export const makeTopContributorEntry = (
  overrides: Partial<DashboardTopContributorEntry> = {},
): DashboardTopContributorEntry => ({
  rank: 1,
  memberId: "member-rafiq",
  name: "Rafiq Hasan",
  status: "ACTIVE",
  teamName: "Quality Control",
  completedTasks: 12,
  onTimeCompletedTasks: 11,
  completedWithDeadline: 12,
  revisionsRequested: 1,
  ...overrides,
});

/** Three ranked entries in backend order: rank 1, 2, 3. */
export const makeThreeContributors = (): DashboardTopContributorEntry[] => [
  makeTopContributorEntry({ rank: 1, memberId: "member-1", name: "Alexa S.", completedTasks: 18 }),
  makeTopContributorEntry({ rank: 2, memberId: "member-2", name: "Nusrat H.", completedTasks: 11 }),
  makeTopContributorEntry({
    rank: 3,
    memberId: "member-3",
    name: "Javier R.",
    completedTasks: 7,
    teamName: null,
  }),
];

export const makeTopContributors = (
  entries: DashboardTopContributorEntry[] = makeThreeContributors(),
  overrides: Partial<DashboardTopContributorsResponse> = {},
): DashboardTopContributorsResponse => ({
  role: "SUPER_ADMIN",
  context: { role: "SUPER_ADMIN", asOf: "2026-11-28T14:05:00.000Z" },
  window: { ...CONTRIBUTOR_WINDOW },
  policy: { key: "COMPLETED_TASKS", version: 1, minimumCompletedTasks: 1 },
  scope: "ORGANIZATION",
  eligibleMemberCount: 7,
  entries,
  self: null,
  ...overrides,
});

export const makeMemberTopContributors = (
  self: Partial<DashboardTopContributorContribution> = {},
): DashboardTopContributorsResponse =>
  makeTopContributors([], {
    role: "MEMBER",
    context: { role: "MEMBER", asOf: "2026-11-28T14:05:00.000Z" },
    scope: "SELF",
    eligibleMemberCount: 1,
    entries: [],
    self: {
      completedTasks: 5,
      onTimeCompletedTasks: 4,
      completedWithDeadline: 5,
      revisionsRequested: 0,
      ...self,
    },
  });
