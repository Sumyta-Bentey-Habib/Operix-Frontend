"use client";

import Link from "next/link";
import { ClockIcon } from "@/components/icons";
import { canAssignTask, canClaimTask, canStartTask } from "@/lib/auth/permissions";
import type { OperixViewer } from "@/types/auth";
import { formatDisplayDate } from "@/utils/date";
import { obfuscateId } from "@/utils/id-obfuscator";
import { TASK_ROLE_LABELS, TASK_TABLE_STRINGS } from "@/utils/task-strings";
import type { Task } from "../../types/task.types";
import { TaskPriorityBadge } from "../TaskPriorityBadge";
import { TaskStatusBadge } from "../TaskStatusBadge";

export interface TaskTableProps {
  tasks: Task[];
  viewer: OperixViewer;
  onAssign: (task: Task) => void;
  onClaim?: (task: Task) => void;
  onStart: (task: Task) => void;
}

const formatOptionalDate = (value: string | null) => (value ? formatDisplayDate(value) : "—");

export const TaskTable = ({ tasks, viewer, onAssign, onClaim, onStart }: TaskTableProps) => (
  <div
    className="min-w-0 overflow-x-auto rounded-xl border border-line bg-linear-to-br from-subtle to-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    role="region"
    aria-label="Task results"
    tabIndex={0}
  >
    <table className="w-full min-w-max border-collapse text-start text-sm text-ink">
      <thead className="border-b border-line bg-subtle text-xs font-semibold text-ink-secondary [&_th]:px-2.5 [&_th]:py-3 [&_th]:text-start">
        <tr>
          <th scope="col">{TASK_TABLE_STRINGS.columns.title}</th>
          <th scope="col">{TASK_TABLE_STRINGS.columns.priority}</th>
          <th scope="col">{TASK_TABLE_STRINGS.columns.status}</th>
          <th scope="col">{TASK_TABLE_STRINGS.columns.assignee}</th>
          <th scope="col">{TASK_TABLE_STRINGS.columns.createdBy}</th>
          <th scope="col">{TASK_TABLE_STRINGS.columns.team}</th>
          <th scope="col">{TASK_TABLE_STRINGS.columns.due}</th>
          <th scope="col">{TASK_TABLE_STRINGS.columns.overdue}</th>
          <th scope="col">{TASK_TABLE_STRINGS.columns.created}</th>
          <th scope="col">{TASK_TABLE_STRINGS.columns.actions}</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line-subtle">
        {tasks.map((task) => {
          const creatorRole = task.owner?.role
            ? (TASK_ROLE_LABELS[task.owner.role] ?? task.owner.role)
            : null;

          return (
            <tr
              key={task.id}
              className="hover:bg-hover [&>td]:align-middle [&>td]:px-2.5 [&>td]:py-2"
            >
              <td className="min-w-44 max-w-64" data-label={TASK_TABLE_STRINGS.columns.title}>
                <div className="grid justify-items-start gap-1">
                  <span className="font-semibold wrap-anywhere">{task.title}</span>
                  <span className="text-xs text-ink-secondary tabular-nums">
                    {task.referenceCode}
                  </span>
                  {task.recurrence && (
                    <span
                      className="inline-flex items-center gap-1 rounded-full bg-subtle px-2 py-0.5 text-xs text-ink-secondary"
                      title={`Recurring ${task.recurrence.frequency.toLowerCase()} task`}
                    >
                      <ClockIcon size={12} className="shrink-0" />
                      <span>
                        {task.recurrence.frequency === "WEEKLY"
                          ? TASK_TABLE_STRINGS.badges.recurringWeekly
                          : TASK_TABLE_STRINGS.badges.recurringMonthly}
                      </span>
                    </span>
                  )}
                </div>
              </td>
              <td className="whitespace-nowrap" data-label={TASK_TABLE_STRINGS.columns.priority}>
                <TaskPriorityBadge priority={task.priority} />
              </td>
              <td className="whitespace-nowrap" data-label={TASK_TABLE_STRINGS.columns.status}>
                <TaskStatusBadge status={task.status} />
              </td>
              <td className="min-w-28" data-label={TASK_TABLE_STRINGS.labels.assigneePrefix}>
                {task.responsible ? (
                  <div className="grid justify-items-start gap-1">
                    <span className="font-medium wrap-anywhere">{task.responsible.name}</span>
                    {task.responsible.designation && (
                      <span className="text-xs text-ink-secondary">
                        {task.responsible.designation}
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-xs text-ink-secondary">
                    {TASK_TABLE_STRINGS.badges.unassigned}
                  </span>
                )}
              </td>
              <td className="min-w-28" data-label={TASK_TABLE_STRINGS.labels.creatorPrefix}>
                <div className="grid justify-items-start gap-1">
                  <span className="font-medium wrap-anywhere">
                    {task.owner?.name ?? obfuscateId(task.createdById, "USR")}
                  </span>
                  {creatorRole && <span className="text-xs text-ink-secondary">{creatorRole}</span>}
                </div>
              </td>
              <td className="min-w-24" data-label={TASK_TABLE_STRINGS.labels.teamPrefix}>
                {task.scope === "GLOBAL" ? (
                  <span className="inline-flex rounded-full border border-line bg-subtle px-2 py-0.5 text-xs text-ink-secondary">
                    {TASK_TABLE_STRINGS.badges.globalScope}
                  </span>
                ) : task.scope === "INDIVIDUAL" ? (
                  <span className="inline-flex rounded-full border border-line bg-subtle px-2 py-0.5 text-xs text-ink-secondary">
                    {TASK_TABLE_STRINGS.badges.individualScope}
                  </span>
                ) : (
                  <span className="text-ink-secondary">{task.team?.name ?? "—"}</span>
                )}
              </td>
              <td className="whitespace-nowrap" data-label={TASK_TABLE_STRINGS.labels.duePrefix}>
                <span className="text-xs text-ink-secondary tabular-nums">
                  {formatOptionalDate(task.dueAt)}
                </span>
              </td>
              <td className="whitespace-nowrap" data-label={TASK_TABLE_STRINGS.columns.overdue}>
                {task.isOverdue ? (
                  <span className="rounded-full bg-brand-soft px-2 py-0.5 text-xs font-semibold text-critical">
                    {TASK_TABLE_STRINGS.badges.overdue}
                  </span>
                ) : (
                  <span className="text-xs text-ink-secondary">
                    {TASK_TABLE_STRINGS.badges.notOverdue}
                  </span>
                )}
              </td>
              <td
                className="whitespace-nowrap"
                data-label={TASK_TABLE_STRINGS.labels.createdPrefix}
              >
                <span className="text-xs text-ink-secondary tabular-nums">
                  {formatDisplayDate(task.createdAt)}
                </span>
              </td>
              <td className="whitespace-nowrap" data-label={TASK_TABLE_STRINGS.columns.actions}>
                <div className="flex flex-wrap gap-1.5">
                  <Link
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand border border-line bg-elevated text-ink hover:bg-hover"
                    href={`/tasks/${task.id}`}
                  >
                    {TASK_TABLE_STRINGS.actions.view}
                  </Link>
                  {canAssignTask(viewer, task) &&
                    (task.status === "PENDING" || task.status === "ASSIGNED") && (
                      <button
                        type="button"
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand bg-brand text-ink-onbrand hover:bg-brand-hover"
                        onClick={() => onAssign(task)}
                      >
                        {TASK_TABLE_STRINGS.actions.assign}
                      </button>
                    )}
                  {canClaimTask(viewer, task) && onClaim && (
                    <button
                      type="button"
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand bg-brand text-ink-onbrand hover:bg-brand-hover"
                      onClick={() => onClaim(task)}
                    >
                      {TASK_TABLE_STRINGS.actions.claim}
                    </button>
                  )}
                  {canStartTask(viewer, task) && onStart && (
                    <button
                      type="button"
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand bg-brand text-ink-onbrand hover:bg-brand-hover"
                      onClick={() => onStart(task)}
                    >
                      {TASK_TABLE_STRINGS.actions.start}
                    </button>
                  )}
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  </div>
);
