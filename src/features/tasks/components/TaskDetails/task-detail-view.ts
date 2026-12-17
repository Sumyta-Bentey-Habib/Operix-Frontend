import type { OperixViewer } from "@/types/auth";
import { formatDisplayDate } from "@/utils/date";
import { TASK_DETAILS_STRINGS } from "@/utils/task-strings";
import type { Task, TaskPriority, TaskScope, TaskStatus } from "../../types/task.types";
import type { TaskDetailGlyphKind } from "./task-detail-glyphs";

export type TaskDetailTone = "neutral" | "info" | "caution" | "positive" | "critical" | "brand";

export type TaskDetailTabKey = "submissions" | "attachments" | "history";

export interface TaskWorkflowStep {
  id: string;
  label: string;
  subtitle: string;
  state: "completed" | "current" | "upcoming" | "warning";
}

const SUBMISSION_PRIMARY_STATUSES: TaskStatus[] = [
  "REVISION_REQUIRED",
  "SUBMITTED",
  "UNDER_REVIEW",
  "RESUBMITTED",
];

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  PENDING: "Pending",
  ASSIGNED: "Assigned",
  IN_PROGRESS: "In Progress",
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under Review",
  COMPLETED: "Completed",
  REVISION_REQUIRED: "Revision Required",
  RESUBMITTED: "Resubmitted",
  CANCELLED: "Cancelled",
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

const STATUS_TONES: Record<TaskStatus, TaskDetailTone> = {
  PENDING: "neutral",
  ASSIGNED: "info",
  IN_PROGRESS: "info",
  SUBMITTED: "caution",
  UNDER_REVIEW: "caution",
  COMPLETED: "positive",
  REVISION_REQUIRED: "caution",
  RESUBMITTED: "caution",
  CANCELLED: "critical",
};

const PRIORITY_TONES: Record<TaskPriority, TaskDetailTone> = {
  LOW: "neutral",
  MEDIUM: "info",
  HIGH: "caution",
  URGENT: "critical",
};

export const getTaskStatusTone = (status: TaskStatus): TaskDetailTone => STATUS_TONES[status];

export const getTaskPriorityTone = (priority: TaskPriority): TaskDetailTone =>
  PRIORITY_TONES[priority];

export const getTaskStatusGlyph = (status: TaskStatus): TaskDetailGlyphKind => {
  switch (status) {
    case "ASSIGNED":
    case "COMPLETED":
      return "check-circle";
    case "IN_PROGRESS":
    case "UNDER_REVIEW":
    case "SUBMITTED":
    case "RESUBMITTED":
      return "clock";
    case "REVISION_REQUIRED":
      return "alert";
    case "CANCELLED":
      return "alert";
    default:
      return "clock";
  }
};

export const getTaskPriorityGlyph = (priority: TaskPriority): TaskDetailGlyphKind =>
  priority === "LOW" ? "flag" : "flame";

export const getTaskScopeLabel = (scope: TaskScope | undefined): string => {
  if (scope === "GLOBAL") return TASK_DETAILS_STRINGS.metadata.scopeGlobal;
  if (scope === "INDIVIDUAL") return TASK_DETAILS_STRINGS.metadata.scopeIndividual;
  return TASK_DETAILS_STRINGS.metadata.scopeTeam;
};

export const getTaskCompletionModeLabel = (mode: Task["completionMode"]): string =>
  mode === "DIRECT"
    ? TASK_DETAILS_STRINGS.metadata.completionModeDirect
    : TASK_DETAILS_STRINGS.metadata.completionModeReview;

export const getSelfClaimPolicyLabel = (task: Task): string => {
  if (task.scope === "GLOBAL") {
    if (task.recurrence) return TASK_DETAILS_STRINGS.metadata.selfClaimGlobalRecurring;
    if (task.responsible) return TASK_DETAILS_STRINGS.metadata.selfClaimGlobalAssigned;
    return TASK_DETAILS_STRINGS.metadata.selfClaimGlobalOpen;
  }

  return task.allowSelfClaim
    ? TASK_DETAILS_STRINGS.metadata.selfClaimTeamEnabled
    : TASK_DETAILS_STRINGS.metadata.selfClaimTeamDisabled;
};

export const getDefaultTaskDetailsTab = (
  viewer: OperixViewer | null,
  task: Task,
): TaskDetailTabKey => {
  if (SUBMISSION_PRIMARY_STATUSES.includes(task.status)) {
    return "submissions";
  }

  const isResponsibleMember =
    viewer?.role === "MEMBER" &&
    Boolean(task.responsible?.id && task.responsible.id === viewer.userId);

  if (isResponsibleMember && (task.status === "ASSIGNED" || task.status === "IN_PROGRESS")) {
    return "attachments";
  }

  if (
    task.completionMode === "DIRECT" &&
    (task.status === "ASSIGNED" || task.status === "IN_PROGRESS")
  ) {
    return "attachments";
  }

  return "submissions";
};

export const getTaskWorkflowSteps = (status: TaskStatus): TaskWorkflowStep[] => {
  const isCancelled = status === "CANCELLED";
  const isRevision = status === "REVISION_REQUIRED";

  let currentStageIndex = 0;
  if (status === "PENDING") {
    currentStageIndex = 0;
  } else if (status === "ASSIGNED") {
    currentStageIndex = 1;
  } else if (status === "IN_PROGRESS") {
    currentStageIndex = 2;
  } else if (
    status === "SUBMITTED" ||
    status === "UNDER_REVIEW" ||
    status === "REVISION_REQUIRED" ||
    status === "RESUBMITTED"
  ) {
    currentStageIndex = 3;
  } else if (status === "COMPLETED") {
    currentStageIndex = 4;
  } else if (isCancelled) {
    currentStageIndex = -1;
  }

  const rawSteps = [
    {
      id: "pending",
      label: TASK_DETAILS_STRINGS.stepper.stages.pending,
      subtitle: TASK_DETAILS_STRINGS.stepper.subtitles.pending,
    },
    {
      id: "assigned",
      label: TASK_DETAILS_STRINGS.stepper.stages.assigned,
      subtitle: TASK_DETAILS_STRINGS.stepper.subtitles.assigned,
    },
    {
      id: "in_progress",
      label: TASK_DETAILS_STRINGS.stepper.stages.inProgress,
      subtitle: TASK_DETAILS_STRINGS.stepper.subtitles.inProgress,
    },
    {
      id: "review",
      label: TASK_DETAILS_STRINGS.stepper.stages.underReview,
      subtitle: isRevision
        ? TASK_DETAILS_STRINGS.stepper.subtitles.revisionRequired
        : TASK_DETAILS_STRINGS.stepper.subtitles.underReview,
    },
    {
      id: "completed",
      label: TASK_DETAILS_STRINGS.stepper.stages.completed,
      subtitle: TASK_DETAILS_STRINGS.stepper.subtitles.completed,
    },
  ];

  return rawSteps.map((step, index) => {
    let state: TaskWorkflowStep["state"] = "upcoming";
    if (isCancelled) {
      state = "upcoming";
    } else if (status === "COMPLETED") {
      state = "completed";
    } else if (index < currentStageIndex) {
      state = "completed";
    } else if (index === currentStageIndex) {
      state = isRevision ? "warning" : "current";
    }
    return { ...step, state };
  });
};

export const formatOptionalTaskDate = (value: string | null): string =>
  value ? formatDisplayDate(value) : TASK_DETAILS_STRINGS.metadata.notApplicable;
