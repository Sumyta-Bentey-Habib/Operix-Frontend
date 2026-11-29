import type { Task, TaskPriority, TaskStatus } from "@/features/tasks/types/task.types";
import type {
  DashboardOverviewResponse,
  DashboardWorkloadResponse,
} from "../types/dashboard.types";

export const computeBreakdownFromTasksList = (tasks: Task[]) => {
  const statusCounts: Record<TaskStatus, number> = {
    PENDING: 0,
    ASSIGNED: 0,
    IN_PROGRESS: 0,
    SUBMITTED: 0,
    UNDER_REVIEW: 0,
    COMPLETED: 0,
    REVISION_REQUIRED: 0,
    RESUBMITTED: 0,
    CANCELLED: 0,
  };

  const activePriorityCounts: Record<TaskPriority, number> = {
    LOW: 0,
    MEDIUM: 0,
    HIGH: 0,
    URGENT: 0,
  };

  const allPriorityCounts: Record<TaskPriority, number> = {
    LOW: 0,
    MEDIUM: 0,
    HIGH: 0,
    URGENT: 0,
  };

  tasks.forEach((t) => {
    const statusKey = t.status ? (String(t.status).toUpperCase() as TaskStatus) : null;
    if (statusKey && statusCounts[statusKey] !== undefined) {
      statusCounts[statusKey] += 1;
    }

    const prioKey = t.priority ? (String(t.priority).toUpperCase() as TaskPriority) : null;
    if (prioKey && allPriorityCounts[prioKey] !== undefined) {
      allPriorityCounts[prioKey] += 1;
    }

    const isActive = statusKey !== "COMPLETED" && statusKey !== "CANCELLED";
    if (isActive && prioKey && activePriorityCounts[prioKey] !== undefined) {
      activePriorityCounts[prioKey] += 1;
    }
  });

  const hasActivePriority = Object.values(activePriorityCounts).some((v) => v > 0);

  return {
    statusCounts,
    activePriorityCounts: hasActivePriority ? activePriorityCounts : allPriorityCounts,
  };
};

export const extractActivePriorityCounts = (
  overview?: DashboardOverviewResponse | null,
  workload?: DashboardWorkloadResponse | null,
  tasks?: Task[] | null,
): Record<TaskPriority, number> => {
  const empty: Record<TaskPriority, number> = {
    LOW: 0,
    MEDIUM: 0,
    HIGH: 0,
    URGENT: 0,
  };

  // 1. Check if backend included priority counts directly in overview
  const rawOverview = overview as unknown as Record<string, unknown> | null;
  const directOverviewCounts = (rawOverview?.activePriorityCounts ??
    rawOverview?.priorityCounts ??
    rawOverview?.priorityBreakdown) as Record<string, number> | undefined;

  if (directOverviewCounts && typeof directOverviewCounts === "object") {
    const hasAny = Object.values(directOverviewCounts).some((val) => Number(val) > 0);
    if (hasAny) {
      return {
        LOW: Number(directOverviewCounts.LOW) || 0,
        MEDIUM: Number(directOverviewCounts.MEDIUM) || 0,
        HIGH: Number(directOverviewCounts.HIGH) || 0,
        URGENT: Number(directOverviewCounts.URGENT) || 0,
      };
    }
  }

  // 2. Derive from workload data
  if (workload) {
    if (workload.role === "MEMBER" && workload.self?.workload?.activePriorityCounts) {
      const counts = workload.self.workload.activePriorityCounts;
      const hasAny = Object.values(counts).some((val) => Number(val) > 0);
      if (hasAny) {
        return {
          LOW: Number(counts.LOW) || 0,
          MEDIUM: Number(counts.MEDIUM) || 0,
          HIGH: Number(counts.HIGH) || 0,
          URGENT: Number(counts.URGENT) || 0,
        };
      }
    }

    if (workload.role === "ADMIN") {
      if (workload.teamSummary?.workload?.activePriorityCounts) {
        const counts = workload.teamSummary.workload.activePriorityCounts;
        const hasAny = Object.values(counts).some((val) => Number(val) > 0);
        if (hasAny) {
          return {
            LOW: Number(counts.LOW) || 0,
            MEDIUM: Number(counts.MEDIUM) || 0,
            HIGH: Number(counts.HIGH) || 0,
            URGENT: Number(counts.URGENT) || 0,
          };
        }
      }
      if (workload.byMember?.data?.length) {
        const result = { ...empty };
        workload.byMember.data.forEach((row) => {
          if (row.workload?.activePriorityCounts) {
            result.LOW += Number(row.workload.activePriorityCounts.LOW) || 0;
            result.MEDIUM += Number(row.workload.activePriorityCounts.MEDIUM) || 0;
            result.HIGH += Number(row.workload.activePriorityCounts.HIGH) || 0;
            result.URGENT += Number(row.workload.activePriorityCounts.URGENT) || 0;
          }
        });
        if (Object.values(result).some((val) => val > 0)) {
          return result;
        }
      }
    }

    if (workload.role === "SUPER_ADMIN" && workload.byTeam?.length) {
      const result = { ...empty };
      workload.byTeam.forEach((team) => {
        if (team.workload?.activePriorityCounts) {
          result.LOW += Number(team.workload.activePriorityCounts.LOW) || 0;
          result.MEDIUM += Number(team.workload.activePriorityCounts.MEDIUM) || 0;
          result.HIGH += Number(team.workload.activePriorityCounts.HIGH) || 0;
          result.URGENT += Number(team.workload.activePriorityCounts.URGENT) || 0;
        }
      });
      if (Object.values(result).some((val) => val > 0)) {
        return result;
      }
    }
  }

  // 3. Fallback to computing from task list if overview and workload are 0
  if (tasks && tasks.length > 0) {
    const derived = computeBreakdownFromTasksList(tasks);
    return derived.activePriorityCounts;
  }

  return empty;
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
