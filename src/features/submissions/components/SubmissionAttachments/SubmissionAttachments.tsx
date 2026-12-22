"use client";

import { useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  ATTACHMENT_FILE_ACCEPT,
  FilePreviewModal,
  MAX_ATTACHMENT_FILES_PER_BATCH,
  cleanFilename,
  fileApi,
  formatFileSize,
  formatFileType,
  isValidFileBatch,
  triggerBrowserDownload,
} from "@/features/files";
import type { SubmissionAttachmentResponse } from "@/features/files";
import { validateSubmissionFileSelection } from "../../utils/submission-file-validation";
import { getSubmissionErrorView } from "../submission-errors";
import { SubmissionAttachmentItem } from "../SubmissionAttachmentItem";

export interface SubmissionAttachmentsProps {
  attachments: SubmissionAttachmentResponse[];
  canEdit?: boolean;
  storageAvailable?: boolean;
  pending?: boolean;
  mutationError?: string | null;
  onUpload?: (files: File[]) => Promise<boolean | void> | boolean | void;
  onDelete?: (attachment: SubmissionAttachmentResponse) => Promise<void> | void;
}

interface PendingSubmissionFile {
  id: number;
  file: File;
}

export const SubmissionAttachments = ({
  attachments,
  canEdit = false,
  storageAvailable = true,
  pending = false,
  mutationError = null,
  onUpload,
  onDelete,
}: SubmissionAttachmentsProps) => {
  const editAllowed = canEdit && storageAvailable;
  const inputRef = useRef<HTMLInputElement>(null);
  const nextFileIdRef = useRef(1);
  const [pendingFiles, setPendingFiles] = useState<PendingSubmissionFile[]>([]);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [uploadFailure, setUploadFailure] = useState<string | null>(null);
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
  const [previewAttachment, setPreviewAttachment] = useState<SubmissionAttachmentResponse | null>(
    null,
  );

  const validation = useMemo(
    () => validateSubmissionFileSelection(pendingFiles.map((pendingFile) => pendingFile.file)),
    [pendingFiles],
  );
  const remainingCapacity = Math.max(MAX_ATTACHMENT_FILES_PER_BATCH - attachments.length, 0);
  const remainingSlots = Math.max(remainingCapacity - pendingFiles.length, 0);
  const capacityError =
    pendingFiles.length > remainingCapacity
      ? "A Submission can contain at most five attachments."
      : validation.fileError;
  const uploadDisabled =
    pending ||
    pendingFiles.length === 0 ||
    !isValidFileBatch(validation.selectedFiles, capacityError);
  const canAddFiles = !pending && pendingFiles.length < remainingCapacity;

  const handleDownload = async (attachment: SubmissionAttachmentResponse) => {
    if (downloadingFileId) return;
    setDownloadingFileId(attachment.file.id);
    setDownloadError(null);

    try {
      const result = await fileApi.download(attachment.file.id);
      triggerBrowserDownload({
        blob: result.blob,
        filename: result.filename,
        fallbackFilename: cleanFilename(attachment.file.originalName),
      });
    } catch (downloadFailure) {
      setDownloadError(getSubmissionErrorView(downloadFailure).message);
    } finally {
      setDownloadingFileId(null);
    }
  };

  const appendFiles = (incomingFiles: File[]) => {
    if (incomingFiles.length === 0) return;

    setUploadFailure(null);
    const entries = incomingFiles.map((file) => ({
      id: nextFileIdRef.current++,
      file,
    }));
    setPendingFiles((currentFiles) => [...currentFiles, ...entries]);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const incomingFiles = Array.from(event.target.files ?? []);
    // Reset the input so the same file can be selected again after removal.
    event.target.value = "";
    appendFiles(incomingFiles);
  };

  const handleRemovePending = (id: number) => {
    setPendingFiles((currentFiles) => currentFiles.filter((pendingFile) => pendingFile.id !== id));
    setUploadFailure(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const handleUpload = async () => {
    if (uploadDisabled || !onUpload) return;

    setUploadFailure(null);
    try {
      const uploaded = await onUpload(pendingFiles.map((pendingFile) => pendingFile.file));
      if (uploaded === false) return;

      setPendingFiles([]);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    } catch {
      setUploadFailure("File upload failed. Try again.");
    }
  };

  return (
    <section className="grid gap-3.5">
      <div>
        <h2 className="text-[1.2rem] font-bold text-(--text-primary)">Submission Attachments</h2>
        <p className="text-sm text-(--text-secondary)">
          {!storageAvailable
            ? "File storage is disabled for this deployment. Attachments cannot be uploaded or removed until an administrator enables storage."
            : editAllowed
              ? "Supporting evidence can be updated until this Submission is reviewed or locked."
              : "Submission evidence is read-only in the current workflow state."}
        </p>
      </div>
      {!storageAvailable && (
        <p
          role="status"
          className="rounded-xl border border-caution/40 bg-caution/10 px-3 py-2.5 text-xs font-medium text-ink"
        >
          File storage is currently unavailable. Existing attachments remain listed and access rules
          are unchanged.
        </p>
      )}
      {editAllowed && onUpload && (
        <div className="grid gap-3 rounded-xl border border-(--border-default) bg-(--bg-card-subtle) p-3">
          <div className="flex flex-wrap items-center gap-3">
            <input
              ref={inputRef}
              id="submission-attachment-files"
              className="sr-only"
              type="file"
              multiple
              accept={ATTACHMENT_FILE_ACCEPT}
              aria-label="Choose submission attachment files"
              disabled={pending || pendingFiles.length >= remainingCapacity}
              onChange={handleInputChange}
            />
            <button
              type="button"
              className="rounded-xl border border-(--border-default) bg-(--bg-card) px-3 py-2 text-xs font-bold text-(--text-primary) transition-colors hover:border-(--border-hover) disabled:cursor-not-allowed disabled:opacity-60"
              onClick={() => inputRef.current?.click()}
              disabled={!canAddFiles}
            >
              Add Files
            </button>
            <button
              type="button"
              className="rounded-xl bg-(--primary-emerald) px-3 py-2 text-xs font-bold text-(--text-on-primary) disabled:cursor-not-allowed disabled:opacity-60"
              onClick={() => void handleUpload()}
              disabled={uploadDisabled}
            >
              {pending ? "Uploading..." : "Upload"}
            </button>
            <span className="text-xs text-(--text-secondary)">
              {attachments.length}/{MAX_ATTACHMENT_FILES_PER_BATCH} files uploaded ·{" "}
              {pendingFiles.length} pending · {remainingSlots} slots remaining
            </span>
          </div>
          {capacityError && (
            <p className="font-semibold text-(--destructive)" role="alert">
              {capacityError}
            </p>
          )}
          {pendingFiles.length > 0 && (
            <div className="grid gap-2">
              <p className="text-xs font-bold text-(--text-secondary)" role="status">
                {pendingFiles.length} {pendingFiles.length === 1 ? "file" : "files"} selected
              </p>
              <ul className="grid gap-2" aria-label="Selected files">
                {pendingFiles.map((pendingFile, index) => {
                  const selected = validation.selectedFiles[index];
                  return (
                    <li
                      key={pendingFile.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-(--border-default) bg-(--bg-card) p-2.5"
                    >
                      <div className="min-w-0">
                        <strong className="block truncate text-sm text-(--text-primary)">
                          {pendingFile.file.name}
                        </strong>
                        <span className="text-[11px] text-(--text-secondary)">
                          {formatFileSize(pendingFile.file.size)} ·{" "}
                          {formatFileType(pendingFile.file.type, pendingFile.file.name)}
                        </span>
                        {selected?.error && (
                          <p className="mt-1 text-xs font-semibold text-(--destructive)">
                            {selected.error}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        className="rounded-xl border border-(--border-default) bg-(--bg-card-subtle) px-3 py-2 text-xs font-bold text-(--text-primary) disabled:cursor-not-allowed disabled:opacity-60"
                        onClick={() => handleRemovePending(pendingFile.id)}
                        disabled={pending}
                      >
                        Remove
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      )}
      {mutationError && (
        <p className="font-semibold text-(--destructive)" role="alert">
          {mutationError}
        </p>
      )}
      {uploadFailure && (
        <p className="font-semibold text-(--destructive)" role="alert">
          {uploadFailure}
        </p>
      )}
      {downloadError && (
        <p className="font-semibold text-(--destructive)" role="alert">
          {downloadError}
        </p>
      )}
      {attachments.length === 0 ? (
        <EmptyState title="No attachments found" message="This Submission has no attachments." />
      ) : (
        <div className="grid gap-3">
          {attachments.map((attachment) => (
            <SubmissionAttachmentItem
              key={attachment.file.id}
              attachment={attachment}
              downloading={downloadingFileId === attachment.file.id}
              onDownload={(nextAttachment) => void handleDownload(nextAttachment)}
              onView={(nextAttachment) => setPreviewAttachment(nextAttachment)}
              deleting={pending}
              onDelete={
                editAllowed && onDelete
                  ? (nextAttachment) => void onDelete(nextAttachment)
                  : undefined
              }
            />
          ))}
        </div>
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
