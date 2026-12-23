export type PendingFileStatus = "SELECTED" | "UPLOADING" | "FAILED";

const LABELS: Record<PendingFileStatus, string> = {
  SELECTED: "Selected — waiting for upload",
  UPLOADING: "Uploading — request in progress",
  FAILED: "Failed — upload unsuccessful",
};

const CLASSES: Record<PendingFileStatus, string> = {
  SELECTED: "border-line bg-subtle text-ink-secondary",
  UPLOADING: "border-brand/25 bg-brand-soft text-brand",
  FAILED: "border-critical/25 bg-critical/10 text-critical",
};

export const FileUploadStatusBadge = ({ status }: { status: PendingFileStatus }) => (
  <span
    data-upload-status={status}
    className={`inline-flex min-h-6 shrink-0 items-center rounded-full border px-2 py-0.5 text-[10px] leading-tight font-bold ${CLASSES[status]}`}
  >
    {LABELS[status]}
  </span>
);
