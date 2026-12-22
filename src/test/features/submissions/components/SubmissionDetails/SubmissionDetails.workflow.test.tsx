import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SubmissionDetails } from "@/features/submissions/components/SubmissionDetails/SubmissionDetails";
import { OperixApiError } from "@/lib/api";

const mocks = vi.hoisted(() => ({
  useSubmission: vi.fn(),
  useTask: vi.fn(),
  useMembers: vi.fn(),
  useAuth: vi.fn(),
  listForTask: vi.fn(),
  listRevisions: vi.fn(),
  update: vi.fn(),
  uploadAttachments: vi.fn(),
  deleteAttachment: vi.fn(),
  reviewCreate: vi.fn(),
  getCapabilities: vi.fn(),
  download: vi.fn(),
}));

vi.mock("@/features/submissions/hooks/use-submission", () => ({
  useSubmission: mocks.useSubmission,
}));

vi.mock("@/features/tasks/hooks/use-task", () => ({
  useTask: mocks.useTask,
}));

vi.mock("@/features/members/hooks/use-members", () => ({
  useMembers: mocks.useMembers,
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: mocks.useAuth,
}));

vi.mock("@/features/submissions/api/submission.api", () => ({
  submissionApi: {
    listForTask: mocks.listForTask,
    listRevisions: mocks.listRevisions,
    update: mocks.update,
    uploadAttachments: mocks.uploadAttachments,
    deleteAttachment: mocks.deleteAttachment,
  },
}));

vi.mock("@/features/submissions/api/review.api", () => ({
  reviewApi: {
    create: mocks.reviewCreate,
    analyze: vi.fn(),
  },
}));

vi.mock("@/features/files/api/file.api", () => ({
  fileApi: {
    getCapabilities: mocks.getCapabilities,
    download: mocks.download,
  },
}));

vi.mock("@/features/files", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/files")>();
  return {
    ...actual,
    FilePreviewModal: () => null,
  };
});

const baseTask = {
  id: "task-1",
  referenceCode: "TASK-1",
  title: "Cold chain audit",
  description: null,
  remarks: null,
  priority: "HIGH" as const,
  status: "SUBMITTED" as const,
  completionMode: "REVIEW_REQUIRED" as const,
  dueAt: "2099-01-02T00:00:00.000Z",
  startedAt: "2026-01-01T00:00:00.000Z",
  completedAt: null,
  cancelledAt: null,
  teamId: "team-1",
  team: { id: "team-1", name: "Team One" },
  categoryId: null,
  createdById: "admin-1",
  owner: { id: "admin-1", name: "Admin One", role: "ADMIN" },
  reviewer: { id: "admin-1", name: "Admin One", role: "ADMIN" },
  responsible: { id: "member-1", name: "Member One", role: "MEMBER" },
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  isOverdue: false,
};

const baseSubmission = {
  id: "submission-1",
  taskId: "task-1",
  submittedById: "member-1",
  submittedBy: { id: "member-1", name: "Member One" },
  version: 2,
  editRevision: 1,
  submissionText: "Updated work summary",
  submittedAt: "2026-01-01T10:00:00.000Z",
  createdAt: "2026-01-01T10:00:00.000Z",
  updatedAt: "2026-01-01T11:00:00.000Z",
  lastEditedBy: { id: "member-1", name: "Member One" },
  attachments: [],
};

const memberViewer = {
  userId: "member-1",
  role: "MEMBER" as const,
  status: "ACTIVE" as const,
  scope: { type: "MEMBER" as const, teamId: "team-1" },
};

const adminViewer = {
  userId: "admin-1",
  role: "ADMIN" as const,
  status: "ACTIVE" as const,
  scope: { type: "ADMIN" as const, teamIds: ["team-1"] },
};

describe("SubmissionDetails workflow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useSubmission.mockReturnValue({
      submission: baseSubmission,
      setSubmission: vi.fn(),
      loading: false,
      error: null,
      refresh: vi.fn().mockResolvedValue(undefined),
    });
    mocks.useTask.mockReturnValue({
      task: baseTask,
      loading: false,
      error: null,
      setTask: vi.fn(),
      refresh: vi.fn().mockResolvedValue(undefined),
    });
    mocks.useMembers.mockReturnValue({
      members: [],
      loading: false,
      error: null,
      refresh: vi.fn(),
    });
    mocks.useAuth.mockReturnValue({ viewer: memberViewer });
    mocks.listForTask.mockResolvedValue({
      data: [baseSubmission],
      meta: { page: 1, limit: 1, total: 1, totalPages: 1 },
    });
    mocks.listRevisions.mockResolvedValue([
      {
        id: "rev-1",
        revision: 1,
        submissionText: "Updated work summary",
        author: { id: "member-1", name: "Member One" },
        createdAt: "2026-01-01T11:00:00.000Z",
      },
      {
        id: "rev-0",
        revision: 0,
        submissionText: "Original work summary",
        author: { id: "member-1", name: "Member One" },
        createdAt: "2026-01-01T10:00:00.000Z",
      },
    ]);
    mocks.update.mockResolvedValue({ ...baseSubmission, editRevision: 2 });
    mocks.getCapabilities.mockResolvedValue({
      enabled: true,
      maxFiles: 5,
      maxFileSizeBytes: 10 * 1024 * 1024,
      allowedMimeTypes: ["application/pdf"],
    });
  });

  it("shows revision history and submits the current revision with optimistic concurrency", async () => {
    render(<SubmissionDetails submissionId="submission-1" />);

    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading).toHaveTextContent("Version 2");
    expect(heading).toHaveTextContent("Revision 1");
    await waitFor(() =>
      expect(
        within(screen.getByRole("region", { name: "Revision History" })).getByText(
          "Initial submission",
        ),
      ).toBeInTheDocument(),
    );
    expect(
      within(screen.getByRole("region", { name: "Revision History" })).getByText("Revision 1"),
    ).toBeInTheDocument();
    expect(screen.getByText("Original work summary")).toBeInTheDocument();

    const editButton = await screen.findByRole("button", { name: "Edit Submission" });
    fireEvent.click(editButton);
    fireEvent.change(screen.getByLabelText("Submission text"), {
      target: { value: "Second edit summary" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() =>
      expect(mocks.update).toHaveBeenCalledWith("submission-1", {
        submissionText: "Second edit summary",
        expectedRevision: 1,
      }),
    );
  });

  it("accumulates selected files and uploads only the new files without replacing existing attachments", async () => {
    const existingAttachment = {
      downloadUrl: "/api/v1/files/file-existing/download",
      file: {
        id: "file-existing",
        originalName: "existing-evidence.pdf",
        mimeType: "application/pdf",
        sizeBytes: 128,
        uploadedBy: { id: "member-1", name: "Member One" },
        createdAt: "2026-01-01T09:00:00.000Z",
      },
    };
    mocks.useSubmission.mockReturnValue({
      submission: { ...baseSubmission, attachments: [existingAttachment] },
      setSubmission: vi.fn(),
      loading: false,
      error: null,
      refresh: vi.fn().mockResolvedValue(undefined),
    });
    mocks.uploadAttachments.mockResolvedValue([]);

    render(<SubmissionDetails submissionId="submission-1" />);

    expect(screen.getByText("existing-evidence.pdf")).toBeInTheDocument();

    const input = await screen.findByLabelText("Choose submission attachment files");
    const first = new File(["first"], "first.pdf", { type: "application/pdf" });
    const second = new File(["second"], "second.png", { type: "image/png" });

    fireEvent.change(input, { target: { files: [first] } });
    fireEvent.change(input, { target: { files: [second] } });

    expect(screen.getByText("first.pdf")).toBeInTheDocument();
    expect(screen.getByText("second.png")).toBeInTheDocument();
    expect(screen.getByText("existing-evidence.pdf")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Upload" }));

    await waitFor(() =>
      expect(mocks.uploadAttachments).toHaveBeenCalledWith("submission-1", [first, second]),
    );
    expect(screen.getByText("existing-evidence.pdf")).toBeInTheDocument();
  });

  it("keeps pending submission attachment files when the server rejects an upload", async () => {
    mocks.uploadAttachments.mockRejectedValueOnce(
      new OperixApiError("Storage unavailable", {
        status: 503,
        code: "FILE_STORAGE_UNAVAILABLE",
      }),
    );

    render(<SubmissionDetails submissionId="submission-1" />);

    const input = await screen.findByLabelText("Choose submission attachment files");
    const retryFile = new File(["retry"], "retry.pdf", { type: "application/pdf" });
    fireEvent.change(input, { target: { files: [retryFile] } });
    fireEvent.click(screen.getByRole("button", { name: "Upload" }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "File storage is temporarily unavailable. Try again later.",
      ),
    );
    expect(screen.getByText("retry.pdf")).toBeInTheDocument();
  });

  it("lets an authorized reviewer review the submission from the notification deep-link page", async () => {
    mocks.useAuth.mockReturnValue({ viewer: adminViewer });
    mocks.reviewCreate.mockResolvedValue({});
    render(<SubmissionDetails submissionId="submission-1" />);

    const reviewButton = await screen.findByRole("button", { name: "Review Submission" });
    expect(screen.queryByRole("button", { name: "Edit Submission" })).not.toBeInTheDocument();
    fireEvent.click(reviewButton);

    expect(screen.getByRole("heading", { name: "Review Submission" })).toBeInTheDocument();
    expect(screen.getByLabelText("Approve")).toBeChecked();
    expect(screen.getByLabelText("Request Revision")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Save Review" }));

    await waitFor(() =>
      expect(mocks.reviewCreate).toHaveBeenCalledWith("submission-1", { action: "APPROVE" }),
    );
  });

  it("denies a non-author Super Admin from editing another user's submission", async () => {
    mocks.useAuth.mockReturnValue({
      viewer: {
        userId: "chief-1",
        role: "SUPER_ADMIN",
        status: "ACTIVE",
        scope: { type: "GLOBAL" },
      },
    });
    render(<SubmissionDetails submissionId="submission-1" />);

    expect(
      await screen.findByText("Only the submission author can edit this submission."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit Submission" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add Files" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Upload" })).not.toBeInTheDocument();
  });

  it("renders a truthful unavailable state when file storage is disabled", async () => {
    mocks.getCapabilities.mockResolvedValue({
      enabled: false,
      maxFiles: 5,
      maxFileSizeBytes: 10 * 1024 * 1024,
      allowedMimeTypes: ["application/pdf"],
    });
    const { container } = render(<SubmissionDetails submissionId="submission-1" />);

    await waitFor(() =>
      expect(screen.getByText(/File storage is currently unavailable\./i)).toBeInTheDocument(),
    );
    expect(screen.getByText("No attachments found")).toBeInTheDocument();
    expect(container.querySelector('input[type="file"]')).toBeNull();
  });
});
