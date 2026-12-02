import type { TaskPriority, TaskStatus } from "@/features/tasks/types/task.types";
import type {
  DashboardOverviewResponse,
  DashboardWorkloadResponse,
} from "../types/dashboard.types";

const TASK_PRIORITY_ORDER: readonly TaskPriority[] = ["LOW", "MEDIUM", "HIGH", "URGENT"];

/** A priority map is a measurement only when all four counts are present and valid. */
const toAuthoritativePriorityCounts = (value: unknown): Record<TaskPriority, number> | null => {
  if (!value || typeof value !== "object") return null;

  const source = value as Record<string, unknown>;
  const counts: Record<TaskPriority, number> = { LOW: 0, MEDIUM: 0, HIGH: 0, URGENT: 0 };

  for (const priority of TASK_PRIORITY_ORDER) {
    const count = source[priority];
    if (typeof count !== "number" || !Number.isInteger(count) || count < 0) return null;
    counts[priority] = count;
  }

  return counts;
};

/**
 * Active tasks by priority, or `null` when no complete figure exists for the
 * viewer. An all-zero map is a genuine measurement and is returned as zeros.
 *
 * The backend sends a Member's counts on the row itself
 * (`self.activePriorityCounts`) and an Admin's under
 * `teamSummary.workload.activePriorityCounts`. The nested `self.workload` form is
 * the older normalized shape and is still accepted.
 *
 * Nothing is summed from `byMember` (a paginated page) or `byTeam` (omits tasks
 * with no team), and the page-1 task list is not a source: each would present a
 * sample as a total.
 */
export const extractActivePriorityCounts = (
  overview?: DashboardOverviewResponse | null,
  workload?: DashboardWorkloadResponse | null,
): Record<TaskPriority, number> | null => {
  const rawOverview = overview as unknown as Record<string, unknown> | null | undefined;
  const fromOverview = toAuthoritativePriorityCounts(rawOverview?.activePriorityCounts);
  if (fromOverview) return fromOverview;

  if (workload?.role === "MEMBER") {
    const self = workload.self as unknown as
      { activePriorityCounts?: unknown; workload?: { activePriorityCounts?: unknown } } | undefined;
    return toAuthoritativePriorityCounts(
      self?.activePriorityCounts ?? self?.workload?.activePriorityCounts,
    );
  }

  if (workload?.role === "ADMIN") {
    return toAuthoritativePriorityCounts(workload.teamSummary?.workload?.activePriorityCounts);
  }

  return null;
};

/**
 * Canonical status order. It is the display order of the distribution panel and
 * the order the panel colours are keyed by, so it lives in one place.
 */
const TASK_STATUS_ORDER: readonly TaskStatus[] = [
  "PENDING",
  "ASSIGNED",
  "IN_PROGRESS",
  "SUBMITTED",
  "UNDER_REVIEW",
  "COMPLETED",
  "REVISION_REQUIRED",
  "RESUBMITTED",
  "CANCELLED",
];

const createEmptyTaskStatusCounts = (): Record<TaskStatus, number> =>
  Object.fromEntries(TASK_STATUS_ORDER.map((status) => [status, 0])) as Record<TaskStatus, number>;

/**
 * A status map is authoritative only when it describes the WHOLE authorized
 * population: all nine statuses present, each a finite non-negative integer.
 *
 * The completeness test is deliberately about shape, not magnitude. The backend
 * builds the map from an unpaginated `prisma.task.findMany(...)` scoped to the
 * viewer (`loadTasksForMetrics`), zero-filled by `createEmptyStatusCounts`, so an
 * all-zero map is a legitimate measurement of an empty population and must be
 * kept. `{}` - what the normalizer substitutes when the field is absent - is not
 * a measurement, and neither is a partial map or a non-numeric one.
 */
const toAuthoritativeStatusCounts = (value: unknown): Record<TaskStatus, number> | null => {
  if (!value || typeof value !== "object") return null;

  const source = value as Record<string, unknown>;
  const counts = createEmptyTaskStatusCounts();

  for (const status of TASK_STATUS_ORDER) {
    const count = source[status];
    if (typeof count !== "number" || !Number.isInteger(count) || count < 0) return null;
    counts[status] = count;
  }

  return counts;
};

/**
 * The one status distribution the Dashboard is allowed to display (UI-D05-B).
 *
 * Selection rules, in order:
 *
 * 1. `overview.taskStatusCounts` - the backend's complete, role-scoped count of
 *    every task the viewer may see. This is authoritative for all three roles,
 *    including an all-zero result.
 * 2. The matching server-computed workload aggregate (`workload.self` for a
 *    Member, `workload.teamSummary` for an Admin). These are also complete, and
 *    they are the only source available to `MemberSelfWorkload`, which renders
 *    without an overview payload.
 * 3. Otherwise `null`, and the panel says the distribution is unavailable.
 *
 * What is deliberately NOT a source any more:
 *
 * - **The page-1 `tasks` list.** `useDashboardAnalytics` requests
 *   `useTasks(viewer, 1, 100)`, so it is a 100-row sample of an unknown
 *   population. Presenting its counts as the population total was the defect
 *   this batch corrects; the parameter is gone so it cannot come back silently.
 * - **`workload.byMember`.** The backend builds those rows from
 *   `loadPaginatedMemberWorkloadRows`, which slices `skip .. skip + take`, so
 *   summing them is a sampled total.
 * - **`workload.byTeam`.** Each team total is complete, but the query filters on
 *   `teamId in teamIds`, so a task with no team would be missing from the sum.
 *   A client-side aggregate that can undercount is not authoritative.
 */
export const extractTaskStatusCounts = (
  overview?: DashboardOverviewResponse | null,
  workload?: DashboardWorkloadResponse | null,
): Record<TaskStatus, number> | null => {
  const fromOverview = toAuthoritativeStatusCounts(overview?.taskStatusCounts);
  if (fromOverview) return fromOverview;

  if (workload?.role === "MEMBER") {
    const fromSelf = toAuthoritativeStatusCounts(workload.self?.workload?.statusCounts);
    if (fromSelf) return fromSelf;
  }

  if (workload?.role === "ADMIN") {
    const fromTeam = toAuthoritativeStatusCounts(workload.teamSummary?.workload?.statusCounts);
    if (fromTeam) return fromTeam;
  }

  return null;
};
