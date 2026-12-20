"use client";

import type { ReactNode } from "react";
import { formatDisplayDate } from "@/utils/date";
import { formatFileSize } from "@/features/files";
import type { DocumentAiAnalysis as DocumentAiAnalysisResult } from "../../types/document-ai.types";
import { isDocumentAiSupportedMimeType } from "../../types/document-ai.types";
import type { DocumentListItem } from "../../types/document.types";
import { DocumentAiAnalysis } from "../DocumentAiAnalysis/DocumentAiAnalysis";
import {
  CARD_CLASS,
  DocumentStackIcon,
  FileTypeChip,
  FileTypeGlyph,
  formatDocumentSource,
  getDisplayDocumentName,
  getDocumentInitials,
  SparklesIcon,
  StatusChip,
} from "./DocumentsWorkspaceParts";

export interface DocumentDetailPanelProps {
  document: DocumentListItem | null;
  analysisActive?: boolean;
  analysis?: DocumentAiAnalysisResult | null;
  analysisPending?: boolean;
  analysisError?: string | null;
  emptyMessage?: string;
}

const DetailRow = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="grid grid-cols-[78px_minmax(0,1fr)] items-center gap-2 border-b border-line-subtle py-1.5 last:border-b-0">
    <dt className="m-0 text-[10.5px] leading-tight text-ink-muted">{label}</dt>
    <dd className="m-0 min-w-0 text-[11.5px] leading-tight font-medium wrap-anywhere text-ink">
      {children}
    </dd>
  </div>
);

const DEFAULT_EMPTY_MESSAGE =
  "Select a document from the table to inspect its type, size, uploader, upload date, source and AI analysis.";

export const DocumentDetailPanel = ({
  document,
  analysisActive = false,
  analysis = null,
  analysisPending = false,
  analysisError = null,
  emptyMessage,
}: DocumentDetailPanelProps) => {
  if (!document) {
    return (
      <aside
        aria-labelledby="document-details-heading"
        data-document-detail=""
        className={`${CARD_CLASS} flex h-full min-h-[260px] min-w-0 flex-col overflow-hidden`}
      >
        <header className="flex items-center gap-2 border-b border-line px-3.5 py-3">
          <span
            aria-hidden="true"
            className="flex size-7 shrink-0 items-center justify-center rounded-full border border-line bg-subtle text-ink-secondary"
          >
            <DocumentStackIcon size={14} />
          </span>
          <h2 id="document-details-heading" className="m-0 text-[12.5px] font-semibold text-ink">
            Document details
          </h2>
        </header>
        <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 px-5 py-8 text-center">
          <span
            aria-hidden="true"
            className="flex size-11 items-center justify-center rounded-full border border-line bg-subtle text-ink-muted"
          >
            <DocumentStackIcon size={19} />
          </span>
          <p className="m-0 text-[12.5px] font-semibold text-ink">No document selected</p>
          <p className="m-0 max-w-[36ch] text-[11px] leading-relaxed text-pretty text-ink-secondary">
            {emptyMessage ?? DEFAULT_EMPTY_MESSAGE}
          </p>
        </div>
      </aside>
    );
  }

  const displayName = getDisplayDocumentName(document.name);
  const uploaderName = document.uploadedBy.name?.trim() || "Unknown";
  const taskTitle = document.source.task?.title ?? null;
  const submissionVersion = document.source.submission?.version ?? null;
  const analysisSupported = isDocumentAiSupportedMimeType(document.mimeType);

  return (
    <aside
      aria-labelledby="document-details-heading"
      data-document-detail=""
      className={`${CARD_CLASS} flex h-full min-h-0 min-w-0 flex-col overflow-hidden`}
    >
      <h2 id="document-details-heading" className="sr-only">
        Document details
      </h2>
      <header className="flex min-w-0 items-center gap-2.5 border-b border-line px-3.5 py-3">
        <FileTypeGlyph name={document.name} mimeType={document.mimeType} size="md" />
        <div className="min-w-0 flex-1">
          <p className="m-0 text-[13px] leading-snug font-bold wrap-anywhere text-ink">
            {displayName}
          </p>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto p-3.5">
        <dl className="m-0 grid">
          <DetailRow label="Type">
            <FileTypeChip document={document} />
          </DetailRow>
          <DetailRow label="Size">{formatFileSize(document.sizeBytes)}</DetailRow>
          <DetailRow label="Uploaded By">
            <span className="flex min-w-0 items-center gap-1.5">
              <span
                aria-hidden="true"
                className="flex size-5 shrink-0 items-center justify-center rounded-full border border-line bg-subtle text-[8px] font-bold text-ink-secondary"
              >
                {getDocumentInitials(uploaderName)}
              </span>
              <span className="min-w-0 truncate">{uploaderName}</span>
            </span>
          </DetailRow>
          <DetailRow label="Uploaded">
            <time dateTime={document.uploadedAt}>{formatDisplayDate(document.uploadedAt)}</time>
          </DetailRow>
          <DetailRow label="Source">
            <StatusChip
              tone={document.source.type === "SUBMISSION_ATTACHMENT" ? "brand" : "neutral"}
            >
              {formatDocumentSource(document)}
            </StatusChip>
          </DetailRow>
          <DetailRow label="Task">{taskTitle || "—"}</DetailRow>
          {submissionVersion !== null ? (
            <DetailRow label="Submission">
              <span>Version {submissionVersion}</span>
            </DetailRow>
          ) : null}
        </dl>

        <div className="mt-auto grid gap-2 border-t border-line pt-3">
          <div className="flex items-center gap-2">
            <SparklesIcon size={14} className="text-brand" />
            <h3 className="m-0 text-[12px] font-semibold text-ink">AI analysis</h3>
          </div>

          {analysisActive ? (
            <DocumentAiAnalysis
              documentName={displayName}
              analysis={analysis}
              pending={analysisPending}
              error={analysisError}
            />
          ) : analysisSupported ? (
            <p className="m-0 rounded-[10px] border border-dashed border-line bg-subtle px-3 py-2.5 text-[11px] leading-snug text-ink-secondary">
              Use <span className="font-semibold text-ink">Analyze with AI</span> in the document
              row to generate advisory insights for this file.
            </p>
          ) : (
            <p className="m-0 rounded-[10px] border border-dashed border-line bg-subtle px-3 py-2.5 text-[11px] leading-snug text-ink-secondary">
              AI text analysis is not available for this file type.
            </p>
          )}
        </div>
      </div>
    </aside>
  );
};
