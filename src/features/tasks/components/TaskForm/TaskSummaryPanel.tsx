"use client";

import type { ReactNode } from "react";
import {
  CalendarIcon,
  ContactsIcon,
  ClockIcon,
  HistoryIcon,
  TodoIcon,
  WorkspaceIcon,
} from "@/components/icons";
import type { TaskPriority } from "../../types/task.types";
import { TASK_CREATE_STRINGS } from "@/utils/task-strings";
import { priorityDotClass } from "./task-priority";
import { taskHelper, taskSummaryEmpty, taskSummaryRow } from "./task-form-surface";
import { TaskAsidePanel } from "./TaskFormSegmented";

export interface TaskSummaryPanelProps {
  title: string;
  assignee: string | null;
  assigneeHint: string | null;
  team: string | null;
  priority: TaskPriority;
  dueAt: string;
  dueLabel: string | null;
  recurrenceLabel: string;
  /** Optional layout hook, used to let the summary absorb spare column height. */
  className?: string;
}

const SummaryRow = ({
  field,
  icon,
  label,
  children,
}: {
  field: string;
  icon: ReactNode;
  label: string;
  children: ReactNode;
}) => (
  <div data-task-summary={field} className={`${taskSummaryRow} xl:grow`}>
    <dt className="flex min-w-0 items-center gap-1.5 text-[11px] font-medium text-ink-secondary">
      <span aria-hidden="true" className="shrink-0 text-ink-muted">
        {icon}
      </span>
      {label}
    </dt>
    <dd className="min-w-0 truncate text-right text-[11.5px] font-semibold text-ink">{children}</dd>
  </div>
);

const Empty = () => <span className={taskSummaryEmpty}>{TASK_CREATE_STRINGS.summary.notSet}</span>;

/**
 * Live preview of the values the form will submit.
 *
 * Every row is derived from real form state; nothing here is estimated. An empty
 * field shows an absence marker instead of a plausible-looking default.
 */
export const TaskSummaryPanel = ({
  title,
  assignee,
  assigneeHint,
  team,
  priority,
  dueAt,
  dueLabel,
  recurrenceLabel,
  className = "",
}: TaskSummaryPanelProps) => {
  const trimmedTitle = title.trim();
  const priorityLabel = TASK_CREATE_STRINGS.priorities[priority].label;

  return (
    <TaskAsidePanel
      id="summary"
      title={TASK_CREATE_STRINGS.summary.title}
      note={TASK_CREATE_STRINGS.summary.subtitle}
      icon={<WorkspaceIcon size={16} />}
      className={className}
    >
      <dl className="flex min-w-0 flex-col xl:grow">
        <SummaryRow
          field="title"
          icon={<TodoIcon size={13} />}
          label={TASK_CREATE_STRINGS.summary.titleLabel}
        >
          {trimmedTitle ? trimmedTitle : <Empty />}
        </SummaryRow>

        <SummaryRow
          field="assignee"
          icon={<ContactsIcon size={13} />}
          label={TASK_CREATE_STRINGS.summary.assignee}
        >
          {assignee ? assignee : <Empty />}
        </SummaryRow>

        <SummaryRow
          field="team"
          icon={<WorkspaceIcon size={13} />}
          label={TASK_CREATE_STRINGS.summary.team}
        >
          {team ? team : <Empty />}
        </SummaryRow>

        <SummaryRow
          field="priority"
          icon={
            <span
              aria-hidden="true"
              className={`size-2 rounded-full ${priorityDotClass[priority]}`}
            />
          }
          label={TASK_CREATE_STRINGS.summary.priority}
        >
          <span className="rounded-full border border-line bg-field px-2 py-0.5 text-[11px]">
            {priorityLabel}
          </span>
        </SummaryRow>

        <SummaryRow
          field="due"
          icon={<CalendarIcon size={13} />}
          label={TASK_CREATE_STRINGS.summary.dueDate}
        >
          {dueAt ? (dueLabel ?? dueAt) : <Empty />}
        </SummaryRow>

        <SummaryRow
          field="recurrence"
          icon={<HistoryIcon size={13} />}
          label={TASK_CREATE_STRINGS.summary.recurrence}
        >
          {recurrenceLabel}
        </SummaryRow>
      </dl>

      {assigneeHint ? (
        <p className={`flex items-start gap-1.5 ${taskHelper}`}>
          <ClockIcon size={12} className="mt-0.5 shrink-0" />
          <span>{assigneeHint}</span>
        </p>
      ) : null}
    </TaskAsidePanel>
  );
};
