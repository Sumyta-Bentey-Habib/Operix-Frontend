"use client";

import type { ReactNode } from "react";
import { canManageDistribution } from "@/lib/auth/permissions";
import type { OperixViewer } from "@/types/auth";
import { formatDisplayDate } from "@/utils/date";
import { obfuscateId } from "@/utils/id-obfuscator";
import { TASK_CREATE_STRINGS, TASK_DETAILS_STRINGS } from "@/utils/task-strings";
import type { Task } from "../../types/task.types";
import { TaskDetailGlyph } from "./task-detail-glyphs";
import { TaskPriorityPill } from "./TaskDetailPills";
import { TaskDetailPanel } from "./TaskDetailPanel";
import {
  taskDetailCompactControl,
  taskDetailDangerControl,
  taskDetailErrorText,
  taskDetailFieldLabel,
  taskDetailInput,
} from "./task-detail-surface";
import {
  getSelfClaimPolicyLabel,
  getTaskCompletionModeLabel,
  getTaskScopeLabel,
} from "./task-detail-view";

export interface TaskOwnershipDistributionControls {
  pending: boolean;
  error: string | null;
  rescheduleOpen: boolean;
  rescheduleDate: string;
  onRescheduleDateChange: (value: string) => void;
  onOpenReschedule: () => void;
  onCloseReschedule: () => void;
  onReschedule: () => void;
  onCancelDistribution: () => void;
}

export interface TaskOwnershipPanelProps {
  task: Task;
  viewer: OperixViewer;
  distribution: TaskOwnershipDistributionControls;
}

const OwnershipRow = ({
  label,
  children,
  align = "center",
}: {
  label: string;
  children: ReactNode;
  align?: "center" | "start";
}) => (
  <div
    className={`grid grid-cols-[minmax(0,1fr)_auto] gap-3 border-b border-line-subtle py-[7px] last:border-b-0 last:pb-0 [@media(max-height:920px)]:py-[4px] ${
      align === "start" ? "items-start" : "items-center"
    }`}
  >
    <dt className={`${taskDetailFieldLabel} ${align === "start" ? "pt-0.5" : ""}`}>{label}</dt>
    <dd className="m-0 min-w-0 text-right text-[12px] leading-snug font-semibold text-ink">
      {children}
    </dd>
  </div>
);

const distributionLeadLabel = (leadMinutes: number): string =>
  leadMinutes >= 1440 ? `${Math.round(leadMinutes / 1440)}d` : `${leadMinutes}m`;

const reminderLeadLabel = (leadMinutes: number): string =>
  leadMinutes >= 1440
    ? `${Math.round(leadMinutes / 1440)}d before deadline`
    : leadMinutes >= 60
      ? `${Math.round(leadMinutes / 60)}h before deadline`
      : `${leadMinutes}m before deadline`;

/**
 * Ownership & Context: every real identity, scope, priority, completion and
 * distribution field the Task response exposes. Distribution reschedule/cancel
 * keep their existing handlers and payloads; no action is added for roles the
 * backend refuses.
 */
export const TaskOwnershipPanel = ({ task, viewer, distribution }: TaskOwnershipPanelProps) => {
  const canManagePendingDistribution =
    canManageDistribution(viewer) && task.distribution?.status === "PENDING";

  return (
    <TaskDetailPanel
      glyph="users"
      title={TASK_DETAILS_STRINGS.sections.ownership}
      className="@min-[64rem]:flex-1"
      bodyClassName="px-4 pt-2 pb-3.5"
    >
      <dl className="m-0 flex min-w-0 flex-col" data-task-ownership="">
        <OwnershipRow label={TASK_DETAILS_STRINGS.metadata.assignedTo}>
          {task.responsible ? task.responsible.name : TASK_DETAILS_STRINGS.metadata.unassigned}
        </OwnershipRow>

        <OwnershipRow label={TASK_DETAILS_STRINGS.metadata.createdBy}>
          {task.owner?.name ?? obfuscateId(task.createdById, "USR")}
        </OwnershipRow>

        <OwnershipRow label={TASK_DETAILS_STRINGS.metadata.scope}>
          {getTaskScopeLabel(task.scope)}
        </OwnershipRow>

        <OwnershipRow label={TASK_DETAILS_STRINGS.metadata.team}>
          {task.scope === "GLOBAL" || task.scope === "INDIVIDUAL"
            ? TASK_DETAILS_STRINGS.metadata.none
            : (task.team?.name ?? TASK_DETAILS_STRINGS.metadata.none)}
        </OwnershipRow>

        <OwnershipRow label={TASK_DETAILS_STRINGS.metadata.priority}>
          <TaskPriorityPill priority={task.priority} />
        </OwnershipRow>

        {task.completionMode && (
          <OwnershipRow label={TASK_DETAILS_STRINGS.metadata.completionMode}>
            <span className="inline-flex items-center justify-end gap-1.5">
              <TaskDetailGlyph kind="layers" size={13} className="text-ink-secondary" />
              {getTaskCompletionModeLabel(task.completionMode)}
            </span>
          </OwnershipRow>
        )}

        <OwnershipRow label={TASK_DETAILS_STRINGS.metadata.selfClaim}>
          {getSelfClaimPolicyLabel(task)}
        </OwnershipRow>

        {task.completionNote && (
          <OwnershipRow label={TASK_DETAILS_STRINGS.metadata.completionNote} align="start">
            <span className="wrap-anywhere whitespace-pre-wrap font-normal text-ink-secondary">
              {task.completionNote}
            </span>
          </OwnershipRow>
        )}

        {task.distribution && (
          <OwnershipRow label={TASK_DETAILS_STRINGS.metadata.distribution} align="start">
            <span className="flex flex-col items-end gap-1">
              {task.distribution.status === "SENT" ? (
                <>
                  <span>{TASK_DETAILS_STRINGS.metadata.distributionSent}</span>
                  {task.distribution.sentAt && (
                    <span className="text-[10.5px] font-normal text-ink-muted">
                      {TASK_DETAILS_STRINGS.distributionManagement.sentAtLabel}:{" "}
                      {formatDisplayDate(task.distribution.sentAt)}
                    </span>
                  )}
                </>
              ) : task.distribution.status === "CANCELLED" ? (
                <span>{TASK_DETAILS_STRINGS.metadata.distributionCancelled}</span>
              ) : (
                <>
                  <span>{TASK_DETAILS_STRINGS.metadata.distributionPending}</span>
                  <span className="text-[10.5px] font-normal text-ink-muted">
                    {TASK_DETAILS_STRINGS.distributionManagement.scheduledAtLabel}:{" "}
                    {formatDisplayDate(task.distribution.scheduledAt)}
                  </span>
                  {task.distribution.leadMinutes != null && (
                    <span className="text-[10.5px] font-normal text-ink-muted">
                      {TASK_DETAILS_STRINGS.distributionManagement.leadMinutesLabel}:{" "}
                      {distributionLeadLabel(task.distribution.leadMinutes)}
                    </span>
                  )}
                </>
              )}

              {canManagePendingDistribution && (
                <div className="mt-1 flex w-full min-w-[190px] max-w-[250px] flex-col items-end gap-2">
                  {distribution.error && (
                    <p className={`${taskDetailErrorText} text-right`}>{distribution.error}</p>
                  )}

                  {distribution.rescheduleOpen ? (
                    <div className="flex w-full flex-col gap-2">
                      <input
                        type="datetime-local"
                        aria-label={TASK_DETAILS_STRINGS.distributionManagement.reschedule}
                        value={distribution.rescheduleDate}
                        onChange={(event) =>
                          distribution.onRescheduleDateChange(event.target.value)
                        }
                        className={`${taskDetailInput} py-1.5 text-[11.5px]`}
                      />
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <button
                          type="button"
                          className={taskDetailCompactControl}
                          onClick={distribution.onReschedule}
                          disabled={distribution.pending || !distribution.rescheduleDate}
                        >
                          {distribution.pending
                            ? TASK_CREATE_STRINGS.actions.submitting
                            : TASK_DETAILS_STRINGS.distributionManagement.reschedule}
                        </button>
                        <button
                          type="button"
                          className={taskDetailCompactControl}
                          onClick={distribution.onCloseReschedule}
                          disabled={distribution.pending}
                        >
                          {TASK_CREATE_STRINGS.actions.cancel}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
                      <button
                        type="button"
                        className={taskDetailCompactControl}
                        onClick={distribution.onOpenReschedule}
                        disabled={distribution.pending}
                      >
                        {TASK_DETAILS_STRINGS.distributionManagement.reschedule}
                      </button>
                      <button
                        type="button"
                        className={taskDetailDangerControl}
                        onClick={distribution.onCancelDistribution}
                        disabled={distribution.pending}
                      >
                        {TASK_DETAILS_STRINGS.distributionManagement.cancelDistribution}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </span>
          </OwnershipRow>
        )}

        {task.reminderLeadMinutes != null && (
          <OwnershipRow label={TASK_DETAILS_STRINGS.metadata.reminder} align="start">
            <span className="flex flex-col items-end gap-1">
              <span>{TASK_DETAILS_STRINGS.metadata.reminderScheduled}</span>
              {task.reminderScheduledAt && (
                <span className="text-[10.5px] font-normal text-ink-muted">
                  {formatDisplayDate(task.reminderScheduledAt)}
                </span>
              )}
              <span className="text-[10.5px] font-normal text-ink-muted">
                {reminderLeadLabel(task.reminderLeadMinutes)}
              </span>
            </span>
          </OwnershipRow>
        )}

        <OwnershipRow label={TASK_DETAILS_STRINGS.metadata.category}>
          <span className="font-mono text-[11px] tracking-tight">
            {task.categoryId
              ? obfuscateId(task.categoryId, "CAT")
              : TASK_DETAILS_STRINGS.metadata.notApplicable}
          </span>
        </OwnershipRow>
      </dl>
    </TaskDetailPanel>
  );
};
