"use client";

import type { ReactNode } from "react";
import { formatDisplayDate } from "@/utils/date";
import { TASK_DETAILS_STRINGS } from "@/utils/task-strings";
import type { Task } from "../../types/task.types";
import { TaskDetailGlyph } from "./task-detail-glyphs";
import { TaskDetailPanel } from "./TaskDetailPanel";
import { taskDetailFieldLabel } from "./task-detail-surface";
import { formatOptionalTaskDate } from "./task-detail-view";

const MetaRow = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-line-subtle py-[5px] last:border-b-0 last:pb-0">
    <dt className={taskDetailFieldLabel}>{label}</dt>
    <dd className="m-0 min-w-0 text-right text-[12px] leading-snug font-semibold tabular-nums text-ink">
      {children}
    </dd>
  </div>
);

/**
 * Lifecycle & Timeline: real due/start/completion/cancellation/recurrence Dates.
 * Nothing is derived beyond the backend's own `isOverdue` flag.
 */
export const TaskLifecyclePanel = ({
  task,
  canEditRecurrence = false,
  onEditRecurrence,
}: {
  task: Task;
  canEditRecurrence?: boolean;
  onEditRecurrence?: () => void;
}) => (
  <TaskDetailPanel
    glyph="calendar"
    title={TASK_DETAILS_STRINGS.sections.lifecycle}
    bodyClassName="px-4 pt-3 pb-3.5"
  >
    <dl className="m-0 flex min-w-0 flex-col">
      <div className="rounded-[10px] border border-brand/35 bg-brand-soft px-3 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <dt className="m-0 flex items-center gap-1.5 text-[10.5px] leading-none font-semibold tracking-[0.07em] text-brand uppercase">
            <TaskDetailGlyph kind="calendar" size={13} strokeWidth={2} />
            {TASK_DETAILS_STRINGS.metadata.dueDate}
          </dt>
          <dd className="m-0 flex flex-wrap items-center justify-end gap-2 text-[12.5px] leading-tight font-bold tabular-nums text-ink">
            <span data-task-due-date="">{formatOptionalTaskDate(task.dueAt)}</span>
            {task.isOverdue && (
              <span className="inline-flex h-5 items-center rounded-[5px] border border-critical/40 bg-critical/10 px-1.5 text-[9.5px] leading-none font-bold tracking-wide text-critical uppercase">
                {TASK_DETAILS_STRINGS.badges.overdue}
              </span>
            )}
          </dd>
        </div>
      </div>

      <div className="mt-1 flex min-w-0 flex-col">
        <MetaRow label={TASK_DETAILS_STRINGS.metadata.startedAt}>
          {formatOptionalTaskDate(task.startedAt)}
        </MetaRow>

        {task.completedAt && (
          <MetaRow label={TASK_DETAILS_STRINGS.metadata.completedAt}>
            {formatOptionalTaskDate(task.completedAt)}
          </MetaRow>
        )}

        {task.cancelledAt && (
          <MetaRow label={TASK_DETAILS_STRINGS.metadata.cancelledAt}>
            <span className="text-critical">{formatOptionalTaskDate(task.cancelledAt)}</span>
          </MetaRow>
        )}

        <MetaRow label={TASK_DETAILS_STRINGS.metadata.createdAt}>
          {formatDisplayDate(task.createdAt)}
        </MetaRow>

        <MetaRow label={TASK_DETAILS_STRINGS.metadata.updatedAt}>
          {formatDisplayDate(task.updatedAt)}
        </MetaRow>

        {task.recurrence && (
          <MetaRow label={TASK_DETAILS_STRINGS.metadata.recurrence}>
            <span className="flex flex-col items-end gap-0.5">
              <span>
                {task.recurrence.frequency === "WEEKLY"
                  ? TASK_DETAILS_STRINGS.metadata.recurrenceWeekly
                  : TASK_DETAILS_STRINGS.metadata.recurrenceMonthly}
              </span>
              {task.recurrence.nextOccurrenceAt && (
                <span className="text-[10.5px] font-normal text-ink-muted">
                  {TASK_DETAILS_STRINGS.metadata.nextOccurrence}:{" "}
                  {formatDisplayDate(task.recurrence.nextOccurrenceAt)}
                </span>
              )}
              <span className="text-[10.5px] font-normal text-ink-muted">
                {task.recurrence.reminderLeadMinutes === null
                  ? "Deadline reminders off"
                  : "Deadline reminders on"}
              </span>
            </span>
          </MetaRow>
        )}
      </div>
    </dl>
    {task.recurrence && canEditRecurrence && onEditRecurrence && (
      <button
        type="button"
        onClick={onEditRecurrence}
        className="mt-3 inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-[8px] border border-line bg-field px-3 text-[11.5px] font-semibold text-ink transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
      >
        <TaskDetailGlyph kind="calendar" size={13} />
        {TASK_DETAILS_STRINGS.actions.editRecurrence}
      </button>
    )}
  </TaskDetailPanel>
);
