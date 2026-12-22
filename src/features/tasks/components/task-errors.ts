import { OperixApiError } from "@/lib/api";
import type {
  BulkEligibilityDetails,
  BulkEligibilityReason,
  BulkRecipientBlocker,
  BulkRecipientBlockReason,
} from "../types/task.types";
import { getBulkRecipientGuidance } from "../utils/bulk-recipient-guidance";

export interface TaskErrorView {
  message: string;
  code: string;
  /** Validated structured eligibility details, when the backend supplied them. */
  details: BulkEligibilityDetails | null;
}

const TASK_ERROR_MESSAGES: Record<string, string> = {
  TASK_NOT_FOUND: "Task unavailable.",
  TASK_NOT_ASSIGNABLE: "This Task cannot be assigned.",
  TASK_ALREADY_ASSIGNED:
    "This Task already has an active assignment. Refresh the Task and try again.",
  INVALID_TASK_TRANSITION: "Task state changed. Refresh and try again.",
  TASK_INVALID_STATUS_TRANSITION: "Task state changed. Refresh and try again.",
  MEMBER_NOT_ELIGIBLE_FOR_TASK:
    "The selected Member is not eligible for this Task. Choose an active Member assigned to the Task's Team.",
  MEMBER_NOT_TASK_ASSIGNEE: "You are not the active assignee for this Task.",
  FORBIDDEN: "You do not have permission to perform this action.",
  DISTRIBUTION_NOT_FOUND: "No distribution found for this task.",
  DISTRIBUTION_ALREADY_SENT: "Distribution has already been sent and cannot be modified.",
  DISTRIBUTION_ALREADY_CANCELLED: "Distribution was already cancelled.",
  GLOBAL_TASK_FORBIDDEN: "Only a Super Admin may create a global task.",
  TASK_SELF_CLAIM_DISABLED: "Self-claiming is disabled for this task.",
  TASK_CLAIM_CONFLICT: "This task has already been claimed or assigned to another member.",
  TASK_RELEASE_NOT_ALLOWED: "This Task can no longer be released.",
  TASK_RELEASE_CONFLICT: "This Task changed while it was being released. Refresh and try again.",
  TASK_NOT_RESPONSIBLE: "You are no longer the responsible user for this Task.",
  TASK_SELF_CLAIM_NOT_ALLOWED_FOR_RECURRING_TASK:
    "Self-claim is not permitted for recurring tasks.",
  TASK_RECURRENCE_NOT_FOUND: "Task recurrence schedule not found.",
  INVALID_TASK_RECURRENCE: "Invalid task recurrence configuration.",
  TASK_ALREADY_COMPLETED: "This task has already been completed.",
  TASK_DIRECT_COMPLETION_NOT_ALLOWED: "Direct completion is not permitted for this task.",
  TASK_DIRECT_COMPLETION_REQUIRED: "This task requires direct completion.",
  TASK_DEFINITION_NOT_EDITABLE:
    "This Task definition is locked because work has started or its Global distribution was sent.",
  TASK_NOT_CANCELLABLE: "Only unstarted Tasks with no submission history can be cancelled.",
  BULK_SELECTED_RECIPIENTS_INVALID:
    "One or more selected recipients are not eligible for the selected scope. Review the selection and try again.",
  RATE_LIMITED: "Too many requests. Wait a moment and try again.",
  AI_DISABLED:
    "AI drafting is turned off for this workspace. You can still create the Task manually.",
  AI_PROVIDER_UNAVAILABLE:
    "The AI service is unavailable right now. You can still create the Task manually.",
  AI_TIMEOUT: "The AI request timed out. Try again or create the Task manually.",
  AI_GENERATION_FAILED:
    "The AI could not produce a usable draft. Try rephrasing your prompt or create the Task manually.",
  AI_RESPONSE_INVALID:
    "The AI returned an unusable draft. Try rephrasing your prompt or create the Task manually.",
  AI_RATE_LIMITED:
    "You have reached the AI draft limit. Wait a minute and try again, or create the Task manually.",
};

const BULK_REASONS: ReadonlySet<string> = new Set<BulkEligibilityReason>([
  "NO_ACTIVE_RECIPIENTS",
  "MEMBER_WITHOUT_ACTIVE_REVIEWER",
  "INDEPENDENT_REVIEWER_UNAVAILABLE",
  "TEAM_WITHOUT_ACTIVE_ADMIN",
  "TEAM_UNAVAILABLE",
]);

const BLOCK_REASONS: ReadonlySet<string> = new Set<BulkRecipientBlockReason>([
  "NO_TEAM_MEMBERSHIP",
  "TEAM_ADMIN_NOT_ADMIN",
  "TEAM_ADMIN_INACTIVE",
  "NO_INDEPENDENT_REVIEWER",
]);

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isNonNegativeInteger = (value: unknown): value is number =>
  typeof value === "number" && Number.isInteger(value) && value >= 0;

const parseBlocker = (value: unknown): BulkRecipientBlocker | null => {
  if (!isRecord(value)) return null;
  const { id, reason, teamId } = value;
  if (typeof id !== "string" || id.length === 0) return null;
  if (typeof reason !== "string" || !BLOCK_REASONS.has(reason)) return null;
  if (teamId !== null && typeof teamId !== "string") return null;

  return {
    id,
    reason: reason as BulkRecipientBlockReason,
    teamId: teamId ?? null,
  };
};

/**
 * Strictly validates backend eligibility details. Anything malformed is
 * discarded so a bad payload can never produce misleading guidance.
 */
export const parseBulkEligibilityDetails = (value: unknown): BulkEligibilityDetails | null => {
  if (!isRecord(value)) return null;
  if (value.scope !== "TEAM" && value.scope !== "GLOBAL") return null;
  if (typeof value.reason !== "string" || !BULK_REASONS.has(value.reason)) {
    return null;
  }
  if (value.teamId !== null && typeof value.teamId !== "string") return null;
  if (typeof value.blockedTruncated !== "boolean") return null;
  if (!isRecord(value.counts)) return null;

  const { admins, members, eligible, blocked } = value.counts;
  const teamlessMembers = value.counts.teamlessMembers ?? 0;
  if (
    !isNonNegativeInteger(admins) ||
    !isNonNegativeInteger(members) ||
    !isNonNegativeInteger(teamlessMembers) ||
    !isNonNegativeInteger(eligible) ||
    !isNonNegativeInteger(blocked)
  ) {
    return null;
  }

  if (!Array.isArray(value.blocked)) return null;
  const blockers: BulkRecipientBlocker[] = [];
  for (const entry of value.blocked) {
    const blocker = parseBlocker(entry);
    if (!blocker) return null;
    blockers.push(blocker);
  }

  return {
    scope: value.scope,
    reason: value.reason as BulkEligibilityReason,
    teamId: value.teamId ?? null,
    counts: { admins, members, teamlessMembers, eligible, blocked },
    blocked: blockers,
    blockedTruncated: value.blockedTruncated,
  };
};

const parseRetryAfterSeconds = (value: unknown): number | null => {
  if (!isRecord(value)) return null;
  const retryAfter = value.retryAfter;
  if (typeof retryAfter !== "number" || !Number.isFinite(retryAfter) || retryAfter <= 0) {
    return null;
  }
  return Math.max(1, Math.ceil(retryAfter));
};

const rateLimitedMessage = (details: unknown): string => {
  const seconds = parseRetryAfterSeconds(details);
  if (seconds === null) return TASK_ERROR_MESSAGES.RATE_LIMITED;
  return `Too many requests. Try again in ${seconds} ${seconds === 1 ? "second" : "seconds"}.`;
};

export const getTaskAiDraftErrorMessage = (error: unknown): string =>
  getTaskErrorView(error).message;

export const getTaskErrorView = (error: unknown): TaskErrorView => {
  if (error instanceof OperixApiError) {
    if (error.status === 500) {
      return {
        code: error.code || "INTERNAL_SERVER_ERROR",
        message:
          "Unable to load tasks from server (Backend 500 Internal Server Error). Please run production database migrations or check backend server logs.",
        details: null,
      };
    }

    const details =
      error.code === "TASK_NOT_ASSIGNABLE" ? parseBulkEligibilityDetails(error.details) : null;
    const message = details
      ? getBulkRecipientGuidance({
          reason: details.reason,
          counts: details.counts,
        }).message
      : error.code === "RATE_LIMITED"
        ? rateLimitedMessage(error.details)
        : (TASK_ERROR_MESSAGES[error.code] ?? error.message);

    return {
      code: error.code,
      message,
      details,
    };
  }

  if (error instanceof Error) {
    return {
      code: "UNKNOWN_ERROR",
      message: error.message,
      details: null,
    };
  }

  return {
    code: "UNKNOWN_ERROR",
    message: "Something went wrong while loading Task data.",
    details: null,
  };
};

export const getTaskAssignmentErrorMessage = (error: unknown): string => {
  const view = getTaskErrorView(error);

  if (view.code === "INVALID_TASK_TRANSITION" || view.code === "TASK_INVALID_STATUS_TRANSITION") {
    return "This Task can no longer be assigned in its current status.";
  }

  return view.message;
};

export const getTaskClaimErrorMessage = (error: unknown): string => {
  const view = getTaskErrorView(error);

  if (view.code === "TASK_CLAIM_CONFLICT") {
    return "This task has already been claimed or assigned by someone else.";
  }

  if (view.code === "INVALID_TASK_TRANSITION" || view.code === "TASK_INVALID_STATUS_TRANSITION") {
    return "This task is no longer available to claim.";
  }

  return view.message;
};

export const getTaskReleaseErrorMessage = (error: unknown): string => {
  const view = getTaskErrorView(error);

  if (view.code === "TASK_RELEASE_CONFLICT") {
    return "This Task changed while it was being released. Refresh and try again.";
  }

  if (view.code === "INVALID_TASK_TRANSITION" || view.code === "TASK_INVALID_STATUS_TRANSITION") {
    return "This Task can no longer be released in its current status.";
  }

  if (view.code === "TASK_NOT_RESPONSIBLE") {
    return "You are no longer the responsible user for this Task.";
  }

  return view.message;
};

export const getTaskStartErrorMessage = (error: unknown): string => {
  const view = getTaskErrorView(error);

  if (view.code === "INVALID_TASK_TRANSITION" || view.code === "TASK_INVALID_STATUS_TRANSITION") {
    return "This Task can no longer be started in its current status. Refresh and try again.";
  }

  return view.message;
};

export const getTaskCancelErrorMessage = (error: unknown): string => {
  const view = getTaskErrorView(error);

  if (view.code === "TASK_NOT_CANCELLABLE") {
    return "This Task can no longer be cancelled because execution started or a submission exists. Refresh and try again.";
  }

  return view.message;
};

export const getTaskCompleteErrorMessage = (error: unknown): string => {
  const view = getTaskErrorView(error);

  if (view.code === "TASK_ALREADY_COMPLETED") {
    return "This task has already been completed.";
  }

  if (view.code === "INVALID_TASK_TRANSITION" || view.code === "TASK_INVALID_STATUS_TRANSITION") {
    return "This task cannot be completed in its current status.";
  }

  return view.message;
};

export const getDistributionErrorMessage = (error: unknown): string => {
  const view = getTaskErrorView(error);

  if (view.code === "DISTRIBUTION_ALREADY_SENT") {
    return "This distribution has already been sent and can no longer be modified.";
  }

  if (view.code === "DISTRIBUTION_ALREADY_CANCELLED") {
    return "This distribution was already cancelled.";
  }

  return view.message;
};
