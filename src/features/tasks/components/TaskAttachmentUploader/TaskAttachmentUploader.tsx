"use client";

import { useMemo, useRef, useState } from "react";
import type { ChangeEvent, DragEvent } from "react";
import { formatFileSize, formatFileType, sanitizeUploadFile } from "@/features/files";
import {
  canUploadSelectedAttachments,
  MAX_TASK_ATTACHMENTS,
  TASK_ATTACHMENT_ACCEPT,
  validateAttachmentSelection,
} from "../../utils/task-attachment-validation";

import styles from "./TaskAttachmentUploader.module.css";

export interface TaskAttachmentUploaderProps {
  currentAttachmentCount: number;
  pending: boolean;
  error: string | null;
  onUpload: (files: File[]) => Promise<boolean>;
}

interface PendingAttachmentFile {
  id: number;
  file: File;
}

export const TaskAttachmentUploader = ({
  currentAttachmentCount,
  pending,
  error,
  onUpload,
}: TaskAttachmentUploaderProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const nextFileIdRef = useRef(1);
  const [pendingFiles, setPendingFiles] = useState<PendingAttachmentFile[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);

  const validation = useMemo(
    () =>
      validateAttachmentSelection(
        pendingFiles.map((pendingFile) => pendingFile.file),
        currentAttachmentCount,
      ),
    [currentAttachmentCount, pendingFiles],
  );
  const capacityLimit = Math.max(MAX_TASK_ATTACHMENTS - currentAttachmentCount, 0);
  const remainingSlots = Math.max(capacityLimit - pendingFiles.length, 0);
  const uploadDisabled =
    pending ||
    pendingFiles.length === 0 ||
    !canUploadSelectedAttachments(validation.selectedFiles, validation.capacityError);
  const canAddFiles = !pending && pendingFiles.length < capacityLimit;

  const appendFiles = (incomingFiles: File[]) => {
    if (incomingFiles.length === 0) return;

    const entries = incomingFiles.map((file) => ({
      id: nextFileIdRef.current++,
      file: sanitizeUploadFile(file),
    }));
    setPendingFiles((currentFiles) => [...currentFiles, ...entries]);
  };

  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const incomingFiles = Array.from(event.target.files ?? []);
    // Reset the native input after capturing its files so removing a pending
    // selection allows the same file to be chosen again in a later picker.
    event.target.value = "";
    appendFiles(incomingFiles);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!pending) {
      setIsDragOver(true);
    }
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragOver(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragOver(false);
    if (pending) return;

    const droppedFiles = Array.from(event.dataTransfer.files ?? []);
    appendFiles(droppedFiles);
  };

  const handleRemove = (id: number) => {
    setPendingFiles((currentFiles) => currentFiles.filter((pendingFile) => pendingFile.id !== id));
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const handleUpload = async () => {
    if (uploadDisabled) return;

    const uploaded = await onUpload(pendingFiles.map((pendingFile) => pendingFile.file));
    if (!uploaded) return;

    setPendingFiles([]);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  if (currentAttachmentCount >= MAX_TASK_ATTACHMENTS) {
    return <p className={styles.note}>This Task already has the maximum of 5 attachments.</p>;
  }

  const activeCapacityError = pendingFiles.length > 0 ? validation.capacityError : null;
  const displayError = activeCapacityError ?? error;

  return (
    <div
      className={`${styles.uploader} ${isDragOver ? styles.dragOver : ""}`}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <label className={styles.label} htmlFor="task-attachments">
        Add attachments
      </label>
      <input
        ref={inputRef}
        id="task-attachments"
        className={styles.fileInput}
        type="file"
        multiple
        accept={TASK_ATTACHMENT_ACCEPT}
        onChange={handleInputChange}
        disabled={pending}
      />
      <p className={styles.note}>
        {remainingSlots} of {MAX_TASK_ATTACHMENTS} attachment slots remaining. Supported files: PDF,
        images, Word, Excel, and PowerPoint.
      </p>

      <div className={styles.actions}>
        <button
          type="button"
          className={styles.addButton}
          onClick={() => inputRef.current?.click()}
          disabled={!canAddFiles}
        >
          Add Files
        </button>
        <button
          type="button"
          className={styles.uploadButton}
          onClick={() => void handleUpload()}
          disabled={uploadDisabled}
        >
          {pending ? "Uploading..." : "Upload"}
        </button>
      </div>

      {displayError && (
        <p className={styles.error} role="alert">
          {displayError}
        </p>
      )}

      {pendingFiles.length > 0 && (
        <>
          <p className={styles.selectionCount} role="status">
            {pendingFiles.length} {pendingFiles.length === 1 ? "file" : "files"} selected
          </p>
          <ul className={styles.selection} aria-label="Selected files">
            {pendingFiles.map((pendingFile, index) => {
              const selected = validation.selectedFiles[index];
              return (
                <li key={pendingFile.id} className={styles.selectionItem}>
                  <div className={styles.fileInfo}>
                    <strong>{pendingFile.file.name}</strong>
                    <span className={styles.fileSize}>
                      {formatFileSize(pendingFile.file.size)} ·{" "}
                      {formatFileType(pendingFile.file.type, pendingFile.file.name)}
                    </span>
                    {selected?.error && <p className={styles.error}>{selected.error}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemove(pendingFile.id)}
                    disabled={pending}
                  >
                    Remove
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
};
