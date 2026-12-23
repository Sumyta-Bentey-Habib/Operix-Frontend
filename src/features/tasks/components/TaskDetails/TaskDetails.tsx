"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ErrorState } from "@/components/ui/ErrorState";
import { GlideSelect } from "@/components/ui/GlideSelect";
import { LoadingState } from "@/components/ui/LoadingState";
import { Modal } from "@/components/ui/Modal";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/components/ui/Toast";
import { canAssignTask, canClaimTask, canManageTaskRecurrence } from "@/lib/auth/permissions";
import { TASK_CREATE_STRINGS, TASK_DETAILS_STRINGS } from "@/utils/task-strings";
import { taskApi } from "../../api/task.api";
import { useTask } from "../../hooks/use-task";
import type {
  AssignTaskInput,
  TaskCategory,
  TaskPriority,
  UpdateTaskInput,
} from "../../types/task.types";
import { TaskToggle } from "../TaskForm/TaskToggle";
import {
  getDistributionErrorMessage,
  getTaskAssignmentErrorMessage,
  getTaskClaimErrorMessage,
  getTaskCompleteErrorMessage,
  getTaskErrorView,
  getTaskReleaseErrorMessage,
  getTaskStartErrorMessage,
} from "../task-errors";
import { TaskAssignmentDialog } from "../TaskAssignmentDialog";
import { TaskReleaseDialog } from "../TaskReleaseDialog";
import { TaskDetailHeader } from "./TaskDetailHeader";
import { TaskLifecyclePanel } from "./TaskLifecyclePanel";
import { TaskOverviewPanel } from "./TaskOverviewPanel";
import { TaskOwnershipPanel } from "./TaskOwnershipPanel";
import { TaskWorkflowPanel } from "./TaskWorkflowPanel";
import { TaskWorkspacePanel } from "./TaskWorkspacePanel";
import {
  taskDetailControl,
  taskDetailDialogActions,
  taskDetailErrorText,
  taskDetailField,
  taskDetailInput,
  taskDetailPrimaryControl,
} from "./task-detail-surface";
import { getDefaultTaskDetailsTab, type TaskDetailTabKey } from "./task-detail-view";

export { getDefaultTaskDetailsTab };

export interface TaskDetailsProps {
  taskId: string;
}

const toLocalDateTimeInput = (value: string | null): string => {
  if (!value) return "";
  const date = new Date(value);
  const offset = date.getTimezoneOffset() * 60_000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 16);
};

const alertBanner =
  "rounded-[10px] border border-critical/35 bg-critical/10 px-3.5 py-2.5 text-[12px] leading-snug font-semibold text-critical";

export const TaskDetails = ({ taskId }: TaskDetailsProps) => {
  const { viewer } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const { task, loading, error, setTask, refresh } = useTask(taskId);
  const [assignmentOpen, setAssignmentOpen] = useState(false);
  const [assignmentPending, setAssignmentPending] = useState(false);
  const [startPending, setStartPending] = useState(false);
  const [assignmentError, setAssignmentError] = useState<string | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [historyRefreshKey, setHistoryRefreshKey] = useState(0);
  const [activeTab, setActiveTab] = useState<TaskDetailTabKey>("submissions");
  const tabInitializedRef = useRef(false);
  const [claimPending, setClaimPending] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [selfClaimPending, setSelfClaimPending] = useState(false);
  const [releaseOpen, setReleaseOpen] = useState(false);
  const [releasePending, setReleasePending] = useState(false);
  const [releaseError, setReleaseError] = useState<string | null>(null);
  const [completeOpen, setCompleteOpen] = useState(false);
  const [completeNote, setCompleteNote] = useState("");
  const [completePending, setCompletePending] = useState(false);
  const [completeError, setCompleteError] = useState<string | null>(null);
  const [distributionPending, setDistributionPending] = useState(false);
  const [distributionError, setDistributionError] = useState<string | null>(null);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [editPending, setEditPending] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [editValues, setEditValues] = useState({
    title: "",
    description: "",
    remarks: "",
    priority: "MEDIUM" as TaskPriority,
    dueAt: "",
    categoryId: "",
  });
  const [categories, setCategories] = useState<TaskCategory[]>([]);
  const [cancelTaskOpen, setCancelTaskOpen] = useState(false);
  const [cancelNote, setCancelNote] = useState("");
  const [cancelPending, setCancelPending] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [recurrenceOpen, setRecurrenceOpen] = useState(false);
  const [recurrenceLoading, setRecurrenceLoading] = useState(false);
  const [recurrencePending, setRecurrencePending] = useState(false);
  const [recurrenceError, setRecurrenceError] = useState<string | null>(null);
  const [recurrenceReminderEnabled, setRecurrenceReminderEnabled] = useState(false);
  const [recurrenceLeadMinutes, setRecurrenceLeadMinutes] = useState(1440);
  const [recurrenceActive, setRecurrenceActive] = useState(true);

  useEffect(() => {
    if (tabInitializedRef.current || !viewer || !task) return;
    setActiveTab(getDefaultTaskDetailsTab(viewer, task));
    tabInitializedRef.current = true;
  }, [task, viewer]);

  useEffect(() => {
    if (!viewer || (viewer.role !== "SUPER_ADMIN" && viewer.role !== "ADMIN")) return;
    const controller = new AbortController();
    void taskApi
      .listCategories({ signal: controller.signal })
      .then((next) => setCategories(next))
      .catch(() => setCategories([]));
    return () => controller.abort();
  }, [viewer]);

  if (!viewer) return null;

  const refreshTaskAndHistory = async () => {
    await refresh();
    setHistoryRefreshKey((value) => value + 1);
  };

  const handleAssign = async (input: AssignTaskInput) => {
    if (!task || assignmentPending) return;
    setAssignmentPending(true);
    setAssignmentError(null);

    try {
      const updatedTask = await taskApi.assign(task.id, input);
      setTask(updatedTask);
      setAssignmentOpen(false);
      await refreshTaskAndHistory();
    } catch (assignError) {
      setAssignmentError(getTaskAssignmentErrorMessage(assignError));
    } finally {
      setAssignmentPending(false);
    }
  };

  const handleClaim = async () => {
    if (!task || claimPending) return;
    setClaimPending(true);
    setClaimError(null);

    try {
      const updatedTask = await taskApi.claim(task.id);
      setTask(updatedTask);
      setActiveTab("attachments");
      await refreshTaskAndHistory();
    } catch (claimErr) {
      setClaimError(getTaskClaimErrorMessage(claimErr));
    } finally {
      setClaimPending(false);
    }
  };

  const handleEnableSelfClaim = async () => {
    if (!task || selfClaimPending) return;
    setSelfClaimPending(true);
    setClaimError(null);

    try {
      const updatedTask = await taskApi.updateSelfClaim(task.id, { enabled: true });
      setTask(updatedTask);
      await refreshTaskAndHistory();
    } catch (selfClaimError) {
      setClaimError(getTaskClaimErrorMessage(selfClaimError));
    } finally {
      setSelfClaimPending(false);
    }
  };

  const handleStart = async () => {
    if (!task || startPending) return;
    setStartPending(true);
    setStartError(null);

    try {
      const updatedTask = await taskApi.start(task.id);
      setTask(updatedTask);
      setActiveTab("attachments");
      await refreshTaskAndHistory();
    } catch (startTaskError) {
      setStartError(getTaskStartErrorMessage(startTaskError));
    } finally {
      setStartPending(false);
    }
  };

  /**
   * Voluntary release of self-claimed work.
   *
   * A GLOBAL Task stays readable through organization visibility, so the page may
   * refresh in place. A TEAM Task stops being readable the moment responsibility
   * is removed, so the app navigates to the accessible Task list instead of
   * refreshing a resource the user can no longer see.
   */
  const handleRelease = async () => {
    if (!task || releasePending) return;
    setReleasePending(true);
    setReleaseError(null);

    try {
      await taskApi.release(task.id);
      setReleaseOpen(false);

      if (task.scope === "TEAM") {
        router.push("/tasks?released=1");
        return;
      }

      await refreshTaskAndHistory();
    } catch (releaseFailure) {
      setReleaseOpen(false);
      setReleaseError(getTaskReleaseErrorMessage(releaseFailure));
      // Only refresh when the Task is still readable; a TEAM Task may be gone.
      if (task.scope !== "TEAM") {
        await refreshTaskAndHistory();
      }
    } finally {
      setReleasePending(false);
    }
  };

  const handleComplete = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!task || completePending) return;
    setCompletePending(true);
    setCompleteError(null);

    try {
      const trimmedNote = completeNote.trim();
      const updatedTask = await taskApi.complete(
        task.id,
        trimmedNote ? { completionNote: trimmedNote } : undefined,
      );
      setTask(updatedTask);
      setCompleteOpen(false);
      setCompleteNote("");
      showToast({
        title: "Task Completed Successfully!",
        message:
          "Great work! Your Task has been completed, and your contribution has been recorded.",
        tone: "positive",
      });
      await refreshTaskAndHistory();
    } catch (completeErr) {
      setCompleteError(getTaskCompleteErrorMessage(completeErr));
    } finally {
      setCompletePending(false);
    }
  };

  const handleRescheduleDistribution = async () => {
    if (!task || distributionPending || !rescheduleDate) return;
    setDistributionPending(true);
    setDistributionError(null);

    try {
      const updatedTask = await taskApi.rescheduleDistribution(task.id, {
        scheduledAt: new Date(rescheduleDate).toISOString(),
      });
      setTask(updatedTask);
      setRescheduleOpen(false);
      setRescheduleDate("");
      await refreshTaskAndHistory();
    } catch (rescheduleError) {
      setDistributionError(getDistributionErrorMessage(rescheduleError));
    } finally {
      setDistributionPending(false);
    }
  };

  const handleCancelDistribution = async () => {
    if (!task || distributionPending) return;
    setDistributionPending(true);
    setDistributionError(null);

    try {
      await taskApi.cancelDistribution(task.id);
      setCancelConfirmOpen(false);
      await refreshTaskAndHistory();
    } catch (cancelError) {
      setDistributionError(getDistributionErrorMessage(cancelError));
    } finally {
      setDistributionPending(false);
    }
  };

  const openTaskEdit = () => {
    if (!task) return;
    setEditValues({
      title: task.title,
      description: task.description ?? "",
      remarks: task.remarks ?? "",
      priority: task.priority,
      dueAt: toLocalDateTimeInput(task.dueAt),
      categoryId: task.categoryId ?? "",
    });
    setEditError(null);
    setEditOpen(true);
  };

  const openCancelTask = () => {
    setCancelNote("");
    setCancelError(null);
    setCancelTaskOpen(true);
  };

  const handleCancelTask = async () => {
    if (!task || cancelPending) return;
    setCancelPending(true);
    setCancelError(null);
    try {
      const updated = await taskApi.cancel(task.id, { note: cancelNote.trim() || undefined });
      setTask(updated);
      setCancelTaskOpen(false);
      setCancelNote("");
      await refreshTaskAndHistory();
    } catch (cancelTaskError) {
      setCancelError(getTaskErrorView(cancelTaskError).message);
      await refreshTaskAndHistory();
    } finally {
      setCancelPending(false);
    }
  };

  const openRecurrenceEdit = async () => {
    if (!task?.recurrence) return;
    setRecurrenceOpen(true);
    setRecurrenceLoading(true);
    setRecurrenceError(null);
    try {
      const recurrence = await taskApi.getRecurrence(task.recurrence.id);
      setRecurrenceReminderEnabled(recurrence.reminderLeadMinutes !== null);
      setRecurrenceLeadMinutes(recurrence.reminderLeadMinutes ?? 1440);
      setRecurrenceActive(recurrence.isActive);
    } catch (recurrenceLoadError) {
      setRecurrenceError(getTaskErrorView(recurrenceLoadError).message);
    } finally {
      setRecurrenceLoading(false);
    }
  };

  const handleRecurrenceSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!task?.recurrence || recurrencePending) return;
    setRecurrencePending(true);
    setRecurrenceError(null);
    try {
      await taskApi.updateRecurrence(task.recurrence.id, {
        reminderLeadMinutes: recurrenceReminderEnabled ? recurrenceLeadMinutes : null,
        isActive: recurrenceActive,
      });
      setRecurrenceOpen(false);
      await refreshTaskAndHistory();
    } catch (recurrenceSaveError) {
      setRecurrenceError(getTaskErrorView(recurrenceSaveError).message);
    } finally {
      setRecurrencePending(false);
    }
  };

  const handleTaskEdit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!task || editPending) return;
    setEditPending(true);
    setEditError(null);

    const input: UpdateTaskInput = {
      title: editValues.title.trim(),
      description: editValues.description.trim() || null,
      remarks: editValues.remarks.trim() || null,
      priority: editValues.priority,
      dueAt: editValues.dueAt ? new Date(editValues.dueAt).toISOString() : null,
      categoryId: editValues.categoryId.trim() || null,
    };

    try {
      const updatedTask = await taskApi.update(task.id, input);
      setTask(updatedTask);
      setEditOpen(false);
      await refreshTaskAndHistory();
    } catch (updateError) {
      setEditError(getTaskErrorView(updateError).message);
    } finally {
      setEditPending(false);
    }
  };

  if (loading) {
    return <LoadingState message={TASK_DETAILS_STRINGS.loading} />;
  }

  if (error || !task) {
    return <ErrorState message={getTaskErrorView(error).message} onRetry={() => void refresh()} />;
  }

  /**
   * A Member who reached this TEAM Task through the Open Claim pool holds no
   * authority over it: they are not the owner, not the responsible user and not
   * the Team Admin. The backend deliberately does not expose submissions,
   * attachments or history for that read, so the page offers the decision facts
   * and the Claim action only. GLOBAL discovery keeps the Stage B1 read scope,
   * where those panels already work.
   */
  const isTeamOpenClaimVisitor =
    viewer.role === "MEMBER" &&
    task.scope === "TEAM" &&
    task.responsible == null &&
    canClaimTask(viewer, task);

  const openRelease = () => {
    setReleaseError(null);
    setReleaseOpen(true);
  };

  return (
    <div
      className="@container relative isolate flex w-full min-w-0 grow flex-col gap-3.5 text-ink"
      data-task-detail=""
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-8 right-0 -z-10 h-44 w-[62%] rounded-full bg-[radial-gradient(ellipse_at_65%_0%,color-mix(in_srgb,var(--primary-emerald)_18%,transparent),transparent_70%)] opacity-40 blur-2xl dark:opacity-100"
      />

      <TaskDetailHeader
        task={task}
        viewer={viewer}
        pending={{
          claim: claimPending,
          selfClaim: selfClaimPending,
          start: startPending,
          release: releasePending,
          cancel: cancelPending,
        }}
        onEdit={openTaskEdit}
        onAssign={() => setAssignmentOpen(true)}
        onCancel={openCancelTask}
        onClaim={() => void handleClaim()}
        onEnableSelfClaim={() => void handleEnableSelfClaim()}
        onStart={() => void handleStart()}
        onRelease={openRelease}
        onComplete={() => setCompleteOpen(true)}
      />

      {(startError || assignmentError || claimError || releaseError || completeError) && (
        <div className="flex flex-col gap-2">
          {startError && (
            <div className={alertBanner} role="alert">
              {startError}
            </div>
          )}
          {assignmentError && (
            <div className={alertBanner} role="alert">
              {assignmentError}
            </div>
          )}
          {claimError && (
            <div className={alertBanner} role="alert">
              {claimError}
            </div>
          )}
          {releaseError && (
            <div className={alertBanner} role="alert">
              {releaseError}
            </div>
          )}
          {completeError && (
            <div className={alertBanner} role="alert">
              {completeError}
            </div>
          )}
        </div>
      )}

      <TaskWorkflowPanel status={task.status} />

      <div
        className="grid min-w-0 grid-cols-1 gap-x-6 gap-y-3.5 @min-[64rem]:flex-auto @min-[64rem]:grid-cols-[minmax(0,1.98fr)_minmax(0,1fr)]"
        data-task-row="primary"
      >
        <div className="flex min-w-0 flex-col gap-3.5">
          <TaskOverviewPanel task={task} />
          <TaskWorkspacePanel
            task={task}
            activeTab={activeTab}
            onSelectTab={setActiveTab}
            isTeamOpenClaimVisitor={isTeamOpenClaimVisitor}
            historyRefreshKey={historyRefreshKey}
            onWorkflowRefresh={refreshTaskAndHistory}
            onTaskRefresh={refresh}
          />
        </div>

        <div className="flex min-w-0 flex-col gap-3.5">
          <TaskLifecyclePanel
            task={task}
            canEditRecurrence={canManageTaskRecurrence(viewer, task)}
            onEditRecurrence={() => void openRecurrenceEdit()}
          />
          <TaskOwnershipPanel
            task={task}
            viewer={viewer}
            distribution={{
              pending: distributionPending,
              error: distributionError,
              rescheduleOpen,
              rescheduleDate,
              onRescheduleDateChange: setRescheduleDate,
              onOpenReschedule: () => setRescheduleOpen(true),
              onCloseReschedule: () => {
                setRescheduleOpen(false);
                setRescheduleDate("");
              },
              onReschedule: () => void handleRescheduleDistribution(),
              onCancelDistribution: () => setCancelConfirmOpen(true),
            }}
          />
        </div>
      </div>

      {/* Task Assignment Dialog */}
      <TaskAssignmentDialog
        task={
          assignmentOpen &&
          canAssignTask(viewer, task) &&
          (task.status === "PENDING" || task.status === "ASSIGNED")
            ? task
            : null
        }
        pending={assignmentPending}
        error={assignmentError}
        onSubmit={handleAssign}
        onClose={() => !assignmentPending && setAssignmentOpen(false)}
      />

      <TaskReleaseDialog
        open={releaseOpen}
        pending={releasePending}
        onConfirm={handleRelease}
        onClose={() => !releasePending && setReleaseOpen(false)}
      />

      <Modal
        open={editOpen}
        title="Edit Task"
        description="Update the Task definition before execution begins. Workflow and assignment fields are not editable here."
        onClose={() => !editPending && setEditOpen(false)}
      >
        <form className="flex flex-col gap-3.5" onSubmit={handleTaskEdit}>
          <label className={taskDetailField}>
            <span>Title</span>
            <input
              className={taskDetailInput}
              required
              maxLength={180}
              value={editValues.title}
              onChange={(event) =>
                setEditValues((current) => ({ ...current, title: event.target.value }))
              }
            />
          </label>
          <label className={taskDetailField}>
            <span>Description</span>
            <textarea
              className={taskDetailInput}
              rows={4}
              maxLength={5000}
              value={editValues.description}
              onChange={(event) =>
                setEditValues((current) => ({ ...current, description: event.target.value }))
              }
            />
          </label>
          <label className={taskDetailField}>
            <span>Instructions &amp; remarks</span>
            <textarea
              className={taskDetailInput}
              rows={3}
              maxLength={2000}
              value={editValues.remarks}
              onChange={(event) =>
                setEditValues((current) => ({ ...current, remarks: event.target.value }))
              }
            />
          </label>
          <div className={taskDetailField}>
            <span>Priority</span>
            <GlideSelect
              options={[
                { value: "LOW", label: "Low" },
                { value: "MEDIUM", label: "Medium" },
                { value: "HIGH", label: "High" },
                { value: "URGENT", label: "Urgent" },
              ]}
              value={editValues.priority}
              ariaLabel="Priority"
              onChange={(next) =>
                setEditValues((current) => ({
                  ...current,
                  priority: next as TaskPriority,
                }))
              }
              variant="elevated"
              size="auto"
              className="w-full"
              triggerClassName="w-full rounded-[8px] px-3 py-2.5 text-[0.875rem] text-ink"
            />
          </div>
          <label className={taskDetailField}>
            <span>Due date</span>
            <input
              className={taskDetailInput}
              type="datetime-local"
              value={editValues.dueAt}
              onChange={(event) =>
                setEditValues((current) => ({ ...current, dueAt: event.target.value }))
              }
            />
          </label>
          <div className={taskDetailField}>
            <span>Category</span>
            <GlideSelect
              options={[
                { value: "", label: "No category" },
                ...categories
                  .filter((category) => category.isActive || category.id === editValues.categoryId)
                  .map((category) => ({
                    value: category.id,
                    label: category.isActive ? category.name : `${category.name} (inactive)`,
                  })),
              ]}
              value={editValues.categoryId}
              ariaLabel="Category"
              onChange={(next) => setEditValues((current) => ({ ...current, categoryId: next }))}
              variant="elevated"
              size="auto"
              className="w-full"
              triggerClassName="w-full rounded-[8px] px-3 py-2.5 text-[0.875rem] text-ink"
            />
            <p className="text-[11px] text-ink-secondary">
              Choose a real Task category from the workspace list.
            </p>
          </div>
          {editError && <p className={taskDetailErrorText}>{editError}</p>}
          <div className={taskDetailDialogActions}>
            <button
              type="button"
              className={taskDetailControl}
              disabled={editPending}
              onClick={() => setEditOpen(false)}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={taskDetailPrimaryControl}
              disabled={editPending || editValues.title.trim().length === 0}
            >
              {editPending ? "Saving..." : "Save changes"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Direct Completion Dialog */}
      <Modal
        open={completeOpen}
        title={TASK_DETAILS_STRINGS.directCompletionDialog.title}
        description={TASK_DETAILS_STRINGS.directCompletionDialog.description}
        onClose={() => !completePending && setCompleteOpen(false)}
      >
        <form className="flex flex-col gap-3.5" onSubmit={handleComplete}>
          <label className={taskDetailField}>
            <span>{TASK_DETAILS_STRINGS.directCompletionDialog.noteLabel}</span>
            <textarea
              className={taskDetailInput}
              value={completeNote}
              maxLength={2000}
              onChange={(event) => setCompleteNote(event.target.value)}
              placeholder={TASK_DETAILS_STRINGS.directCompletionDialog.notePlaceholder}
              rows={4}
            />
          </label>
          {completeError && <p className={taskDetailErrorText}>{completeError}</p>}
          <div className={taskDetailDialogActions}>
            <button
              type="button"
              className={taskDetailControl}
              onClick={() => setCompleteOpen(false)}
              disabled={completePending}
            >
              {TASK_DETAILS_STRINGS.directCompletionDialog.cancelButton}
            </button>
            <button type="submit" className={taskDetailPrimaryControl} disabled={completePending}>
              {completePending
                ? TASK_DETAILS_STRINGS.actions.completing
                : TASK_DETAILS_STRINGS.directCompletionDialog.submitButton}
            </button>
          </div>
        </form>
      </Modal>

      {/* Cancel Task Confirmation Dialog */}
      <Modal
        open={cancelTaskOpen}
        title="Cancel Task"
        description="Cancelling is explicit and preserves the Task record and its audit history."
        onClose={() => !cancelPending && setCancelTaskOpen(false)}
      >
        <form
          className="flex flex-col gap-3.5"
          onSubmit={(event) => {
            event.preventDefault();
            void handleCancelTask();
          }}
        >
          <p className="m-0 rounded-[10px] border border-critical/35 bg-critical/10 px-3 py-2.5 text-[12px] leading-relaxed text-ink">
            This unstarted Task will be marked Cancelled and can no longer be assigned, started, or
            submitted. Other occurrences of a recurring series and sibling bulk Tasks are not
            affected.
          </p>
          <label className={taskDetailField}>
            <span>Cancellation note (optional)</span>
            <textarea
              className={taskDetailInput}
              rows={3}
              maxLength={1000}
              value={cancelNote}
              onChange={(event) => setCancelNote(event.target.value)}
              placeholder="Add context for the audit history..."
              disabled={cancelPending}
            />
          </label>
          {cancelError && (
            <p className={taskDetailErrorText} role="alert">
              {cancelError}
            </p>
          )}
          <div className={taskDetailDialogActions}>
            <button
              type="button"
              className={taskDetailControl}
              onClick={() => setCancelTaskOpen(false)}
              disabled={cancelPending}
            >
              Keep Task
            </button>
            <button
              type="submit"
              className="inline-flex h-9 items-center justify-center rounded-[9px] border border-critical bg-critical px-3.5 text-[12.5px] font-semibold text-ink-onbrand transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60"
              disabled={cancelPending}
            >
              {cancelPending
                ? TASK_DETAILS_STRINGS.actions.cancelling
                : TASK_DETAILS_STRINGS.actions.cancelTask}
            </button>
          </div>
        </form>
      </Modal>

      {/* Recurrence Settings Dialog */}
      <Modal
        open={recurrenceOpen}
        title="Edit Recurrence"
        description="Update deadline reminders and whether this series generates future occurrences."
        onClose={() => !recurrencePending && setRecurrenceOpen(false)}
      >
        {recurrenceLoading ? (
          <p className="m-0 text-[12px] text-ink-secondary" role="status">
            Loading recurrence settings...
          </p>
        ) : (
          <form className="flex flex-col gap-3.5" onSubmit={handleRecurrenceSave}>
            <TaskToggle
              id="recurrence-reminder-toggle"
              checked={recurrenceReminderEnabled}
              onChange={setRecurrenceReminderEnabled}
              label={TASK_CREATE_STRINGS.settings.deadlineReminder}
              note={TASK_CREATE_STRINGS.reminder.enableLabel}
              disabled={recurrencePending}
            />
            {recurrenceReminderEnabled && (
              <div className={taskDetailField}>
                <span>{TASK_CREATE_STRINGS.reminder.leadTimeLabel}</span>
                <GlideSelect
                  options={Object.entries(TASK_CREATE_STRINGS.reminder.presets).map(
                    ([value, label]) => ({ value, label }),
                  )}
                  value={String(recurrenceLeadMinutes)}
                  ariaLabel={TASK_CREATE_STRINGS.reminder.leadTimeLabel}
                  onChange={(next) => setRecurrenceLeadMinutes(Number(next))}
                  variant="elevated"
                  size="auto"
                  className="w-full"
                  triggerClassName="w-full rounded-[8px] px-3 py-2.5 text-[0.875rem] text-ink"
                />
              </div>
            )}
            <TaskToggle
              id="recurrence-active-toggle"
              checked={recurrenceActive}
              onChange={setRecurrenceActive}
              label="Recurring series active"
              note="Paused series stop generating new occurrences. Existing Tasks stay unchanged."
              disabled={recurrencePending}
            />
            {recurrenceError && (
              <p className={taskDetailErrorText} role="alert">
                {recurrenceError}
              </p>
            )}
            <div className={taskDetailDialogActions}>
              <button
                type="button"
                className={taskDetailControl}
                onClick={() => setRecurrenceOpen(false)}
                disabled={recurrencePending}
              >
                Cancel
              </button>
              <button
                type="submit"
                className={taskDetailPrimaryControl}
                disabled={recurrencePending}
              >
                {recurrencePending ? "Saving..." : "Save recurrence"}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* Cancel Distribution Confirmation Dialog */}
      {cancelConfirmOpen && (
        <div
          className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 p-5 backdrop-blur-sm"
          onClick={() => !distributionPending && setCancelConfirmOpen(false)}
          role="presentation"
        >
          <div
            className="flex w-full max-w-[420px] flex-col gap-3.5 rounded-[16px] border border-line bg-elevated p-5 shadow-[var(--dropdown-shadow)]"
            role="alertdialog"
            aria-labelledby="cancel-dist-title"
            aria-describedby="cancel-dist-desc"
            onClick={(event) => event.stopPropagation()}
          >
            <h3 id="cancel-dist-title" className="m-0 text-[1.05rem] font-bold text-ink">
              {TASK_DETAILS_STRINGS.distributionManagement.confirmCancelTitle}
            </h3>
            <p id="cancel-dist-desc" className="m-0 text-[13px] leading-relaxed text-ink-secondary">
              {TASK_DETAILS_STRINGS.distributionManagement.confirmCancelMessage}
            </p>
            {distributionError && <p className={taskDetailErrorText}>{distributionError}</p>}
            <div className={taskDetailDialogActions}>
              <button
                type="button"
                className={taskDetailControl}
                onClick={() => setCancelConfirmOpen(false)}
                disabled={distributionPending}
              >
                {TASK_DETAILS_STRINGS.distributionManagement.confirmCancelDismiss}
              </button>
              <button
                type="button"
                className="inline-flex h-9 items-center justify-center rounded-[9px] border border-critical bg-critical px-3.5 text-[12.5px] font-semibold text-ink-onbrand transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60"
                onClick={() => void handleCancelDistribution()}
                disabled={distributionPending}
              >
                {distributionPending
                  ? TASK_CREATE_STRINGS.actions.submitting
                  : TASK_DETAILS_STRINGS.distributionManagement.confirmCancelAction}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
