"use client";

import type { TaskPriority, TaskStatus } from "../../types/task.types";
import { TaskDetailGlyph } from "./task-detail-glyphs";
import { taskDetailToneChip } from "./task-detail-surface";
import {
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  getTaskPriorityGlyph,
  getTaskPriorityTone,
  getTaskStatusGlyph,
  getTaskStatusTone,
} from "./task-detail-view";

const PILL_BASE =
  "inline-flex h-6 items-center gap-1.5 rounded-full border px-2.5 text-[11px] leading-none font-semibold whitespace-nowrap";

export const TaskStatusPill = ({
  status,
  className = "",
}: {
  status: TaskStatus;
  className?: string;
}) => (
  <span
    className={`${PILL_BASE} ${taskDetailToneChip[getTaskStatusTone(status)]} ${className}`}
    data-task-status-pill={status}
  >
    <TaskDetailGlyph kind={getTaskStatusGlyph(status)} size={12} strokeWidth={2.1} />
    {TASK_STATUS_LABELS[status] ?? status}
  </span>
);

export const TaskPriorityPill = ({
  priority,
  className = "",
}: {
  priority: TaskPriority;
  className?: string;
}) => (
  <span
    className={`${PILL_BASE} ${taskDetailToneChip[getTaskPriorityTone(priority)]} ${className}`}
    data-task-priority-pill={priority}
  >
    <TaskDetailGlyph kind={getTaskPriorityGlyph(priority)} size={12} strokeWidth={2.1} />
    {TASK_PRIORITY_LABELS[priority] ?? priority}
  </span>
);
