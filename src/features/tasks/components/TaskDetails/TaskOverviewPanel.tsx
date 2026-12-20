"use client";

import { TASK_DETAILS_STRINGS } from "@/utils/task-strings";
import type { Task } from "../../types/task.types";
import { TaskDetailPanel } from "./TaskDetailPanel";
import { taskDetailFieldLabel } from "./task-detail-surface";

/**
 * Task Overview: only the two supported long-form fields. Long descriptions and
 * remarks wrap normally and grow the page instead of being clipped.
 */
export const TaskOverviewPanel = ({ task }: { task: Task }) => (
  <TaskDetailPanel
    glyph="file"
    title={TASK_DETAILS_STRINGS.sections.overview}
    bodyClassName="gap-3 px-4 pt-3 pb-3.5"
  >
    <section className="flex min-w-0 flex-col gap-1.5">
      <h3 className={taskDetailFieldLabel}>{TASK_DETAILS_STRINGS.sections.description}</h3>
      {task.description ? (
        <p className="m-0 text-[13px] leading-relaxed wrap-anywhere whitespace-pre-wrap text-ink">
          {task.description}
        </p>
      ) : (
        <p className="m-0 text-[12.5px] leading-relaxed text-ink-muted italic">
          {TASK_DETAILS_STRINGS.metadata.noDescription}
        </p>
      )}
    </section>

    <div aria-hidden="true" className="h-px w-full bg-line-subtle" />

    <section className="flex min-w-0 flex-col gap-1.5">
      <h3 className={taskDetailFieldLabel}>{TASK_DETAILS_STRINGS.sections.remarks}</h3>
      {task.remarks ? (
        <p className="m-0 text-[12.5px] leading-relaxed wrap-anywhere whitespace-pre-wrap text-ink-secondary">
          {task.remarks}
        </p>
      ) : (
        <p className="m-0 text-[12.5px] leading-relaxed text-ink-muted italic">
          {TASK_DETAILS_STRINGS.metadata.noRemarks}
        </p>
      )}
    </section>
  </TaskDetailPanel>
);
