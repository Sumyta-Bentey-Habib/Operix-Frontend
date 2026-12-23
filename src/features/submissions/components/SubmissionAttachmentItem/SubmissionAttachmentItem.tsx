"use client";

import {
  FileTypeIcon,
  cleanFilename,
  formatFileSize,
  formatFileType,
  getFileTypeInfo,
} from "@/features/files";
import type { SubmissionAttachmentResponse } from "@/features/files";
import { formatDisplayDateTime } from "@/utils/date";

export type PersistedFileStatus = "UPLOADED" | "UNAVAILABLE";

export interface SubmissionAttachmentItemProps {
  attachment: SubmissionAttachmentResponse;
  downloading: boolean;
  onDownload: (attachment: SubmissionAttachmentResponse) => void;
  onView?: (attachment: SubmissionAttachmentResponse) => void;
  deleting?: boolean;
  onDelete?: (attachment: SubmissionAttachmentResponse) => void;
  contextLabel?: string;
  status?: PersistedFileStatus;
  compact?: boolean;
}

const ACTION_BUTTON_CLASS =
  "inline-flex min-h-10 cursor-pointer items-center justify-center rounded-xl border border-[var(--border-default)] bg-[var(--bg-card-subtle)] px-4 py-2 text-sm font-bold text-[var(--text-primary)] transition-all duration-200 hover:border-[var(--border-hover)] hover:bg-[var(--bg-card-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary-emerald)] disabled:cursor-not-allowed disabled:opacity-60";

const DT_CLASS = "text-[0.72rem] font-bold uppercase text-[var(--text-muted)]";
const DD_CLASS = "mt-0.5 break-words text-[0.82rem] text-[var(--text-primary)]";

const STATUS_CLASSES: Record<PersistedFileStatus, string> = {
  UPLOADED: "border-positive/25 bg-positive/10 text-positive",
  UNAVAILABLE: "border-caution/30 bg-caution/10 text-caution",
};

const STATUS_LABELS: Record<PersistedFileStatus, string> = {
  UPLOADED: "Uploaded",
  UNAVAILABLE: "Unavailable",
};

export const SubmissionAttachmentItem = ({
  attachment,
  downloading,
  onDownload,
  onView,
  deleting = false,
  onDelete,
  contextLabel,
  status = "UPLOADED",
  compact = false,
}: SubmissionAttachmentItemProps) => {
  const { file } = attachment;
  const displayName = cleanFilename(file.originalName);
  const typeInfo = getFileTypeInfo(file.mimeType, displayName);
  const typeLabel =
    typeInfo.extensionLabel === "extension unavailable"
      ? formatFileType(file.mimeType, displayName)
      : `${formatFileType(file.mimeType, displayName)} (${typeInfo.extensionLabel})`;

  const metaItems: Array<[string, string]> = [
    ["Type", typeLabel],
    ["Size", formatFileSize(file.sizeBytes)],
    ["Uploaded", formatDisplayDateTime(file.createdAt)],
    ["Uploaded By", file.uploadedBy?.name ?? "Unknown"],
  ];
  if (contextLabel) {
    metaItems.push(["Related", contextLabel]);
  }

  return (
    <article
      data-file-status={status}
      className={`grid border border-(--border-default) bg-(--bg-card) shadow-(--card-shadow) transition-all duration-200 hover:border-(--border-hover) hover:shadow-(--card-hover-shadow) ${
        compact ? "gap-2.5 rounded-[14px] p-3" : "gap-3.5 rounded-[18px] p-4.5"
      }`}
    >
      <div className="flex min-w-0 items-start gap-3">
        <FileTypeIcon name={displayName} mimeType={file.mimeType} size={compact ? "sm" : "sm"} />
        <div className="grid min-w-0 flex-1 gap-1.5">
          <div className="flex min-w-0 flex-wrap items-start justify-between gap-2">
            <h3
              title={displayName}
              className={`min-w-0 wrap-break-word font-bold text-(--text-primary) ${
                compact ? "text-[0.88rem]" : "text-[0.95rem]"
              }`}
            >
              {displayName}
            </h3>
            <span
              className={`inline-flex h-6 shrink-0 items-center rounded-full border px-2 text-[10px] font-bold uppercase tracking-wide ${STATUS_CLASSES[status]}`}
            >
              {STATUS_LABELS[status]}
            </span>
          </div>
          {status === "UNAVAILABLE" && (
            <p className="m-0 text-[11px] font-semibold text-caution">
              File metadata is present, but authorized retrieval failed. Retry Download.
            </p>
          )}
          <dl className="m-0 grid grid-cols-[repeat(auto-fit,minmax(130px,1fr))] gap-2.5">
            {metaItems.map(([label, value]) => (
              <div key={label}>
                <dt className={DT_CLASS}>{label}</dt>
                <dd className={DD_CLASS}>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {onView && (
          <button
            type="button"
            className={ACTION_BUTTON_CLASS}
            aria-label={`Preview ${displayName}`}
            onClick={() => onView(attachment)}
          >
            View
          </button>
        )}
        <button
          type="button"
          className={ACTION_BUTTON_CLASS}
          aria-label={`Download ${displayName}`}
          onClick={() => onDownload(attachment)}
          disabled={downloading}
        >
          {downloading ? "Downloading..." : "Download"}
        </button>
        {onDelete && (
          <button
            type="button"
            className={ACTION_BUTTON_CLASS}
            aria-label={`Remove ${displayName}`}
            onClick={() => onDelete(attachment)}
            disabled={deleting}
          >
            {deleting ? "Removing..." : "Remove"}
          </button>
        )}
      </div>
    </article>
  );
};
