import { describe, expect, it } from "vitest";
import { buildAssignmentPayload } from "@/features/tasks/utils/task-assignment-strategy";

describe("buildAssignmentPayload", () => {
  it("maps Open Claim to a claimable payload with no assignee", () => {
    expect(
      buildAssignmentPayload({
        strategy: "OPEN_CLAIM",
        responsibleUserId: "member-1",
        recurring: false,
      }),
    ).toEqual({
      ok: true,
      payload: {
        assignmentStrategy: "OPEN_CLAIM",
        allowSelfClaim: true,
      },
    });
  });

  it("maps Direct Assign to a fixed responsible user with claiming disabled", () => {
    expect(
      buildAssignmentPayload({
        strategy: "DIRECT_ASSIGN",
        responsibleUserId: "member-1",
        recurring: false,
      }),
    ).toEqual({
      ok: true,
      payload: {
        assignmentStrategy: "DIRECT_ASSIGN",
        allowSelfClaim: false,
        responsibleUserId: "member-1",
      },
    });
  });

  it("rejects Direct Assign without an assignee", () => {
    expect(
      buildAssignmentPayload({
        strategy: "DIRECT_ASSIGN",
        responsibleUserId: null,
        recurring: false,
      }),
    ).toEqual({ ok: false, issue: "ASSIGNEE_REQUIRED" });

    expect(
      buildAssignmentPayload({
        strategy: "DIRECT_ASSIGN",
        responsibleUserId: "   ",
        recurring: false,
      }),
    ).toEqual({ ok: false, issue: "ASSIGNEE_REQUIRED" });
  });

  it("rejects Open Claim for recurring work", () => {
    expect(
      buildAssignmentPayload({
        strategy: "OPEN_CLAIM",
        responsibleUserId: null,
        recurring: true,
      }),
    ).toEqual({ ok: false, issue: "RECURRENCE_REQUIRES_DIRECT" });
  });

  it("allows Direct Assign for recurring work", () => {
    expect(
      buildAssignmentPayload({
        strategy: "DIRECT_ASSIGN",
        responsibleUserId: "member-1",
        recurring: true,
      }),
    ).toMatchObject({ ok: true, payload: { assignmentStrategy: "DIRECT_ASSIGN" } });
  });
});
