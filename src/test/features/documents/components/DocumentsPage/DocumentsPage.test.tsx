import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DocumentsPage } from "@/features/documents/components/DocumentsPage/DocumentsPage";
import type { DocumentAiAnalysis } from "@/features/documents/types/document-ai.types";
import {
  DEFAULT_DOCUMENT_FILTERS,
  type DocumentFilterState,
  type DocumentListItem,
} from "@/features/documents/types/document.types";
import { OperixApiError } from "@/lib/api";
import type { OperixViewer } from "@/types/auth";
import { selectGlideOption } from "@/test/support/ui/glide-select";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useMembers: vi.fn(),
  useTeams: vi.fn(),
  download: vi.fn(),
  analyze: vi.fn(),
  triggerBrowserDownload: vi.fn(),
  documents: vi.fn(),
  meta: vi.fn(),
  loading: vi.fn(),
  error: vi.fn(),
  draftFilters: vi.fn(),
  appliedFilters: vi.fn(),
  setPage: vi.fn(),
  setDraftFilters: vi.fn(),
  applyFilters: vi.fn(),
  resetFilters: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: mocks.useAuth,
}));

vi.mock("@/features/members/hooks/use-members", () => ({
  useMembers: mocks.useMembers,
}));

vi.mock("@/features/teams/hooks/use-teams", () => ({
  useTeams: mocks.useTeams,
}));

vi.mock("@/features/documents/hooks/use-documents", () => ({
  useDocuments: () => ({
    documents: mocks.documents(),
    meta: mocks.meta(),
    draftFilters: mocks.draftFilters(),
    appliedFilters: mocks.appliedFilters(),
    loading: mocks.loading(),
    error: mocks.error(),
    setPage: mocks.setPage,
    setDraftFilters: mocks.setDraftFilters,
    applyFilters: mocks.applyFilters,
    resetFilters: mocks.resetFilters,
    refresh: mocks.refresh,
  }),
}));

vi.mock("@/features/documents/api/document.api", () => ({
  documentApi: { analyze: mocks.analyze },
}));

vi.mock("@/features/files", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/files")>();
  return {
    ...actual,
    fileApi: { download: mocks.download },
    triggerBrowserDownload: mocks.triggerBrowserDownload,
    formatFileSize: (value: number) => `${value} B`,
    formatFileType: () => "PDF",
    cleanFilename: (name: string) => name,
    FilePreviewModal: ({ open, file }: { open: boolean; file: { originalName: string } | null }) =>
      open ? (
        <div role="dialog" aria-label={`Preview ${file?.originalName ?? "document"}`} />
      ) : null,
  };
});

const memberViewer: OperixViewer = {
  userId: "member-user-1",
  role: "MEMBER",
  status: "ACTIVE",
  scope: { type: "MEMBER", teamId: "team-1" },
};

const adminViewer: OperixViewer = {
  userId: "admin-user-1",
  role: "ADMIN",
  status: "ACTIVE",
  scope: { type: "ADMIN", teamIds: ["team-1"] },
};

const superAdminViewer: OperixViewer = {
  userId: "chief-user-1",
  role: "SUPER_ADMIN",
  status: "ACTIVE",
  scope: { type: "GLOBAL" },
};

const submissionDoc: DocumentListItem = {
  id: "file-public-1",
  name: "Assignment.pdf",
  mimeType: "application/pdf",
  sizeBytes: 123,
  uploadedAt: "2026-10-04T00:00:00.000Z",
  uploadedBy: { id: "member-public-1", name: "Rz Arnab" },
  source: {
    type: "SUBMISSION_ATTACHMENT",
    task: { id: "task-public-1", title: "Test Task 2" },
    submission: { id: "submission-public-1", version: 1 },
  },
  downloadUrl: "/api/v1/files/file-public-1/download",
};

const taskDoc: DocumentListItem = {
  id: "file-public-2",
  name: "Reference.pdf",
  mimeType: "application/pdf",
  sizeBytes: 456,
  uploadedAt: "2026-10-03T00:00:00.000Z",
  uploadedBy: { id: "admin-public-1", name: "Admin One" },
  source: {
    type: "TASK_ATTACHMENT",
    task: { id: "task-public-1", title: "Test Task 2" },
    submission: null,
  },
  downloadUrl: "/api/v1/files/file-public-2/download",
};

const analysisResult: DocumentAiAnalysis = {
  documentId: submissionDoc.id,
  summary: "The document describes the October quality review.",
  keyPoints: ["Batch documentation is complete."],
  actionItems: [
    {
      action: "Review the deviation record.",
      ownerMentioned: "Quality Manager",
      dueDateMentioned: "31 Oct 2026",
    },
  ],
  importantDates: [
    {
      dateText: "31 Oct 2026",
      context: "Deviation review deadline",
    },
  ],
  risksOrWarnings: ["One approval signature is pending."],
  confidence: "HIGH",
  limitations: ["AI document analysis is advisory only."],
  meta: {
    provider: "gemini",
    model: "gemini-2.5-flash",
    latencyMs: 125,
    attempts: 1,
  },
};

const createDeferred = <T,>() => {
  let resolvePromise: (value: T) => void = () => {
    throw new Error("Deferred promise was not initialized.");
  };
  const promise = new Promise<T>((resolve) => {
    resolvePromise = resolve;
  });

  return { promise, resolve: resolvePromise };
};

describe("DocumentsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useMembers.mockReturnValue({ members: [], meta: {}, loading: false, error: null });
    mocks.useTeams.mockReturnValue({ teams: [], meta: {}, loading: false, error: null });
    mocks.documents.mockReturnValue([submissionDoc, taskDoc]);
    mocks.loading.mockReturnValue(false);
    mocks.error.mockReturnValue(null);
    mocks.draftFilters.mockReturnValue({ ...DEFAULT_DOCUMENT_FILTERS });
    mocks.appliedFilters.mockReturnValue({ ...DEFAULT_DOCUMENT_FILTERS });
    mocks.meta.mockImplementation(() => {
      const count = mocks.documents().length;
      return { page: 1, limit: 20, total: count, totalPages: count === 0 ? 0 : 1 };
    });
  });

  it("renders member documents without scope filters and without key warnings", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.useAuth.mockReturnValue({ viewer: memberViewer });

    render(<DocumentsPage />);

    const table = screen.getByRole("region", { name: "Document table" });
    expect(within(table).getByText("Assignment.pdf")).toBeInTheDocument();
    expect(within(table).getByText("Reference.pdf")).toBeInTheDocument();
    expect(within(table).getByText("Submission · V1")).toBeInTheDocument();
    expect(within(table).getAllByText("Test Task 2")).toHaveLength(2);
    expect(within(table).getByText("Rz Arnab")).toBeInTheDocument();
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.queryByText(/Welcome Back/i)).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Member")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Team")).not.toBeInTheDocument();
    const keyWarnings = consoleError.mock.calls.filter((call) =>
      String(call[0] ?? "").includes('unique "key" prop'),
    );
    expect(keyWarnings).toHaveLength(0);
    consoleError.mockRestore();
  });

  it("renders member and team scope filters for admins", () => {
    mocks.useAuth.mockReturnValue({ viewer: adminViewer });
    mocks.useMembers.mockReturnValue({
      members: [{ id: "member-public-1", name: "Rz Arnab" }],
      meta: {},
      loading: false,
      error: null,
    });
    mocks.useTeams.mockReturnValue({
      teams: [{ id: "team-public-1", name: "Team One" }],
      meta: {},
      loading: false,
      error: null,
    });

    render(<DocumentsPage />);

    expect(screen.getByLabelText("Member")).toBeInTheDocument();
    expect(screen.getByLabelText("Team")).toBeInTheDocument();
  });

  it("shows role-aware true empty state", () => {
    mocks.useAuth.mockReturnValue({ viewer: memberViewer });
    mocks.documents.mockReturnValue([]);

    render(<DocumentsPage />);

    expect(screen.getByRole("heading", { name: "No documents yet" })).toBeInTheDocument();
  });

  it("shows the organization-wide empty state and scope filters for Super Admins", () => {
    mocks.useAuth.mockReturnValue({ viewer: superAdminViewer });
    mocks.useMembers.mockReturnValue({
      members: [],
      meta: {},
      loading: false,
      error: null,
    });
    mocks.useTeams.mockReturnValue({
      teams: [],
      meta: {},
      loading: false,
      error: null,
    });
    mocks.documents.mockReturnValue([]);

    render(<DocumentsPage />);

    expect(
      screen.getByRole("heading", { name: "No documents have been uploaded yet" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Member")).toBeInTheDocument();
    expect(screen.getByLabelText("Team")).toBeInTheDocument();
  });

  it("downloads through the existing file endpoint by public file id", async () => {
    mocks.useAuth.mockReturnValue({ viewer: memberViewer });
    mocks.download.mockResolvedValueOnce({ blob: new Blob(["x"]), filename: "a.pdf" });

    render(<DocumentsPage />);

    fireEvent.click(screen.getByRole("button", { name: "Download Assignment.pdf" }));

    await waitFor(() => expect(mocks.download).toHaveBeenCalledWith("file-public-1"));
    expect(mocks.triggerBrowserDownload).toHaveBeenCalledWith({
      blob: expect.any(Blob),
      filename: "a.pdf",
      fallbackFilename: "Assignment.pdf",
    });
  });

  it("offers AI analysis for supported documents and explains unsupported images", () => {
    mocks.useAuth.mockReturnValue({ viewer: memberViewer });
    mocks.documents.mockReturnValue([
      submissionDoc,
      {
        ...taskDoc,
        id: "docx",
        name: "Plan.docx",
        mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      },
      {
        ...taskDoc,
        id: "xlsx",
        name: "Metrics.xlsx",
        mimeType: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      },
      {
        ...taskDoc,
        id: "pptx",
        name: "Briefing.pptx",
        mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      },
      { ...taskDoc, id: "png", name: "Scan.png", mimeType: "image/png" },
      { ...taskDoc, id: "jpeg", name: "Photo.jpg", mimeType: "image/jpeg" },
      { ...taskDoc, id: "webp", name: "Chart.webp", mimeType: "image/webp" },
    ]);

    render(<DocumentsPage />);

    expect(
      screen.getByRole("button", { name: "Analyze Assignment.pdf with AI" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Analyze Plan.docx with AI" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Analyze Metrics.xlsx with AI" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Analyze Briefing.pptx with AI" }),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText("AI text analysis is not available for this file type."),
    ).toHaveLength(3);
  });

  it("renders every section of a successful AI document analysis", async () => {
    mocks.useAuth.mockReturnValue({ viewer: memberViewer });
    mocks.analyze.mockResolvedValueOnce(analysisResult);

    render(<DocumentsPage />);

    fireEvent.click(screen.getByRole("button", { name: "Analyze Assignment.pdf with AI" }));

    expect(screen.getByRole("status")).toHaveTextContent("Analyzing document...");
    await waitFor(() => expect(screen.getByText(analysisResult.summary)).toBeInTheDocument());
    expect(screen.getByText("Batch documentation is complete.")).toBeInTheDocument();
    expect(screen.getByText("Review the deviation record.")).toBeInTheDocument();
    expect(screen.getByText("Quality Manager · 31 Oct 2026")).toBeInTheDocument();
    expect(screen.getByText("Deviation review deadline")).toBeInTheDocument();
    expect(screen.getByText("One approval signature is pending.")).toBeInTheDocument();
    expect(screen.getByText("High")).toBeInTheDocument();
    expect(screen.getByText("AI document analysis is advisory only.")).toBeInTheDocument();
  });

  it("keeps Preview and Download available when AI analysis fails", async () => {
    mocks.useAuth.mockReturnValue({ viewer: memberViewer });
    mocks.analyze.mockRejectedValueOnce(
      new OperixApiError("provider failed", {
        status: 503,
        code: "AI_PROVIDER_UNAVAILABLE",
      }),
    );
    mocks.download.mockResolvedValueOnce({ blob: new Blob(["x"]), filename: "a.pdf" });

    render(<DocumentsPage />);

    fireEvent.click(screen.getByRole("button", { name: "Analyze Assignment.pdf with AI" }));

    expect(
      await screen.findByText(
        "AI analysis is temporarily unavailable. You can still preview or download this document.",
      ),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Preview Assignment.pdf" }));
    expect(screen.getByRole("dialog", { name: "Preview Assignment.pdf" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Download Assignment.pdf" }));
    await waitFor(() => expect(mocks.download).toHaveBeenCalledWith(submissionDoc.id));
  });

  it("aborts and ignores a stale result when analysis switches documents", async () => {
    const first = createDeferred<DocumentAiAnalysis>();
    const second = createDeferred<DocumentAiAnalysis>();
    mocks.useAuth.mockReturnValue({ viewer: memberViewer });
    mocks.analyze.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);

    render(<DocumentsPage />);

    fireEvent.click(screen.getByRole("button", { name: "Analyze Assignment.pdf with AI" }));
    fireEvent.click(screen.getByRole("button", { name: "Analyze Reference.pdf with AI" }));

    const firstSignal = mocks.analyze.mock.calls[0]?.[1] as AbortSignal;
    expect(firstSignal.aborted).toBe(true);
    expect(screen.getByLabelText("AI Document Analysis for Reference.pdf")).toBeInTheDocument();

    await act(async () => {
      first.resolve({ ...analysisResult, summary: "Stale analysis A" });
      await first.promise;
    });
    expect(screen.queryByText("Stale analysis A")).not.toBeInTheDocument();

    await act(async () => {
      second.resolve({
        ...analysisResult,
        documentId: taskDoc.id,
        summary: "Current analysis B",
      });
      await second.promise;
    });
    expect(await screen.findByText("Current analysis B")).toBeInTheDocument();
  });

  it("shows truthful summary cards from the API meta and role scope", () => {
    mocks.useAuth.mockReturnValue({ viewer: memberViewer });
    mocks.documents.mockReturnValue([submissionDoc, taskDoc]);
    mocks.meta.mockReturnValue({ page: 2, limit: 20, total: 42, totalPages: 3 });

    render(<DocumentsPage />);

    expect(screen.getByText("Total Documents")).toBeInTheDocument();
    expect(screen.getByText("On This Page")).toBeInTheDocument();
    expect(screen.getByText("Document Sources")).toBeInTheDocument();
    expect(screen.getByText("Access Scope")).toBeInTheDocument();
    expect(document.querySelector('[data-document-summary-value="total"]')).toHaveTextContent("42");
    expect(document.querySelector('[data-document-summary-value="page"]')).toHaveTextContent("2");
    expect(screen.getByText("Page 2 of 3")).toBeInTheDocument();
    expect(screen.getByText("Task · Submission")).toBeInTheDocument();
    expect(screen.getByText("Personal")).toBeInTheDocument();
    expect(screen.queryByText(/Storage Used/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Pending Approvals/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Recent Uploads/i)).not.toBeInTheDocument();
    expect(screen.getByText("Workflow sources")).toBeInTheDocument();
    expect(screen.getByText("Accepted formats")).toBeInTheDocument();
    expect(screen.getByText("Upload limits")).toBeInTheDocument();
    expect(screen.getByText("AI insights")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open Tasks" })).toHaveAttribute("href", "/tasks");
  });

  it("shows selected document metadata in the detail panel and updates selection", () => {
    mocks.useAuth.mockReturnValue({ viewer: memberViewer });

    render(<DocumentsPage />);

    const detail = screen.getByRole("complementary", { name: "Document details" });
    expect(within(detail).getByText("Assignment.pdf")).toBeInTheDocument();
    expect(within(detail).getByText("Rz Arnab")).toBeInTheDocument();
    expect(within(detail).getByText("Submission · V1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Show details for Reference.pdf" }));

    expect(within(detail).getByText("Reference.pdf")).toBeInTheDocument();
    expect(within(detail).getByText("Admin One")).toBeInTheDocument();
    expect(within(detail).getByText("Test Task 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show details for Reference.pdf" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
  });

  it("preserves filter apply/reset, scope filters and pagination actions", () => {
    mocks.useAuth.mockReturnValue({ viewer: adminViewer });
    mocks.meta.mockReturnValue({ page: 2, limit: 20, total: 42, totalPages: 3 });
    mocks.useMembers.mockReturnValue({
      members: [{ id: "member-public-1", name: "Rz Arnab" }],
      meta: {},
      loading: false,
      error: null,
    });
    mocks.useTeams.mockReturnValue({
      teams: [{ id: "team-public-1", name: "Team One" }],
      meta: {},
      loading: false,
      error: null,
    });

    render(<DocumentsPage />);

    fireEvent.click(screen.getByRole("button", { name: "Apply" }));
    expect(mocks.applyFilters).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(mocks.resetFilters).toHaveBeenCalledTimes(1);

    selectGlideOption(screen.getByLabelText("Source"), "Submission");
    const updater = mocks.setDraftFilters.mock.calls[0]?.[0] as
      ((current: DocumentFilterState) => DocumentFilterState) | undefined;
    expect(updater).toBeTypeOf("function");
    expect(updater?.({ ...DEFAULT_DOCUMENT_FILTERS })).toMatchObject({
      source: "SUBMISSION_ATTACHMENT",
    });

    fireEvent.click(screen.getByRole("button", { name: "Page 2" }));
    expect(mocks.setPage).toHaveBeenCalledWith(2);
  });

  it("shows the filtered empty state and resets filters", () => {
    mocks.useAuth.mockReturnValue({ viewer: adminViewer });
    mocks.documents.mockReturnValue([]);
    mocks.meta.mockReturnValue({ page: 1, limit: 20, total: 0, totalPages: 0 });
    mocks.draftFilters.mockReturnValue({ ...DEFAULT_DOCUMENT_FILTERS, search: "missing" });
    mocks.appliedFilters.mockReturnValue({ ...DEFAULT_DOCUMENT_FILTERS, search: "missing" });

    render(<DocumentsPage />);

    expect(screen.getByRole("heading", { name: "No documents found" })).toBeInTheDocument();
    expect(screen.getByText("Matching Documents")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Reset filters" }));
    expect(mocks.resetFilters).toHaveBeenCalledTimes(1);
  });

  it("shows the error state with a retry action and keeps the workspace shell", () => {
    mocks.useAuth.mockReturnValue({ viewer: memberViewer });
    mocks.documents.mockReturnValue([]);
    mocks.meta.mockReturnValue({ page: 1, limit: 20, total: 0, totalPages: 0 });
    mocks.error.mockReturnValue(
      new OperixApiError("network", { status: 0, code: "NETWORK_ERROR" }),
    );

    render(<DocumentsPage />);

    expect(screen.getByRole("alert")).toHaveTextContent("Unable to reach the server. Try again.");
    expect(document.querySelector('[data-document-summary-value="total"]')).toHaveTextContent("—");
    const table = screen.getByRole("region", { name: "Document table" });
    expect(within(table).getByRole("columnheader", { name: "File Name" })).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: "Document details" })).toBeInTheDocument();
    expect(screen.getByText("AI insights")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });

  it("shows the loading skeleton while keeping the workspace and table shell", () => {
    mocks.useAuth.mockReturnValue({ viewer: memberViewer });
    mocks.loading.mockReturnValue(true);

    render(<DocumentsPage />);

    expect(screen.getByRole("status", { name: "Loading Documents" })).toBeInTheDocument();
    const table = screen.getByRole("region", { name: "Document table" });
    expect(within(table).getByRole("columnheader", { name: "File Name" })).toBeInTheDocument();
    expect(screen.getByRole("complementary", { name: "Document details" })).toBeInTheDocument();
    expect(screen.getByText("No document selected")).toBeInTheDocument();
    expect(screen.getByText("Workflow sources")).toBeInTheDocument();
    expect(screen.getByText("Accepted formats")).toBeInTheDocument();
    expect(screen.getByText("Upload limits")).toBeInTheDocument();
    expect(screen.getByText("AI insights")).toBeInTheDocument();
  });

  it("keeps the table shell, inspector and supporting panels with zero documents", () => {
    mocks.useAuth.mockReturnValue({ viewer: superAdminViewer });
    mocks.documents.mockReturnValue([]);
    mocks.meta.mockReturnValue({ page: 1, limit: 20, total: 0, totalPages: 0 });

    render(<DocumentsPage />);

    const table = screen.getByRole("region", { name: "Document table" });
    expect(within(table).getByRole("columnheader", { name: "File Name" })).toBeInTheDocument();
    expect(
      within(table).getByRole("heading", { name: "No documents have been uploaded yet" }),
    ).toBeInTheDocument();

    const detail = screen.getByRole("complementary", { name: "Document details" });
    expect(within(detail).getByText("No document selected")).toBeInTheDocument();
    expect(
      within(detail).getByText(
        "Select a document from the table to inspect its type, size, uploader, upload date, source and AI analysis.",
      ),
    ).toBeInTheDocument();

    expect(screen.getByText("Workflow sources")).toBeInTheDocument();
    expect(screen.getByText("Accepted formats")).toBeInTheDocument();
    expect(screen.getByText("Upload limits")).toBeInTheDocument();
    expect(screen.getByText("AI insights")).toBeInTheDocument();
    expect(document.querySelectorAll("[data-document-summary]")).toHaveLength(4);
  });

  it("uses shell page growth and a flexible workspace on side-by-side desktop", () => {
    mocks.useAuth.mockReturnValue({ viewer: superAdminViewer });

    const { container } = render(<DocumentsPage />);

    const root = container.firstElementChild as HTMLElement;
    expect(root.className).toContain("grow");
    expect(root.className).toContain("@container/docs");

    const shell = document.querySelector("[data-document-table-shell]") as HTMLElement;
    expect(shell.className).toContain("@min-[1180px]/docs:flex-1");
    expect(shell.className).toContain("@min-[1180px]/docs:[contain:size]");

    const region = screen.getByRole("region", { name: "Document table" });
    expect(region.className).toContain("overflow-auto");

    const detail = screen.getByRole("complementary", { name: "Document details" });
    expect(detail.className).toContain("h-full");
    expect(detail.parentElement?.className).toContain("@min-[1180px]/docs:absolute");

    const workflowPanel = screen.getByText("Workflow sources").closest("section");
    expect(workflowPanel?.parentElement?.className).toContain("shrink-0");
  });

  it("surfaces a failed download without hiding preview or retryable row actions", async () => {
    mocks.useAuth.mockReturnValue({ viewer: memberViewer });
    mocks.download.mockRejectedValueOnce(new Error("storage unavailable"));

    render(<DocumentsPage />);

    fireEvent.click(screen.getByRole("button", { name: "Download Assignment.pdf" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Unable to download this document. Try again.",
    );
    expect(screen.getByRole("button", { name: "Preview Assignment.pdf" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Download Assignment.pdf" })).not.toBeDisabled();
  });

  it("explains unsupported AI formats in the detail panel and omits their Analyze action", () => {
    const imageDoc: DocumentListItem = {
      ...taskDoc,
      id: "file-public-image",
      name: "Scan.png",
      mimeType: "image/png",
    };
    mocks.useAuth.mockReturnValue({ viewer: memberViewer });
    mocks.documents.mockReturnValue([taskDoc, imageDoc]);

    render(<DocumentsPage />);

    expect(
      screen.queryByRole("button", { name: "Analyze Scan.png with AI" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getAllByText("AI text analysis is not available for this file type."),
    ).toHaveLength(1);
    fireEvent.click(screen.getByRole("button", { name: "Show details for Scan.png" }));
    const detail = screen.getByRole("complementary", { name: "Document details" });
    expect(
      within(detail).getByText("AI text analysis is not available for this file type."),
    ).toBeInTheDocument();
  });
});
