"use client";

import { formatDisplayDate } from "@/utils/date";
import { formatFileSize } from "@/features/files";
import type { DocumentAiAnalysis as DocumentAiAnalysisResult } from "../../types/document-ai.types";
import { isDocumentAiSupportedMimeType } from "../../types/document-ai.types";
import type { DocumentListItem } from "../../types/document.types";
import { DocumentAiAnalysis } from "../DocumentAiAnalysis/DocumentAiAnalysis";
import {
  CARD_CLASS,
  DetailField,
  FileTypeGlyph,
  formatDocumentSource,
  formatDocumentType,
  getDisplayDocumentName,
  SparklesIcon,
  StatusChip,
} from "./DocumentsWorkspaceParts";

export interface DocumentDetailPanelProps {
  document: DocumentListItem;
  analysisActive: boolean;
  analysis: DocumentAiAnalysisResult | null;
  analysisPending: boolean;
  analysisError: string | null;
}

export const DocumentDetailPanel = ({
  document,
  analysisActive,
  analysis,
  analysisPending,
  analysisError,
}: DocumentDetailPanelProps) => {
  const displayName = getDisplayDocumentName(document.name);
  const uploaderName = document.uploadedBy.name?.trim() || "Unknown";
  const taskTitle = document.source.task?.title ?? null;
  const submissionVersion = document.source.submission?.version ?? null;
  const analysisSupported = isDocumentAiSupportedMimeType(document.mimeType);

  return (
    <aside
      aria-labelledby="document-details-heading"
      data-document-detail=""
      className={`${CARD_CLASS} min-w-0 overflow-hidden`}
    >
      <header className="flex items-center justify-between gap-2 border-b border-line px-3.5 py-2.5">
        <h2 id="document-details-heading" className="text-[13px] font-semibold text-ink">
          Document details
        </h2>
      </header>

      <div className="grid gap-3.5 p-3.5">
        <div className="flex items-start gap-3">
          <FileTypeGlyph name={document.name} mimeType={document.mimeType} size="lg" />
          <div className="min-w-0 flex-1">
            <p className="m-0 text-[13px] leading-snug font-semibold wrap-anywhere text-ink">
              {displayName}
            </p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <StatusChip
                tone={document.source.type === "SUBMISSION_ATTACHMENT" ? "brand" : "neutral"}
              >
                {formatDocumentSource(document)}
              </StatusChip>
            </div>
          </div>
        </div>

        <dl className="m-0 grid grid-cols-2 gap-2">
          <DetailField label="Uploaded By">{uploaderName}</DetailField>
          <DetailField label="Uploaded">
            <time dateTime={document.uploadedAt}>{formatDisplayDate(document.uploadedAt)}</time>
          </DetailField>
          <DetailField label="Size">{formatFileSize(document.sizeBytes)}</DetailField>
          <DetailField label="Type">
            {formatDocumentType(document.name, document.mimeType)}
          </DetailField>
          <DetailField label="Task" className="col-span-2">
            {taskTitle || "—"}
          </DetailField>
          {submissionVersion !== null ? (
            <DetailField label="Submission version" className="col-span-2">
              Version {submissionVersion}
            </DetailField>
          ) : null}
        </dl>

        <div className="grid gap-2 border-t border-line pt-3">
          <div className="flex items-center gap-2">
            <SparklesIcon size={14} className="text-ink-secondary" />
            <h3 className="text-[12px] font-semibold text-ink">AI analysis</h3>
          </div>

          {analysisActive ? (
            <DocumentAiAnalysis
              documentName={displayName}
              analysis={analysis}
              pending={analysisPending}
              error={analysisError}
            />
          ) : analysisSupported ? (
            <p className="m-0 rounded-[10px] border border-dashed border-line bg-subtle px-2.5 py-2.5 text-[11px] leading-snug text-ink-secondary">
              Use <span className="font-semibold text-ink">Analyze with AI</span> in the document
              row to generate advisory insights for this file.
            </p>
          ) : (
            <p className="m-0 rounded-[10px] border border-dashed border-line bg-subtle px-2.5 py-2.5 text-[11px] leading-snug text-ink-secondary">
              AI text analysis is not available for this file type.
            </p>
          )}
        </div>
      </div>
    </aside>
  );
};
