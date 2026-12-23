import {
  FileTypeIcon,
  cleanFilename,
  formatFileSize,
  formatFileType,
  getFileTypeInfo,
} from "@/features/files";
import { formatDisplayDateTime } from "@/utils/date";
import { obfuscateId } from "@/utils/id-obfuscator";
import type { AttachmentResponse } from "../../types/task-attachment.types";
import styles from "./TaskAttachmentItem.module.css";

export type TaskPersistedFileStatus = "UPLOADED" | "UNAVAILABLE";

export interface TaskAttachmentItemProps {
  attachment: AttachmentResponse;
  canManage?: boolean;
  canDelete?: boolean;
  downloading: boolean;
  deleting?: boolean;
  onDownload: (attachment: AttachmentResponse) => void;
  onDelete?: (attachment: AttachmentResponse) => void;
  onView?: (attachment: AttachmentResponse) => void;
  contextLabel?: string;
  status?: TaskPersistedFileStatus;
}

const STATUS_CLASSES: Record<TaskPersistedFileStatus, string> = {
  UPLOADED: "border-positive/25 bg-positive/10 text-positive",
  UNAVAILABLE: "border-caution/30 bg-caution/10 text-caution",
};

const STATUS_LABELS: Record<TaskPersistedFileStatus, string> = {
  UPLOADED: "Uploaded",
  UNAVAILABLE: "Unavailable",
};

export const TaskAttachmentItem = ({
  attachment,
  canManage = false,
  canDelete,
  downloading,
  deleting = false,
  onDownload,
  onDelete,
  onView,
  contextLabel,
  status = "UPLOADED",
}: TaskAttachmentItemProps) => {
  const { file } = attachment;
  const isDeletable = Boolean(canDelete ?? canManage) && Boolean(onDelete);
  const displayName = cleanFilename(file.originalName);
  const typeInfo = getFileTypeInfo(file.mimeType, displayName);
  const typeLabel =
    typeInfo.extensionLabel === "extension unavailable"
      ? formatFileType(file.mimeType, displayName)
      : `${formatFileType(file.mimeType, displayName)} (${typeInfo.extensionLabel})`;

  return (
    <article className={styles.item} data-file-status={status}>
      <div className={styles.main}>
        <div className={styles.summary}>
          <FileTypeIcon name={displayName} mimeType={file.mimeType} />
          <div className={styles.titleGroup}>
            <div className={styles.titleRow}>
              <h3 title={displayName} className={styles.name}>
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
          </div>
        </div>
        <dl className={styles.meta}>
          <div>
            <dt>Type</dt>
            <dd>{typeLabel}</dd>
          </div>
          <div>
            <dt>Size</dt>
            <dd>{formatFileSize(file.sizeBytes)}</dd>
          </div>
          <div>
            <dt>Uploaded</dt>
            <dd>{formatDisplayDateTime(file.createdAt)}</dd>
          </div>
          <div>
            <dt>Uploaded By</dt>
            <dd className={styles.mono}>
              {file.uploadedBy?.name ?? obfuscateId(file.uploadedById, "USR")}
            </dd>
          </div>
          {contextLabel && (
            <div>
              <dt>Related</dt>
              <dd>{contextLabel}</dd>
            </div>
          )}
        </dl>
      </div>
      <div className={styles.actions}>
        {onView && (
          <button type="button" className={styles.viewButton} onClick={() => onView(attachment)}>
            View
          </button>
        )}
        <button
          type="button"
          className={styles.downloadButton}
          onClick={() => onDownload(attachment)}
          disabled={downloading}
        >
          {downloading ? "Downloading..." : "Download"}
        </button>
        {isDeletable && onDelete && (
          <button
            type="button"
            className={styles.dangerButton}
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
