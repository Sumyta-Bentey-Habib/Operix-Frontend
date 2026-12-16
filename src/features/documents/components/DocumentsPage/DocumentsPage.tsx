"use client";

import { useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  FilePreviewModal,
  cleanFilename,
  fileApi,
  triggerBrowserDownload,
  type FilePreviewTarget,
} from "@/features/files";
import { isAbortError } from "@/lib/api";
import { documentApi } from "../../api/document.api";
import { getDocumentAiErrorMessage } from "../../document-ai-errors";
import { getDocumentErrorMessage } from "../../document-errors";
import { useDocuments } from "../../hooks/use-documents";
import type { DocumentAiAnalysis } from "../../types/document-ai.types";
import { DEFAULT_DOCUMENT_FILTERS, type DocumentListItem } from "../../types/document.types";
import { DocumentFilters } from "../DocumentFilters/DocumentFilters";
import { DocumentList } from "../DocumentList/DocumentList";
import { DocumentScopeOptions } from "../DocumentScopeOptions/DocumentScopeOptions";
import { DocumentDetailPanel } from "./DocumentDetailPanel";
import {
  DocumentEmptyState,
  DocumentNotes,
  DocumentPageHeader,
  DocumentPagination,
  DocumentStackIcon,
  PRIMARY_BUTTON_CLASS,
  RefreshIcon,
  ShieldIcon,
  SummaryCard,
  TableIcon,
  UploadIcon,
} from "./DocumentsWorkspaceParts";

const ROLE_DESCRIPTIONS: Record<string, string> = {
  MEMBER: "View and download documents you have uploaded through your tasks and submissions.",
  ADMIN: "View your documents and documents uploaded by members of your current teams.",
  SUPER_ADMIN: "View and audit documents across the organization.",
};

const ROLE_EMPTY_TITLES: Record<string, string> = {
  MEMBER: "No documents yet",
  ADMIN: "No documents available",
  SUPER_ADMIN: "No documents have been uploaded yet",
};

const ROLE_EMPTY_MESSAGES: Record<string, string> = {
  MEMBER: "Files you upload through Tasks and Submissions will appear here automatically.",
  ADMIN: "Your uploads and documents from members of your teams will appear here.",
  SUPER_ADMIN: "Uploaded task and submission files will appear here.",
};

const MEMBER_SCOPE = {
  value: "Personal",
  hint: "Files you uploaded",
  summaryHint: "Uploaded by you",
};

const ROLE_SCOPES: Record<string, { value: string; hint: string; summaryHint: string }> = {
  SUPER_ADMIN: {
    value: "Organization",
    hint: "Organization-wide visibility",
    summaryHint: "Across the organization",
  },
  ADMIN: {
    value: "Teams",
    hint: "Your uploads + team Members",
    summaryHint: "Your uploads and teams you administer",
  },
  MEMBER: MEMBER_SCOPE,
};

const getRoleScope = (role: string | undefined) => ROLE_SCOPES[role ?? ""] ?? MEMBER_SCOPE;

const toPreviewTarget = (document: DocumentListItem): FilePreviewTarget => ({
  id: document.id,
  originalName: document.name,
  mimeType: document.mimeType,
  sizeBytes: document.sizeBytes,
  createdAt: document.uploadedAt,
});

export const DocumentsPage = () => {
  const { viewer } = useAuth();
  const {
    documents,
    meta,
    draftFilters,
    appliedFilters,
    loading,
    error,
    setPage,
    setDraftFilters,
    applyFilters,
    resetFilters,
    refresh,
  } = useDocuments(viewer);
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [previewDocument, setPreviewDocument] = useState<DocumentListItem | null>(null);
  const [selectedDocumentId, setSelectedDocumentId] = useState<string | null>(null);
  const [activeAnalysisDocumentId, setActiveAnalysisDocumentId] = useState<string | null>(null);
  const [analyzingDocumentId, setAnalyzingDocumentId] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<DocumentAiAnalysis | null>(null);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const analysisRequestRef = useRef<{
    documentId: string;
    controller: AbortController;
  } | null>(null);

  useEffect(
    () => () => {
      analysisRequestRef.current?.controller.abort();
    },
    [],
  );

  useEffect(() => {
    if (
      activeAnalysisDocumentId &&
      !documents.some((document) => document.id === activeAnalysisDocumentId)
    ) {
      analysisRequestRef.current?.controller.abort();
      analysisRequestRef.current = null;
    }
  }, [activeAnalysisDocumentId, documents]);

  if (!viewer) return null;

  const hasActiveFilters =
    JSON.stringify(appliedFilters) !== JSON.stringify(DEFAULT_DOCUMENT_FILTERS);
  const activeAnalysisDocumentExists = documents.some(
    (document) => document.id === activeAnalysisDocumentId,
  );
  const visibleActiveAnalysisDocumentId = activeAnalysisDocumentExists
    ? activeAnalysisDocumentId
    : null;
  const visibleAnalyzingDocumentId = activeAnalysisDocumentExists ? analyzingDocumentId : null;
  const selectedDocument =
    documents.find((document) => document.id === selectedDocumentId) ?? documents[0] ?? null;
  const effectiveSelectedDocumentId = selectedDocument?.id ?? null;
  const selectedAnalysisActive =
    selectedDocument !== null && visibleActiveAnalysisDocumentId === selectedDocument.id;
  const scope = getRoleScope(viewer.role);
  const summaryUnavailable = Boolean(error) && !loading;
  const totalDocumentsValue = summaryUnavailable ? "—" : meta.total.toLocaleString("en-US");
  const totalDocumentsHint = summaryUnavailable ? "Unavailable" : scope.summaryHint;
  const pageResultsValue = summaryUnavailable ? "—" : documents.length.toLocaleString("en-US");
  const pageResultsHint = summaryUnavailable
    ? "Unavailable"
    : meta.total === 0
      ? "No matching results"
      : `Page ${meta.page} of ${Math.max(1, meta.totalPages)}`;
  const errorMessage = !loading && error ? getDocumentErrorMessage(error) : null;
  const detailDocument = loading || error ? null : selectedDocument;
  const detailEmptyMessage = loading
    ? "Document details will appear once the library finishes loading."
    : error
      ? "Document details are unavailable while the library cannot be loaded."
      : undefined;
  const emptyState = hasActiveFilters ? (
    <DocumentEmptyState
      title="No documents found"
      message="No documents match your filters."
      filtered
      onResetFilters={resetFilters}
    />
  ) : (
    <DocumentEmptyState
      title={ROLE_EMPTY_TITLES[viewer.role] ?? ROLE_EMPTY_TITLES.MEMBER ?? "No documents"}
      message={ROLE_EMPTY_MESSAGES[viewer.role] ?? ROLE_EMPTY_MESSAGES.MEMBER ?? ""}
      filtered={false}
      onResetFilters={resetFilters}
    />
  );

  const handleDownload = async (document: DocumentListItem) => {
    if (downloadingFileId) return;
    setSelectedDocumentId(document.id);
    setDownloadingFileId(document.id);
    setDownloadError(null);

    try {
      const result = await fileApi.download(document.id);
      triggerBrowserDownload({
        blob: result.blob,
        filename: result.filename,
        fallbackFilename: cleanFilename(document.name),
      });
    } catch {
      setDownloadError("Unable to download this document. Try again.");
    } finally {
      setDownloadingFileId(null);
    }
  };

  const handleAnalyze = async (document: DocumentListItem) => {
    analysisRequestRef.current?.controller.abort();

    const request = {
      documentId: document.id,
      controller: new AbortController(),
    };
    analysisRequestRef.current = request;
    setSelectedDocumentId(document.id);
    setActiveAnalysisDocumentId(document.id);
    setAnalyzingDocumentId(document.id);
    setAnalysis(null);
    setAnalysisError(null);

    try {
      const result = await documentApi.analyze(document.id, request.controller.signal);

      if (
        request.controller.signal.aborted ||
        analysisRequestRef.current !== request ||
        result.documentId !== document.id
      ) {
        return;
      }

      setAnalysis(result);
    } catch (analysisFailure) {
      if (
        request.controller.signal.aborted ||
        isAbortError(analysisFailure) ||
        analysisRequestRef.current !== request
      ) {
        return;
      }

      setAnalysisError(getDocumentAiErrorMessage(analysisFailure));
    } finally {
      if (analysisRequestRef.current === request) {
        analysisRequestRef.current = null;
        setAnalyzingDocumentId(null);
      }
    }
  };

  return (
    <section
      aria-busy={loading || undefined}
      className="@container/docs flex min-w-0 grow flex-col gap-3"
    >
      <DocumentPageHeader
        description={
          ROLE_DESCRIPTIONS[viewer.role] ??
          ROLE_DESCRIPTIONS.MEMBER ??
          "View and download documents."
        }
        actions={
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={loading}
            className={PRIMARY_BUTTON_CLASS}
          >
            <RefreshIcon
              size={13}
              className={loading ? "animate-spin motion-reduce:animate-none" : undefined}
            />
            Refresh
          </button>
        }
      />

      {downloadError && (
        <p
          role="alert"
          className="m-0 rounded-[12px] border border-critical/25 bg-critical/10 px-3.5 py-2.5 text-[12px] font-semibold text-critical"
        >
          {downloadError}
        </p>
      )}

      <section
        aria-label="Document summary"
        className="grid min-w-0 gap-2.5 sm:grid-cols-2 xl:grid-cols-4"
      >
        <SummaryCard
          dataKey="total"
          label={hasActiveFilters ? "Matching Documents" : "Total Documents"}
          value={totalDocumentsValue}
          hint={totalDocumentsHint}
          icon={<DocumentStackIcon size={19} />}
          emphasise
          loading={loading}
        />
        <SummaryCard
          dataKey="page"
          label="On This Page"
          value={pageResultsValue}
          hint={pageResultsHint}
          icon={<TableIcon size={19} />}
          loading={loading}
        />
        <SummaryCard
          dataKey="sources"
          label="Document Sources"
          value="Task · Submission"
          hint="Attached through workflows"
          icon={<UploadIcon size={19} />}
          valueClassName="text-[14px]"
        />
        <SummaryCard
          dataKey="scope"
          label="Access Scope"
          value={scope.value}
          hint={scope.hint}
          icon={<ShieldIcon size={19} />}
          valueClassName="text-[14px]"
        />
      </section>

      <div className="flex min-w-0 flex-col @min-[1180px]/docs:min-h-0 @min-[1180px]/docs:flex-1">
        <div className="grid min-w-0 gap-3 @min-[1180px]/docs:min-h-0 @min-[1180px]/docs:flex-1 @min-[1180px]/docs:grid-cols-[minmax(0,1fr)_330px] @min-[1180px]/docs:grid-rows-[minmax(0,1fr)] @min-[1180px]/docs:items-stretch">
          <div className="flex min-w-0 flex-col gap-3.5 @min-[1180px]/docs:min-h-0">
            <DocumentFilters
              filters={draftFilters}
              onChange={setDraftFilters}
              onApply={applyFilters}
              onReset={resetFilters}
            >
              {viewer.role !== "MEMBER" && (
                <DocumentScopeOptions filters={draftFilters} onChange={setDraftFilters} />
              )}
            </DocumentFilters>

            <DocumentList
              documents={documents}
              loading={loading}
              errorMessage={errorMessage}
              onRetry={() => void refresh()}
              emptyState={emptyState}
              downloadingFileId={downloadingFileId}
              analyzingDocumentId={visibleAnalyzingDocumentId}
              selectedDocumentId={effectiveSelectedDocumentId}
              onSelect={(document) => setSelectedDocumentId(document.id)}
              onPreview={(document) => {
                setSelectedDocumentId(document.id);
                setPreviewDocument(document);
              }}
              onDownload={(document) => void handleDownload(document)}
              onAnalyze={(document) => void handleAnalyze(document)}
              pagination={
                !loading && !error ? (
                  <DocumentPagination meta={meta} onPageChange={setPage} disabled={loading} />
                ) : undefined
              }
            />

            <DocumentNotes />
          </div>

          <div className="min-w-0 @min-[1180px]/docs:relative @min-[1180px]/docs:h-full @min-[1180px]/docs:min-h-0">
            <div className="@min-[1180px]/docs:absolute @min-[1180px]/docs:inset-0">
              <DocumentDetailPanel
                document={detailDocument}
                emptyMessage={detailEmptyMessage}
                analysisActive={detailDocument ? selectedAnalysisActive : false}
                analysis={
                  detailDocument &&
                  selectedAnalysisActive &&
                  analysis?.documentId === detailDocument.id
                    ? analysis
                    : null
                }
                analysisPending={
                  detailDocument
                    ? selectedAnalysisActive && visibleAnalyzingDocumentId === detailDocument.id
                    : false
                }
                analysisError={detailDocument && selectedAnalysisActive ? analysisError : null}
              />
            </div>
          </div>
        </div>
      </div>

      <FilePreviewModal
        open={Boolean(previewDocument)}
        file={previewDocument ? toPreviewTarget(previewDocument) : null}
        onClose={() => setPreviewDocument(null)}
        onDownload={() => {
          if (previewDocument) {
            void handleDownload(previewDocument);
          }
        }}
      />
    </section>
  );
};
