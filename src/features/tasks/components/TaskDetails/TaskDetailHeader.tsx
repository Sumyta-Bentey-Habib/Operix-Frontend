"use client";

import Link from "next/link";
import {
  canAssignTask,
  canCancelTask,
  canClaimTask,
  canDirectCompleteTask,
  canEditTaskDefinition,
  canReleaseTask,
  canStartTask,
} from "@/lib/auth/permissions";
import type { OperixViewer } from "@/types/auth";
import { TASK_DETAILS_STRINGS } from "@/utils/task-strings";
import type { Task } from "../../types/task.types";
import { TaskStartButton } from "../TaskStartButton";
import { TaskDetailGlyph } from "./task-detail-glyphs";
import { TaskPriorityPill, TaskStatusPill } from "./TaskDetailPills";
import {
  taskDetailCompactControl,
  taskDetailPrimaryControl,
  taskDetailToneChip,
} from "./task-detail-surface";

export interface TaskDetailHeaderProps {
  task: Task;
  viewer: OperixViewer;
  pending: {
    claim: boolean;
    selfClaim: boolean;
    start: boolean;
    release: boolean;
    cancel?: boolean;
  };
  onEdit: () => void;
  onAssign: () => void;
  onCancel: () => void;
  onClaim: () => void;
  onEnableSelfClaim: () => void;
  onStart: () => void;
  onRelease: () => void;
  onComplete: () => void;
}

const metaPill =
  "inline-flex h-6 items-center rounded-full border border-line bg-field px-2.5 text-[11px] leading-none font-semibold whitespace-nowrap text-ink-secondary";

/**
 * Compact Task identity header: breadcrumb, back link, Task title with real
 * status/priority/scope badges and the authorised lifecycle actions. Every
 * action keeps its existing permission helper and handler.
 */
export const TaskDetailHeader = ({
  task,
  viewer,
  pending,
  onEdit,
  onAssign,
  onCancel,
  onClaim,
  onEnableSelfClaim,
  onStart,
  onRelease,
  onComplete,
}: TaskDetailHeaderProps) => {
  const canEnableLegacyGlobalSelfClaim =
    viewer.role === "SUPER_ADMIN" &&
    task.scope === "GLOBAL" &&
    task.status === "PENDING" &&
    !task.responsible &&
    !task.recurrence &&
    !task.allowSelfClaim;

  const showAssign =
    canAssignTask(viewer, task) && (task.status === "PENDING" || task.status === "ASSIGNED");
  const assignLabel = task.responsible
    ? TASK_DETAILS_STRINGS.actions.reassignTask
    : TASK_DETAILS_STRINGS.actions.assignTask;

  return (
    <header className="flex min-w-0 flex-col gap-2.5" data-task-header="">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <nav
          aria-label="Breadcrumb"
          className="flex min-w-0 items-center gap-1.5 text-[11px] text-ink-muted"
        >
          <Link href="/dashboard" className="font-medium transition-colors hover:text-ink">
            {TASK_DETAILS_STRINGS.breadcrumbs.dashboard}
          </Link>
          <span aria-hidden="true">›</span>
          <Link href="/tasks" className="font-medium transition-colors hover:text-ink">
            {TASK_DETAILS_STRINGS.breadcrumbs.tasks}
          </Link>
        </nav>

        <Link
          href="/tasks"
          className={`${taskDetailCompactControl} text-ink-secondary hover:text-ink`}
        >
          <TaskDetailGlyph kind="arrow-left" size={13} />
          <span>{TASK_DETAILS_STRINGS.navigation.backToTasks}</span>
        </Link>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2.5">
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="text-[11px] leading-none font-bold tracking-[0.12em] text-brand uppercase">
            {TASK_DETAILS_STRINGS.eyebrow}
          </span>
          <h1 className="m-0 max-w-full text-[1.75rem] leading-tight font-bold tracking-[-0.02em] wrap-anywhere text-ink">
            {task.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2" data-task-badges="">
            {task.scope === "GLOBAL" && (
              <span className={metaPill}>{TASK_DETAILS_STRINGS.metadata.scopeGlobal}</span>
            )}
            {task.recurrence && (
              <span className={metaPill}>
                {TASK_DETAILS_STRINGS.badges.recurring}:{" "}
                {task.recurrence.frequency === "WEEKLY"
                  ? TASK_DETAILS_STRINGS.metadata.recurrenceWeekly
                  : TASK_DETAILS_STRINGS.metadata.recurrenceMonthly}
              </span>
            )}
            {task.allowSelfClaim && task.status === "PENDING" && (
              <span className={metaPill}>{TASK_DETAILS_STRINGS.badges.selfClaim}</span>
            )}
            <TaskStatusPill status={task.status} />
            <TaskPriorityPill priority={task.priority} />
            {task.isOverdue && (
              <span
                className={`inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-[11px] leading-none font-semibold whitespace-nowrap uppercase ${taskDetailToneChip.critical}`}
              >
                <TaskDetailGlyph kind="alert" size={12} strokeWidth={2.1} />
                {TASK_DETAILS_STRINGS.badges.overdue}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2" data-task-actions="">
          {canEditTaskDefinition(viewer, task) && (
            <button type="button" className={taskDetailPrimaryControl} onClick={onEdit}>
              <TaskDetailGlyph kind="edit" size={14} />
              Edit Task
            </button>
          )}
          {showAssign && (
            <button type="button" className={taskDetailPrimaryControl} onClick={onAssign}>
              <TaskDetailGlyph kind="user-plus" size={15} />
              {assignLabel}
            </button>
          )}
          {canCancelTask(viewer, task) && (
            <button
              type="button"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-[9px] border border-critical/45 bg-critical/10 px-3.5 text-[12.5px] font-semibold text-critical transition-colors hover:bg-critical/15 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60"
              onClick={onCancel}
              disabled={pending.cancel}
              aria-busy={pending.cancel}
            >
              <TaskDetailGlyph kind="alert" size={14} />
              {pending.cancel
                ? TASK_DETAILS_STRINGS.actions.cancelling
                : TASK_DETAILS_STRINGS.actions.cancelTask}
            </button>
          )}
          {canClaimTask(viewer, task) && (
            <button
              type="button"
              className={taskDetailPrimaryControl}
              onClick={onClaim}
              disabled={pending.claim}
            >
              <TaskDetailGlyph kind="flag" size={14} />
              {pending.claim
                ? TASK_DETAILS_STRINGS.actions.claiming
                : TASK_DETAILS_STRINGS.actions.claimTask}
            </button>
          )}
          {canEnableLegacyGlobalSelfClaim && (
            <button
              type="button"
              className={taskDetailPrimaryControl}
              onClick={onEnableSelfClaim}
              disabled={pending.selfClaim}
            >
              <TaskDetailGlyph kind="shield" size={14} />
              {pending.selfClaim
                ? TASK_DETAILS_STRINGS.actions.enablingSelfClaim
                : TASK_DETAILS_STRINGS.actions.enableSelfClaim}
            </button>
          )}
          {canStartTask(viewer, task) && (
            <TaskStartButton
              pending={pending.start}
              onStart={onStart}
              className={taskDetailPrimaryControl}
            />
          )}
          {canReleaseTask(viewer, task) && (
            <button
              type="button"
              className={taskDetailCompactControl}
              onClick={onRelease}
              disabled={pending.release}
              aria-busy={pending.release}
            >
              <TaskDetailGlyph kind="undo" size={14} />
              {pending.release
                ? TASK_DETAILS_STRINGS.actions.releasing
                : TASK_DETAILS_STRINGS.actions.releaseTask}
            </button>
          )}
          {canDirectCompleteTask(viewer, task) && (
            <button type="button" className={taskDetailPrimaryControl} onClick={onComplete}>
              <TaskDetailGlyph kind="check-circle" size={14} />
              {TASK_DETAILS_STRINGS.actions.completeTask}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
