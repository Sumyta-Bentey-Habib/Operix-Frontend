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
  emptyState?: { title: string; message: string };
  viewer: OperixViewer;
  onAssign: (task: Task) => void;
  onClaim?: (task: Task) => void;
  onStart: (task: Task) => void;
}

const formatOptionalDate = (value: string | null) => (value ? formatDisplayDate(value) : "—");

export const TaskTable = ({
  tasks,
  emptyState,
  viewer,
  onAssign,
  onClaim,
  onStart,
}: TaskTableProps) => (
  <div
    className="@container flex min-w-0 flex-1 flex-col overflow-x-auto rounded-[12px] border border-line bg-linear-to-br from-subtle to-elevated focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand dark:border-[#3a393b] dark:from-[#171719] dark:to-[#101012]"
    role="region"
    aria-label="Task results"
    tabIndex={0}
  >
    {/*
     * UI-LAYOUT-G1: the wrapper is the row's flex remainder, so an empty result
     * can claim the available height instead of stopping at a fixed 494px. The
     * height is applied to the table only when there are no rows: a populated
     * table keeps its own 53px row rhythm rather than stretching ten records.
     */}
    <table
      className={`w-full min-w-[960px] table-fixed border-collapse text-start text-xs text-ink ${
        tasks.length === 0 ? "h-full" : ""
      }`}
    >
      <colgroup>
        <col className="w-[21%]" />
        <col className="w-[7%]" />
        <col className="w-[11%]" />
        <col className="w-[10%]" />
        <col className="w-[10%]" />
        <col className="w-[8%]" />
        <col className="w-[8%]" />
        <col className="w-[6%]" />
        <col className="w-[8%]" />
        <col className="w-[11%]" />
      </colgroup>
      <thead className="border-b border-line bg-subtle text-xs font-semibold text-ink dark:bg-[#202022] [&_th]:px-2 [&_th]:py-3.5 [&_th]:text-start">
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
      <tbody className="divide-y divide-line-subtle dark:divide-[#28272a]">
        {tasks.length === 0 && emptyState && (
          <tr>
            <td colSpan={10} className="p-0">
              <div className="sticky left-0 grid h-full w-[100cqw] min-h-[320px] content-center justify-items-center gap-1 px-4 py-10 text-center @5xl/tasks:min-h-[420px]">
                <h2 className="text-balance font-semibold">{emptyState.title}</h2>
                <p className="text-pretty text-sm text-ink-secondary">{emptyState.message}</p>
              </div>
            </td>
          </tr>
        )}
        {tasks.map((task) => {
          const creatorRole = task.owner?.role
            ? (TASK_ROLE_LABELS[task.owner.role] ?? task.owner.role)
            : null;

          return (
            <tr
              key={task.id}
              className="focus-within:bg-hover hover:bg-hover [&>td]:h-[53px] [&>td]:align-middle [&>td]:px-2 [&>td]:py-1.5"
            >
              <td className="min-w-44 max-w-64" data-label={TASK_TABLE_STRINGS.columns.title}>
                <div className="grid justify-items-start gap-0.5">
                  <span className="text-[13px] leading-snug font-semibold wrap-anywhere">
                    {task.title}
                  </span>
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
              <td
                className="whitespace-nowrap [&>span]:px-1.5! dark:[&[data-priority=HIGH]>span]:border-[#6e252a]! dark:[&[data-priority=HIGH]>span]:bg-[#40191b]! dark:[&[data-priority=HIGH]>span]:text-[#ff999d]! dark:[&[data-priority=MEDIUM]>span]:border-[#624314]! dark:[&[data-priority=MEDIUM]>span]:bg-[#382910]! dark:[&[data-priority=MEDIUM]>span]:text-[#ffcb75]! dark:[&[data-priority=LOW]>span]:border-[#23583d]! dark:[&[data-priority=LOW]>span]:bg-[#102b1d]! dark:[&[data-priority=LOW]>span]:text-[#9be5b7]!"
                data-priority={task.priority}
                data-label={TASK_TABLE_STRINGS.columns.priority}
              >
                <TaskPriorityBadge priority={task.priority} />
              </td>
              <td
                className="[&>span]:max-w-full [&>span]:px-1.5! [&>span]:text-center [&>span]:leading-tight [&>span]:whitespace-normal! dark:[&[data-status=completed]>span]:border-[#23583d]! dark:[&[data-status=completed]>span]:bg-[#102b1d]! dark:[&[data-status=completed]>span]:text-[#9be5b7]! dark:[&[data-status=completed]>span]:shadow-none! dark:[&[data-status=in-progress]>span]:border-[#624314]! dark:[&[data-status=in-progress]>span]:bg-[#382910]! dark:[&[data-status=in-progress]>span]:text-[#ffcb75]! dark:[&[data-status=under-review]>span]:border-[#533a72]! dark:[&[data-status=under-review]>span]:bg-[#2b1e40]! dark:[&[data-status=under-review]>span]:text-[#dabaff]!"
                data-status={task.status.toLowerCase().replaceAll("_", "-")}
                data-label={TASK_TABLE_STRINGS.columns.status}
              >
                <TaskStatusBadge status={task.status} />
              </td>
              <td className="min-w-28" data-label={TASK_TABLE_STRINGS.labels.assigneePrefix}>
                {task.responsible ? (
                  <div className="grid justify-items-start gap-0.5 leading-snug">
                    <span className="font-medium wrap-anywhere">{task.responsible.name}</span>
                    {task.responsible.designation && (
                      <span className="text-xs text-ink-secondary wrap-anywhere">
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
                <div className="grid justify-items-start gap-0.5 leading-snug">
                  <span className="font-medium wrap-anywhere">
                    {task.owner?.name ?? obfuscateId(task.createdById, "USR")}
                  </span>
                  {creatorRole && <span className="text-xs text-ink-secondary">{creatorRole}</span>}
                </div>
              </td>
              <td className="px-1!" data-label={TASK_TABLE_STRINGS.labels.teamPrefix}>
                {task.scope === "GLOBAL" ? (
                  <span className="inline-flex rounded-full border border-line bg-subtle px-1 py-0.5 text-[11px] text-ink-secondary">
                    {TASK_TABLE_STRINGS.badges.globalScope}
                  </span>
                ) : task.scope === "INDIVIDUAL" ? (
                  <span className="inline-flex rounded-full border border-line bg-subtle px-1 py-0.5 text-[11px] text-ink-secondary">
                    {TASK_TABLE_STRINGS.badges.individualScope}
                  </span>
                ) : (
                  <span className="inline-flex max-w-full rounded-full border border-line bg-subtle px-1.5 py-0.5 text-[11px] text-ink-secondary wrap-anywhere">
                    {task.team?.name ?? "—"}
                  </span>
                )}
              </td>
              <td data-label={TASK_TABLE_STRINGS.labels.duePrefix}>
                <span className="text-[11px] text-ink-secondary tabular-nums">
                  {formatOptionalDate(task.dueAt)}
                </span>
              </td>
              <td className="whitespace-nowrap" data-label={TASK_TABLE_STRINGS.columns.overdue}>
                {task.isOverdue ? (
                  <span className="rounded-full bg-brand-soft px-1 py-0.5 text-[11px] font-semibold text-critical">
                    {TASK_TABLE_STRINGS.badges.overdue}
                  </span>
                ) : (
                  <span className="text-xs text-ink-secondary">
                    {TASK_TABLE_STRINGS.badges.notOverdue}
                  </span>
                )}
              </td>
              <td data-label={TASK_TABLE_STRINGS.labels.createdPrefix}>
                <span className="text-[11px] text-ink-secondary tabular-nums">
                  {formatDisplayDate(task.createdAt)}
                </span>
              </td>
              <td className="whitespace-nowrap" data-label={TASK_TABLE_STRINGS.columns.actions}>
                <div className="flex flex-wrap gap-1">
                  <Link
                    className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[7px] px-1.5 text-xs font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand border border-line bg-elevated text-ink hover:bg-hover"
                    href={`/tasks/${task.id}`}
                  >
                    {TASK_TABLE_STRINGS.actions.view}
                  </Link>
                  {canAssignTask(viewer, task) &&
                    (task.status === "PENDING" || task.status === "ASSIGNED") && (
                      <button
                        type="button"
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[7px] px-1.5 text-xs font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand bg-brand text-ink-onbrand hover:bg-brand-hover"
                        onClick={() => onAssign(task)}
                      >
                        {TASK_TABLE_STRINGS.actions.assign}
                      </button>
                    )}
                  {canClaimTask(viewer, task) && onClaim && (
                    <button
                      type="button"
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[7px] px-1.5 text-xs font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand bg-brand text-ink-onbrand hover:bg-brand-hover"
                      onClick={() => onClaim(task)}
                    >
                      {TASK_TABLE_STRINGS.actions.claim}
                    </button>
                  )}
                  {canStartTask(viewer, task) && onStart && (
                    <button
                      type="button"
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-[7px] px-1.5 text-xs font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand bg-brand text-ink-onbrand hover:bg-brand-hover"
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
