"use client";

import { useState } from "react";
import { FilePreviewModal, cleanFilename, fileApi, triggerBrowserDownload } from "@/features/files";
import type { SubmissionAttachmentResponse } from "@/features/files";
import { getSubmissionErrorView } from "../submission-errors";
import { SubmissionAttachmentItem } from "../SubmissionAttachmentItem";

export interface SubmissionFileListProps {
  attachments: SubmissionAttachmentResponse[];
  submissionVersion: number;
  emptyMessage?: string;
}

export const SubmissionFileList = ({
  attachments,
  submissionVersion,
  emptyMessage = "No files attached to this Submission version.",
}: SubmissionFileListProps) => {
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
  const [unavailableFileIds, setUnavailableFileIds] = useState<Set<string>>(() => new Set());
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [previewAttachment, setPreviewAttachment] = useState<SubmissionAttachmentResponse | null>(
    null,
  );

  const handleDownload = async (attachment: SubmissionAttachmentResponse) => {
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

  if (attachments.length === 0) {
    return (
      <p
        className="m-0 text-[11.5px] leading-snug text-ink-secondary"
        data-empty-submission-files=""
      >
        {emptyMessage}
      </p>
    );
  }

  return (
    <div className="grid gap-2" data-submission-files={submissionVersion}>
      {downloadError && (
        <p
          role="alert"
          className="m-0 rounded-[10px] border border-critical/35 bg-critical/10 px-3 py-2 text-[11.5px] font-semibold text-critical"
        >
          {downloadError}
        </p>
      )}
      {attachments.map((attachment) => (
        <SubmissionAttachmentItem
          key={attachment.file.id}
          attachment={attachment}
          compact
          contextLabel={`Submission version ${submissionVersion}`}
          status={unavailableFileIds.has(attachment.file.id) ? "UNAVAILABLE" : "UPLOADED"}
          downloading={downloadingFileId === attachment.file.id}
          onDownload={(nextAttachment) => void handleDownload(nextAttachment)}
          onView={(nextAttachment) => setPreviewAttachment(nextAttachment)}
        />
      ))}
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
    </div>
  );
};
