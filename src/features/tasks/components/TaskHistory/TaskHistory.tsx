"use client";

import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Pagination } from "@/components/ui/Pagination";
import { useEffect } from "react";
import { formatDisplayDate } from "@/utils/date";
import { obfuscateId } from "@/utils/id-obfuscator";
import { useTaskHistory } from "../../hooks/use-task-history";
import { getTaskErrorView } from "../task-errors";
import { TaskStatusPill } from "../TaskDetails/TaskDetailPills";
import { taskDetailFieldLabel, taskDetailMuted } from "../TaskDetails/task-detail-surface";

export interface TaskHistoryProps {
  taskId: string;
  refreshKey?: number;
}

export const TaskHistory = ({ taskId, refreshKey = 0 }: TaskHistoryProps) => {
  const { entries, meta, loading, error, setPage, refresh } = useTaskHistory(taskId);

  useEffect(() => {
    if (refreshKey > 0) void refresh();
  }, [refresh, refreshKey]);

  return (
    <section
      className="flex min-h-0 min-w-0 flex-1 flex-col gap-3"
      aria-label="Activity history"
      data-task-history=""
    >
      <h2 className="sr-only">Activity History</h2>
      {loading && <LoadingState message="Loading Task history..." />}
      {error && !loading && (
        <ErrorState message={getTaskErrorView(error).message} onRetry={() => void refresh()} />
      )}
      {!loading && !error && entries.length === 0 && (
        <EmptyState title="No history found" message="No status history entries are available." />
      )}
      {!loading && !error && entries.length > 0 && (
        <>
          <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
            {entries.map((entry, index) => {
              const itemKey =
                entry.id ?? `${entry.taskId}-${entry.changedAt}-${entry.toStatus}-${index}`;
              const changedByName =
                entry.changedBy?.name ??
                (entry.changedBy?.id
                  ? obfuscateId(entry.changedBy.id, "USR")
                  : obfuscateId(entry.changedById, "USR"));

              return (
                <li
                  key={itemKey}
                  className="rounded-[10px] border border-line-subtle bg-subtle/40 px-3.5 py-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      {entry.fromStatus ? (
                        <TaskStatusPill status={entry.fromStatus} />
                      ) : (
                        <span className={taskDetailMuted}>—</span>
                      )}
                      <span aria-hidden="true" className="text-ink-muted">
                        →
                      </span>
                      <TaskStatusPill status={entry.toStatus} />
                    </div>
                    <span className="text-[11px] tabular-nums text-ink-muted">
                      {formatDisplayDate(entry.changedAt)}
                    </span>
                  </div>
                  <p className="m-0 mt-2 text-[12px] leading-relaxed text-ink-secondary">
                    {entry.notes ?? "No notes provided."}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className={taskDetailFieldLabel}>Changed By</span>
                    <span className="text-[11.5px] font-medium text-ink">{changedByName}</span>
                  </div>
                </li>
              );
            })}
          </ol>
          <Pagination meta={meta} onPageChange={setPage} disabled={loading} />
        </>
      )}
    </section>
  );
};
