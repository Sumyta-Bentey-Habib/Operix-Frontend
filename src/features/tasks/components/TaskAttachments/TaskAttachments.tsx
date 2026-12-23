"use client";

import { useState } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  FilePreviewModal,
  cleanFilename,
  fileApi,
  triggerBrowserDownload,
  useFileStorageCapabilities,
} from "@/features/files";

import {
  canDeleteTaskAttachment,
  canStartTask,
  getTaskAttachmentUploadState,
  type TaskAttachmentUploadUnavailableReason,
} from "@/lib/auth/permissions";
import { taskApi } from "../../api/task.api";
import { taskAttachmentApi } from "../../api/task-attachment.api";
import { useTaskAttachments } from "../../hooks/use-task-attachments";
import type { AttachmentResponse } from "../../types/task-attachment.types";
import type { Task } from "../../types/task.types";
import {
  getTaskAttachmentErrorView,
  isTaskAttachmentForbiddenError,
  isTaskAttachmentsNotEditableError,
} from "../task-attachment-errors";
import { TaskAttachmentDeleteDialog } from "../TaskAttachmentDeleteDialog";
import { TaskAttachmentList } from "../TaskAttachmentList";
import { TaskAttachmentUploader } from "../TaskAttachmentUploader";

export interface TaskAttachmentsProps {
  task: Task;
  onTaskRefresh: () => Promise<void> | void;
}

const UPLOAD_UNAVAILABLE_MESSAGES: Record<TaskAttachmentUploadUnavailableReason, string> = {
  NOT_AUTHORIZED: "You do not have permission to add attachments to this Task.",
  NOT_RESPONSIBLE: "Only the current Responsible Member can add attachments to this Task.",
  LIFECYCLE_LOCKED: "Task attachments are locked for the current Task state.",
  DISTRIBUTION_LOCKED: "Attachments are locked after this Global Task was distributed.",
  LIMIT_REACHED: "Maximum of 5 Task attachments reached.",
};

export const TaskAttachments = ({ task, onTaskRefresh }: TaskAttachmentsProps) => {
  const { viewer } = useAuth();
  const { capabilities } = useFileStorageCapabilities();
  const storageAvailable = capabilities?.enabled !== false;
  const { attachments, loading, error, refresh } = useTaskAttachments(task.id);
  const [uploadPending, setUploadPending] = useState(false);
  const [deletingAttachmentId, setDeletingAttachmentId] = useState<string | null>(null);
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
  const [selectedDelete, setSelectedDelete] = useState<AttachmentResponse | null>(null);

  const [previewAttachment, setPreviewAttachment] = useState<AttachmentResponse | null>(null);
  const [mutationError, setMutationError] = useState<string | null>(null);

  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [unavailableFileIds, setUnavailableFileIds] = useState<Set<string>>(() => new Set());
  const uploadState = getTaskAttachmentUploadState(viewer, task, attachments.length);

  const handleEditabilityConflict = async (conflictError: unknown) => {
    setMutationError(getTaskAttachmentErrorView(conflictError).message);
    await onTaskRefresh();
    await refresh();
  };

  const handleUpload = async (files: File[]): Promise<boolean> => {
    if (uploadPending || !storageAvailable) return false;
    setUploadPending(true);
    setMutationError(null);

    try {
      await taskAttachmentApi.upload(task.id, files);

      if (canStartTask(viewer, task)) {
        try {
          await taskApi.start(task.id);
        } catch {
          // If auto-start fails, task refresh will reconcile state
        }
      }

      await onTaskRefresh();
      await refresh();
      return true;
    } catch (uploadError) {
      if (
        isTaskAttachmentsNotEditableError(uploadError) ||
        isTaskAttachmentForbiddenError(uploadError)
      ) {
        await handleEditabilityConflict(uploadError);
      } else {
        setMutationError(getTaskAttachmentErrorView(uploadError).message);
      }
      return false;
    } finally {
      setUploadPending(false);
    }
  };

  const handleDelete = async () => {
    if (!selectedDelete || deletingAttachmentId || !storageAvailable) return;
    const attachmentId = selectedDelete.id;
    setDeletingAttachmentId(attachmentId);
    setMutationError(null);

    try {
      await taskAttachmentApi.remove(task.id, attachmentId);
      setSelectedDelete(null);
      await refresh();
    } catch (deleteError) {
      if (
        isTaskAttachmentsNotEditableError(deleteError) ||
        isTaskAttachmentForbiddenError(deleteError)
      ) {
        await handleEditabilityConflict(deleteError);
      } else {
        setMutationError(getTaskAttachmentErrorView(deleteError).message);
      }
    } finally {
      setDeletingAttachmentId(null);
    }
  };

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
      setDownloadError(getTaskAttachmentErrorView(downloadFailure).message);
      setUnavailableFileIds((current) => new Set(current).add(attachment.file.id));
    } finally {
      setDownloadingFileId(null);
    }
  };

  return (
    <section
      className="flex min-h-0 min-w-0 flex-1 flex-col gap-3"
      aria-label="Task attachments"
      data-task-attachments=""
    >
      <h2 className="sr-only">Attachments</h2>
      <p className="m-0 max-w-[62ch] text-[11.5px] leading-snug text-ink-secondary">
        Authenticated file metadata and downloads for this Task.
      </p>

      {mutationError && (
        <p
          className="m-0 rounded-[10px] border border-critical/35 bg-critical/10 px-3 py-2 text-[11.5px] font-semibold text-critical"
          role="alert"
        >
          {mutationError}
        </p>
      )}
      {downloadError && (
        <p
          className="m-0 rounded-[10px] border border-critical/35 bg-critical/10 px-3 py-2 text-[11.5px] font-semibold text-critical"
          role="alert"
        >
          {downloadError}
        </p>
      )}

      {!storageAvailable ? (
        <p
          role="status"
          className="m-0 rounded-[10px] border border-caution/40 bg-caution/10 px-3 py-2.5 text-[11.5px] leading-snug font-medium text-ink"
        >
          File storage is disabled for this deployment. Attachments cannot be uploaded or removed
          until an administrator enables storage.
        </p>
      ) : uploadState.canUpload ? (
        <TaskAttachmentUploader
          currentAttachmentCount={attachments.length}
          pending={uploadPending}
          error={null}
          onUpload={handleUpload}
        />
      ) : (
        <p className="m-0 rounded-[10px] border border-line bg-subtle/40 px-3 py-2.5 text-[11.5px] leading-snug font-medium text-ink-secondary">
          {UPLOAD_UNAVAILABLE_MESSAGES[uploadState.reason]}
        </p>
      )}

      <TaskAttachmentList
        attachments={attachments}
        loading={loading}
        error={error}
        canDeleteAttachment={(attachment) =>
          storageAvailable && canDeleteTaskAttachment(viewer, task, attachment)
        }
        downloadingFileId={downloadingFileId}
        deletingAttachmentId={deletingAttachmentId}
        unavailableFileIds={unavailableFileIds}
        contextLabel={`Task ${task.referenceCode}`}
        onRetry={() => void refresh()}
        onDownload={(attachment) => void handleDownload(attachment)}
        onDelete={setSelectedDelete}
        onView={(attachment) => setPreviewAttachment(attachment)}
      />

      <TaskAttachmentDeleteDialog
        attachment={selectedDelete}
        pending={Boolean(deletingAttachmentId)}
        onConfirm={() => void handleDelete()}
        onClose={() => !deletingAttachmentId && setSelectedDelete(null)}
      />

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
