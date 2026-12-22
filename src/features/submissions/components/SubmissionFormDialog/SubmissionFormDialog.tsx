"use client";

import { useMemo, useRef, useState } from "react";
import type { ChangeEvent } from "react";
import { Modal } from "@/components/ui/Modal";
import {
  ATTACHMENT_FILE_ACCEPT,
  MAX_ATTACHMENT_FILES_PER_BATCH,
  formatFileSize,
  formatFileType,
} from "@/features/files";
import type { CreateSubmissionInput } from "../../types/submission.types";
import {
  canSubmitSelectedFiles,
  validateSubmissionFileSelection,
  validateSubmissionText,
} from "../../utils/submission-file-validation";
import styles from "./SubmissionFormDialog.module.css";

export interface SubmissionFormDialogProps {
  open: boolean;
  mode: "submit" | "resubmit";
  pending: boolean;
  error: string | null;
  onSubmit: (input: CreateSubmissionInput) => Promise<boolean>;
  onClose: () => void;
}

interface PendingSubmissionFile {
  id: number;
  file: File;
}

export const SubmissionFormDialog = ({
  open,
  mode,
  pending,
  error,
  onSubmit,
  onClose,
}: SubmissionFormDialogProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const nextFileIdRef = useRef(1);
  const [submissionText, setSubmissionText] = useState("");
  const [pendingFiles, setPendingFiles] = useState<PendingSubmissionFile[]>([]);
  const [textError, setTextError] = useState<string | null>(null);

  const validation = useMemo(
    () => validateSubmissionFileSelection(pendingFiles.map((pendingFile) => pendingFile.file)),
    [pendingFiles],
  );
  const remainingSlots = Math.max(MAX_ATTACHMENT_FILES_PER_BATCH - pendingFiles.length, 0);
  const canAddFiles = !pending && pendingFiles.length < MAX_ATTACHMENT_FILES_PER_BATCH;

  const title = mode === "resubmit" ? "Resubmit Work" : "Submit Work";
  const canSubmit = useMemo(
    () =>
      submissionText.trim().length > 0 &&
      canSubmitSelectedFiles(validation.selectedFiles, validation.fileError) &&
      !pending,
    [pending, submissionText, validation.fileError, validation.selectedFiles],
  );

  const appendFiles = (incomingFiles: File[]) => {
    if (incomingFiles.length === 0) return;

    const entries = incomingFiles.map((file) => ({
      id: nextFileIdRef.current++,
      file,
    }));
    setPendingFiles((currentFiles) => [...currentFiles, ...entries]);
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const incomingFiles = Array.from(event.target.files ?? []);
    // Reset after capture so the same file can be picked again after removal.
    event.target.value = "";
    appendFiles(incomingFiles);
  };

  const handleRemoveFile = (id: number) => {
    setPendingFiles((currentFiles) => currentFiles.filter((pendingFile) => pendingFile.id !== id));
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const handleSubmit = async () => {
    const nextTextError = validateSubmissionText(submissionText);
    setTextError(nextTextError);
    if (nextTextError || !canSubmit) return;

    const submitted = await onSubmit({
      submissionText: submissionText.trim(),
      files: pendingFiles.map((pendingFile) => pendingFile.file),
    });

    if (!submitted) return;

    setSubmissionText("");
    setPendingFiles([]);
    setTextError(null);
    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  return (
    <Modal
      open={open}
      title={title}
      description="Submission files are uploaded with this version and cannot be changed later."
      onClose={onClose}
    >
      <div className={styles.form}>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        <label className={styles.label} htmlFor="submission-text">
          Submission Text *
        </label>
        <textarea
          id="submission-text"
          value={submissionText}
          onChange={(event) => {
            setSubmissionText(event.target.value);
            setTextError(null);
          }}
          disabled={pending}
          rows={6}
        />
        {textError && <p className={styles.error}>{textError}</p>}

        <label className={styles.label} htmlFor="submission-files">
          Supporting Files
        </label>
        <input
          ref={inputRef}
          id="submission-files"
          className={styles.fileInput}
          type="file"
          multiple
          accept={ATTACHMENT_FILE_ACCEPT}
          onChange={handleFileChange}
          disabled={pending}
        />
        <div className={styles.filePickerRow}>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={() => inputRef.current?.click()}
            disabled={!canAddFiles}
          >
            Add Files
          </button>
          <span className={styles.note}>
            {remainingSlots} of {MAX_ATTACHMENT_FILES_PER_BATCH} file slots remaining.
          </span>
        </div>
        <p className={styles.note}>
          Optional. Each Submission version can include up to {MAX_ATTACHMENT_FILES_PER_BATCH}{" "}
          files.
        </p>
        {validation.fileError && (
          <p className={styles.error} role="alert">
            {validation.fileError}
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
                      <span className={styles.fileMeta}>
                        {formatFileSize(pendingFile.file.size)} ·{" "}
                        {formatFileType(pendingFile.file.type, pendingFile.file.name)}
                      </span>
                      {selected?.error && <p className={styles.error}>{selected.error}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveFile(pendingFile.id)}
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

        <div className={styles.actions}>
          <button
            type="button"
            className={styles.secondaryButton}
            onClick={onClose}
            disabled={pending}
          >
            Cancel
          </button>
          <button
            type="button"
            className={styles.primaryButton}
            onClick={() => void handleSubmit()}
            disabled={!canSubmit}
          >
            {pending ? "Saving..." : title}
          </button>
        </div>
      </div>
    </Modal>
  );
};
