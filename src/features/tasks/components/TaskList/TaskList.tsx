"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Pagination } from "@/components/ui/Pagination";
import { useAuth } from "@/context/AuthContext";
import { canCreateTask, canCreateEveryoneBatch } from "@/lib/auth/permissions";
import { taskApi } from "../../api/task.api";
import { useTasks } from "../../hooks/use-tasks";
import type { AssignTaskInput, Task, TaskView } from "../../types/task.types";
import {
  getTaskAssignmentErrorMessage,
  getTaskClaimErrorMessage,
  getTaskErrorView,
  getTaskStartErrorMessage,
} from "../task-errors";
import { TaskAssignmentDialog } from "../TaskAssignmentDialog";
import { TaskFilters } from "../TaskFilters";
import { TaskTable } from "../TaskTable";
import {
  TaskExecutiveBand,
  TaskLayersIcon,
  TaskOperationalInsights,
  useTaskWorkspaceInsights,
} from "./TaskWorkspaceInsights";

const EMPTY_VIEW_STATE: Record<TaskView, { title: string; message: string }> = {
  ACCESSIBLE: {
    title: "No Tasks found",
    message: "No Tasks match the current scope and filters.",
  },
  MY: {
    title: "No Tasks found",
    message: "You have no assigned Tasks.",
  },
  AVAILABLE: {
    title: "No available Tasks",
    message: "No available Global or Team Tasks right now.",
  },
  ALL_GLOBAL: {
    title: "No Global Tasks found",
    message: "No Global Tasks match the current filters.",
  },
};

export const TaskList = () => {
  const { viewer } = useAuth();
  const { overview, workload } = useTaskWorkspaceInsights(viewer);
  const {
    tasks,
    meta,
    filters,
    view,
    loading,
    error,
    setPage,
    applyFilters,
    clearFilters,
    refresh,
  } = useTasks(viewer);
  const [assignTask, setAssignTask] = useState<Task | null>(null);
  const [assignmentPending, setAssignmentPending] = useState(false);
  const [assignmentError, setAssignmentError] = useState<string | null>(null);
  const [claimPendingTaskId, setClaimPendingTaskId] = useState<string | null>(null);
  const searchParams = useSearchParams();
  const router = useRouter();
  const [claimNotice, setClaimNotice] = useState<string | null>(() =>
    searchParams.get("released") === "1" ? "Task released. It is no longer assigned to you." : null,
  );
  const releaseNoticeConsumedRef = useRef(false);
  const [startPendingTaskId, setStartPendingTaskId] = useState<string | null>(null);

  // The release hand-off is a one-shot announcement: consume the marker so a
  // later refresh, back navigation or bookmark never repeats it.
  useEffect(() => {
    if (releaseNoticeConsumedRef.current) return;
    if (searchParams.get("released") !== "1") return;
    releaseNoticeConsumedRef.current = true;
    router.replace("/tasks");
  }, [router, searchParams]);

  if (!viewer) return null;

  const emptyView = EMPTY_VIEW_STATE[view];

  const handleAssign = async (input: AssignTaskInput) => {
    if (!assignTask || assignmentPending) return;
    setAssignmentPending(true);
    setAssignmentError(null);

    try {
      await taskApi.assign(assignTask.id, input);
      setAssignTask(null);
      await refresh();
    } catch (assignError) {
      setAssignmentError(getTaskAssignmentErrorMessage(assignError));
    } finally {
      setAssignmentPending(false);
    }
  };

  const handleClaim = async (task: Task) => {
    // A claim is a single-shot mutation: ignore repeat submits while one is in flight.
    if (claimPendingTaskId) return;
    setClaimPendingTaskId(task.id);
    setAssignmentError(null);
    setClaimNotice(null);

    try {
      await taskApi.claim(task.id);
      setClaimNotice("Task claimed. It now appears in My Tasks.");
      await refresh();
    } catch (claimErr) {
      setAssignmentError(getTaskClaimErrorMessage(claimErr));
      // The row is stale either way: another Member won, or the state moved on.
      await refresh();
    } finally {
      setClaimPendingTaskId(null);
    }
  };

  const handleStart = async (task: Task) => {
    if (startPendingTaskId) return;
    setStartPendingTaskId(task.id);

    try {
      await taskApi.start(task.id);
      await refresh();
    } catch (startError) {
      setAssignmentError(getTaskStartErrorMessage(startError));
    } finally {
      setStartPendingTaskId(null);
    }
  };

  return (
    <section className="@container grid w-full min-w-0 gap-4 xl:-mt-4" aria-label="Tasks workspace">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-balance text-2xl font-bold text-ink sm:text-3xl">
            Tasks{" "}
            <span className="text-brand">
              <TaskLayersIcon size={28} />
            </span>
          </h1>
          <p className="mt-1 text-pretty text-sm text-ink-secondary">
            Plan, assign, track, and execute operational tasks.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canCreateTask(viewer) && (
            <Link
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 text-sm font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand bg-brand text-ink-onbrand hover:bg-brand-hover"
              href="/tasks/new"
            >
              <span aria-hidden="true" className="text-lg leading-none">
                +
              </span>
              Create Task
            </Link>
          )}
          {canCreateEveryoneBatch(viewer) && (
            <Link
              href="/tasks/new#assignment-mode"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-elevated px-3 text-sm font-semibold text-ink hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              <TaskLayersIcon size={18} /> Bulk Task Setup
            </Link>
          )}
        </div>
      </div>
      <TaskExecutiveBand data={overview} />
      <div className="grid min-w-0 items-start gap-3 @5xl:grid-cols-[minmax(0,1fr)_26%]">
        <div className="grid min-w-0 gap-3">
          <TaskFilters
            key={view}
            viewer={viewer}
            filters={filters}
            onApply={applyFilters}
            onClear={clearFilters}
          />

          <p className="sr-only" role="status" aria-live="polite">
            {claimNotice}
          </p>

          {loading && <LoadingState message="Loading Tasks..." />}
          {error && !loading && (
            <ErrorState message={getTaskErrorView(error).message} onRetry={() => void refresh()} />
          )}
          {!loading && !error && tasks.length === 0 && (
            <EmptyState
              title={emptyView.title}
              message={emptyView.message}
              className="gap-1! py-4! [&>div:first-child]:mb-1! [&>div:first-child]:size-8! [&_svg]:size-4!"
            />
          )}
          {!loading && !error && tasks.length > 0 && (
            <>
              <TaskTable
                tasks={tasks}
                viewer={viewer}
                onAssign={(task) => {
                  setAssignmentError(null);
                  setAssignTask(task);
                }}
                onClaim={handleClaim}
                onStart={handleStart}
              />
              <Pagination meta={meta} onPageChange={setPage} disabled={loading} />
            </>
          )}

          {assignmentError && !assignTask && (
            <p
              className="rounded-lg border border-line bg-elevated px-4 py-3 text-sm text-critical"
              role="alert"
            >
              {assignmentError}
            </p>
          )}
        </div>
        <TaskOperationalInsights
          tasks={tasks}
          overview={overview}
          workload={workload}
          loading={loading}
          failed={Boolean(error)}
        />
      </div>
      <TaskAssignmentDialog
        task={assignTask}
        pending={assignmentPending}
        error={assignmentError}
        onSubmit={handleAssign}
        onClose={() => !assignmentPending && setAssignTask(null)}
      />
    </section>
  );
};
