import { describe, expect, it } from "vitest";
import {
  formatOptionalTaskDate,
  getDefaultTaskDetailsTab,
  getSelfClaimPolicyLabel,
  getTaskCompletionModeLabel,
  getTaskPriorityTone,
  getTaskScopeLabel,
  getTaskStatusTone,
  getTaskWorkflowSteps,
} from "@/features/tasks/components/TaskDetails/task-detail-view";
import type { Task } from "@/features/tasks/types/task.types";
import type { OperixViewer } from "@/types/auth";
import { TASK_DETAILS_STRINGS } from "@/utils/task-strings";

const makeTask = (overrides: Partial<Task> = {}): Task => ({
  id: "task-1",
  referenceCode: "TSK-001",
  title: "Task",
  description: null,
  remarks: null,
  priority: "MEDIUM",
  status: "PENDING",
  completionMode: "REVIEW_REQUIRED",
  dueAt: null,
  startedAt: null,
  completedAt: null,
  cancelledAt: null,
  teamId: null,
  categoryId: null,
  createdById: "user-1",
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  isOverdue: false,
  ...overrides,
});

const viewer = (
  role: "SUPER_ADMIN" | "ADMIN" | "MEMBER",
  userId = `${role.toLowerCase()}-1`,
): OperixViewer => ({
  userId,
  role,
  status: "ACTIVE",
  scope:
    role === "SUPER_ADMIN"
      ? { type: "GLOBAL" }
      : role === "ADMIN"
        ? { type: "ADMIN", teamIds: ["team-1"] }
        : { type: "MEMBER", teamId: "team-1" },
});

describe("task-detail-view", () => {
  describe("getTaskWorkflowSteps", () => {
    it("maps each lifecycle status onto the existing five stages", () => {
      expect(getTaskWorkflowSteps("PENDING").map((step) => step.state)).toEqual([
        "current",
        "upcoming",
        "upcoming",
        "upcoming",
        "upcoming",
      ]);
      expect(getTaskWorkflowSteps("ASSIGNED").map((step) => step.state)).toEqual([
        "completed",
        "current",
        "upcoming",
        "upcoming",
        "upcoming",
      ]);
      expect(getTaskWorkflowSteps("IN_PROGRESS").map((step) => step.state)).toEqual([
        "completed",
        "completed",
        "current",
        "upcoming",
        "upcoming",
      ]);
      expect(getTaskWorkflowSteps("SUBMITTED").map((step) => step.state)).toEqual([
        "completed",
        "completed",
        "completed",
        "current",
        "upcoming",
      ]);
      expect(getTaskWorkflowSteps("REVISION_REQUIRED").map((step) => step.state)).toEqual([
        "completed",
        "completed",
        "completed",
        "warning",
        "upcoming",
      ]);
      expect(getTaskWorkflowSteps("COMPLETED").map((step) => step.state)).toEqual([
        "completed",
        "completed",
        "completed",
        "completed",
        "completed",
      ]);
      expect(getTaskWorkflowSteps("CANCELLED").map((step) => step.state)).toEqual([
        "upcoming",
        "upcoming",
        "upcoming",
        "upcoming",
        "upcoming",
      ]);
    });

    it("uses the approved revision subtitle when revision is requested", () => {
      const reviewStep = getTaskWorkflowSteps("REVISION_REQUIRED")[3];
      expect(reviewStep?.subtitle).toBe(TASK_DETAILS_STRINGS.stepper.subtitles.revisionRequired);
    });
  });

  describe("getDefaultTaskDetailsTab", () => {
    it("keeps Submissions primary for review workflow statuses", () => {
      for (const status of [
        "SUBMITTED",
        "UNDER_REVIEW",
        "REVISION_REQUIRED",
        "RESUBMITTED",
      ] as const) {
        expect(getDefaultTaskDetailsTab(viewer("MEMBER", "member-1"), makeTask({ status }))).toBe(
          "submissions",
        );
      }
    });

    it("opens Attachments for the responsible Member during execution", () => {
      const task = makeTask({
        status: "ASSIGNED",
        responsible: { id: "member-1", name: "Member", role: "MEMBER" },
      });
      expect(getDefaultTaskDetailsTab(viewer("MEMBER", "member-1"), task)).toBe("attachments");
      expect(getDefaultTaskDetailsTab(viewer("MEMBER", "someone-else"), task)).toBe("submissions");
      expect(getDefaultTaskDetailsTab(viewer("ADMIN"), task)).toBe("submissions");
    });

    it("opens Attachments for DIRECT work in assigned or in-progress states", () => {
      expect(
        getDefaultTaskDetailsTab(
          viewer("ADMIN"),
          makeTask({ status: "IN_PROGRESS", completionMode: "DIRECT" }),
        ),
      ).toBe("attachments");
      expect(getDefaultTaskDetailsTab(viewer("ADMIN"), makeTask({ status: "PENDING" }))).toBe(
        "submissions",
      );
    });
  });

  describe("display mappings", () => {
    it("keeps semantic tones for status and priority", () => {
      expect(getTaskStatusTone("ASSIGNED")).toBe("info");
      expect(getTaskStatusTone("COMPLETED")).toBe("positive");
      expect(getTaskStatusTone("CANCELLED")).toBe("critical");
      expect(getTaskPriorityTone("URGENT")).toBe("critical");
      expect(getTaskPriorityTone("LOW")).toBe("neutral");
    });

    it("labels scope, completion mode and self-claim policy from real Task fields", () => {
      expect(getTaskScopeLabel("GLOBAL")).toBe(TASK_DETAILS_STRINGS.metadata.scopeGlobal);
      expect(getTaskScopeLabel("INDIVIDUAL")).toBe(TASK_DETAILS_STRINGS.metadata.scopeIndividual);
      expect(getTaskScopeLabel("TEAM")).toBe(TASK_DETAILS_STRINGS.metadata.scopeTeam);
      expect(getTaskScopeLabel(undefined)).toBe(TASK_DETAILS_STRINGS.metadata.scopeTeam);
      expect(getTaskCompletionModeLabel("DIRECT")).toBe(
        TASK_DETAILS_STRINGS.metadata.completionModeDirect,
      );
      expect(getTaskCompletionModeLabel("REVIEW_REQUIRED")).toBe(
        TASK_DETAILS_STRINGS.metadata.completionModeReview,
      );

      expect(
        getSelfClaimPolicyLabel(
          makeTask({ scope: "GLOBAL", allowSelfClaim: true, responsible: null, recurrence: null }),
        ),
      ).toBe(TASK_DETAILS_STRINGS.metadata.selfClaimGlobalOpen);
      expect(
        getSelfClaimPolicyLabel(
          makeTask({
            scope: "GLOBAL",
            allowSelfClaim: true,
            responsible: { id: "member-1", name: "Member", role: "MEMBER" },
          }),
        ),
      ).toBe(TASK_DETAILS_STRINGS.metadata.selfClaimGlobalAssigned);
      expect(
        getSelfClaimPolicyLabel(
          makeTask({
            scope: "GLOBAL",
            allowSelfClaim: true,
            recurrence: {
              id: "rec-1",
              frequency: "WEEKLY",
              nextOccurrenceAt: "2026-02-01T00:00:00.000Z",
              reminderLeadMinutes: 60,
              distributionLeadMinutes: null,
              isActive: true,
            },
          }),
        ),
      ).toBe(TASK_DETAILS_STRINGS.metadata.selfClaimGlobalRecurring);
      expect(getSelfClaimPolicyLabel(makeTask({ scope: "TEAM", allowSelfClaim: true }))).toBe(
        TASK_DETAILS_STRINGS.metadata.selfClaimTeamEnabled,
      );
      expect(getSelfClaimPolicyLabel(makeTask({ scope: "TEAM", allowSelfClaim: false }))).toBe(
        TASK_DETAILS_STRINGS.metadata.selfClaimTeamDisabled,
      );
    });

    it("formats optional dates and keeps an em dash for absent values", () => {
      expect(formatOptionalTaskDate(null)).toBe(TASK_DETAILS_STRINGS.metadata.notApplicable);
      expect(formatOptionalTaskDate("2026-12-15T12:00:00.000Z")).toMatch(/2026/);
    });
  });
});
