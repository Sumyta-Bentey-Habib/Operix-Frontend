"use client";

import { useState } from "react";
import { ErrorState } from "@/components/ui/ErrorState";
import { FilePreviewModal, cleanFilename, fileApi, triggerBrowserDownload } from "@/features/files";
import type { AttachmentResponse } from "@/features/tasks/types/task-attachment.types";
import type { Task } from "@/features/tasks/types/task.types";
import { TaskAttachmentItem } from "@/features/tasks/components/TaskAttachmentItem";
import { useTaskRelatedFiles } from "../../hooks/use-task-related-files";
import { getSubmissionErrorView } from "../submission-errors";
import { SubmissionFileList } from "../SubmissionFileList";

export interface TaskRelatedFilesProps {
  task: Task;
  refreshKey?: number;
}

export const TaskRelatedFiles = ({ task, refreshKey = 0 }: TaskRelatedFilesProps) => {
  const { taskAttachments, submissions, loading, error, refresh } = useTaskRelatedFiles(
    task.id,
    refreshKey,
  );
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
  const [unavailableFileIds, setUnavailableFileIds] = useState<Set<string>>(() => new Set());
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [previewAttachment, setPreviewAttachment] = useState<AttachmentResponse | null>(null);

  const handleDownload = async (attachment: AttachmentResponse) => {
    if (downloadingFileId) return;
    setDownloadingFileId(attachment.file.id);
    setDownloadError(null);

    try {
      const result = await fileApi.download(attachment.file.id);
      setUnavailableFileIds((current) => {
        if (!current.has(attachment.file.id)) return current;
        const next = new Set(current);
        next.delete(attachment.file.id);
        return next;
      });
      triggerBrowserDownload({
        blob: result.blob,
        filename: result.filename,
        fallbackFilename: cleanFilename(attachment.file.originalName),
      });
    } catch (downloadFailure) {
      setDownloadError(getSubmissionErrorView(downloadFailure).message);
      setUnavailableFileIds((current) => new Set(current).add(attachment.file.id));
    } finally {
      setDownloadingFileId(null);
    }
  };

  return (
    <section
      aria-label="All related files"
      className="grid gap-3 rounded-[14px] border border-line bg-subtle/30 p-3.5"
      data-related-files=""
    >
      <div>
        <h2 className="m-0 text-[0.95rem] font-bold text-ink">All Related Files</h2>
        <p className="m-0 mt-0.5 text-[11.5px] leading-snug text-ink-secondary">
          Files attached directly to this Task and files attached to each Submission version, shown
          separately within your authorized access.
        </p>
      </div>

      {loading && (
        <p className="m-0 text-[12px] font-medium text-ink-secondary" role="status">
          Loading related files...
        </p>
      )}
      {Boolean(error) && !loading && (
        <ErrorState
          message={getSubmissionErrorView(error).message}
          onRetry={() => void refresh()}
        />
      )}
      {!loading && !error && (
        <>
          {downloadError && (
            <p
              role="alert"
              className="m-0 rounded-[10px] border border-critical/35 bg-critical/10 px-3 py-2 text-[11.5px] font-semibold text-critical"
            >
              {downloadError}
            </p>
          )}
          <div className="grid gap-2" data-related-files-group="task">
            <h3 className="m-0 text-[11px] font-extrabold uppercase tracking-wide text-ink-secondary">
              Task files · Task {task.referenceCode} ({taskAttachments.length})
            </h3>
            {taskAttachments.length === 0 ? (
              <p className="m-0 text-[11.5px] text-ink-secondary">
                No files are attached directly to this Task.
              </p>
            ) : (
              <div className="grid gap-2.5">
                {taskAttachments.map((attachment) => (
                  <TaskAttachmentItem
                    key={attachment.id}
                    attachment={attachment}
                    contextLabel={`Task ${task.referenceCode}`}
                    status={unavailableFileIds.has(attachment.file.id) ? "UNAVAILABLE" : "UPLOADED"}
                    downloading={downloadingFileId === attachment.file.id}
                    onDownload={(nextAttachment) => void handleDownload(nextAttachment)}
                    onView={(nextAttachment) => setPreviewAttachment(nextAttachment)}
                  />
                ))}
              </div>
            )}
          </div>
          <div className="grid gap-2.5" data-related-files-group="submissions">
            <h3 className="m-0 text-[11px] font-extrabold uppercase tracking-wide text-ink-secondary">
              Submission files (
              {submissions.reduce(
                (sum, submission) => sum + (submission.attachments?.length ?? 0),
                0,
              )}
              )
            </h3>
            {submissions.length === 0 ? (
              <p className="m-0 text-[11.5px] text-ink-secondary">
                No Submissions are visible for this Task.
              </p>
            ) : (
              submissions.map((submission) => (
                <div
                  key={submission.id}
                  className="grid gap-1.5"
                  data-related-submission-version={submission.version}
                >
                  <p className="m-0 text-[11.5px] font-bold text-ink">
                    Submission version {submission.version}
                    <span className="ml-1 font-normal text-ink-secondary">
                      · {submission.attachments?.length ?? 0} file
                      {(submission.attachments?.length ?? 0) === 1 ? "" : "s"}
                    </span>
                  </p>
                  <SubmissionFileList
                    attachments={submission.attachments ?? []}
                    submissionVersion={submission.version}
                  />
                </div>
              ))
            )}
          </div>
        </>
      )}
      <FilePreviewModal
        open={Boolean(previewAttachment)}
        file={previewAttachment?.file ?? null}
        onClose={() => setPreviewAttachment(null)}
        onDownload={() => {
          if (previewAttachment) {
            void handleDownload(previewAttachment);
          }
        }}
      />
    </section>
  );
};
