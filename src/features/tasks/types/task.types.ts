import type { OperixViewer } from "@/types/auth";

export type TaskStatus =
  | "PENDING"
  | "ASSIGNED"
  | "IN_PROGRESS"
  | "SUBMITTED"
  | "UNDER_REVIEW"
  | "COMPLETED"
  | "REVISION_REQUIRED"
  | "RESUBMITTED"
  | "CANCELLED";

export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export type TaskSort =
  | "CREATED_AT_DESC"
  | "CREATED_AT_ASC"
  | "DUE_AT_ASC"
  | "DUE_AT_DESC"
  | "PRIORITY_DESC"
  | "PRIORITY_ASC";

export interface TaskUserSummary {
  id: string;
  name: string;
  role: string;
  employeeId?: string | null;
  designation?: string | null;
}

export interface TaskTeamSummary {
  id: string;
  name: string;
}

export type TaskScope = "TEAM" | "GLOBAL" | "INDIVIDUAL";

export type TaskDistributionStatus = "PENDING" | "SENT" | "CANCELLED";

export type TaskRecurrenceFrequency = "WEEKLY" | "MONTHLY";

export interface TaskRecurrenceSummary {
  id: string;
  frequency: TaskRecurrenceFrequency;
  nextOccurrenceAt: string;
  reminderLeadMinutes: number | null;
  distributionLeadMinutes: number | null;
  isActive: boolean;
}

export interface TaskCategory {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
}

export type TaskBatchRecipientMode =
  "EVERYONE" | "TEAM_MEMBERS_ONLY" | "TEAM_ADMINS_ONLY" | "SELECTED_INDIVIDUALS";

export type TaskReminderStatus = "PENDING" | "SENT" | "CANCELLED";

export interface TaskReminderSummary {
  status: TaskReminderStatus;
  scheduledAt: string;
  sentAt: string | null;
}

export interface TaskDistributionSummary {
  status: TaskDistributionStatus;
  scheduledAt: string;
  sentAt: string | null;
  leadMinutes?: number | null;
}

export interface Task {
  id: string;
  referenceCode: string;
  title: string;
  description: string | null;
  remarks: string | null;
  priority: TaskPriority;
  status: TaskStatus;
  scope?: TaskScope;
  dueAt: string | null;
  startedAt: string | null;
  completedAt: string | null;
  cancelledAt: string | null;
  teamId?: string | null;
  team?: TaskTeamSummary | null;
  distribution?: TaskDistributionSummary | null;
  completionMode?: "DIRECT" | "REVIEW_REQUIRED";
  completionNote?: string | null;
  allowSelfClaim?: boolean;
  occurrenceKey?: string | null;
  scheduledStartAt?: string | null;
  recurrence?: TaskRecurrenceSummary | null;
  categoryId: string | null;
  createdById?: string;
  owner?: TaskUserSummary;
  /** Stored reviewer attribution. Not necessarily the current review authority. */
  reviewer?: TaskUserSummary | null;
  batchId?: string | null;
  responsible?: TaskUserSummary | null;
  reminder?: TaskReminderSummary | null;
  reminderLeadMinutes?: number | null;
  reminderScheduledAt?: string | null;
  createdAt: string;
  updatedAt: string;
  isOverdue: boolean;
}

export interface TaskStatusHistoryEntry {
  id?: string;
  taskId: string;
  fromStatus: TaskStatus | null;
  toStatus: TaskStatus;
  changedById?: string;
  changedBy?: {
    id: string;
    name: string;
  };
  notes: string | null;
  changedAt: string;
}

export interface TaskListQuery {
  page?: number;
  limit?: number;
  status?: TaskStatus;
  priority?: TaskPriority;
  scope?: TaskScope;
  teamId?: string;
  /** Backend field for the "Assigned Member" filter (renamed in Stage B1). */
  responsibleUserId?: string;
  /** Read-only discovery narrowing for the Task Board "Available" view. The
   * server resolves the Open Claim pool (Global plus the viewer's current Team). */
  claimable?: boolean;
  overdue?: boolean;
  /** Read-only deadline scope for Upcoming Deadlines, independent of table pagination. */
  upcoming?: boolean;
  q?: string;
  sort?: TaskSort;
}

export const TASK_PAGE_SIZE_OPTIONS = [10, 20, 50] as const;
export const DEFAULT_TASK_PAGE_SIZE = TASK_PAGE_SIZE_OPTIONS[0];

export type TaskStatusFilter = TaskStatus | "ALL";
export type TaskPriorityFilter = TaskPriority | "ALL";
export type TaskScopeFilter = TaskScope | "ALL";
export type TaskOverdueFilter = "ALL" | "OVERDUE" | "NOT_OVERDUE";

/**
 * Global Board views.
 *
 * - `ACCESSIBLE` is the unchanged narrow default (own Teams and own assignments).
 * - `MY` narrows that set to the viewer as the current responsible user.
 * - `AVAILABLE` asks the backend for claimable Global Tasks.
 * - `ALL_GLOBAL` asks for every organization-visible Global Task.
 *
 * SUPER_ADMIN keeps the pre-existing scope selector and never uses this switch.
 */
export type TaskView = "ACCESSIBLE" | "MY" | "AVAILABLE" | "ALL_GLOBAL";

/**
 * Explicit creation intent for a single Task.
 *
 * `DIRECT_ASSIGN` names a responsible user up front; `OPEN_CLAIM` publishes the
 * Task for one winner. Bulk "Assign Everyone" keeps its own endpoint and does
 * not use this field.
 */
export type TaskAssignmentStrategy = "DIRECT_ASSIGN" | "OPEN_CLAIM";

export interface TaskFilterState {
  status: TaskStatusFilter;
  priority: TaskPriorityFilter;
  scope?: TaskScopeFilter;
  teamId: string;
  responsibleUserId: string;
  overdue: TaskOverdueFilter;
  q: string;
  sort: TaskSort;
  /** Absent means "use the role default"; keeps shared defaults inert for other callers. */
  view?: TaskView;
}

export interface CreateTaskDistributionInput {
  notifyAll: true;
  scheduledAt?: string;
  leadMinutes?: number;
}

export interface CreateTaskRecurrenceInput {
  frequency: TaskRecurrenceFrequency;
  /** Explicit null disables future reminders; omitted keeps the default lead. */
  reminderLeadMinutes?: number | null;
}

export type TaskCompletionMode = "DIRECT" | "REVIEW_REQUIRED";

export interface GenerateTaskAiDraftInput {
  prompt: string;
}

/**
 * Advisory output of `POST /tasks/ai/draft`. It never carries identifiers,
 * assignment, scope, or workflow state: the human still creates the task.
 */
export interface TaskAiDraft {
  title: string;
  description: string;
  suggestedPriority: TaskPriority;
  suggestedCompletionMode: TaskCompletionMode;
  suggestedDueAt: string | null;
  reasoning: string;
  meta: {
    model: string;
    attempts: number;
    latencyMs: number;
  };
}

export type TaskAssignmentAiDecision = "RECOMMEND" | "MANUAL_SELECTION";
export type TaskAssignmentAiConfidence = "LOW" | "MEDIUM" | "HIGH";

export interface TaskAssignmentRecommendationMetrics {
  activeTasks: number;
  overdueTasks: number;
  activeUrgentTasks: number;
  activeHighTasks: number;
  completionRate: number | null;
  onTimeRate: number | null;
  averageCompletionMinutes: number | null;
  relevantCategoryCompletedTasks: number | null;
  relevantCategoryOnTimeTasks: number | null;
}

export interface TaskAssignmentRecommendationResponse {
  taskId: string;
  asOf: string;
  decision: TaskAssignmentAiDecision;
  summary: string;
  recommendations: Array<{
    rank: number;
    member: {
      id: string;
      name: string;
      designation: string | null;
      teamName: string | null;
    };
    metrics: TaskAssignmentRecommendationMetrics;
    rationale: string;
    strengths: string[];
    cautions: string[];
  }>;
  confidence: TaskAssignmentAiConfidence;
  limitations: string[];
  meta: {
    provider: string;
    model: string;
    attempts: number;
    latencyMs: number;
    eligibleCandidates: number;
    consideredCandidates: number;
  };
}

export interface CreateTaskInput {
  title: string;
  description?: string;
  remarks?: string;
  priority?: TaskPriority;
  dueAt?: string;
  scope?: TaskScope;
  teamId?: string | null;
  responsibleUserId?: string;
  completionMode?: "DIRECT" | "REVIEW_REQUIRED";
  allowSelfClaim?: boolean;
  assignmentStrategy?: TaskAssignmentStrategy;
  recurrence?: CreateTaskRecurrenceInput;
  distribution?: CreateTaskDistributionInput;
}

export interface UpdateTaskInput {
  title?: string;
  description?: string | null;
  remarks?: string | null;
  priority?: TaskPriority;
  dueAt?: string | null;
  categoryId?: string | null;
}

export interface CreateBulkTaskInput {
  title: string;
  description?: string;
  remarks?: string;
  priority?: TaskPriority;
  dueAt: string;
  scope: "TEAM" | "GLOBAL";
  recipientMode?: TaskBatchRecipientMode;
  recipientUserIds?: string[];
  idempotencyKey?: string;
  teamId?: string;
  recurrence?: {
    frequency: TaskRecurrenceFrequency;
    reminderLeadMinutes?: number | null;
  };
}

export interface CreateBulkTaskResponse {
  batchId: string;
  recipients: {
    total: number;
    admins: number;
    members: number;
  };
  createdTasks: number;
}

/** Why a bulk recipient set cannot receive review Tasks. */
export type BulkEligibilityReason =
  | "NO_ACTIVE_RECIPIENTS"
  | "MEMBER_WITHOUT_ACTIVE_REVIEWER"
  | "INDEPENDENT_REVIEWER_UNAVAILABLE"
  | "TEAM_WITHOUT_ACTIVE_ADMIN"
  | "TEAM_UNAVAILABLE";

/** Why one Member specifically has no eligible reviewer. */
export type BulkRecipientBlockReason =
  "NO_TEAM_MEMBERSHIP" | "TEAM_ADMIN_NOT_ADMIN" | "TEAM_ADMIN_INACTIVE" | "NO_INDEPENDENT_REVIEWER";

export interface BulkRecipientBlocker {
  id: string;
  reason: BulkRecipientBlockReason;
  teamId: string | null;
}

export interface BulkRecipientCounts {
  admins: number;
  members: number;
  teamlessMembers: number;
  eligible: number;
  blocked: number;
}

export interface BulkRecipientEligibility {
  status: "ELIGIBLE" | "BLOCKED";
  reason: BulkEligibilityReason | null;
  counts: BulkRecipientCounts;
  blocked: BulkRecipientBlocker[];
  blockedTruncated: boolean;
}

/** A resolved reviewer, exposed as a public UUID plus aggregate count only. */
export interface BulkReviewerSummary {
  id: string;
  role: "ADMIN" | "SUPER_ADMIN";
  recipientCount: number;
}

/**
 * Structured `details` attached to a `TASK_NOT_ASSIGNABLE` response. The
 * backend sends counts and public UUIDs only.
 */
export interface BulkEligibilityDetails {
  scope: "TEAM" | "GLOBAL";
  reason: BulkEligibilityReason;
  teamId: string | null;
  counts: BulkRecipientCounts;
  blocked: BulkRecipientBlocker[];
  blockedTruncated: boolean;
}

export interface BulkRecipientPreviewPerson {
  id: string;
  name: string;
  role: "ADMIN" | "MEMBER";
  team: { id: string; name: string } | null;
  designation: string | null;
}

/** Read-only answer from `GET /tasks/bulk/recipients`. */
export interface BulkRecipientPreviewResponse {
  scope: "TEAM" | "GLOBAL";
  recipientMode?: TaskBatchRecipientMode;
  team: { id: string; name: string } | null;
  eligibility: BulkRecipientEligibility;
  recipients?: BulkRecipientPreviewPerson[];
  recipientsTruncated?: boolean;
  reviewers: BulkReviewerSummary[];
  reviewersTruncated: boolean;
}

export interface BulkRecipientOption {
  id: string;
  name: string;
  role: "ADMIN" | "MEMBER";
  team: { id: string; name: string } | null;
  designation: string | null;
}

export interface CancelTaskInput {
  note?: string;
}

export interface UpdateTaskRecurrenceInput {
  title?: string;
  responsibleUserId?: string;
  reminderLeadMinutes?: number | null;
  distributionLeadMinutes?: number | null;
  isActive?: boolean;
}

export interface UpdateTaskSelfClaimInput {
  enabled: boolean;
}

export interface CompleteTaskInput {
  completionNote?: string;
}

export interface RescheduleDistributionInput {
  scheduledAt: string;
}

export interface CancelDistributionResponse {
  taskId: string;
  status: "CANCELLED";
}

export interface AssignTaskInput {
  responsibleUserId?: string;
  memberId?: string;
  note?: string;
}

export const DEFAULT_TASK_FILTERS: TaskFilterState = {
  status: "ALL",
  priority: "ALL",
  scope: "ALL",
  teamId: "",
  responsibleUserId: "",
  overdue: "ALL",
  q: "",
  sort: "CREATED_AT_DESC",
};

/** Role default view. SUPER_ADMIN has no view switch and stays on the narrow default. */
export const defaultTaskView = (viewer: OperixViewer | null): TaskView => {
  if (viewer?.role === "MEMBER") return "MY";
  return "ACCESSIBLE";
};

export const resolveTaskView = (
  viewer: OperixViewer | null,
  filters: TaskFilterState,
): TaskView => {
  if (viewer?.role === "SUPER_ADMIN") return "ACCESSIBLE";
  return filters.view ?? defaultTaskView(viewer);
};

/**
 * View switching must never carry a filter the new view cannot honour.
 * `status` survives except into `AVAILABLE`, which is Pending by definition.
 * The scope control belongs to SUPER_ADMIN only, so narrow views reset it.
 *
 * `AVAILABLE` deliberately keeps no scope: the backend resolves the Open Claim
 * pool itself (organization-wide GLOBAL work plus the viewer's current Team when
 * the viewer is a Member), so a client-side `scope=GLOBAL` would hide Team work.
 */
export const filtersForTaskView = (filters: TaskFilterState, view: TaskView): TaskFilterState => ({
  ...filters,
  view,
  teamId: "",
  responsibleUserId: "",
  scope: view === "ALL_GLOBAL" ? "GLOBAL" : "ALL",
  ...(view === "AVAILABLE" ? { status: "ALL" as TaskStatusFilter } : {}),
});

/**
 * Builds the exact backend query for the active view.
 *
 * `AVAILABLE` always pins claimable + PENDING so a stale status filter can never
 * hide or contradict the discovery contract. Scope is intentionally omitted so
 * the server can return the complete pool the viewer is eligible to discover.
 */
export const buildTaskListQuery = (
  viewer: OperixViewer | null,
  filters: TaskFilterState,
  page: number,
  limit: number,
): TaskListQuery => {
  const view = resolveTaskView(viewer, filters);
  const query: TaskListQuery = {
    page,
    limit,
    sort: filters.sort,
  };

  const trimmedSearch = filters.q.trim();
  if (trimmedSearch) query.q = trimmedSearch;
  if (filters.priority !== "ALL") query.priority = filters.priority;
  if (filters.overdue === "OVERDUE") query.overdue = true;
  if (filters.overdue === "NOT_OVERDUE") query.overdue = false;

  if (view === "AVAILABLE") {
    query.claimable = true;
    query.status = "PENDING";
    return query;
  }

  if (view === "ALL_GLOBAL") {
    query.scope = "GLOBAL";
    if ((viewer?.role === "SUPER_ADMIN" || viewer?.role === "ADMIN") && filters.responsibleUserId) {
      query.responsibleUserId = filters.responsibleUserId;
    }
    if (filters.status !== "ALL") query.status = filters.status;
    return query;
  }

  if (filters.status !== "ALL") query.status = filters.status;

  if (viewer?.role === "SUPER_ADMIN") {
    if (filters.scope && filters.scope !== "ALL") {
      query.scope = filters.scope;
    }
    if (filters.teamId && filters.scope !== "GLOBAL") {
      query.teamId = filters.teamId;
    }
    if (filters.responsibleUserId) {
      query.responsibleUserId = filters.responsibleUserId;
    }
    return query;
  }

  // ACCESSIBLE and MY stay inside the existing narrow Task set.
  if (viewer?.role === "ADMIN") {
    const responsibleUserId = view === "MY" ? viewer.userId : filters.responsibleUserId;
    if (responsibleUserId) query.responsibleUserId = responsibleUserId;
  }

  return query;
};
