import { describe, expect, it } from "vitest";
import { OperixApiError } from "@/lib/api";
import {
  getDistributionErrorMessage,
  getTaskClaimErrorMessage,
  getTaskCompleteErrorMessage,
  getTaskErrorView,
  getTaskReleaseErrorMessage,
} from "@/features/tasks/components/task-errors";

describe("getTaskErrorView", () => {
  it("maps DISTRIBUTION_NOT_FOUND to user-friendly message", () => {
    const error = new OperixApiError("Not found", {
      status: 404,
      code: "DISTRIBUTION_NOT_FOUND",
      details: null,
    });
    const view = getTaskErrorView(error);
    expect(view.code).toBe("DISTRIBUTION_NOT_FOUND");
    expect(view.message).toBe("No distribution found for this task.");
  });

  it("maps DISTRIBUTION_ALREADY_SENT to user-friendly message", () => {
    const error = new OperixApiError("Conflict", {
      status: 409,
      code: "DISTRIBUTION_ALREADY_SENT",
      details: null,
    });
    const view = getTaskErrorView(error);
    expect(view.code).toBe("DISTRIBUTION_ALREADY_SENT");
    expect(view.message).toBe("Distribution has already been sent and cannot be modified.");
  });

  it("maps DISTRIBUTION_ALREADY_CANCELLED to user-friendly message", () => {
    const error = new OperixApiError("Conflict", {
      status: 409,
      code: "DISTRIBUTION_ALREADY_CANCELLED",
      details: null,
    });
    const view = getTaskErrorView(error);
    expect(view.code).toBe("DISTRIBUTION_ALREADY_CANCELLED");
    expect(view.message).toBe("Distribution was already cancelled.");
  });

  it("maps GLOBAL_TASK_FORBIDDEN to user-friendly message", () => {
    const error = new OperixApiError("Forbidden", {
      status: 403,
      code: "GLOBAL_TASK_FORBIDDEN",
      details: null,
    });
    const view = getTaskErrorView(error);
    expect(view.code).toBe("GLOBAL_TASK_FORBIDDEN");
    expect(view.message).toBe("Only a Super Admin may create a global task.");
  });

  it("falls back to generic message for non-Error values", () => {
    const view = getTaskErrorView("something unexpected");
    expect(view.code).toBe("UNKNOWN_ERROR");
    expect(view.message).toBe("Something went wrong while loading Task data.");
  });
});

describe("getTaskErrorView eligibility details", () => {
  const details = (overrides: Record<string, unknown> = {}) => ({
    scope: "GLOBAL",
    reason: "NO_ACTIVE_RECIPIENTS",
    teamId: null,
    counts: { admins: 0, members: 0, eligible: 0, blocked: 0 },
    blocked: [],
    blockedTruncated: false,
    ...overrides,
  });

  const bulkError = (payload: unknown) =>
    new OperixApiError("Conflict", {
      status: 409,
      code: "TASK_NOT_ASSIGNABLE",
      details: payload,
    });

  it("explains the no-recipient case with next steps", () => {
    const view = getTaskErrorView(bulkError(details()));

    expect(view.code).toBe("TASK_NOT_ASSIGNABLE");
    expect(view.message).toContain("no active Admins or Members");
    expect(view.details?.reason).toBe("NO_ACTIVE_RECIPIENTS");
  });

  it("names how many Members lack an eligible reviewer", () => {
    const view = getTaskErrorView(
      bulkError(
        details({
          reason: "MEMBER_WITHOUT_ACTIVE_REVIEWER",
          counts: { admins: 1, members: 3, eligible: 1, blocked: 2 },
          blocked: [
            { id: "member-1", reason: "NO_TEAM_MEMBERSHIP", teamId: null },
            { id: "member-2", reason: "TEAM_ADMIN_INACTIVE", teamId: "team-1" },
          ],
        }),
      ),
    );

    expect(view.message).toContain("2 active Members");
    expect(view.message).toContain("active Team Admin");
    expect(view.details?.blocked).toHaveLength(2);
  });

  it("explains an inactive Team Admin", () => {
    const view = getTaskErrorView(
      bulkError(
        details({
          scope: "TEAM",
          reason: "TEAM_WITHOUT_ACTIVE_ADMIN",
          teamId: "team-1",
        }),
      ),
    );

    expect(view.message).toContain("active Admin");
    expect(view.details?.teamId).toBe("team-1");
  });

  it("falls back to the generic message when details are missing", () => {
    const view = getTaskErrorView(bulkError(null));

    expect(view.message).toBe("This Task cannot be assigned.");
    expect(view.details).toBeNull();
  });

  it("falls back to the generic message when details are malformed", () => {
    const view = getTaskErrorView(
      bulkError({ reason: "NO_ACTIVE_RECIPIENTS", counts: { admins: "many" } }),
    );

    expect(view.message).toBe("This Task cannot be assigned.");
    expect(view.details).toBeNull();
  });

  it("ignores details attached to a different error code", () => {
    const error = new OperixApiError("Forbidden", {
      status: 403,
      code: "FORBIDDEN",
      details: details(),
    });

    expect(getTaskErrorView(error)).toMatchObject({
      message: "You do not have permission to perform this action.",
      details: null,
    });
  });
});

describe("getTaskErrorView rate limiting", () => {
  it("includes the retry delay when the backend supplies it", () => {
    const error = new OperixApiError("Too many requests.", {
      status: 429,
      code: "RATE_LIMITED",
      details: { retryAfter: 12 },
    });

    expect(getTaskErrorView(error).message).toBe("Too many requests. Try again in 12 seconds.");
  });

  it("falls back to a generic wait message without retry details", () => {
    const error = new OperixApiError("Too many requests.", {
      status: 429,
      code: "RATE_LIMITED",
      details: null,
    });

    expect(getTaskErrorView(error).message).toBe("Too many requests. Wait a moment and try again.");
  });
});

describe("getDistributionErrorMessage", () => {
  it("returns a tailored message for DISTRIBUTION_ALREADY_SENT", () => {
    const error = new OperixApiError("Conflict", {
      status: 409,
      code: "DISTRIBUTION_ALREADY_SENT",
      details: null,
    });
    expect(getDistributionErrorMessage(error)).toBe(
      "This distribution has already been sent and can no longer be modified.",
    );
  });

  it("returns a tailored message for DISTRIBUTION_ALREADY_CANCELLED", () => {
    const error = new OperixApiError("Conflict", {
      status: 409,
      code: "DISTRIBUTION_ALREADY_CANCELLED",
      details: null,
    });
    expect(getDistributionErrorMessage(error)).toBe("This distribution was already cancelled.");
  });

  it("falls back to the standard mapped message for other codes", () => {
    const error = new OperixApiError("Not found", {
      status: 404,
      code: "DISTRIBUTION_NOT_FOUND",
      details: null,
    });
    expect(getDistributionErrorMessage(error)).toBe("No distribution found for this task.");
  });

  it("reports a migration-aware message for backend 500 errors", () => {
    const error = new OperixApiError("Something broke", {
      status: 500,
      code: "INTERNAL_ERROR",
      details: null,
    });
    expect(getDistributionErrorMessage(error)).toBe(
      "Unable to load tasks from server (Backend 500 Internal Server Error). Please run production database migrations or check backend server logs.",
    );
  });
});

describe("getTaskReleaseErrorMessage", () => {
  it("uses privacy-safe copy for every release failure", () => {
    const releaseConflict = new OperixApiError("Conflict", {
      status: 409,
      code: "TASK_RELEASE_CONFLICT",
      details: null,
    });
    expect(getTaskReleaseErrorMessage(releaseConflict)).toBe(
      "This Task changed while it was being released. Refresh and try again.",
    );

    const notAllowed = new OperixApiError("Conflict", {
      status: 409,
      code: "TASK_RELEASE_NOT_ALLOWED",
      details: { reason: "SELF_CLAIM_NOT_ENABLED" },
    });
    expect(getTaskReleaseErrorMessage(notAllowed)).toBe("This Task can no longer be released.");

    const noLongerResponsible = new OperixApiError("Forbidden", {
      status: 403,
      code: "TASK_NOT_RESPONSIBLE",
      details: null,
    });
    expect(getTaskReleaseErrorMessage(noLongerResponsible)).toBe(
      "You are no longer the responsible user for this Task.",
    );

    const masked = new OperixApiError("Not found", {
      status: 404,
      code: "TASK_NOT_FOUND",
      details: null,
    });
    expect(getTaskReleaseErrorMessage(masked)).toBe("Task unavailable.");
  });
});

describe("getTaskClaimErrorMessage", () => {
  it("returns tailored message for TASK_CLAIM_CONFLICT", () => {
    const error = new OperixApiError("Conflict", {
      status: 409,
      code: "TASK_CLAIM_CONFLICT",
      details: null,
    });
    expect(getTaskClaimErrorMessage(error)).toBe(
      "This task has already been claimed or assigned by someone else.",
    );
  });
});

describe("getTaskCompleteErrorMessage", () => {
  it("returns tailored message for TASK_ALREADY_COMPLETED", () => {
    const error = new OperixApiError("Conflict", {
      status: 409,
      code: "TASK_ALREADY_COMPLETED",
      details: null,
    });
    expect(getTaskCompleteErrorMessage(error)).toBe("This task has already been completed.");
  });
});
