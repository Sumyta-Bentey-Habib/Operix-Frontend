"use client";

import type { ReactNode } from "react";
import { formatDisplayDate } from "@/utils/date";
import { formatFileSize } from "@/features/files";
import { isDocumentAiSupportedMimeType } from "../../types/document-ai.types";
import type { DocumentListItem } from "../../types/document.types";
import {
  CARD_CLASS,
  DownloadIcon,
  EyeIcon,
  FileTypeChip,
  FileTypeGlyph,
  FOCUS_RING,
  formatDocumentSource,
  getDisplayDocumentName,
  getDocumentInitials,
  ICON_BUTTON_CLASS,
  RefreshIcon,
  SparklesIcon,
  StatusChip,
} from "../DocumentsPage/DocumentsWorkspaceParts";

export interface DocumentListProps {
  documents: DocumentListItem[];
  downloadingFileId: string | null;
  analyzingDocumentId: string | null;
  selectedDocumentId: string | null;
  onSelect: (document: DocumentListItem) => void;
  onDownload: (document: DocumentListItem) => void;
  onPreview: (document: DocumentListItem) => void;
  onAnalyze: (document: DocumentListItem) => void;
  pagination?: ReactNode;
}

const getUploaderName = (document: DocumentListItem): string =>
  document.uploadedBy.name?.trim() || "Unknown";

export const DocumentList = ({
  documents,
  downloadingFileId,
  analyzingDocumentId,
  selectedDocumentId,
  onSelect,
  onDownload,
  onPreview,
  onAnalyze,
  pagination,
}: DocumentListProps) => (
  <section
    aria-labelledby="document-library-heading"
    className={`${CARD_CLASS} min-w-0 overflow-hidden`}
  >
    <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3.5 py-2.5">
      <div className="flex min-w-0 flex-wrap items-center gap-2">
        <h2 id="document-library-heading" className="text-[13px] font-semibold text-ink">
          Library
        </h2>
        <span className="rounded-full border border-line bg-subtle px-2 py-0.5 text-[10.5px] font-semibold text-ink-secondary tabular-nums">
          {documents.length} on this page
        </span>
      </div>
      <p className="hidden text-[10.5px] text-ink-muted sm:block">
        Select a file name to inspect its details
      </p>
    </header>

    <div
      role="region"
      aria-label="Document table"
      tabIndex={0}
      className={`relative min-w-0 overflow-x-auto ${FOCUS_RING}`}
    >
      <table className="w-full min-w-[1000px] table-fixed border-collapse text-left">
        <caption className="sr-only">
          Documents in the current library query with type, source, task, uploader, date and actions
        </caption>
        <colgroup>
          <col className="w-[28%]" />
          <col className="w-[8.5%]" />
          <col className="w-[12.5%]" />
          <col className="w-[15.5%]" />
          <col className="w-[13%]" />
          <col className="w-[9.5%]" />
          <col className="w-[13%]" />
        </colgroup>
        <thead>
          <tr className="border-b border-line bg-subtle/60">
            <th
              scope="col"
              className="px-3 py-2 text-[10.5px] font-semibold tracking-[0.03em] text-ink-secondary"
            >
              File Name
            </th>
            <th
              scope="col"
              className="px-3 py-2 text-[10.5px] font-semibold tracking-[0.03em] text-ink-secondary"
            >
              Type
            </th>
            <th
              scope="col"
              className="px-3 py-2 text-[10.5px] font-semibold tracking-[0.03em] text-ink-secondary"
            >
              Source
            </th>
            <th
              scope="col"
              className="px-3 py-2 text-[10.5px] font-semibold tracking-[0.03em] text-ink-secondary"
            >
              Task
            </th>
            <th
              scope="col"
              className="px-3 py-2 text-[10.5px] font-semibold tracking-[0.03em] text-ink-secondary"
            >
              Uploaded By
            </th>
            <th
              scope="col"
              className="px-3 py-2 text-[10.5px] font-semibold tracking-[0.03em] text-ink-secondary"
            >
              Uploaded
            </th>
            <th
              scope="col"
              className="px-3 py-2 text-right text-[10.5px] font-semibold tracking-[0.03em] text-ink-secondary"
            >
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          {documents.map((document) => {
            const displayName = getDisplayDocumentName(document.name);
            const downloading = downloadingFileId === document.id;
            const analyzing = analyzingDocumentId === document.id;
            const analysisSupported = isDocumentAiSupportedMimeType(document.mimeType);
            const uploaderName = getUploaderName(document);
            const selected = selectedDocumentId === document.id;
            const taskTitle = document.source.task?.title;

            return (
              <tr
                key={document.id}
                data-document-row={document.id}
                data-selected={selected || undefined}
                className={`border-b border-line-subtle transition-colors last:border-b-0 motion-reduce:transition-none ${
                  selected ? "bg-subtle" : "hover:bg-hover"
                }`}
              >
                <td className="px-3 py-1 align-middle">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <FileTypeGlyph name={document.name} mimeType={document.mimeType} />
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => onSelect(document)}
                        aria-label={`Show details for ${displayName}`}
                        aria-pressed={selected}
                        title={displayName}
                        className={`block max-w-full rounded-[4px] text-left text-[11.5px] leading-tight font-semibold wrap-anywhere text-ink transition-colors hover:text-brand ${FOCUS_RING}`}
                      >
                        {displayName}
                      </button>
                      <p className="m-0 mt-0.5 text-[10px] leading-tight text-ink-muted">
                        {formatFileSize(document.sizeBytes)}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-1 align-middle">
                  <FileTypeChip document={document} />
                </td>
                <td className="px-3 py-1 align-middle">
                  <StatusChip
                    tone={document.source.type === "SUBMISSION_ATTACHMENT" ? "brand" : "neutral"}
                  >
                    {formatDocumentSource(document)}
                  </StatusChip>
                </td>
                <td className="px-3 py-1 align-middle">
                  <span
                    className="block text-[11px] leading-tight text-ink-secondary wrap-anywhere"
                    title={taskTitle ?? undefined}
                  >
                    {taskTitle || "—"}
                  </span>
                </td>
                <td className="px-3 py-1 align-middle">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      aria-hidden="true"
                      className="flex size-6 shrink-0 items-center justify-center rounded-full border border-line bg-subtle text-[9px] font-bold text-ink-secondary"
                    >
                      {getDocumentInitials(uploaderName)}
                    </span>
                    <span className="min-w-0 text-[11px] leading-tight text-ink wrap-anywhere">
                      {uploaderName}
                    </span>
                  </div>
                </td>
                <td className="px-3 py-1 align-middle">
                  <time
                    dateTime={document.uploadedAt}
                    className="text-[11px] leading-tight whitespace-nowrap text-ink-secondary"
                  >
                    {formatDisplayDate(document.uploadedAt)}
                  </time>
                </td>
                <td className="px-3 py-1 align-middle">
                  <div className="flex items-center justify-end gap-1">
                    <button
                      type="button"
                      className={ICON_BUTTON_CLASS}
                      aria-label={`Preview ${displayName}`}
                      title="Preview"
                      onClick={() => onPreview(document)}
                    >
                      <EyeIcon size={14} />
                    </button>
                    <button
                      type="button"
                      className={ICON_BUTTON_CLASS}
                      aria-label={`Download ${displayName}`}
                      title={downloading ? "Downloading..." : "Download"}
                      onClick={() => onDownload(document)}
                      disabled={downloading}
                    >
                      {downloading ? (
                        <RefreshIcon
                          size={14}
                          className="animate-spin motion-reduce:animate-none"
                        />
                      ) : (
                        <DownloadIcon size={14} />
                      )}
                    </button>
                    {analysisSupported ? (
                      <button
                        type="button"
                        className={ICON_BUTTON_CLASS}
                        aria-label={`Analyze ${displayName} with AI`}
                        title="Analyze with AI"
                        onClick={() => onAnalyze(document)}
                        disabled={analyzing}
                      >
                        {analyzing ? (
                          <RefreshIcon
                            size={14}
                            className="animate-spin motion-reduce:animate-none"
                          />
                        ) : (
                          <SparklesIcon size={14} />
                        )}
                      </button>
                    ) : (
                      <span
                        title="AI text analysis is not available for this file type."
                        className="inline-flex items-center justify-center rounded-[8px] border border-line bg-subtle px-1.5 py-1 text-[9.5px] font-semibold whitespace-nowrap text-ink-muted"
                      >
                        <span aria-hidden="true">No AI</span>
                        <span className="sr-only">
                          AI text analysis is not available for this file type.
                        </span>
                      </span>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
    {pagination}
  </section>
);
