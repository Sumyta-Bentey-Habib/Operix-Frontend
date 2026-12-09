import type { TaskStatus } from "@/features/tasks/types/task.types";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { DASHBOARD_UNAVAILABLE, formatDashboardNumber } from "../../utils/dashboard-format";

/**
 * Executive task-health KPI adapter (UI-D05-VP5-A).
 *
 * The Dashboard's primary row is now the four executive metrics the approved
 * reference leads with: Total Tasks, Completed, In Progress, Overdue. This module
 * is the one place that maps those four labels onto authoritative data. It is a
 * pure function: no hooks, no fetching, no clock.
 *
 * ## Why these four and no others
 *
 * The Dashboard overview response already carries a complete, role-scoped
 * `taskStatusCounts` map for every role (`StatusCounts = Record<TaskStatus, number>`).
 * The backend builds it with `createTaskStatusCountsFromTasks` over an
 * unpaginated `prisma.task.findMany(...)` scoped to the viewer, so:
 *
 * - every task the viewer may see is counted exactly once, under one status;
 * - `sum(taskStatusCounts)` is the complete population total;
 * - `taskStatusCounts.COMPLETED` is the completed count;
 * - `taskStatusCounts.IN_PROGRESS` is the in-progress count.
 *
 * Overdue is deliberately NOT read from that map. Overdue is not a task status:
 * the backend derives it with `isTaskOverdue` (`dueAt < now` and status not
 * COMPLETED/CANCELLED), so an overdue task is still counted under its own status.
 * It therefore comes from the role's own `overdueTasks` field, and the four
 * executive cards are NOT an additive partition. Presenting them as one would be
 * a fabrication, so the UI never claims they sum to the total.
 *
 * ## What is refused
 *
 * - **A page-1 task sample.** `useTasks(viewer, 1, 100)` is a 100-row sample of an
 *   unknown population; its counts are not a total (the same reason the status
 *   donut dropped it, UI-D05-B).
 * - **`workload.byMember` / `workload.byTeam`.** Those rows are paginated or
 *   team-filtered, so summing them can undercount.
 * - **A 30-day completion count.** `dashboard/trends` reports completions inside a
 *   rolling window; it is not the current completed population.
 * - **A fabricated zero.** If `statusCounts` is absent or incomplete, the three
 *   status-derived metrics render the shared `—` placeholder, never `0`. Overdue
 *   keeps its own value because it does not depend on the status map.
 */

export type ExecutiveTaskKpiKey = "total" | "completed" | "inProgress" | "overdue";

/** The viewer scope a row describes; drives the accessible qualifier and the total label. */
export type ExecutiveTaskScope = "organization" | "team" | "self";

/**
 * Lifecycle of the optional previous-period comparison (UI-DASH-S4).
 *
 * `loading` is deliberately separate from `unavailable`: while the request is
 * in flight the card shows nothing, so the four current values are never
 * contradicted by a placeholder that could be mistaken for a measurement.
 */
export type ExecutiveKpiComparisonState = "loading" | "ready" | "unavailable";

/**
 * Period-over-period context for one executive card (UI-FIDELITY-P2-C).
 *
 * `previous` is the reconstructed count at the baseline; `deltaPercent` is only
 * produced when both the current count and a positive previous denominator
 * exist. A measured baseline of exactly zero is reported as `previous: 0` with
 * `baselineAvailable: false`, because a percentage against zero is undefined -
 * the card renders the true `0` instead of an invented delta.
 */
export interface ExecutiveTaskKpiComparison {
  windowDays: number;
  previous: number | null;
  deltaPercent: number | null;
  baselineAvailable: boolean;
}

export interface ExecutiveTaskKpi {
  key: ExecutiveTaskKpiKey;
  title: string;
  /** Display string: a grouped count, or the shared `—` placeholder. */
  value: string;
  /** The measured count, or `null` when the metric is not authoritative. */
  count: number | null;
  /** `true` when `value` is the shared unavailable placeholder. */
  unavailable: boolean;
  /** Human-readable scope qualifier, announced to assistive tech only. */
  scopeNote: string;
  /** Previous-period context, or `null` while it is unavailable. */
  comparison: ExecutiveTaskKpiComparison | null;
  /** Whether the comparison is loading, measured or failed (UI-DASH-S4). */
  comparisonState: ExecutiveKpiComparisonState;
}

export interface BuildExecutiveTaskKpisInput {
  /**
   * The complete, role-scoped status population from `extractTaskStatusCounts`,
   * or `null` when no authoritative distribution exists for this viewer.
   */
  statusCounts: Record<TaskStatus, number> | null;
  /**
   * The role's own overdue count. Overdue is an operational condition, not a
   * status, so it is passed in rather than derived from `statusCounts`.
   */
  overdueTasks: number | null | undefined;
  scope: ExecutiveTaskScope;
  /**
   * Reconstructed previous-period counts and the window they describe. Omit
   * while the request is in flight or after it fails: the card then renders no
   * delta, which is the honest state.
   */
  comparison?: {
    windowDays: number;
    previous: {
      totalTasks: number;
      completedTasks: number;
      inProgressTasks: number;
      overdueTasks: number;
    };
  } | null;
  /**
   * State of the comparison request (UI-DASH-S4). Defaults to `loading` when no
   * `comparison` is supplied, so a caller that predates this field keeps the
   * original "no chip yet" behaviour instead of claiming history is missing.
   */
  comparisonState?: ExecutiveKpiComparisonState;
}

/**
 * The nine statuses a complete `StatusCounts` map must contain. Kept local so the
 * completeness test cannot drift from the map the backend emits.
 */
const STATUS_KEYS: readonly TaskStatus[] = [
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

const isCount = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0;

/**
 * A status map is authoritative only when it describes the whole population: all
 * nine statuses present, each a finite non-negative count. An all-zero map is a
 * legitimate measurement of an empty scope and is kept; `{}` (what the normalizer
 * substitutes when the field is absent) is not a measurement.
 */
const toAuthoritativeStatusCounts = (
  value: Record<TaskStatus, number> | null,
): Record<TaskStatus, number> | null => {
  if (!value || typeof value !== "object") return null;
  for (const status of STATUS_KEYS) {
    if (!isCount(value[status])) return null;
  }
  return value;
};

const sumStatuses = (counts: Record<TaskStatus, number>): number =>
  STATUS_KEYS.reduce((sum, status) => sum + counts[status], 0);

const scopeNoteFor = (scope: ExecutiveTaskScope): string => {
  if (scope === "self") return DASHBOARD_STRINGS.executive.scopeSelf;
  if (scope === "team") return DASHBOARD_STRINGS.executive.scopeTeam;
  return DASHBOARD_STRINGS.executive.scopeOrganization;
};

const toKpi = (
  key: ExecutiveTaskKpiKey,
  title: string,
  count: number | null,
  scopeNote: string,
  comparison: BuildExecutiveTaskKpisInput["comparison"],
  previous: number | undefined,
  comparisonState: ExecutiveKpiComparisonState,
): ExecutiveTaskKpi => {
  const available = isCount(count);
  let comparisonContext: ExecutiveTaskKpiComparison | null = null;

  if (comparison && isCount(previous)) {
    // A percentage needs a positive denominator. A previous zero has no
    // established percentage baseline, so it stays an absence of delta - but
    // the measured `0` itself is preserved and shown by the card.
    const baselineAvailable = previous > 0;
    comparisonContext = {
      windowDays: comparison.windowDays,
      previous,
      deltaPercent: baselineAvailable && available ? ((count - previous) / previous) * 100 : null,
      baselineAvailable,
    };
  }

  return {
    key,
    title,
    count: available ? count : null,
    value: available ? formatDashboardNumber(count) : DASHBOARD_UNAVAILABLE,
    unavailable: !available,
    scopeNote,
    comparison: comparisonContext,
    // A `ready` response with no usable baseline is a contract anomaly, not a
    // measured zero, so it is reported as unavailable. Only an explicit
    // in-flight request keeps the card quiet.
    comparisonState: comparisonContext
      ? "ready"
      : comparisonState === "loading"
        ? "loading"
        : "unavailable",
  };
};

/**
 * Builds the four executive task-health KPIs in display order.
 *
 * A genuine zero survives as `0`; an absent or non-authoritative count renders the
 * shared `—` placeholder (never a fabricated zero). The optional comparison is
 * attached per metric: a positive previous baseline yields a percentage, a
 * measured zero baseline is preserved as `0`, and a missing/failed response is
 * reported through `comparisonState`.
 */
export const buildExecutiveTaskKpis = ({
  statusCounts,
  overdueTasks,
  scope,
  comparison = null,
  comparisonState = "loading",
}: BuildExecutiveTaskKpisInput): ExecutiveTaskKpi[] => {
  const authoritative = toAuthoritativeStatusCounts(statusCounts);
  const scopeNote = scopeNoteFor(scope);

  const totalTitle =
    scope === "self"
      ? DASHBOARD_STRINGS.executive.myTotalTasks
      : DASHBOARD_STRINGS.executive.totalTasks;

  const total = authoritative ? sumStatuses(authoritative) : null;
  const completed = authoritative ? authoritative.COMPLETED : null;
  const inProgress = authoritative ? authoritative.IN_PROGRESS : null;

  return [
    toKpi(
      "total",
      totalTitle,
      total,
      scopeNote,
      comparison,
      comparison?.previous?.totalTasks,
      comparisonState,
    ),
    toKpi(
      "completed",
      DASHBOARD_STRINGS.executive.completed,
      completed,
      scopeNote,
      comparison,
      comparison?.previous?.completedTasks,
      comparisonState,
    ),
    toKpi(
      "inProgress",
      DASHBOARD_STRINGS.executive.inProgress,
      inProgress,
      scopeNote,
      comparison,
      comparison?.previous?.inProgressTasks,
      comparisonState,
    ),
    toKpi(
      "overdue",
      DASHBOARD_STRINGS.executive.overdue,
      overdueTasks ?? null,
      scopeNote,
      comparison,
      comparison?.previous?.overdueTasks,
      comparisonState,
    ),
  ];
};
