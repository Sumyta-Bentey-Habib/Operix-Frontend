import { formatDisplayDate } from "@/utils/date";
import type { Task, TaskPriority, TaskStatus } from "../../types/task.types";

const STATUS_LABELS: Record<TaskStatus, string> = {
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

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  LOW: "Low",
  MEDIUM: "Medium",
  HIGH: "High",
  URGENT: "Urgent",
};

/**
 * Resolves the Team that bounds assignment eligibility. The Task payload
 * exposes `team: { id, name }`; local shapes may still carry `teamId`.
 */
export const getAssignmentTeamId = (task: Task): string | null =>
  task.teamId === undefined ? (task.team?.id ?? null) : task.teamId;

export const getAssignmentScopeLabel = (task: Task): string => {
  if (task.scope === "GLOBAL") return "Global";
  if (task.scope === "INDIVIDUAL") return "Individual";
  return task.team?.name ? `Team · ${task.team.name}` : "Team";
};

export interface TaskAssignmentIdentityItem {
  label: string;
  value: string;
}

/**
 * Supported Task identity facts shown beside the reference/title summary.
 * Nothing is inferred: a missing due date or assignee is labelled as such.
 */
export const getTaskAssignmentIdentityItems = (task: Task): TaskAssignmentIdentityItem[] => [
  { label: "Status", value: STATUS_LABELS[task.status] ?? task.status },
  { label: "Priority", value: PRIORITY_LABELS[task.priority] ?? task.priority },
  { label: "Due", value: task.dueAt ? formatDisplayDate(task.dueAt) : "Not set" },
  { label: "Scope", value: getAssignmentScopeLabel(task) },
  { label: "Current assignee", value: task.responsible?.name ?? "Unassigned" },
];
