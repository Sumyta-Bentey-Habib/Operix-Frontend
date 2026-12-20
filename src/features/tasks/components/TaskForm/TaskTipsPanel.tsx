"use client";

import { CheckCircleIcon, ShieldCheckIcon } from "@/components/icons";
import { TASK_CREATE_STRINGS } from "@/utils/task-strings";
import { TaskAsidePanel } from "./TaskFormSegmented";

/**
 * Static authoring guidance.
 *
 * These are product rules, not measurements: they describe how the Task model
 * actually behaves (due dates drive overdue, direct assignment locks
 * responsibility, open claim is self-claimable), so the card stays truthful even
 * as the form state changes.
 */
export const TaskTipsPanel = () => (
  <TaskAsidePanel
    id="tips"
    title={TASK_CREATE_STRINGS.tips.title}
    icon={<ShieldCheckIcon size={16} />}
    className="border-brand/25 bg-brand-soft/40 dark:bg-linear-to-b dark:from-brand/10 dark:to-transparent"
  >
    <ul className="flex min-w-0 flex-col gap-1">
      {TASK_CREATE_STRINGS.tips.items.map((tip) => (
        <li
          key={tip}
          className="flex items-start gap-1.5 text-[11px] leading-tight text-ink-secondary"
        >
          <CheckCircleIcon size={12} className="mt-px shrink-0 text-positive" aria-hidden="true" />
          <span>{tip}</span>
        </li>
      ))}
    </ul>
  </TaskAsidePanel>
);
