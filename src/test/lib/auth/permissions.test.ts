import { describe, expect, it } from "vitest";
import {
  canAssignMemberToTeam,
  canAssignTask,
  canCancelTask,
  canClaimTask,
  canCreateEveryoneBatch,
  canCreateGlobalEveryoneBatch,
  canCreateGlobalTask,
  canCreateTask,
  canCreateTeamEveryoneBatch,
  canReleaseTask,
  canEditTaskDefinition,
  canDeleteTaskAttachment,
  canDirectCompleteTask,
  canManageTaskRecurrence,
  canRequestAdminPromotion,
  canRequestSubmissionAiReview,
  canResubmitTask,
  canReviewTaskSubmission,
  canSeeAvailableTasks,
  canStartTask,
  canSwitchTaskViews,
  canSubmitTask,
  canToggleSelfClaim,
  canUploadTaskAttachment,
  canViewTaskCore,
  getTaskAttachmentUploadState,
  getSubmissionEditState,
  hasTaskManagementAuthority,
  isTaskAttachmentLifecycleEditable,
} from "@/lib/auth/permissions";
import type { OperixViewer } from "@/types/auth";
import type { Task } from "@/features/tasks/types/task.types";
import type { Submission } from "@/features/submissions/types/submission.types";
import type { AttachmentResponse } from "@/features/tasks/types/task-attachment.types";
import { MAX_TASK_ATTACHMENTS } from "@/features/tasks/utils/task-attachment-validation";

const makeViewer = (role: "SUPER_ADMIN" | "ADMIN" | "MEMBER"): OperixViewer => ({
  userId: "user-test",
  role,
  status: "ACTIVE",
  scope: role === "SUPER_ADMIN" ? { type: "GLOBAL" } : { type: "ADMIN", teamIds: ["team-1"] },
});

const makeTask = (
  status: Task["status"],
  completionMode: Task["completionMode"] = "REVIEW_REQUIRED",
): Task => ({
  id: "task-1",
  referenceCode: "TSK-001",
  title: "Test Task",
  description: null,
  remarks: null,
  priority: "MEDIUM",
  status,
  completionMode,
  dueAt: null,
  startedAt: null,
  completedAt: null,
  cancelledAt: null,
  teamId: "team-1",
  categoryId: null,
  createdById: "user-test",
  owner: { id: "user-test", name: "Task owner", role: "ADMIN" },
  reviewer: { id: "user-test", name: "Task reviewer", role: "ADMIN" },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  isOverdue: false,
});

describe("Task permissions", () => {
  describe("canCreateTask", () => {
    it("allows SUPER_ADMIN to create tasks", () => {
      expect(canCreateTask(makeViewer("SUPER_ADMIN"))).toBe(true);
    });

    it("allows ADMIN to create tasks", () => {
      expect(canCreateTask(makeViewer("ADMIN"))).toBe(true);
    });

    it("blocks MEMBER from creating tasks", () => {
      expect(canCreateTask(makeViewer("MEMBER"))).toBe(false);
    });

    it("blocks unauthenticated viewers from creating tasks", () => {
      expect(canCreateTask(null)).toBe(false);
    });
  });

  describe("canCreateGlobalTask", () => {
    it("allows SUPER_ADMIN to create global tasks", () => {
      expect(canCreateGlobalTask(makeViewer("SUPER_ADMIN"))).toBe(true);
    });

    it("blocks ADMIN from creating global tasks", () => {
      expect(canCreateGlobalTask(makeViewer("ADMIN"))).toBe(false);
    });

    it("blocks MEMBER from creating global tasks", () => {
      expect(canCreateGlobalTask(makeViewer("MEMBER"))).toBe(false);
    });

    it("blocks unauthenticated viewers from creating global tasks", () => {
      expect(canCreateGlobalTask(null)).toBe(false);
    });
  });

  describe("canEditTaskDefinition", () => {
    it("allows Super Admin and the current Team Admin only before execution", () => {
      const pending = makeTask("PENDING");
      const assigned = makeTask("ASSIGNED");
      expect(canEditTaskDefinition(makeViewer("SUPER_ADMIN"), pending)).toBe(true);
      expect(canEditTaskDefinition(makeViewer("ADMIN"), assigned)).toBe(true);
      expect(canEditTaskDefinition(makeViewer("MEMBER"), pending)).toBe(false);
    });

    it("follows the current Team administration, not the stored owner", () => {
      const teamTask: Task = {
        ...makeTask("PENDING"),
        teamId: "team-1",
        team: { id: "team-1", name: "Quality Team" },
        owner: { id: "former-admin", name: "Former Admin", role: "ADMIN" },
        createdById: "former-admin",
      };

      // The current Team Admin gains the control despite the historical owner.
      expect(canEditTaskDefinition(makeViewer("ADMIN"), teamTask)).toBe(true);

      const formerAdmin: OperixViewer = {
        ...makeViewer("ADMIN"),
        userId: "former-admin",
        scope: { type: "ADMIN", teamIds: [] },
      };
      expect(canEditTaskDefinition(formerAdmin, teamTask)).toBe(false);

      const foreignAdmin: OperixViewer = {
        ...makeViewer("ADMIN"),
        scope: { type: "ADMIN", teamIds: ["team-2"] },
      };
      expect(canEditTaskDefinition(foreignAdmin, teamTask)).toBe(false);
    });

    it("keeps the creator rule for a Teamless Task", () => {
      const teamless: Task = {
        ...makeTask("PENDING"),
        teamId: null,
        team: null,
        owner: { id: "owner-admin", name: "Owner", role: "ADMIN" },
        createdById: "owner-admin",
      };

      expect(canEditTaskDefinition(makeViewer("ADMIN"), teamless)).toBe(false);
      expect(
        canEditTaskDefinition({ ...makeViewer("ADMIN"), userId: "owner-admin" }, teamless),
      ).toBe(true);
    });

    it("locks started, active, terminal, and sent Global Tasks for every role", () => {
      const superAdmin = makeViewer("SUPER_ADMIN");
      expect(
        canEditTaskDefinition(superAdmin, {
          ...makeTask("ASSIGNED"),
          startedAt: "2026-01-01T01:00:00.000Z",
        }),
      ).toBe(false);
      expect(canEditTaskDefinition(superAdmin, makeTask("IN_PROGRESS"))).toBe(false);
      expect(canEditTaskDefinition(superAdmin, makeTask("COMPLETED"))).toBe(false);
      expect(
        canEditTaskDefinition(superAdmin, {
          ...makeTask("PENDING"),
          scope: "GLOBAL",
          distribution: {
            status: "SENT",
            scheduledAt: "2026-01-01T00:00:00.000Z",
            sentAt: "2026-01-01T00:00:00.000Z",
          },
        }),
      ).toBe(false);
    });
  });

  describe("getSubmissionEditState", () => {
    const submission: Submission = {
      id: "submission-1",
      taskId: "task-1",
      submittedById: "user-test",
      version: 2,
      editRevision: 0,
      submissionText: "Done",
      submittedAt: "2026-01-01T00:00:00.000Z",
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
      attachments: [],
    };

    it("allows the original current Responsible before the deadline and with no deadline", () => {
      const member = makeViewer("MEMBER");
      const submittedTask = {
        ...makeTask("SUBMITTED"),
        responsible: { id: member.userId, name: "Member", role: "MEMBER" },
        dueAt: "2026-01-02T00:00:00.000Z",
      };
      expect(
        getSubmissionEditState(member, submittedTask, submission, true, new Date("2026-01-01")),
      ).toEqual({ canEdit: true });
      expect(
        getSubmissionEditState(member, { ...submittedTask, dueAt: null }, submission, true),
      ).toEqual({ canEdit: true });
    });

    it("locks the author at the deadline and never lets a Super Admin edit another author's submission", () => {
      const member = makeViewer("MEMBER");
      const submittedTask = {
        ...makeTask("SUBMITTED"),
        responsible: { id: member.userId, name: "Member", role: "MEMBER" },
        dueAt: "2026-01-01T00:00:00.000Z",
      };
      const now = new Date("2026-01-01T00:00:00.000Z");
      expect(getSubmissionEditState(member, submittedTask, submission, true, now)).toEqual({
        canEdit: false,
        reason: "DEADLINE_PASSED",
      });
      expect(
        getSubmissionEditState(makeViewer("SUPER_ADMIN"), submittedTask, submission, true, now),
      ).toEqual({ canEdit: false, reason: "NOT_AUTHORIZED" });
    });

    it("never bypasses latest-version or reviewed workflow locks", () => {
      const superAdmin = makeViewer("SUPER_ADMIN");
      expect(getSubmissionEditState(superAdmin, makeTask("SUBMITTED"), submission, false)).toEqual({
        canEdit: false,
        reason: "NOT_LATEST",
      });
      expect(getSubmissionEditState(superAdmin, makeTask("COMPLETED"), submission, true)).toEqual({
        canEdit: false,
        reason: "WORKFLOW_LOCKED",
      });
    });
  });

  describe("canAssignTask", () => {
    it("allows the Admin who currently administers the Task Team", () => {
      const teamTask: Task = {
        ...makeTask("PENDING"),
        scope: "TEAM",
        teamId: "team-1",
        team: { id: "team-1", name: "Quality Team" },
      };
      expect(canAssignTask(makeViewer("ADMIN"), teamTask)).toBe(true);
    });

    it("allows a newly appointed Team Admin even though the owner differs", () => {
      const transferred: Task = {
        ...makeTask("PENDING"),
        scope: "TEAM",
        teamId: "team-1",
        team: { id: "team-1", name: "Quality Team" },
        owner: { id: "former-admin", name: "Former Admin", role: "ADMIN" },
        createdById: "former-admin",
      };

      expect(canAssignTask(makeViewer("ADMIN"), transferred)).toBe(true);
    });

    it("blocks a former Team Admin and an Admin of another Team", () => {
      const transferred: Task = {
        ...makeTask("PENDING"),
        scope: "TEAM",
        teamId: "team-1",
        team: { id: "team-1", name: "Quality Team" },
        owner: { id: "former-admin", name: "Former Admin", role: "ADMIN" },
        createdById: "former-admin",
      };

      expect(
        canAssignTask(
          { ...makeViewer("ADMIN"), userId: "former-admin", scope: { type: "ADMIN", teamIds: [] } },
          transferred,
        ),
      ).toBe(false);
      expect(
        canAssignTask(
          { ...makeViewer("ADMIN"), scope: { type: "ADMIN", teamIds: ["team-2"] } },
          transferred,
        ),
      ).toBe(false);
    });

    it("keeps the creator rule for a Teamless Task", () => {
      const teamless: Task = {
        ...makeTask("PENDING"),
        scope: "INDIVIDUAL",
        teamId: null,
        team: null,
        owner: { id: "owner-admin", name: "Owner", role: "ADMIN" },
        createdById: "owner-admin",
      };

      expect(canAssignTask(makeViewer("ADMIN"), teamless)).toBe(false);
      expect(canAssignTask({ ...makeViewer("ADMIN"), userId: "owner-admin" }, teamless)).toBe(true);
    });

    it("allows SUPER_ADMIN to assign both TEAM and GLOBAL tasks", () => {
      const teamTask: Task = {
        ...makeTask("PENDING"),
        scope: "TEAM",
        teamId: "team-1",
        team: { id: "team-1", name: "Quality Team" },
      };
      const globalTask: Task = {
        ...makeTask("PENDING"),
        scope: "GLOBAL",
        teamId: null,
        team: null,
      };
      expect(canAssignTask(makeViewer("SUPER_ADMIN"), teamTask)).toBe(true);
      expect(canAssignTask(makeViewer("SUPER_ADMIN"), globalTask)).toBe(true);
    });

    it("keeps the creation-time guard for an Admin", () => {
      expect(canAssignTask(makeViewer("ADMIN"))).toBe(true);
    });

    it("blocks MEMBER from assigning tasks", () => {
      expect(canAssignTask(makeViewer("MEMBER"))).toBe(false);
    });

    it("blocks unauthenticated viewers from assigning tasks", () => {
      expect(canAssignTask(null)).toBe(false);
    });
  });

  describe("Task management authority after a Team transfer", () => {
    const previousAdminId = "previous-team-admin";
    const currentAdminId = "current-team-admin";

    const transferredTask: Task = {
      ...makeTask("PENDING"),
      scope: "TEAM",
      teamId: "team-1",
      team: { id: "team-1", name: "Quality Team" },
      // Attribution still points at the predecessor.
      owner: { id: previousAdminId, name: "Previous Admin", role: "ADMIN" },
      createdById: previousAdminId,
      allowSelfClaim: false,
      responsible: null,
    };

    const attachment: AttachmentResponse = {
      id: "att-transfer",
      file: {
        id: "file-transfer",
        originalName: "record.pdf",
        mimeType: "application/pdf",
        sizeBytes: 1024,
        uploadedBy: { id: previousAdminId, name: "Previous Admin" },
        createdAt: "2026-01-01T00:00:00.000Z",
      },
      downloadUrl: "/api/v1/files/file-transfer/download",
    };

    const previousAdmin: OperixViewer = {
      ...makeViewer("ADMIN"),
      userId: previousAdminId,
      scope: { type: "ADMIN", teamIds: [] },
    };
    const currentAdmin: OperixViewer = {
      ...makeViewer("ADMIN"),
      userId: currentAdminId,
      scope: { type: "ADMIN", teamIds: ["team-1"] },
    };

    it("resolves management authority from the current Team administration", () => {
      expect(hasTaskManagementAuthority(currentAdmin, transferredTask)).toBe(true);
      expect(hasTaskManagementAuthority(previousAdmin, transferredTask)).toBe(false);
      expect(hasTaskManagementAuthority(makeViewer("SUPER_ADMIN"), transferredTask)).toBe(true);
      expect(hasTaskManagementAuthority(makeViewer("MEMBER"), transferredTask)).toBe(false);
      expect(hasTaskManagementAuthority(null, transferredTask)).toBe(false);
    });

    it("revokes every management control from the former Team Admin", () => {
      expect(canEditTaskDefinition(previousAdmin, transferredTask)).toBe(false);
      expect(canAssignTask(previousAdmin, transferredTask)).toBe(false);
      expect(canToggleSelfClaim(previousAdmin, transferredTask)).toBe(false);
      expect(canUploadTaskAttachment(previousAdmin, transferredTask)).toBe(false);
      expect(canDeleteTaskAttachment(previousAdmin, transferredTask, attachment)).toBe(false);
      expect(getTaskAttachmentUploadState(previousAdmin, transferredTask, 0)).toEqual({
        canUpload: false,
        reason: "NOT_AUTHORIZED",
      });
    });

    it("grants every management control to the newly appointed Team Admin", () => {
      expect(canEditTaskDefinition(currentAdmin, transferredTask)).toBe(true);
      expect(canAssignTask(currentAdmin, transferredTask)).toBe(true);
      expect(canToggleSelfClaim(currentAdmin, transferredTask)).toBe(true);
      expect(canUploadTaskAttachment(currentAdmin, transferredTask)).toBe(true);
      expect(canDeleteTaskAttachment(currentAdmin, transferredTask, attachment)).toBe(true);
      expect(getTaskAttachmentUploadState(currentAdmin, transferredTask, 0)).toEqual({
        canUpload: true,
        reason: "ALLOWED",
      });
    });

    it("still applies lifecycle and attachment ownership on top of Team authority", () => {
      const inProgress: Task = {
        ...transferredTask,
        status: "IN_PROGRESS",
        startedAt: "2026-01-01T01:00:00.000Z",
      };

      // Team authority does not unlock a started Task's definition.
      expect(canEditTaskDefinition(currentAdmin, inProgress)).toBe(false);
      expect(canUploadTaskAttachment(currentAdmin, inProgress)).toBe(true);
      // An Admin deleting is not subject to the uploader check.
      expect(canDeleteTaskAttachment(currentAdmin, inProgress, attachment)).toBe(true);

      const responsibleMember: OperixViewer = {
        ...makeViewer("MEMBER"),
        userId: "responsible-member",
      };
      const memberOwned: AttachmentResponse = {
        ...attachment,
        file: {
          ...attachment.file,
          uploadedBy: { id: "someone-else", name: "Someone Else" },
        },
      };
      const teamTaskWithResponsible: Task = {
        ...inProgress,
        responsible: { id: responsibleMember.userId, name: "Responsible", role: "MEMBER" },
      };
      expect(canDeleteTaskAttachment(responsibleMember, teamTaskWithResponsible, memberOwned)).toBe(
        false,
      );
    });

    it("preserves the creator rule for a Teamless Task", () => {
      const teamless: Task = {
        ...transferredTask,
        scope: "INDIVIDUAL",
        teamId: null,
        team: null,
      };

      expect(hasTaskManagementAuthority(previousAdmin, teamless)).toBe(true);
      expect(hasTaskManagementAuthority(currentAdmin, teamless)).toBe(false);
    });

    it("never grants MEMBER a management control", () => {
      const member = makeViewer("MEMBER");
      expect(canEditTaskDefinition(member, transferredTask)).toBe(false);
      expect(canAssignTask(member, transferredTask)).toBe(false);
      expect(canToggleSelfClaim(member, transferredTask)).toBe(false);
      expect(canUploadTaskAttachment(member, transferredTask)).toBe(false);
      expect(canDeleteTaskAttachment(member, transferredTask, attachment)).toBe(false);
    });
  });

  describe("canClaimTask", () => {
    it("allows MEMBER to claim PENDING task with allowSelfClaim", () => {
      const task = { ...makeTask("PENDING"), allowSelfClaim: true };
      expect(canClaimTask(makeViewer("MEMBER"), task)).toBe(true);
    });

    it("blocks MEMBER if allowSelfClaim is false or undefined", () => {
      const task = { ...makeTask("PENDING"), allowSelfClaim: false };
      expect(canClaimTask(makeViewer("MEMBER"), task)).toBe(false);
    });

    it("blocks MEMBER if task is not in PENDING status", () => {
      const task = { ...makeTask("ASSIGNED"), allowSelfClaim: true };
      expect(canClaimTask(makeViewer("MEMBER"), task)).toBe(false);
    });

    it("blocks MEMBER if task already has a responsible user", () => {
      const task: Task = {
        ...makeTask("PENDING"),
        allowSelfClaim: true,
        responsible: { id: "member-2", name: "Other Member", role: "MEMBER" },
      };
      expect(canClaimTask(makeViewer("MEMBER"), task)).toBe(false);
    });

    it("blocks MEMBER if task is recurring", () => {
      const task: Task = {
        ...makeTask("PENDING"),
        allowSelfClaim: true,
        recurrence: {
          id: "rec-1",
          frequency: "WEEKLY",
          nextOccurrenceAt: "2026-10-01T00:00:00.000Z",
          reminderLeadMinutes: 1440,
          distributionLeadMinutes: null,
          isActive: true,
        },
      };
      expect(canClaimTask(makeViewer("MEMBER"), task)).toBe(false);
    });

    it("lets ADMIN claim only GLOBAL tasks", () => {
      const admin = makeViewer("ADMIN");
      const globalTask: Task = {
        ...makeTask("PENDING"),
        scope: "GLOBAL",
        teamId: null,
        allowSelfClaim: true,
      };
      const teamTask: Task = {
        ...makeTask("PENDING"),
        scope: "TEAM",
        allowSelfClaim: true,
      };
      const individualTask: Task = {
        ...makeTask("PENDING"),
        scope: "INDIVIDUAL",
        allowSelfClaim: true,
      };

      expect(canClaimTask(admin, globalTask)).toBe(true);
      expect(canClaimTask(admin, teamTask)).toBe(false);
      expect(canClaimTask(admin, individualTask)).toBe(false);
    });

    it("keeps SUPER_ADMIN self claim unavailable", () => {
      const task: Task = {
        ...makeTask("PENDING"),
        scope: "GLOBAL",
        allowSelfClaim: true,
      };
      expect(canClaimTask(makeViewer("SUPER_ADMIN"), task)).toBe(false);
    });

    it("keeps every existing claim precondition for ADMIN", () => {
      const admin = makeViewer("ADMIN");
      const global = (overrides: Partial<Task>): Task => ({
        ...makeTask("PENDING"),
        scope: "GLOBAL",
        allowSelfClaim: true,
        ...overrides,
      });

      expect(canClaimTask(admin, global({ allowSelfClaim: false }))).toBe(false);
      expect(canClaimTask(admin, global({ status: "ASSIGNED" }))).toBe(false);
      expect(
        canClaimTask(admin, global({ responsible: { id: "member-2" } as Task["responsible"] })),
      ).toBe(false);
      expect(
        canClaimTask(
          admin,
          global({
            recurrence: {
              id: "rec-1",
              frequency: "WEEKLY",
              nextOccurrenceAt: "2026-10-01T00:00:00.000Z",
              reminderLeadMinutes: 1440,
              distributionLeadMinutes: null,
              isActive: true,
            },
          }),
        ),
      ).toBe(false);
    });
  });

  describe("canDirectCompleteTask", () => {
    it("allows direct completion for TEAM tasks in DIRECT mode for ADMIN and SUPER_ADMIN", () => {
      const task = {
        ...makeTask("IN_PROGRESS"),
        scope: "TEAM" as const,
        completionMode: "DIRECT" as const,
      };
      expect(canDirectCompleteTask(makeViewer("ADMIN"), task)).toBe(true);
      expect(canDirectCompleteTask(makeViewer("SUPER_ADMIN"), task)).toBe(true);
    });

    it("allows the current Responsible User or Super Admin to complete a GLOBAL direct task", () => {
      const globalTask = {
        ...makeTask("IN_PROGRESS"),
        scope: "GLOBAL" as const,
        completionMode: "DIRECT" as const,
        responsible: { id: "user-test", name: "Assigned Member", role: "MEMBER" },
      };
      expect(canDirectCompleteTask(makeViewer("ADMIN"), globalTask)).toBe(true);
      expect(canDirectCompleteTask(makeViewer("MEMBER"), globalTask)).toBe(true);
      expect(canDirectCompleteTask(makeViewer("SUPER_ADMIN"), globalTask)).toBe(true);
    });

    it("allows assigned MEMBER to direct complete tasks, but blocks unassigned MEMBER", () => {
      const task = {
        ...makeTask("IN_PROGRESS"),
        scope: "TEAM" as const,
        completionMode: "DIRECT" as const,
        responsible: { id: "user-test", name: "Assigned Member", role: "MEMBER" },
      };
      expect(canDirectCompleteTask(makeViewer("MEMBER"), task)).toBe(true);

      const unassignedTask = {
        ...task,
        responsible: null,
      };
      expect(canDirectCompleteTask(makeViewer("MEMBER"), unassignedTask)).toBe(false);

      const otherUserTask = {
        ...task,
        responsible: { id: "other-user", name: "Other Member", role: "MEMBER" },
      };
      expect(canDirectCompleteTask(makeViewer("MEMBER"), otherUserTask)).toBe(false);
    });

    it("blocks direct completion when completionMode is not DIRECT", () => {
      const task = {
        ...makeTask("IN_PROGRESS"),
        completionMode: "REVIEW_REQUIRED" as const,
      };
      expect(canDirectCompleteTask(makeViewer("ADMIN"), task)).toBe(false);
      expect(canDirectCompleteTask(makeViewer("SUPER_ADMIN"), task)).toBe(false);
    });
  });

  describe("isTaskAttachmentLifecycleEditable, canUploadTaskAttachment, and canDeleteTaskAttachment", () => {
    it("evaluates isTaskAttachmentLifecycleEditable correctly", () => {
      expect(isTaskAttachmentLifecycleEditable(makeTask("PENDING"))).toBe(true);
      expect(isTaskAttachmentLifecycleEditable(makeTask("ASSIGNED"))).toBe(true);

      const startedAssigned: Task = {
        ...makeTask("ASSIGNED"),
        startedAt: "2026-09-28T00:00:00.000Z",
      };
      expect(isTaskAttachmentLifecycleEditable(startedAssigned)).toBe(false);
      expect(isTaskAttachmentLifecycleEditable(makeTask("IN_PROGRESS"))).toBe(true);
      expect(isTaskAttachmentLifecycleEditable(makeTask("SUBMITTED"))).toBe(false);
      expect(isTaskAttachmentLifecycleEditable(makeTask("UNDER_REVIEW"))).toBe(false);
      expect(isTaskAttachmentLifecycleEditable(makeTask("REVISION_REQUIRED"))).toBe(false);
      expect(isTaskAttachmentLifecycleEditable(makeTask("RESUBMITTED"))).toBe(false);
      expect(isTaskAttachmentLifecycleEditable(makeTask("COMPLETED"))).toBe(false);
      expect(isTaskAttachmentLifecycleEditable(makeTask("CANCELLED"))).toBe(false);
    });

    describe("canUploadTaskAttachment matrix", () => {
      const responsibleMember = { ...makeViewer("MEMBER"), userId: "resp-member-1" };
      const unrelatedMember = { ...makeViewer("MEMBER"), userId: "other-member" };
      const ownerAdmin = { ...makeViewer("ADMIN"), userId: "owner-admin-1" };
      const otherAdmin = { ...makeViewer("ADMIN"), userId: "other-admin-1" };
      const sa = makeViewer("SUPER_ADMIN");

      const sentGlobalTask: Task = {
        ...makeTask("ASSIGNED"),
        scope: "GLOBAL",
        teamId: null,
        team: null,
        owner: { id: ownerAdmin.userId, name: "Owner Admin", role: "ADMIN" },
        createdById: ownerAdmin.userId,
        responsible: { id: responsibleMember.userId, name: "Responsible", role: "MEMBER" },
        distribution: {
          status: "SENT",
          scheduledAt: "2026-09-28T00:00:00.000Z",
          sentAt: "2026-09-28T00:00:00.000Z",
        },
      };

      const pendingDistributionTask: Task = {
        ...makeTask("ASSIGNED"),
        scope: "GLOBAL",
        teamId: null,
        team: null,
        owner: { id: ownerAdmin.userId, name: "Owner Admin", role: "ADMIN" },
        createdById: ownerAdmin.userId,
        responsible: { id: responsibleMember.userId, name: "Responsible", role: "MEMBER" },
        distribution: {
          status: "PENDING",
          scheduledAt: "2026-09-29T00:00:00.000Z",
          sentAt: null,
        },
      };

      it("allows Responsible MEMBER on GLOBAL SENT ASSIGNED task (startedAt=null)", () => {
        expect(canUploadTaskAttachment(responsibleMember, sentGlobalTask)).toBe(true);
      });

      it("blocks unrelated MEMBER on GLOBAL SENT ASSIGNED task", () => {
        expect(canUploadTaskAttachment(unrelatedMember, sentGlobalTask)).toBe(false);
      });

      it("blocks Owner ADMIN on GLOBAL SENT ASSIGNED task", () => {
        expect(canUploadTaskAttachment(ownerAdmin, sentGlobalTask)).toBe(false);
      });

      it("blocks SUPER_ADMIN on GLOBAL SENT ASSIGNED task", () => {
        expect(canUploadTaskAttachment(sa, sentGlobalTask)).toBe(false);
      });

      it("allows Responsible MEMBER on PENDING distribution ASSIGNED task", () => {
        expect(canUploadTaskAttachment(responsibleMember, pendingDistributionTask)).toBe(true);
      });

      it("allows Owner ADMIN on PENDING distribution ASSIGNED task", () => {
        expect(canUploadTaskAttachment(ownerAdmin, pendingDistributionTask)).toBe(true);
      });

      it("allows SUPER_ADMIN on PENDING distribution ASSIGNED task", () => {
        expect(canUploadTaskAttachment(sa, pendingDistributionTask)).toBe(true);
      });

      it("allows a Responsible ADMIN on GLOBAL work with Member parity", () => {
        const responsibleAdmin = { ...makeViewer("ADMIN"), userId: "resp-admin-1" };
        const adminGlobalTask: Task = {
          ...sentGlobalTask,
          responsible: { id: responsibleAdmin.userId, name: "Responsible Admin", role: "ADMIN" },
        };

        expect(canUploadTaskAttachment(responsibleAdmin, adminGlobalTask)).toBe(true);
        expect(
          canUploadTaskAttachment(responsibleAdmin, {
            ...adminGlobalTask,
            status: "IN_PROGRESS",
            startedAt: "2026-09-28T10:00:00.000Z",
          }),
        ).toBe(true);
        expect(
          canUploadTaskAttachment(responsibleAdmin, {
            ...adminGlobalTask,
            status: "SUBMITTED",
            startedAt: "2026-09-28T10:00:00.000Z",
          }),
        ).toBe(false);
        expect(canUploadTaskAttachment(ownerAdmin, adminGlobalTask)).toBe(false);
      });

      it("allows Responsible MEMBER when task is IN_PROGRESS", () => {
        const inProgressTask: Task = {
          ...sentGlobalTask,
          status: "IN_PROGRESS",
          startedAt: "2026-09-28T10:00:00.000Z",
        };
        expect(canUploadTaskAttachment(responsibleMember, inProgressTask)).toBe(true);
      });

      it("allows Owner ADMIN and SUPER_ADMIN on TEAM IN_PROGRESS task", () => {
        const teamInProgressTask: Task = {
          ...pendingDistributionTask,
          scope: "TEAM",
          status: "IN_PROGRESS",
          startedAt: "2026-09-28T10:00:00.000Z",
          distribution: null,
          teamId: "team-1",
          team: { id: "team-1", name: "Quality Team" },
        };
        expect(canUploadTaskAttachment(ownerAdmin, teamInProgressTask)).toBe(true);
        expect(canUploadTaskAttachment(sa, teamInProgressTask)).toBe(true);
      });

      it("blocks Owner ADMIN and SUPER_ADMIN on GLOBAL SENT IN_PROGRESS task", () => {
        const sentGlobalInProgress: Task = {
          ...sentGlobalTask,
          status: "IN_PROGRESS",
          startedAt: "2026-09-28T10:00:00.000Z",
        };
        expect(canUploadTaskAttachment(ownerAdmin, sentGlobalInProgress)).toBe(false);
        expect(canUploadTaskAttachment(sa, sentGlobalInProgress)).toBe(false);
      });

      it("blocks an Admin of another Team on an editable Team task", () => {
        const teamTask: Task = {
          ...pendingDistributionTask,
          scope: "TEAM",
          distribution: null,
          teamId: "team-1",
          team: { id: "team-1", name: "Quality Team" },
        };
        const foreignAdmin: OperixViewer = {
          ...makeViewer("ADMIN"),
          scope: { type: "ADMIN", teamIds: ["team-2"] },
        };

        expect(canUploadTaskAttachment(otherAdmin, teamTask)).toBe(true);
        expect(canUploadTaskAttachment(foreignAdmin, teamTask)).toBe(false);
      });

      it("blocks null viewer", () => {
        expect(canUploadTaskAttachment(null, sentGlobalTask)).toBe(false);
      });

      it("explains upload availability and stays consistent with upload permission plus capacity", () => {
        const submittedTask: Task = {
          ...pendingDistributionTask,
          status: "SUBMITTED",
        };
        const sentGlobalInProgress: Task = {
          ...sentGlobalTask,
          status: "IN_PROGRESS",
          startedAt: "2026-09-28T10:00:00.000Z",
        };

        expect(getTaskAttachmentUploadState(unrelatedMember, sentGlobalTask, 0)).toEqual({
          canUpload: false,
          reason: "NOT_RESPONSIBLE",
        });
        expect(getTaskAttachmentUploadState(ownerAdmin, submittedTask, 0)).toEqual({
          canUpload: false,
          reason: "LIFECYCLE_LOCKED",
        });
        expect(getTaskAttachmentUploadState(ownerAdmin, sentGlobalTask, 0)).toEqual({
          canUpload: false,
          reason: "DISTRIBUTION_LOCKED",
        });
        expect(
          getTaskAttachmentUploadState(responsibleMember, sentGlobalTask, MAX_TASK_ATTACHMENTS),
        ).toEqual({
          canUpload: false,
          reason: "LIMIT_REACHED",
        });
        expect(getTaskAttachmentUploadState(responsibleMember, sentGlobalInProgress, 0)).toEqual({
          canUpload: true,
          reason: "ALLOWED",
        });

        const cases: Array<[OperixViewer | null, Task, number]> = [
          [responsibleMember, sentGlobalInProgress, 0],
          [ownerAdmin, sentGlobalTask, 0],
          [ownerAdmin, submittedTask, 0],
          [unrelatedMember, sentGlobalTask, 0],
          [responsibleMember, sentGlobalTask, MAX_TASK_ATTACHMENTS],
          [null, sentGlobalTask, 0],
        ];

        cases.forEach(([viewer, task, attachmentCount]) => {
          expect(getTaskAttachmentUploadState(viewer, task, attachmentCount).canUpload).toBe(
            canUploadTaskAttachment(viewer, task) && attachmentCount < MAX_TASK_ATTACHMENTS,
          );
        });
      });
    });

    describe("canDeleteTaskAttachment matrix", () => {
      const sa = makeViewer("SUPER_ADMIN");
      const ownerAdmin = { ...makeViewer("ADMIN"), userId: "admin-owner-1" };
      const responsibleMember = { ...makeViewer("MEMBER"), userId: "member-resp-1" };
      const otherMember = { ...makeViewer("MEMBER"), userId: "member-other-2" };

      const sentGlobalTask: Task = {
        ...makeTask("ASSIGNED"),
        scope: "GLOBAL",
        owner: { id: ownerAdmin.userId, name: "Owner Admin", role: "ADMIN" },
        createdById: ownerAdmin.userId,
        responsible: { id: responsibleMember.userId, name: "Responsible Member", role: "MEMBER" },
        distribution: {
          status: "SENT",
          scheduledAt: "2026-09-28T00:00:00.000Z",
          sentAt: "2026-09-28T00:00:00.000Z",
        },
      };

      const pendingDistributionTask: Task = {
        ...sentGlobalTask,
        distribution: {
          status: "PENDING",
          scheduledAt: "2026-09-29T00:00:00.000Z",
          sentAt: null,
        },
      };

      const adminAttachment: AttachmentResponse = {
        id: "att-admin",
        file: {
          id: "f-1",
          originalName: "admin-brief.pdf",
          mimeType: "application/pdf",
          sizeBytes: 1024,
          uploadedBy: { id: ownerAdmin.userId, name: "Owner Admin" },
          createdAt: "2026-09-28T00:00:00.000Z",
        },
        downloadUrl: "/api/v1/files/f-1/download",
      };

      const superAdminAttachment: AttachmentResponse = {
        id: "att-sa",
        file: {
          id: "f-sa",
          originalName: "sa-guideline.pdf",
          mimeType: "application/pdf",
          sizeBytes: 1024,
          uploadedBy: { id: sa.userId, name: "Super Admin" },
          createdAt: "2026-09-28T00:00:00.000Z",
        },
        downloadUrl: "/api/v1/files/f-sa/download",
      };

      const memberAttachment: AttachmentResponse = {
        id: "att-member",
        file: {
          id: "f-2",
          originalName: "member-work.pdf",
          mimeType: "application/pdf",
          sizeBytes: 2048,
          uploadedBy: { id: responsibleMember.userId, name: "Responsible Member" },
          createdAt: "2026-09-28T00:00:00.000Z",
        },
        downloadUrl: "/api/v1/files/f-2/download",
      };

      const otherMemberAttachment: AttachmentResponse = {
        id: "att-other-member",
        file: {
          id: "f-3",
          originalName: "other-member-notes.pdf",
          mimeType: "application/pdf",
          sizeBytes: 2048,
          uploadedBy: { id: otherMember.userId, name: "Other Member" },
          createdAt: "2026-09-28T00:00:00.000Z",
        },
        downloadUrl: "/api/v1/files/f-3/download",
      };

      it("allows Responsible Member to delete their own upload on GLOBAL SENT task", () => {
        expect(canDeleteTaskAttachment(responsibleMember, sentGlobalTask, memberAttachment)).toBe(
          true,
        );
      });

      it("applies the uploader rule to a Responsible Admin on GLOBAL work", () => {
        const responsibleAdmin = { ...makeViewer("ADMIN"), userId: "admin-resp-2" };
        const adminGlobalTask: Task = {
          ...sentGlobalTask,
          responsible: {
            id: responsibleAdmin.userId,
            name: "Responsible Admin",
            role: "ADMIN",
          },
        };
        const adminOwn: AttachmentResponse = {
          ...adminAttachment,
          file: {
            ...adminAttachment.file,
            uploadedBy: { id: responsibleAdmin.userId, name: "Responsible Admin" },
          },
        };

        expect(canDeleteTaskAttachment(responsibleAdmin, adminGlobalTask, adminOwn)).toBe(true);
        expect(canDeleteTaskAttachment(responsibleAdmin, adminGlobalTask, memberAttachment)).toBe(
          false,
        );
        expect(
          canDeleteTaskAttachment(
            responsibleAdmin,
            {
              ...adminGlobalTask,
              status: "SUBMITTED",
              startedAt: "2026-09-28T10:00:00.000Z",
            },
            adminOwn,
          ),
        ).toBe(false);
      });

      it("blocks Responsible Member from deleting Admin upload", () => {
        expect(canDeleteTaskAttachment(responsibleMember, sentGlobalTask, adminAttachment)).toBe(
          false,
        );
      });

      it("blocks Responsible Member from deleting Super Admin upload", () => {
        expect(
          canDeleteTaskAttachment(responsibleMember, sentGlobalTask, superAdminAttachment),
        ).toBe(false);
      });

      it("blocks Responsible Member from deleting other Member upload", () => {
        expect(
          canDeleteTaskAttachment(responsibleMember, sentGlobalTask, otherMemberAttachment),
        ).toBe(false);
      });

      it("blocks Owner Admin from deleting any attachment on GLOBAL SENT task", () => {
        expect(canDeleteTaskAttachment(ownerAdmin, sentGlobalTask, adminAttachment)).toBe(false);
        expect(canDeleteTaskAttachment(ownerAdmin, sentGlobalTask, memberAttachment)).toBe(false);
      });

      it("blocks Super Admin from deleting any attachment on GLOBAL SENT task", () => {
        expect(canDeleteTaskAttachment(sa, sentGlobalTask, adminAttachment)).toBe(false);
        expect(canDeleteTaskAttachment(sa, sentGlobalTask, memberAttachment)).toBe(false);
      });

      it("allows Owner Admin to delete attachments when distribution is PENDING", () => {
        expect(canDeleteTaskAttachment(ownerAdmin, pendingDistributionTask, adminAttachment)).toBe(
          true,
        );
        expect(canDeleteTaskAttachment(ownerAdmin, pendingDistributionTask, memberAttachment)).toBe(
          true,
        );
      });

      it("allows Super Admin to delete attachments when distribution is PENDING", () => {
        expect(canDeleteTaskAttachment(sa, pendingDistributionTask, adminAttachment)).toBe(true);
        expect(canDeleteTaskAttachment(sa, pendingDistributionTask, memberAttachment)).toBe(true);
      });

      it("blocks unrelated Member from deleting any attachment", () => {
        expect(
          canDeleteTaskAttachment(otherMember, pendingDistributionTask, memberAttachment),
        ).toBe(false);
        expect(canDeleteTaskAttachment(otherMember, pendingDistributionTask, adminAttachment)).toBe(
          false,
        );
      });

      it("allows delete when task is TEAM IN_PROGRESS according to authority", () => {
        const teamInProgressTask: Task = {
          ...pendingDistributionTask,
          scope: "TEAM",
          status: "IN_PROGRESS",
          startedAt: "2026-09-28T10:00:00.000Z",
          distribution: null,
        };
        expect(
          canDeleteTaskAttachment(responsibleMember, teamInProgressTask, memberAttachment),
        ).toBe(true);
        expect(
          canDeleteTaskAttachment(responsibleMember, teamInProgressTask, adminAttachment),
        ).toBe(false);
        expect(canDeleteTaskAttachment(ownerAdmin, teamInProgressTask, adminAttachment)).toBe(true);
        expect(canDeleteTaskAttachment(sa, teamInProgressTask, adminAttachment)).toBe(true);
      });

      it("allows Responsible Member own-delete on GLOBAL SENT IN_PROGRESS task", () => {
        const sentGlobalInProgress: Task = {
          ...sentGlobalTask,
          status: "IN_PROGRESS",
          startedAt: "2026-09-28T10:00:00.000Z",
        };
        expect(
          canDeleteTaskAttachment(responsibleMember, sentGlobalInProgress, memberAttachment),
        ).toBe(true);
        expect(
          canDeleteTaskAttachment(responsibleMember, sentGlobalInProgress, adminAttachment),
        ).toBe(false);
        expect(canDeleteTaskAttachment(ownerAdmin, sentGlobalInProgress, adminAttachment)).toBe(
          false,
        );
        expect(canDeleteTaskAttachment(sa, sentGlobalInProgress, adminAttachment)).toBe(false);
      });

      it("locks delete once the task is SUBMITTED", () => {
        const submittedTask: Task = {
          ...pendingDistributionTask,
          status: "SUBMITTED",
          startedAt: "2026-09-28T10:00:00.000Z",
        };
        expect(canDeleteTaskAttachment(responsibleMember, submittedTask, memberAttachment)).toBe(
          false,
        );
        expect(canDeleteTaskAttachment(ownerAdmin, submittedTask, adminAttachment)).toBe(false);
        expect(canDeleteTaskAttachment(sa, submittedTask, adminAttachment)).toBe(false);
      });
    });
  });

  describe("canStartTask and canSubmitTask", () => {
    it("allows MEMBER who is responsible to start an ASSIGNED task", () => {
      const viewer = makeViewer("MEMBER");
      const task: Task = {
        ...makeTask("ASSIGNED"),
        responsible: { id: viewer.userId, name: "Tupur", role: "MEMBER" },
      };
      expect(canStartTask(viewer, task)).toBe(true);
    });

    it("blocks MEMBER who is NOT the responsible user", () => {
      const viewer = makeViewer("MEMBER");
      const task: Task = {
        ...makeTask("ASSIGNED"),
        responsible: { id: "other-user", name: "Other", role: "MEMBER" },
      };
      expect(canStartTask(viewer, task)).toBe(false);
    });

    it("blocks MEMBER on a non-ASSIGNED task", () => {
      const viewer = makeViewer("MEMBER");
      const task: Task = {
        ...makeTask("IN_PROGRESS"),
        responsible: { id: viewer.userId, name: "Tupur", role: "MEMBER" },
      };
      expect(canStartTask(viewer, task)).toBe(false);
    });

    it("allows any current Responsible User to start an assigned task", () => {
      const viewer = makeViewer("SUPER_ADMIN");
      const task: Task = {
        ...makeTask("ASSIGNED"),
        responsible: { id: viewer.userId, name: "SA", role: "SUPER_ADMIN" },
      };
      expect(canStartTask(viewer, task)).toBe(true);
    });

    it("evaluates canSubmitTask correctly for roles and completion modes", () => {
      const memberViewer = makeViewer("MEMBER");
      const reviewTask: Task = {
        ...makeTask("IN_PROGRESS", "REVIEW_REQUIRED"),
        responsible: { id: memberViewer.userId, name: "Tupur", role: "MEMBER" },
      };
      const directTask: Task = {
        ...makeTask("IN_PROGRESS", "DIRECT"),
        responsible: { id: memberViewer.userId, name: "Tupur", role: "MEMBER" },
      };
      const unrelatedReviewTask: Task = {
        ...reviewTask,
        responsible: { id: "other-user", name: "Other", role: "MEMBER" },
      };

      // MEMBER + IN_PROGRESS + REVIEW_REQUIRED can submit
      expect(canSubmitTask(memberViewer, reviewTask)).toBe(true);

      // Unrelated MEMBER cannot submit
      expect(canSubmitTask(memberViewer, unrelatedReviewTask)).toBe(false);

      // MEMBER + IN_PROGRESS + DIRECT cannot submit
      expect(canSubmitTask(memberViewer, directTask)).toBe(false);

      // A responsible Admin can submit their own individual review Task.
      expect(canSubmitTask(makeViewer("ADMIN"), reviewTask)).toBe(true);
      expect(canSubmitTask(makeViewer("SUPER_ADMIN"), reviewTask)).toBe(false);
      expect(canSubmitTask(null, reviewTask)).toBe(false);

      // Non-IN_PROGRESS status cannot submit
      expect(canSubmitTask(memberViewer, makeTask("ASSIGNED", "REVIEW_REQUIRED"))).toBe(false);
    });

    it("evaluates canResubmitTask correctly for roles and completion modes", () => {
      const memberViewer = makeViewer("MEMBER");
      const reviewTask: Task = {
        ...makeTask("REVISION_REQUIRED", "REVIEW_REQUIRED"),
        responsible: { id: memberViewer.userId, name: "Tupur", role: "MEMBER" },
      };
      const directTask: Task = {
        ...makeTask("REVISION_REQUIRED", "DIRECT"),
        responsible: { id: memberViewer.userId, name: "Tupur", role: "MEMBER" },
      };
      const unrelatedReviewTask: Task = {
        ...reviewTask,
        responsible: { id: "other-user", name: "Other", role: "MEMBER" },
      };

      // MEMBER + REVISION_REQUIRED + REVIEW_REQUIRED can resubmit
      expect(canResubmitTask(memberViewer, reviewTask)).toBe(true);

      // Unrelated MEMBER cannot resubmit
      expect(canResubmitTask(memberViewer, unrelatedReviewTask)).toBe(false);

      // MEMBER + REVISION_REQUIRED + DIRECT cannot resubmit
      expect(canResubmitTask(memberViewer, directTask)).toBe(false);

      // A responsible Admin can resubmit their own individual review Task.
      expect(canResubmitTask(makeViewer("ADMIN"), reviewTask)).toBe(true);
      expect(canResubmitTask(makeViewer("SUPER_ADMIN"), reviewTask)).toBe(false);
      expect(canResubmitTask(null, reviewTask)).toBe(false);

      // Non-REVISION_REQUIRED status cannot resubmit
      expect(canResubmitTask(memberViewer, makeTask("IN_PROGRESS", "REVIEW_REQUIRED"))).toBe(false);
    });
  });

  describe("canReviewTaskSubmission", () => {
    it("allows the Admin who currently administers the Task Team", () => {
      expect(canReviewTaskSubmission(makeViewer("ADMIN"), makeTask("SUBMITTED"))).toBe(true);
      expect(canReviewTaskSubmission(makeViewer("ADMIN"), makeTask("RESUBMITTED"))).toBe(true);
    });

    it("allows a newly appointed Team Admin over the predecessor reviewer", () => {
      const transferred: Task = {
        ...makeTask("SUBMITTED"),
        reviewer: { id: "former-admin", name: "Former Admin", role: "ADMIN" },
      };

      expect(canReviewTaskSubmission(makeViewer("ADMIN"), transferred)).toBe(true);
    });

    it("denies a former Team Admin who kept the reviewer attribution", () => {
      const formerAdmin: OperixViewer = {
        ...makeViewer("ADMIN"),
        userId: "former-admin",
        scope: { type: "ADMIN", teamIds: [] },
      };

      expect(canReviewTaskSubmission(formerAdmin, makeTask("SUBMITTED"))).toBe(false);
    });

    it("denies an Admin of another Team", () => {
      const otherAdmin: OperixViewer = {
        ...makeViewer("ADMIN"),
        scope: { type: "ADMIN", teamIds: ["team-2"] },
      };

      expect(canReviewTaskSubmission(otherAdmin, makeTask("SUBMITTED"))).toBe(false);
    });

    it("keeps the named reviewer rule for a Teamless Task", () => {
      const teamless: Task = { ...makeTask("SUBMITTED"), teamId: null, team: null };

      expect(canReviewTaskSubmission(makeViewer("ADMIN"), teamless)).toBe(true);
      expect(
        canReviewTaskSubmission(makeViewer("ADMIN"), {
          ...teamless,
          reviewer: { id: "other-admin", name: "Other Admin", role: "ADMIN" },
        }),
      ).toBe(false);
    });

    it("does not widen Super Admin authority over a Team Task", () => {
      expect(canReviewTaskSubmission(makeViewer("SUPER_ADMIN"), makeTask("SUBMITTED"))).toBe(false);

      const teamlessNamed: Task = {
        ...makeTask("SUBMITTED"),
        teamId: null,
        team: null,
        reviewer: { id: "user-test", name: "Chief", role: "SUPER_ADMIN" },
      };
      expect(canReviewTaskSubmission(makeViewer("SUPER_ADMIN"), teamlessNamed)).toBe(true);
    });

    it("blocks MEMBER, unauthenticated viewers and non-review statuses", () => {
      expect(canReviewTaskSubmission(makeViewer("MEMBER"), makeTask("SUBMITTED"))).toBe(false);
      expect(canReviewTaskSubmission(null, makeTask("SUBMITTED"))).toBe(false);
      expect(canReviewTaskSubmission(makeViewer("ADMIN"), makeTask("IN_PROGRESS"))).toBe(false);
    });
  });

  describe("canRequestSubmissionAiReview", () => {
    it("allows the current Team Admin while the Task awaits review", () => {
      expect(canRequestSubmissionAiReview(makeViewer("ADMIN"), makeTask("SUBMITTED"))).toBe(true);
      expect(canRequestSubmissionAiReview(makeViewer("ADMIN"), makeTask("RESUBMITTED"))).toBe(true);
    });

    it("follows the Team transfer for both review controls", () => {
      const formerAdmin: OperixViewer = {
        ...makeViewer("ADMIN"),
        userId: "former-admin",
        scope: { type: "ADMIN", teamIds: [] },
      };
      const transferred: Task = {
        ...makeTask("SUBMITTED"),
        reviewer: { id: "former-admin", name: "Former Admin", role: "ADMIN" },
      };

      expect(canRequestSubmissionAiReview(formerAdmin, transferred)).toBe(false);
      expect(canReviewTaskSubmission(formerAdmin, transferred)).toBe(false);
      expect(canRequestSubmissionAiReview(makeViewer("ADMIN"), transferred)).toBe(true);
      expect(canReviewTaskSubmission(makeViewer("ADMIN"), transferred)).toBe(true);
    });

    it("keeps the Teamless named reviewer path", () => {
      const teamless: Task = { ...makeTask("SUBMITTED"), teamId: null, team: null };

      expect(canRequestSubmissionAiReview(makeViewer("ADMIN"), teamless)).toBe(true);
      expect(
        canRequestSubmissionAiReview(makeViewer("ADMIN"), {
          ...teamless,
          reviewer: { id: "other-admin", name: "Other Admin", role: "ADMIN" },
        }),
      ).toBe(false);
    });

    it("denies MEMBER and unauthenticated viewers", () => {
      expect(canRequestSubmissionAiReview(makeViewer("MEMBER"), makeTask("SUBMITTED"))).toBe(false);
      expect(canRequestSubmissionAiReview(null, makeTask("SUBMITTED"))).toBe(false);
    });

    it("does not widen Super Admin authority over a Team Task", () => {
      expect(canRequestSubmissionAiReview(makeViewer("SUPER_ADMIN"), makeTask("SUBMITTED"))).toBe(
        false,
      );
    });

    it("denies DIRECT completion Tasks, which never accept submissions", () => {
      expect(
        canRequestSubmissionAiReview(makeViewer("ADMIN"), makeTask("SUBMITTED", "DIRECT")),
      ).toBe(false);
    });

    it("denies Task statuses that are not awaiting a review decision", () => {
      const blockedStatuses: Task["status"][] = [
        "PENDING",
        "ASSIGNED",
        "IN_PROGRESS",
        "UNDER_REVIEW",
        "COMPLETED",
        "REVISION_REQUIRED",
        "CANCELLED",
      ];

      for (const status of blockedStatuses) {
        expect(canRequestSubmissionAiReview(makeViewer("ADMIN"), makeTask(status))).toBe(false);
      }
    });

    it("never grants AI review where real review is denied", () => {
      for (const status of ["SUBMITTED", "RESUBMITTED"] as Task["status"][]) {
        const aiAllowed = canRequestSubmissionAiReview(makeViewer("ADMIN"), makeTask(status));
        expect(aiAllowed).toBe(canReviewTaskSubmission(makeViewer("ADMIN"), makeTask(status)));
      }

      const formerAdmin: OperixViewer = {
        ...makeViewer("ADMIN"),
        userId: "former-admin",
        scope: { type: "ADMIN", teamIds: [] },
      };
      const transferred: Task = {
        ...makeTask("SUBMITTED"),
        reviewer: { id: "former-admin", name: "Former Admin", role: "ADMIN" },
      };
      expect(canRequestSubmissionAiReview(formerAdmin, transferred)).toBe(
        canReviewTaskSubmission(formerAdmin, transferred),
      );
    });
  });

  describe("canViewTaskCore", () => {
    it("allows all roles to view task core", () => {
      expect(canViewTaskCore(makeViewer("SUPER_ADMIN"))).toBe(true);
      expect(canViewTaskCore(makeViewer("ADMIN"))).toBe(true);
      expect(canViewTaskCore(makeViewer("MEMBER"))).toBe(true);
      expect(canViewTaskCore(null)).toBe(false);
    });
  });
});

describe("Stage B3 Everyone permissions", () => {
  const adminTeamA = {
    ...makeViewer("ADMIN"),
    scope: { type: "ADMIN" as const, teamIds: ["team-a"] },
  };

  it("allows only Super Admins and Admins to use Everyone", () => {
    expect(canCreateEveryoneBatch(makeViewer("SUPER_ADMIN"))).toBe(true);
    expect(canCreateEveryoneBatch(makeViewer("ADMIN"))).toBe(true);
    expect(canCreateEveryoneBatch(makeViewer("MEMBER"))).toBe(false);
    expect(canCreateEveryoneBatch(null)).toBe(false);
  });

  it("keeps Global Everyone Super-Admin-only", () => {
    expect(canCreateGlobalEveryoneBatch(makeViewer("SUPER_ADMIN"))).toBe(true);
    expect(canCreateGlobalEveryoneBatch(makeViewer("ADMIN"))).toBe(false);
    expect(canCreateGlobalEveryoneBatch(makeViewer("MEMBER"))).toBe(false);
  });

  it("limits an Admin to a currently administered Team", () => {
    expect(canCreateTeamEveryoneBatch(adminTeamA, "team-a")).toBe(true);
    expect(canCreateTeamEveryoneBatch(adminTeamA, "team-b")).toBe(false);
    expect(canCreateTeamEveryoneBatch(adminTeamA, null)).toBe(false);
    expect(canCreateTeamEveryoneBatch(makeViewer("SUPER_ADMIN"), "team-b")).toBe(true);
    expect(canCreateTeamEveryoneBatch(makeViewer("MEMBER"), "team-a")).toBe(false);
  });
});

describe("Stage B4 release permissions", () => {
  const releasable = (overrides: Partial<Task> = {}): Task => ({
    ...makeTask("ASSIGNED"),
    scope: "GLOBAL",
    allowSelfClaim: true,
    startedAt: null,
    recurrence: null,
    responsible: { id: "user-test", name: "Responsible", role: "MEMBER" },
    ...overrides,
  });

  it("allows the responsible user to release unstarted self-claimed work", () => {
    expect(canReleaseTask(makeViewer("MEMBER"), releasable())).toBe(true);
    expect(canReleaseTask(makeViewer("ADMIN"), releasable({ scope: "GLOBAL" }))).toBe(true);
    expect(canReleaseTask(makeViewer("MEMBER"), releasable({ scope: "TEAM" }))).toBe(true);
  });

  it("never offers release for administratively assigned work", () => {
    expect(canReleaseTask(makeViewer("MEMBER"), releasable({ allowSelfClaim: false }))).toBe(false);
  });

  it("requires the caller to be the current responsible user", () => {
    expect(
      canReleaseTask(
        makeViewer("MEMBER"),
        releasable({
          responsible: { id: "someone-else", name: "Other", role: "MEMBER" },
        }),
      ),
    ).toBe(false);
    expect(canReleaseTask(makeViewer("MEMBER"), releasable({ responsible: null }))).toBe(false);
  });

  it("blocks started, completed, recurring and unscoped work", () => {
    expect(
      canReleaseTask(makeViewer("MEMBER"), releasable({ startedAt: "2026-01-02T00:00:00.000Z" })),
    ).toBe(false);
    expect(canReleaseTask(makeViewer("MEMBER"), makeTask("IN_PROGRESS"))).toBe(false);
    expect(
      canReleaseTask(
        makeViewer("MEMBER"),
        releasable({ recurrence: { id: "recurrence-1" } as Task["recurrence"] }),
      ),
    ).toBe(false);
    expect(canReleaseTask(makeViewer("MEMBER"), releasable({ scope: "INDIVIDUAL" }))).toBe(false);
    expect(canReleaseTask(makeViewer("MEMBER"), releasable({ scope: undefined }))).toBe(false);
    expect(canReleaseTask(null, releasable())).toBe(false);
  });
});

describe("Team member assignment visibility", () => {
  it("matches the Super Admin only backend assignment contract", () => {
    expect(canAssignMemberToTeam(makeViewer("SUPER_ADMIN"))).toBe(true);
    expect(canAssignMemberToTeam(makeViewer("ADMIN"))).toBe(false);
    expect(canAssignMemberToTeam(makeViewer("MEMBER"))).toBe(false);
    expect(canAssignMemberToTeam(null)).toBe(false);
  });
});

describe("Stage B1/B2 task view permissions", () => {
  it("shows Available to Members and Admins", () => {
    expect(canSeeAvailableTasks(makeViewer("MEMBER"))).toBe(true);
    expect(canSeeAvailableTasks(makeViewer("ADMIN"))).toBe(true);
    expect(canSeeAvailableTasks(makeViewer("SUPER_ADMIN"))).toBe(false);
    expect(canSeeAvailableTasks(null)).toBe(false);
  });

  it("shows the view switcher only to Members and Admins", () => {
    expect(canSwitchTaskViews(makeViewer("MEMBER"))).toBe(true);
    expect(canSwitchTaskViews(makeViewer("ADMIN"))).toBe(true);
    expect(canSwitchTaskViews(makeViewer("SUPER_ADMIN"))).toBe(false);
    expect(canSwitchTaskViews(null)).toBe(false);
  });

  it("widens claim authority only to Global work for Admins", () => {
    const claimableTask = makeTask("PENDING");
    claimableTask.allowSelfClaim = true;
    claimableTask.responsible = null;
    claimableTask.recurrence = null;

    expect(canClaimTask(makeViewer("MEMBER"), claimableTask)).toBe(true);
    expect(canClaimTask(makeViewer("ADMIN"), claimableTask)).toBe(false);
    expect(canClaimTask(makeViewer("SUPER_ADMIN"), claimableTask)).toBe(false);

    expect(
      canClaimTask(makeViewer("ADMIN"), {
        ...claimableTask,
        scope: "GLOBAL",
        teamId: null,
      }),
    ).toBe(true);
  });
});

describe("Task workflow reliability permissions", () => {
  it("allows safe cancellation only for authorized administrators on unstarted Tasks", () => {
    expect(canCancelTask(makeViewer("ADMIN"), makeTask("PENDING"))).toBe(true);
    expect(canCancelTask(makeViewer("SUPER_ADMIN"), makeTask("ASSIGNED"))).toBe(true);
    expect(
      canCancelTask(makeViewer("ADMIN"), {
        ...makeTask("ASSIGNED"),
        startedAt: "2026-01-01T00:00:00.000Z",
      }),
    ).toBe(false);
    expect(canCancelTask(makeViewer("ADMIN"), makeTask("IN_PROGRESS"))).toBe(false);
    expect(canCancelTask(makeViewer("ADMIN"), makeTask("COMPLETED"))).toBe(false);
    expect(canCancelTask(makeViewer("MEMBER"), makeTask("PENDING"))).toBe(false);
    expect(
      canCancelTask(makeViewer("ADMIN"), {
        ...makeTask("PENDING"),
        teamId: "other-team",
        team: { id: "other-team", name: "Other" },
      }),
    ).toBe(false);
    expect(canCancelTask(null, makeTask("PENDING"))).toBe(false);
  });

  it("allows recurrence management only with Task management authority", () => {
    const recurrence = {
      id: "rec-1",
      frequency: "WEEKLY" as const,
      nextOccurrenceAt: "2026-12-08T10:00:00.000Z",
      reminderLeadMinutes: null,
      distributionLeadMinutes: null,
      isActive: true,
    };
    expect(
      canManageTaskRecurrence(makeViewer("ADMIN"), { ...makeTask("PENDING"), recurrence }),
    ).toBe(true);
    expect(
      canManageTaskRecurrence(makeViewer("MEMBER"), { ...makeTask("PENDING"), recurrence }),
    ).toBe(false);
    expect(canManageTaskRecurrence(makeViewer("SUPER_ADMIN"), makeTask("PENDING"))).toBe(false);
  });

  it("allows only active Members to request Admin promotion", () => {
    expect(canRequestAdminPromotion(makeViewer("MEMBER"))).toBe(true);
    expect(canRequestAdminPromotion(makeViewer("ADMIN"))).toBe(false);
    expect(canRequestAdminPromotion(makeViewer("SUPER_ADMIN"))).toBe(false);
    expect(canRequestAdminPromotion({ ...makeViewer("MEMBER"), status: "SUSPENDED" })).toBe(false);
    expect(canRequestAdminPromotion({ ...makeViewer("MEMBER"), status: "INACTIVE" })).toBe(false);
    expect(canRequestAdminPromotion(null)).toBe(false);
  });
});
