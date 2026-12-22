import type { OperixViewer, UserRole } from "@/types/auth";
import type { Task } from "@/features/tasks/types/task.types";
import type { AttachmentResponse } from "@/features/tasks/types/task-attachment.types";
import type { Submission } from "@/features/submissions/types/submission.types";
import { MAX_TASK_ATTACHMENTS } from "@/features/tasks/utils/task-attachment-validation";

const NAV_ROLES: Record<string, UserRole[]> = {
  dashboard: ["SUPER_ADMIN", "ADMIN", "MEMBER"],
  admins: ["SUPER_ADMIN"],
  members: ["SUPER_ADMIN", "ADMIN"],
  teams: ["SUPER_ADMIN", "ADMIN"],
  tasks: ["SUPER_ADMIN", "ADMIN", "MEMBER"],
  kpi: ["SUPER_ADMIN", "ADMIN", "MEMBER"],
  documents: ["SUPER_ADMIN", "ADMIN", "MEMBER"],
  reports: ["SUPER_ADMIN", "ADMIN"],
  inventory: ["SUPER_ADMIN", "ADMIN", "MEMBER"],
  history: ["SUPER_ADMIN", "ADMIN", "MEMBER"],
  workspace: ["SUPER_ADMIN", "ADMIN", "MEMBER"],
  settings: ["SUPER_ADMIN"],
  // Todos are a private Admin/Super Admin checklist. The `/todos` page guard and
  // the backend Todo module both require SUPER_ADMIN or ADMIN, so a MEMBER must
  // not be offered a destination that would only return a permission notice.
  todos: ["SUPER_ADMIN", "ADMIN"],
  connect: ["SUPER_ADMIN", "ADMIN", "MEMBER"],
  guide: ["SUPER_ADMIN", "ADMIN", "MEMBER"],
  "open-ops": ["SUPER_ADMIN", "ADMIN", "MEMBER"],
};

export const canSeeNavigationItem = (viewer: OperixViewer | null, itemId: string): boolean => {
  if (!viewer) return false;
  return NAV_ROLES[itemId]?.includes(viewer.role) ?? true;
};

export const canViewMemberManagement = (viewer: OperixViewer | null): boolean =>
  viewer?.role === "SUPER_ADMIN" || viewer?.role === "ADMIN";

export const canCreateMember = (viewer: OperixViewer | null): boolean =>
  viewer?.role === "SUPER_ADMIN";

export const canEditMemberEmployeeId = (viewer: OperixViewer | null): boolean =>
  viewer?.role === "SUPER_ADMIN";

export const canChangeMemberStatus = (viewer: OperixViewer | null): boolean =>
  viewer?.role === "SUPER_ADMIN";

export const canViewTeamManagement = (viewer: OperixViewer | null): boolean =>
  viewer?.role === "SUPER_ADMIN" || viewer?.role === "ADMIN";

export const canCreateTeam = (viewer: OperixViewer | null): boolean =>
  viewer?.role === "SUPER_ADMIN";

export const canEditTeam = (viewer: OperixViewer | null): boolean => viewer?.role === "SUPER_ADMIN";

export const canReassignTeamAdmin = (viewer: OperixViewer | null): boolean =>
  viewer?.role === "SUPER_ADMIN";

/**
 * Backend `POST /teams/:teamId/members` is SUPER_ADMIN only; showing the action
 * to an ADMIN would only route them to a 403.
 */
export const canAssignMemberToTeam = (viewer: OperixViewer | null): boolean =>
  viewer?.role === "SUPER_ADMIN";

export const canTransferMember = (viewer: OperixViewer | null): boolean =>
  viewer?.role === "SUPER_ADMIN";

export const canViewTaskCore = (viewer: OperixViewer | null): boolean =>
  viewer?.role === "SUPER_ADMIN" || viewer?.role === "ADMIN" || viewer?.role === "MEMBER";

export const canCreateTask = (viewer: OperixViewer | null): boolean =>
  viewer?.role === "SUPER_ADMIN" || viewer?.role === "ADMIN";

export const canCreateGlobalTask = (viewer: OperixViewer | null): boolean =>
  viewer?.role === "SUPER_ADMIN";

/**
 * Stage B3 Everyone creation.
 *
 * A Super Admin may target the whole organization or a Team. An Admin may only
 * target a Team they currently administer; the Team picker is server-scoped, and
 * the backend revalidates the relationship inside the creation transaction.
 */
export const canCreateEveryoneBatch = (viewer: OperixViewer | null): boolean =>
  viewer?.role === "SUPER_ADMIN" || viewer?.role === "ADMIN";

export const canCreateGlobalEveryoneBatch = (viewer: OperixViewer | null): boolean =>
  viewer?.role === "SUPER_ADMIN";

export const canCreateTeamEveryoneBatch = (
  viewer: OperixViewer | null,
  teamId?: string | null,
): boolean => {
  if (!viewer) return false;
  if (viewer.role === "SUPER_ADMIN") return true;
  if (viewer.role !== "ADMIN" || !teamId) return false;

  return viewer.scope.type === "ADMIN" && viewer.scope.teamIds.includes(teamId);
};

/**
 * Resolves the Team a Task belongs to.
 *
 * The Task payload exposes `team: { id, name }` (a public UUID) and no
 * `teamId` field; `teamId` only appears on local and optimistic shapes. Keeping
 * the fallback is what stops a real Team bound Task from being mistaken for a
 * Teamless one.
 */
const resolveTaskTeamId = (task: Task): string | null =>
  task.teamId === undefined ? (task.team?.id ?? null) : task.teamId;

/**
 * Stage A4 administrative authority, mirroring the backend
 * `resolveTaskMutationAuthority` policy.
 *
 * - `SUPER_ADMIN` keeps organization wide authority.
 * - A Team bound Task belongs to the Admin who currently administers that Team,
 *   so a former Team Admin loses management controls immediately and a newly
 *   appointed Team Admin gains them. Historical ownership grants nothing.
 * - A Teamless Task keeps the creator rule.
 * - `MEMBER` receives no administrative authority here.
 *
 * This only shapes the interface. The API re-resolves the same rule from
 * `Team.adminId` inside its transaction, so a stale client cannot widen it.
 */
export const hasTaskManagementAuthority = (viewer: OperixViewer | null, task: Task): boolean => {
  if (!viewer) return false;
  if (viewer.role === "SUPER_ADMIN") return true;
  if (viewer.role !== "ADMIN") return false;

  const teamId = resolveTaskTeamId(task);

  if (teamId !== null) {
    // Fail closed when a viewer arrives without a scope (for example a partially
    // hydrated session): the API is authoritative either way.
    if (viewer.scope?.type !== "ADMIN") return false;
    return viewer.scope.teamIds.includes(teamId);
  }

  return (task.owner?.id ?? task.createdById) === viewer.userId;
};

export const canEditTaskDefinition = (viewer: OperixViewer | null, task: Task): boolean => {
  if (!hasTaskManagementAuthority(viewer, task)) return false;

  const lifecycleEditable =
    task.status === "PENDING" || (task.status === "ASSIGNED" && task.startedAt === null);
  const distributionUnlocked = !(task.scope === "GLOBAL" && task.distribution?.status === "SENT");

  return lifecycleEditable && distributionUnlocked;
};

export const canAssignTask = (viewer: OperixViewer | null, task?: Task): boolean => {
  if (!viewer) return false;
  if (viewer.role === "SUPER_ADMIN") return true;
  if (viewer.role !== "ADMIN") return false;

  // Creation-time guard: there is no Task yet, so no Team to consult.
  if (!task) return true;

  return hasTaskManagementAuthority(viewer, task);
};

export const canClaimTask = (viewer: OperixViewer | null, task: Task): boolean => {
  if (!viewer) return false;

  // Stage B2: an ADMIN may claim organization-wide work only. Claiming is
  // execution, never administration, so TEAM and INDIVIDUAL stay Member-only.
  const roleCanClaim =
    viewer.role === "MEMBER" || (viewer.role === "ADMIN" && task.scope === "GLOBAL");

  return (
    roleCanClaim &&
    Boolean(task.allowSelfClaim) &&
    task.status === "PENDING" &&
    task.responsible == null &&
    task.recurrence == null
  );
};

export const canStartTask = (viewer: OperixViewer | null, task: Task): boolean =>
  Boolean(viewer) && task.status === "ASSIGNED" && task.responsible?.id === viewer?.userId;

/**
 * Voluntary release (Stage B4).
 *
 * Only the current responsible user may give back work they personally claimed.
 * Every clause mirrors the backend policy: unstarted `ASSIGNED`, non-recurring,
 * explicit GLOBAL/TEAM scope, and the `allowSelfClaim` claim-provenance flag that
 * every administrative assignment writer clears. Without that last clause the UI
 * would offer Release for administratively assigned work the API refuses.
 */
export const canReleaseTask = (viewer: OperixViewer | null, task: Task): boolean => {
  if (!viewer) return false;
  if (!task.responsible?.id || task.responsible.id !== viewer.userId) return false;
  if (task.status !== "ASSIGNED") return false;
  if (task.startedAt != null) return false;
  if (task.recurrence != null) return false;
  if (task.allowSelfClaim !== true) return false;

  return task.scope === "GLOBAL" || task.scope === "TEAM";
};

export const canDirectCompleteTask = (viewer: OperixViewer | null, task: Task): boolean => {
  if (!viewer) return false;
  if (task.completionMode !== "DIRECT" || task.status !== "IN_PROGRESS") {
    return false;
  }

  if (task.responsible?.id === viewer.userId) {
    return true;
  }

  // Super Admin can complete any task directly (both GLOBAL and TEAM)
  if (viewer.role === "SUPER_ADMIN") {
    return true;
  }

  if (task.scope !== "TEAM") {
    return false;
  }

  // For TEAM tasks, Admin can complete if within their assigned teams
  if (viewer.role === "ADMIN") {
    const teamId = task.teamId ?? task.team?.id;
    if (viewer.scope.type === "ADMIN" && teamId) {
      return viewer.scope.teamIds.includes(teamId);
    }
    return false;
  }

  return false;
};

export const canToggleSelfClaim = (viewer: OperixViewer | null, task?: Task): boolean => {
  if (!viewer) return false;
  if (viewer.role !== "SUPER_ADMIN" && viewer.role !== "ADMIN") return false;

  if (task) {
    if (!hasTaskManagementAuthority(viewer, task)) return false;
    if (task.recurrence != null) return false;
    if (task.status !== "PENDING" || task.responsible != null) return false;
  }

  return true;
};

export const isTaskAttachmentLifecycleEditable = (task: Task): boolean =>
  task.status === "PENDING" ||
  (task.status === "ASSIGNED" && task.startedAt === null) ||
  task.status === "IN_PROGRESS";

/**
 * Responsible-user attachment participation.
 *
 * A MEMBER is a responsible participant on any scope they can hold; an ADMIN is
 * one only on INDIVIDUAL work (Stage A) and, from Stage B2, on a GLOBAL Task.
 * An ADMIN responsible on a GLOBAL Task keeps the Member rules exactly: same
 * lifecycle window, uploader-scoped deletion, post-distribution exception. It
 * never implies administrative Task authority.
 */
const isResponsibleTaskUser = (viewer: OperixViewer, task: Task): boolean =>
  (viewer.role === "MEMBER" ||
    (viewer.role === "ADMIN" && (task.scope === "INDIVIDUAL" || task.scope === "GLOBAL"))) &&
  Boolean(task.responsible?.id && task.responsible.id === viewer.userId);

export const canUploadTaskAttachment = (viewer: OperixViewer | null, task: Task): boolean => {
  if (!viewer) return false;

  if (!isTaskAttachmentLifecycleEditable(task)) {
    return false;
  }

  if (isResponsibleTaskUser(viewer, task)) {
    return true;
  }

  const distributionUnlocked = task.distribution?.status !== "SENT";

  return hasTaskManagementAuthority(viewer, task) && distributionUnlocked;
};

export const canDeleteTaskAttachment = (
  viewer: OperixViewer | null,
  task: Task,
  attachment: AttachmentResponse,
): boolean => {
  if (!viewer) return false;

  if (!isTaskAttachmentLifecycleEditable(task)) {
    return false;
  }

  const hasAuthority = hasTaskManagementAuthority(viewer, task);
  const responsibleUser = isResponsibleTaskUser(viewer, task);

  if (responsibleUser) {
    const uploaderId = attachment.file.uploadedBy?.id ?? attachment.file.uploadedById;
    return Boolean(uploaderId && uploaderId === viewer.userId);
  }

  const distributionUnlocked = task.distribution?.status !== "SENT";

  return hasAuthority && distributionUnlocked;
};

export type TaskAttachmentUploadUnavailableReason =
  | "NOT_AUTHORIZED"
  | "NOT_RESPONSIBLE"
  | "LIFECYCLE_LOCKED"
  | "DISTRIBUTION_LOCKED"
  | "LIMIT_REACHED";

export type TaskAttachmentUploadState =
  | { canUpload: true; reason: "ALLOWED" }
  | { canUpload: false; reason: TaskAttachmentUploadUnavailableReason };

export const getTaskAttachmentUploadState = (
  viewer: OperixViewer | null,
  task: Task,
  attachmentCount: number,
): TaskAttachmentUploadState => {
  if (!viewer) {
    return { canUpload: false, reason: "NOT_AUTHORIZED" };
  }

  const hasAuthority = hasTaskManagementAuthority(viewer, task);
  const responsibleUser = isResponsibleTaskUser(viewer, task);

  if (!hasAuthority && !responsibleUser) {
    return {
      canUpload: false,
      reason: viewer.role === "MEMBER" ? "NOT_RESPONSIBLE" : "NOT_AUTHORIZED",
    };
  }

  if (!isTaskAttachmentLifecycleEditable(task)) {
    return { canUpload: false, reason: "LIFECYCLE_LOCKED" };
  }

  if (!responsibleUser && task.distribution?.status === "SENT") {
    return { canUpload: false, reason: "DISTRIBUTION_LOCKED" };
  }

  if (attachmentCount >= MAX_TASK_ATTACHMENTS) {
    return { canUpload: false, reason: "LIMIT_REACHED" };
  }

  return { canUpload: true, reason: "ALLOWED" };
};

export const canSubmitTask = (viewer: OperixViewer | null, task: Task): boolean =>
  (viewer?.role === "MEMBER" || viewer?.role === "ADMIN") &&
  task.responsible?.id === viewer.userId &&
  task.status === "IN_PROGRESS" &&
  task.completionMode === "REVIEW_REQUIRED";

export const canResubmitTask = (viewer: OperixViewer | null, task: Task): boolean =>
  (viewer?.role === "MEMBER" || viewer?.role === "ADMIN") &&
  task.responsible?.id === viewer.userId &&
  task.status === "REVISION_REQUIRED" &&
  task.completionMode === "REVIEW_REQUIRED";

/**
 * Stage A3-R1 reviewer authority.
 *
 * A Task that belongs to a Team is reviewed by the Admin who currently
 * administers that Team; the stored `reviewer` object is attribution only, so a
 * former Team Admin loses the controls the moment the Team is handed over and a
 * newly appointed Team Admin gains them. A Teamless Task keeps the named-reviewer
 * rule.
 *
 * Super Admin authority is not widened: a Team is always administered by an
 * ADMIN, so a Super Admin holds Team review authority only through the Teamless
 * named-reviewer path, exactly as the backend enforces it.
 */
export const hasReviewAuthority = (viewer: OperixViewer | null, task: Task): boolean => {
  if (!viewer) return false;

  const teamId = resolveTaskTeamId(task);

  if (teamId !== null) {
    return (
      viewer.role === "ADMIN" &&
      viewer.scope.type === "ADMIN" &&
      viewer.scope.teamIds.includes(teamId)
    );
  }

  return Boolean(task.reviewer?.id && task.reviewer.id === viewer.userId);
};

export const canReviewTaskSubmission = (viewer: OperixViewer | null, task: Task): boolean =>
  (viewer?.role === "SUPER_ADMIN" || viewer?.role === "ADMIN") &&
  hasReviewAuthority(viewer, task) &&
  (task.status === "SUBMITTED" || task.status === "RESUBMITTED");

export type SubmissionEditState =
  | { canEdit: true }
  | {
      canEdit: false;
      reason: "NOT_AUTHORIZED" | "NOT_LATEST" | "WORKFLOW_LOCKED" | "DEADLINE_PASSED";
    };

/**
 * Submission author-only editing.
 *
 * Only the original author who is still the current responsible user may edit
 * an unreviewed, latest, in-window submission. Reviewers (including a Super
 * Admin reviewing the work) have no override: review authority is separate from
 * submission authorship.
 */
export const getSubmissionEditState = (
  viewer: OperixViewer | null,
  task: Task,
  submission: Submission,
  isLatest: boolean,
  now = new Date(),
): SubmissionEditState => {
  if (!viewer) return { canEdit: false, reason: "NOT_AUTHORIZED" };
  if (!isLatest) return { canEdit: false, reason: "NOT_LATEST" };
  if (task.status !== "SUBMITTED" && task.status !== "RESUBMITTED") {
    return { canEdit: false, reason: "WORKFLOW_LOCKED" };
  }

  const dueAt = task.dueAt ? new Date(task.dueAt) : null;
  const deadlinePassed = Boolean(dueAt && now.getTime() >= dueAt.getTime());

  const isOriginalSubmitter = submission.submittedById === viewer.userId;
  const isCurrentResponsible = task.responsible?.id === viewer.userId;
  const isEligibleRole = viewer.role === "MEMBER" || viewer.role === "ADMIN";
  if (!isEligibleRole || !isOriginalSubmitter || !isCurrentResponsible) {
    return { canEdit: false, reason: "NOT_AUTHORIZED" };
  }

  if (deadlinePassed) {
    return { canEdit: false, reason: "DEADLINE_PASSED" };
  }

  return { canEdit: true };
};

/**
 * Safe cancellation mirrors the backend: administrative authority over a Task
 * that has not started and therefore has no submission/review history.
 */
export const canCancelTask = (viewer: OperixViewer | null, task: Task): boolean => {
  if (!viewer) return false;
  if (viewer.role !== "SUPER_ADMIN" && viewer.role !== "ADMIN") return false;
  if (!hasTaskManagementAuthority(viewer, task)) return false;
  if (task.cancelledAt != null) return false;
  if (task.status === "PENDING") return true;
  return task.status === "ASSIGNED" && task.startedAt === null;
};

/** Recurrence settings are managed by the same authority as the Task definition. */
export const canManageTaskRecurrence = (viewer: OperixViewer | null, task: Task): boolean =>
  Boolean(task.recurrence) && hasTaskManagementAuthority(viewer, task);

/** Only an active Member is eligible to request Admin access. */
export const canRequestAdminPromotion = (viewer: OperixViewer | null): boolean =>
  viewer?.role === "MEMBER" && viewer.status === "ACTIVE";

/**
 * Step 30 advisory AI review mirrors real review authority: the current Team
 * Admin for a Team bound Task, or the named reviewer of a Teamless Task, on a
 * review-required Task that is awaiting a review decision. The backend gates on
 * the same rule, so this check cannot grant more than the review endpoint does.
 */
export const canRequestSubmissionAiReview = (viewer: OperixViewer | null, task: Task): boolean => {
  if (viewer?.role !== "ADMIN" && viewer?.role !== "SUPER_ADMIN") return false;
  if (!hasReviewAuthority(viewer, task)) return false;
  if (task.completionMode !== "REVIEW_REQUIRED") return false;
  if (task.status !== "SUBMITTED" && task.status !== "RESUBMITTED") return false;

  return true;
};

export const canFilterTasksByTeam = (viewer: OperixViewer | null): boolean =>
  viewer?.role === "SUPER_ADMIN";

export const canFilterTasksByAssignedMember = (viewer: OperixViewer | null): boolean =>
  viewer?.role === "SUPER_ADMIN" || viewer?.role === "ADMIN";

/**
 * Stage B2 availability.
 *
 * A Member can always reach an Available view; an Admin now can too because
 * GLOBAL claiming is permitted. TEAM/INDIVIDUAL claiming stays Member-only, so
 * the view itself is safe for both roles.
 */
export const canSeeAvailableTasks = (viewer: OperixViewer | null): boolean =>
  viewer?.role === "MEMBER" || viewer?.role === "ADMIN";

/** The view switcher exists only where more than one view is meaningful. */
export const canSwitchTaskViews = (viewer: OperixViewer | null): boolean =>
  viewer?.role === "MEMBER" || viewer?.role === "ADMIN";

export const canViewAdminTodos = (viewer: OperixViewer | null): boolean =>
  viewer?.role === "SUPER_ADMIN" || viewer?.role === "ADMIN";

export const canManageDistribution = (viewer: OperixViewer | null): boolean =>
  viewer?.role === "SUPER_ADMIN" || viewer?.role === "ADMIN";
