import type { TaskAssignmentStrategy } from "../types/task.types";

/**
 * Why an explicit strategy cannot be turned into a payload.
 *
 * Both cases are caught by the backend as well; the frontend check only avoids
 * a pointless round trip and gives the user a precise message.
 */
export type AssignmentStrategyIssue = "ASSIGNEE_REQUIRED" | "RECURRENCE_REQUIRES_DIRECT";

export interface AssignmentPayload {
  assignmentStrategy: TaskAssignmentStrategy;
  allowSelfClaim: boolean;
  responsibleUserId?: string;
}

export type AssignmentPayloadResult =
  { ok: true; payload: AssignmentPayload } | { ok: false; issue: AssignmentStrategyIssue };

export interface AssignmentPayloadInput {
  strategy: TaskAssignmentStrategy;
  responsibleUserId?: string | null;
  recurring: boolean;
}

/**
 * Single mapping from creation intent to the persisted shape.
 *
 * `status` is derived by the backend from the presence of a responsible user;
 * the frontend only decides which fields travel with the request. Keeping this
 * pure prevents a Direct Assign payload from ever carrying a claim flag, or an
 * Open Claim payload from ever naming an assignee.
 */
export function buildAssignmentPayload(input: AssignmentPayloadInput): AssignmentPayloadResult {
  if (input.strategy === "OPEN_CLAIM") {
    if (input.recurring) {
      return { ok: false, issue: "RECURRENCE_REQUIRES_DIRECT" };
    }

    return {
      ok: true,
      payload: {
        assignmentStrategy: "OPEN_CLAIM",
        allowSelfClaim: true,
      },
    };
  }

  const responsibleUserId = input.responsibleUserId?.trim();
  if (!responsibleUserId) {
    return { ok: false, issue: "ASSIGNEE_REQUIRED" };
  }

  return {
    ok: true,
    payload: {
      assignmentStrategy: "DIRECT_ASSIGN",
      allowSelfClaim: false,
      responsibleUserId,
    },
  };
}
