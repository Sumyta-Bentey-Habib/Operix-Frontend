import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OperixApiError } from "@/lib/api";
import type { SubmissionAttachmentResponse } from "@/features/files";
import { SubmissionCard } from "@/features/submissions/components/SubmissionCard";
import { TaskRelatedFiles } from "@/features/submissions/components/TaskRelatedFiles/TaskRelatedFiles";
import type { Submission } from "@/features/submissions/types/submission.types";
import type { AttachmentResponse } from "@/features/tasks/types/task-attachment.types";
import type { Task } from "@/features/tasks/types/task.types";

const mocks = vi.hoisted(() => ({
  download: vi.fn(),
  triggerDownload: vi.fn(),
  useTaskRelatedFiles: vi.fn(),
}));

vi.mock("@/features/files", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/features/files")>();
  return {
    ...actual,
    fileApi: {
      ...actual.fileApi,
      download: mocks.download,
    },
    triggerBrowserDownload: mocks.triggerDownload,
  };
});

vi.mock("@/features/submissions/hooks/use-task-related-files", () => ({
  useTaskRelatedFiles: mocks.useTaskRelatedFiles,
}));

const task: Task = {
  id: "task-1",
  referenceCode: "TASK-20261222-169C31",
  title: "Aspra-40 Injection Launching Circular & Product Allocation",
  description: null,
  remarks: null,
  priority: "HIGH",
  status: "SUBMITTED",
  completionMode: "REVIEW_REQUIRED",
  dueAt: "2026-12-23T00:00:00.000Z",
  startedAt: "2026-12-22T07:31:23.322Z",
  completedAt: null,
  cancelledAt: null,
  teamId: "team-1",
  categoryId: null,
  createdById: "admin-1",
  reviewer: { id: "admin-1", name: "Admin One", role: "ADMIN" },
  responsible: { id: "member-1", name: "Member One", role: "MEMBER" },
  createdAt: "2026-12-22T06:07:18.472Z",
  updatedAt: "2026-12-22T06:07:18.472Z",
  isOverdue: false,
};

const buildAttachment = (
  id: string,
  originalName: string,
  mimeType: string,
  sizeBytes: number,
  uploader = "Aklima Khanam",
): SubmissionAttachmentResponse => ({
  downloadUrl: `/api/v1/files/${id}/download`,
  file: {
    id,
    originalName,
    mimeType,
    sizeBytes,
    uploadedBy: { id: "member-1", name: uploader },
    createdAt: "2026-12-23T00:03:26.261Z",
  },
});

const buildSubmission = (overrides: Partial<Submission> = {}): Submission => ({
  id: "submission-1",
  taskId: "task-1",
  submittedById: "member-1",
  submittedBy: { id: "member-1", name: "Aklima Khanam" },
  version: 2,
  editRevision: 0,
  submissionText: "Submission text",
  submittedAt: "2026-12-23T00:45:47.651Z",
  createdAt: "2026-12-23T00:45:47.651Z",
  updatedAt: "2026-12-23T00:45:47.651Z",
  attachments: [],
  reviewStatus: "PENDING_REVIEW",
  reviewedAt: null,
  reviewedBy: null,
  ...overrides,
});

const buildTaskAttachment = (id: string, originalName: string): AttachmentResponse => ({
  id: `attachment-${id}`,
  downloadUrl: `/api/v1/files/${id}/download`,
  file: {
    id,
    originalName,
    mimeType: "application/pdf",
    sizeBytes: 1200,
    uploadedById: "admin-1",
    uploadedBy: { id: "admin-1", name: "Admin One" },
    createdAt: "2026-12-22T10:00:00.000Z",
  },
});

describe("submission and related file visibility", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useTaskRelatedFiles.mockReturnValue({
      taskAttachments: [],
      submissions: [],
      loading: false,
      error: null,
      refresh: vi.fn(),
    });
  });

  it("shows submission status, timestamps, full file names, types, sizes, uploaders and version context", () => {
    const attachments = [
      buildAttachment(
        "file-pptx",
        "Aspra-40 Injection Launching Circular & Product Allocation - Final Launch Presentation.pptx",
        "application/vnd.openxmlformats-officedocument.presentationml.presentation",
        2048,
      ),
      buildAttachment(
        "file-xlsx",
        "Product Allocation.xlsx",
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        4096,
      ),
      buildAttachment("file-same-1", "report.pdf", "application/pdf", 100),
      buildAttachment("file-same-2", "report.pdf", "application/pdf", 200),
    ];

    render(
      <SubmissionCard
        submission={buildSubmission({
          version: 2,
          reviewStatus: "APPROVED",
          reviewedAt: "2026-12-23T00:46:23.896Z",
          reviewedBy: { id: "admin-1", name: "Tanvir Ahmed" },
          attachments,
        })}
        latest
        canReview={false}
        onReview={vi.fn()}
      />,
    );

    expect(screen.getByText(/Version 2/)).toBeInTheDocument();
    expect(screen.getByText("Latest")).toBeInTheDocument();
    expect(screen.getByText("Approved")).toBeInTheDocument();
    expect(screen.getByText(/Reviewed .* by Tanvir Ahmed/)).toBeInTheDocument();

    const longName = screen.getByText(
      "Aspra-40 Injection Launching Circular & Product Allocation - Final Launch Presentation.pptx",
    );
    expect(longName).toHaveAttribute(
      "title",
      "Aspra-40 Injection Launching Circular & Product Allocation - Final Launch Presentation.pptx",
    );
    expect(screen.getByText("PowerPoint deck (.pptx)")).toBeInTheDocument();
    expect(screen.getByText("Excel workbook (.xlsx)")).toBeInTheDocument();
    expect(screen.getAllByText("PPTX").length).toBeGreaterThan(0);
    expect(screen.getAllByText("XLSX").length).toBeGreaterThan(0);
    expect(screen.getByText("2.0 KB")).toBeInTheDocument();
    expect(screen.getByText("4.0 KB")).toBeInTheDocument();
    expect(screen.getAllByText("Aklima Khanam").length).toBeGreaterThanOrEqual(4);
    expect(screen.getAllByText("Submission version 2")).toHaveLength(4);
    expect(screen.getAllByText("Uploaded", { selector: "span" })).toHaveLength(4);
    expect(screen.getAllByText("report.pdf")).toHaveLength(2);
    expect(screen.queryByRole("button", { name: /^Remove / })).not.toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /^Download / })).toHaveLength(4);
  });

  it("shows distinct review status labels for previous versions and fallback Submitted state", () => {
    const { rerender } = render(
      <SubmissionCard
        submission={buildSubmission({ reviewStatus: "REVISION_REQUESTED" })}
        latest
        canReview={false}
        onReview={vi.fn()}
      />,
    );
    expect(screen.getByText("Revision requested")).toBeInTheDocument();

    rerender(
      <SubmissionCard
        submission={buildSubmission({ reviewStatus: "PENDING_REVIEW" })}
        latest
        canReview={false}
        onReview={vi.fn()}
      />,
    );
    expect(screen.getByText("Awaiting review")).toBeInTheDocument();

    rerender(
      <SubmissionCard
        submission={buildSubmission({ reviewStatus: undefined })}
        latest
        canReview={false}
        onReview={vi.fn()}
      />,
    );
    expect(screen.getByText("Submitted")).toBeInTheDocument();
  });

  it("marks a persisted file Unavailable when authorized retrieval fails and clears it after a retry succeeds", async () => {
    mocks.download.mockRejectedValueOnce(
      new OperixApiError("File unavailable.", {
        status: 404,
        code: "FILE_NOT_FOUND",
      }),
    );
    render(
      <SubmissionCard
        submission={buildSubmission({
          attachments: [buildAttachment("file-1", "Missing.pdf", "application/pdf", 100)],
        })}
        latest
        canReview={false}
        onReview={vi.fn()}
      />,
    );

    const item = screen
      .getByText("Missing.pdf")
      .closest("article[data-file-status]") as HTMLElement;
    expect(item).toHaveAttribute("data-file-status", "UPLOADED");

    fireEvent.click(screen.getByRole("button", { name: "Download Missing.pdf" }));
    await waitFor(() => expect(item).toHaveAttribute("data-file-status", "UNAVAILABLE"));
    expect(screen.getByText("Unavailable")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent("File unavailable.");

    mocks.download.mockResolvedValueOnce({
      blob: new Blob(["fixed"]),
      filename: "Missing.pdf",
    });
    fireEvent.click(screen.getByRole("button", { name: "Download Missing.pdf" }));
    await waitFor(() => expect(item).toHaveAttribute("data-file-status", "UPLOADED"));
    expect(mocks.triggerDownload).toHaveBeenCalledWith({
      blob: expect.any(Blob),
      filename: "Missing.pdf",
      fallbackFilename: "Missing.pdf",
    });
  });

  it("groups Task files and Submission version files separately in All Related Files", async () => {
    mocks.useTaskRelatedFiles.mockReturnValue({
      taskAttachments: [buildTaskAttachment("task-file-1", "Task Brief.pdf")],
      submissions: [
        buildSubmission({
          id: "submission-2",
          version: 2,
          reviewStatus: "PENDING_REVIEW",
          attachments: [
            buildAttachment(
              "sub-xlsx",
              "Allocation.xlsx",
              "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
              2048,
            ),
          ],
        }),
        buildSubmission({
          id: "submission-1",
          version: 1,
          reviewStatus: "REVISION_REQUESTED",
          attachments: [
            buildAttachment(
              "sub-pptx",
              "Launch Plan.pptx",
              "application/vnd.openxmlformats-officedocument.presentationml.presentation",
              4096,
            ),
          ],
        }),
      ],
      loading: false,
      error: null,
      refresh: vi.fn(),
    });

    render(<TaskRelatedFiles task={task} />);

    const section = screen.getByRole("region", { name: "All related files" });
    expect(within(section).getByText("All Related Files")).toBeInTheDocument();
    expect(
      within(section).getByText("Task files · Task TASK-20261222-169C31 (1)"),
    ).toBeInTheDocument();
    expect(within(section).getByText("Submission files (2)")).toBeInTheDocument();
    expect(within(section).getByText("Task Brief.pdf")).toBeInTheDocument();
    expect(within(section).getByText("Task TASK-20261222-169C31")).toBeInTheDocument();
    expect(within(section).getByText("Allocation.xlsx")).toBeInTheDocument();
    expect(within(section).getByText("Launch Plan.pptx")).toBeInTheDocument();
    expect(within(section).getAllByText("Submission version 2").length).toBeGreaterThan(0);
    expect(within(section).getAllByText("Submission version 1").length).toBeGreaterThan(0);
  });

  it("shows an error instead of claiming no files when All Related Files fails to load", () => {
    mocks.useTaskRelatedFiles.mockReturnValue({
      taskAttachments: [],
      submissions: [],
      loading: false,
      error: new Error("network down"),
      refresh: vi.fn(),
    });

    render(<TaskRelatedFiles task={task} />);

    expect(screen.getByRole("alert")).toHaveTextContent("network down");
    expect(screen.queryByText(/No files are attached directly/)).not.toBeInTheDocument();
    expect(screen.queryByText(/No Submissions are visible/)).not.toBeInTheDocument();
  });
});
