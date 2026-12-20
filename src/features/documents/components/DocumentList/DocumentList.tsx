"use client";

import type { ReactNode } from "react";
import { formatDisplayDate } from "@/utils/date";
import { formatFileSize } from "@/features/files";
import { isDocumentAiSupportedMimeType } from "../../types/document-ai.types";
import type { DocumentListItem } from "../../types/document.types";
import {
  CARD_CLASS,
  DocumentErrorState,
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
  loading?: boolean;
  errorMessage?: string | null;
  onRetry?: () => void;
  emptyState?: ReactNode;
}

const getUploaderName = (document: DocumentListItem): string =>
  document.uploadedBy.name?.trim() || "Unknown";

const SKELETON_ROWS = Array.from({ length: 7 }, (_, index) => index);

const TABLE_HEAD_CLASS =
  "sticky top-0 z-10 border-b border-line bg-elevated px-2.5 py-2.5 text-[10.5px] font-semibold tracking-[0.02em] text-ink-secondary first:pl-3.5 last:pr-3.5 last:text-right";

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
  loading = false,
  errorMessage = null,
  onRetry,
  emptyState,
}: DocumentListProps) => {
  const showRows = !loading && !errorMessage && documents.length > 0;

  return (
    <section
      aria-labelledby="document-library-heading"
      data-document-table-shell=""
      className={`${CARD_CLASS} flex h-[394px] min-w-0 flex-col overflow-hidden @min-[1180px]/docs:h-auto @min-[1180px]/docs:min-h-0 @min-[1180px]/docs:flex-1 @min-[1180px]/docs:[contain:size]`}
    >
      <h2 id="document-library-heading" className="sr-only">
        Document library
      </h2>
      {loading ? (
        <span role="status" aria-label="Loading Documents" className="sr-only">
          Loading Documents...
        </span>
      ) : null}
      <div
        role="region"
        aria-label="Document table"
        tabIndex={0}
        className={`relative flex min-h-0 min-w-0 flex-1 flex-col overflow-auto ${FOCUS_RING}`}
      >
        <table className="w-full min-w-[860px] table-fixed border-collapse text-left">
          <caption className="sr-only">
            Documents in the current library query with type, source, task, uploader, date and
            actions
          </caption>
          <colgroup>
            <col className="w-[27%]" />
            <col className="w-[8.5%]" />
            <col className="w-[14%]" />
            <col className="w-[16%]" />
            <col className="w-[11.5%]" />
            <col className="w-[10%]" />
            <col className="w-[13%]" />
          </colgroup>
          <thead>
            <tr>
              <th scope="col" className={`${TABLE_HEAD_CLASS} pl-3.5`}>
                File Name
              </th>
              <th scope="col" className={TABLE_HEAD_CLASS}>
                Type
              </th>
              <th scope="col" className={TABLE_HEAD_CLASS}>
                Source
              </th>
              <th scope="col" className={TABLE_HEAD_CLASS}>
                Task
              </th>
              <th scope="col" className={TABLE_HEAD_CLASS}>
                Uploaded By
              </th>
              <th scope="col" className={TABLE_HEAD_CLASS}>
                Uploaded
              </th>
              <th scope="col" className={`${TABLE_HEAD_CLASS} pr-3.5 text-right`}>
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {loading &&
              SKELETON_ROWS.map((row) => (
                <tr
                  key={row}
                  aria-hidden="true"
                  className="border-b border-line-subtle last:border-b-0"
                >
                  <td colSpan={7} className="px-3.5 py-2">
                    <div className="flex animate-pulse items-center gap-3 motion-reduce:animate-none">
                      <span className="size-8 shrink-0 rounded-[8px] bg-subtle" />
                      <div className="min-w-0 flex-1">
                        <span className="block h-2.5 w-48 max-w-[60%] rounded bg-subtle" />
                        <span className="mt-1.5 block h-2 w-20 rounded bg-subtle" />
                      </div>
                      <span className="h-6 w-14 shrink-0 rounded-[7px] bg-subtle" />
                      <span className="hidden h-3 w-20 shrink-0 rounded bg-subtle sm:block" />
                      <span className="hidden h-3 w-24 shrink-0 rounded bg-subtle md:block" />
                      <span className="h-7 w-20 shrink-0 rounded-[7px] bg-subtle" />
                    </div>
                  </td>
                </tr>
              ))}

            {showRows &&
              documents.map((document) => {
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
                    <td className="px-3 py-[3px] pl-3.5 align-middle">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <FileTypeGlyph name={document.name} mimeType={document.mimeType} />
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onSelect(document)}
                            aria-label={`Show details for ${displayName}`}
                            aria-pressed={selected}
                            title={displayName}
                            className={`block max-w-full truncate rounded-[4px] text-left text-[11.5px] leading-tight font-semibold text-ink transition-colors hover:text-brand ${FOCUS_RING}`}
                          >
                            {displayName}
                          </button>
                          <p className="m-0 mt-0.5 truncate text-[10px] leading-tight text-ink-muted">
                            {formatFileSize(document.sizeBytes)}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-2.5 py-[3px] align-middle">
                      <FileTypeChip document={document} />
                    </td>
                    <td className="px-2.5 py-[3px] align-middle">
                      <StatusChip
                        tone={
                          document.source.type === "SUBMISSION_ATTACHMENT" ? "brand" : "neutral"
                        }
                      >
                        {formatDocumentSource(document)}
                      </StatusChip>
                    </td>
                    <td className="px-2.5 py-[3px] align-middle">
                      <span
                        className="block truncate text-[11px] leading-tight text-ink-secondary"
                        title={taskTitle ?? undefined}
                      >
                        {taskTitle || "—"}
                      </span>
                    </td>
                    <td className="px-2.5 py-[3px] align-middle">
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="flex size-6 shrink-0 items-center justify-center rounded-full border border-line bg-subtle text-[9px] font-bold text-ink-secondary"
                        >
                          {getDocumentInitials(uploaderName)}
                        </span>
                        <span className="min-w-0 truncate text-[11px] leading-tight text-ink">
                          {uploaderName}
                        </span>
                      </div>
                    </td>
                    <td className="px-2.5 py-[3px] align-middle">
                      <time
                        dateTime={document.uploadedAt}
                        className="block truncate text-[10.5px] leading-tight whitespace-nowrap text-ink-secondary"
                      >
                        {formatDisplayDate(document.uploadedAt)}
                      </time>
                    </td>
                    <td className="py-[3px] pr-3 pl-2.5 align-middle">
                      <div className="flex items-center justify-end gap-0.5">
                        <button
                          type="button"
                          className={ICON_BUTTON_CLASS}
                          aria-label={`Preview ${displayName}`}
                          title="Preview"
                          onClick={() => onPreview(document)}
                        >
                          <EyeIcon size={15} />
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
                            <DownloadIcon size={15} />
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
                              <SparklesIcon size={15} />
                            )}
                          </button>
                        ) : (
                          <span
                            title="AI text analysis is not available for this file type."
                            className="inline-flex h-6 items-center justify-center rounded-[6px] border border-line bg-subtle px-1.5 text-[9px] font-semibold whitespace-nowrap text-ink-muted"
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
        {!loading && errorMessage && (
          <DocumentErrorState message={errorMessage} onRetry={() => onRetry?.()} />
        )}
        {!loading && !errorMessage && documents.length === 0 && emptyState}
      </div>
      <div className="shrink-0 border-t border-line">
        {pagination ??
          (loading ? (
            <div aria-hidden="true" className="flex h-10 items-center px-3.5">
              <span className="h-2.5 w-36 animate-pulse rounded bg-subtle motion-reduce:animate-none" />
            </div>
          ) : (
            <div aria-hidden="true" className="h-10" />
          ))}
      </div>
    </section>
  );
};
