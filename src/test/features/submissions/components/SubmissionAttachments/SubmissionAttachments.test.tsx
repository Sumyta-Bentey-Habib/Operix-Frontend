import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { SubmissionAttachmentResponse } from "@/features/files";
import { SubmissionAttachments } from "@/features/submissions/components/SubmissionAttachments/SubmissionAttachments";

const mocks = vi.hoisted(() => ({
  previewDownload: vi.fn(),
  download: vi.fn(),
  triggerBrowserDownload: vi.fn(),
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
  };
});

vi.mock("@/features/files/api/file.api", () => ({
  fileApi: {
    download: mocks.previewDownload,
  },
}));

const buildAttachment = (
  fileId: string,
  overrides: Partial<SubmissionAttachmentResponse["file"]> = {},
): SubmissionAttachmentResponse => ({
  downloadUrl: `/api/v1/files/${fileId}/download`,
  file: {
    id: fileId,
    originalName: `${fileId}.pdf`,
    mimeType: "application/pdf",
    sizeBytes: 100,
    uploadedBy: { id: `uploader-${fileId}`, name: `Uploader ${fileId}` },
    createdAt: "2026-08-23T00:00:00.000Z",
    ...overrides,
  },
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("SubmissionAttachments", () => {
  it("renders attachments without top-level ids and without React key warnings", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    const attachments = [
      buildAttachment("file-1"),
      buildAttachment("file-2"),
      buildAttachment("file-3"),
    ];

    render(<SubmissionAttachments attachments={attachments} />);

    expect(screen.getByText("file-1.pdf")).toBeInTheDocument();
    expect(screen.getByText("file-2.pdf")).toBeInTheDocument();
    expect(screen.getByText("file-3.pdf")).toBeInTheDocument();
    const keyWarnings = consoleError.mock.calls.filter((call) =>
      String(call[0] ?? "").includes('unique "key" prop'),
    );
    expect(keyWarnings).toHaveLength(0);
  });

  it("displays the safe uploader name", () => {
    render(<SubmissionAttachments attachments={[buildAttachment("file-1")]} />);

    expect(screen.getByText("Uploader file-1")).toBeInTheDocument();
  });

  it('displays "Unknown" when uploader metadata is absent', () => {
    render(
      <SubmissionAttachments
        attachments={[buildAttachment("file-9", { uploadedBy: undefined })]}
      />,
    );

    expect(screen.getByText("Unknown")).toBeInTheDocument();
  });

  it("opens the shared preview modal from View and restores focus to the trigger on close", () => {
    mocks.previewDownload.mockReturnValue(new Promise(() => {}));
    render(<SubmissionAttachments attachments={[buildAttachment("file-1")]} />);

    const viewButton = screen.getByRole("button", { name: "Preview file-1.pdf" });
    viewButton.focus();
    fireEvent.click(viewButton);

    const dialog = screen.getByRole("dialog", { name: "Preview file-1.pdf" });
    expect(within(dialog).getByRole("status")).toHaveTextContent("Loading preview...");
    const close = within(dialog).getByRole("button", { name: "Close preview" });
    expect(document.activeElement).toBe(close);

    fireEvent.click(close);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(viewButton);
  });

  it("appends pending files across picker interactions while keeping persisted attachments", () => {
    const onUpload = vi.fn().mockResolvedValue(true);
    const onDelete = vi.fn();
    render(
      <SubmissionAttachments
        attachments={[buildAttachment("existing-file")]}
        canEdit
        onUpload={onUpload}
        onDelete={onDelete}
      />,
    );

    expect(screen.getByText("existing-file.pdf")).toBeInTheDocument();

    const input = screen.getByLabelText("Choose submission attachment files");
    const report = new File(["report"], "report.pdf", { type: "application/pdf" });
    const screenshot = new File(["image"], "screenshot.png", { type: "image/png" });

    fireEvent.change(input, { target: { files: [report] } });
    expect(screen.getByText("report.pdf")).toBeInTheDocument();
    expect(screen.getByText("existing-file.pdf")).toBeInTheDocument();
    expect(screen.getByText("1 file selected")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Add Files" }));
    expect(screen.getByText("report.pdf")).toBeInTheDocument();

    fireEvent.change(input, { target: { files: [screenshot] } });

    expect(screen.getByText("report.pdf")).toBeInTheDocument();
    expect(screen.getByText("screenshot.png")).toBeInTheDocument();
    expect(screen.getByText("existing-file.pdf")).toBeInTheDocument();
    expect(screen.getByText("2 files selected")).toBeInTheDocument();
    expect(
      screen.getByText(/1\/5 files uploaded · 2 pending · 2 slots remaining/),
    ).toBeInTheDocument();
    expect(onDelete).not.toHaveBeenCalled();
  });

  it("clicks the file input from Add Files and preserves selection when cancelled", () => {
    render(<SubmissionAttachments attachments={[]} canEdit onUpload={vi.fn()} />);

    const input = screen.getByLabelText("Choose submission attachment files") as HTMLInputElement;
    const clickSpy = vi.spyOn(input, "click");

    fireEvent.change(input, {
      target: { files: [new File(["one"], "one.pdf", { type: "application/pdf" })] },
    });
    fireEvent.click(screen.getByRole("button", { name: "Add Files" }));
    fireEvent(input, new Event("cancel", { bubbles: true }));

    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByText("one.pdf")).toBeInTheDocument();
    expect(input.value).toBe("");
  });

  it("removes one pending file and allows reselecting the same file", () => {
    render(
      <SubmissionAttachments attachments={[]} canEdit onUpload={vi.fn().mockResolvedValue(true)} />,
    );

    const input = screen.getByLabelText("Choose submission attachment files") as HTMLInputElement;
    const one = new File(["1"], "one.pdf", { type: "application/pdf" });
    const two = new File(["2"], "two.pdf", { type: "application/pdf" });

    fireEvent.change(input, { target: { files: [one, two] } });
    const oneRow = screen.getByText("one.pdf").closest("li");
    fireEvent.click(within(oneRow!).getByRole("button", { name: "Remove" }));

    expect(screen.queryByText("one.pdf")).not.toBeInTheDocument();
    expect(screen.getByText("two.pdf")).toBeInTheDocument();

    fireEvent.change(input, { target: { files: [one] } });
    expect(screen.getByText("one.pdf")).toBeInTheDocument();
    expect(screen.getByText("two.pdf")).toBeInTheDocument();
    expect(screen.getByText("2 files selected")).toBeInTheDocument();
  });

  it("keeps same-named files with different contents as distinct pending files", async () => {
    const onUpload = vi.fn().mockResolvedValue(true);
    render(<SubmissionAttachments attachments={[]} canEdit onUpload={onUpload} />);

    const input = screen.getByLabelText("Choose submission attachment files");
    const first = new File(["first content"], "report.pdf", { type: "application/pdf" });
    const second = new File(["second content is longer"], "report.pdf", {
      type: "application/pdf",
    });

    fireEvent.change(input, { target: { files: [first] } });
    fireEvent.change(input, { target: { files: [second] } });

    expect(screen.getAllByText("report.pdf")).toHaveLength(2);
    fireEvent.click(screen.getByRole("button", { name: "Upload" }));

    await waitFor(() => expect(onUpload).toHaveBeenCalledWith([first, second]));
    const uploaded = onUpload.mock.calls[0]?.[0] as File[];
    expect(uploaded).toHaveLength(2);
    expect(uploaded[0]).not.toBe(uploaded[1]);
    expect(uploaded[0]!.size).not.toBe(uploaded[1]!.size);
  });

  it("blocks exceeding the attachment limit without discarding selected files", () => {
    render(
      <SubmissionAttachments
        attachments={[
          buildAttachment("file-1"),
          buildAttachment("file-2"),
          buildAttachment("file-3"),
          buildAttachment("file-4"),
        ]}
        canEdit
        onUpload={vi.fn().mockResolvedValue(true)}
      />,
    );

    const input = screen.getByLabelText("Choose submission attachment files");
    fireEvent.change(input, {
      target: {
        files: [
          new File(["a"], "a.pdf", { type: "application/pdf" }),
          new File(["b"], "b.pdf", { type: "application/pdf" }),
        ],
      },
    });

    expect(screen.getByText("a.pdf")).toBeInTheDocument();
    expect(screen.getByText("b.pdf")).toBeInTheDocument();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "A Submission can contain at most five attachments.",
    );
    expect(screen.getByRole("button", { name: "Upload" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Add Files" })).toBeDisabled();

    const bRow = screen.getByText("b.pdf").closest("li");
    fireEvent.click(within(bRow!).getByRole("button", { name: "Remove" }));
    expect(screen.getByRole("button", { name: "Upload" })).not.toBeDisabled();
  });

  it("reports oversized and unsupported pending files and keeps them removable", () => {
    render(
      <SubmissionAttachments attachments={[]} canEdit onUpload={vi.fn().mockResolvedValue(true)} />,
    );

    const input = screen.getByLabelText("Choose submission attachment files");
    fireEvent.change(input, {
      target: {
        files: [
          new File(["ok"], "valid.pdf", { type: "application/pdf" }),
          new File([new Uint8Array(10 * 1024 * 1024 + 1)], "large.pdf", {
            type: "application/pdf",
          }),
          new File(["bin"], "virus.exe", { type: "application/octet-stream" }),
        ],
      },
    });

    expect(screen.getByText("valid.pdf")).toBeInTheDocument();
    expect(screen.getByText("large.pdf")).toBeInTheDocument();
    expect(screen.getByText("virus.exe")).toBeInTheDocument();
    expect(screen.getByText("Each attachment must be 10 MiB or smaller.")).toBeInTheDocument();
    expect(screen.getByText("This file type is not supported.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upload" })).toBeDisabled();
  });

  it("uploads all pending files, clears them on success, and keeps persisted attachments", async () => {
    const onUpload = vi.fn().mockResolvedValue(true);
    const attachments = [buildAttachment("existing-file")];
    const { rerender } = render(
      <SubmissionAttachments
        attachments={attachments}
        canEdit
        onUpload={onUpload}
        onDelete={vi.fn()}
      />,
    );

    const input = screen.getByLabelText("Choose submission attachment files");
    const first = new File(["one"], "first.pdf", { type: "application/pdf" });
    const second = new File(["two"], "second.png", { type: "image/png" });

    fireEvent.change(input, { target: { files: [first] } });
    fireEvent.change(input, { target: { files: [second] } });
    fireEvent.click(screen.getByRole("button", { name: "Upload" }));

    await waitFor(() => expect(onUpload).toHaveBeenCalledWith([first, second]));
    await waitFor(() => expect(screen.queryByText("first.pdf")).not.toBeInTheDocument());
    expect(screen.queryByText("second.png")).not.toBeInTheDocument();
    expect(screen.getByText("existing-file.pdf")).toBeInTheDocument();

    rerender(
      <SubmissionAttachments
        attachments={[
          ...attachments,
          {
            downloadUrl: "/api/v1/files/new-file/download",
            file: {
              id: "new-file",
              originalName: "first.pdf",
              mimeType: "application/pdf",
              sizeBytes: 3,
              uploadedBy: { id: "member-1", name: "Member One" },
              createdAt: "2026-08-24T00:00:00.000Z",
            },
          },
        ]}
        canEdit
        onUpload={onUpload}
        onDelete={vi.fn()}
      />,
    );

    expect(screen.getByText("existing-file.pdf")).toBeInTheDocument();
    expect(screen.getByText("first.pdf")).toBeInTheDocument();
  });

  it("preserves pending files on upload failure and shows a safe failure state", async () => {
    const onUpload = vi.fn().mockResolvedValue(false);
    const { rerender } = render(
      <SubmissionAttachments attachments={[]} canEdit onUpload={onUpload} />,
    );

    const input = screen.getByLabelText("Choose submission attachment files");
    fireEvent.change(input, {
      target: { files: [new File(["x"], "retry.pdf", { type: "application/pdf" })] },
    });
    expect(screen.getByText("Selected — waiting for upload")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Upload" }));

    await waitFor(() => expect(onUpload).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByText("Failed — upload unsuccessful")).toBeInTheDocument(),
    );
    expect(screen.getByText("retry.pdf")).toBeInTheDocument();

    rerender(
      <SubmissionAttachments
        attachments={[]}
        canEdit
        onUpload={onUpload}
        mutationError="File storage is temporarily unavailable. Try again later."
      />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(
      "File storage is temporarily unavailable. Try again later.",
    );
  });

  it("preserves pending files when an upload handler rejects", async () => {
    const onUpload = vi.fn().mockRejectedValue(new Error("network"));
    render(<SubmissionAttachments attachments={[]} canEdit onUpload={onUpload} />);

    const input = screen.getByLabelText("Choose submission attachment files");
    fireEvent.change(input, {
      target: { files: [new File(["x"], "retry.pdf", { type: "application/pdf" })] },
    });
    fireEvent.click(screen.getByRole("button", { name: "Upload" }));

    await waitFor(() =>
      expect(screen.getByText("File upload failed. Try again.")).toBeInTheDocument(),
    );
    expect(screen.getByText("retry.pdf")).toBeInTheDocument();
  });

  it("hides upload controls when the submission is read-only", () => {
    render(<SubmissionAttachments attachments={[buildAttachment("file-1")]} />);

    expect(screen.queryByRole("button", { name: "Add Files" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Upload" })).not.toBeInTheDocument();
  });

  it("marks a persisted attachment Unavailable after a failed download", async () => {
    const { OperixApiError } = await import("@/lib/api");
    mocks.download.mockRejectedValueOnce(
      new OperixApiError("File unavailable.", { status: 404, code: "FILE_NOT_FOUND" }),
    );
    render(
      <SubmissionAttachments
        attachments={[buildAttachment("file-1")]}
        contextLabel="Submission version 2"
      />,
    );

    const item = screen.getByText("file-1.pdf").closest("article[data-file-status]") as HTMLElement;
    expect(item).toHaveAttribute("data-file-status", "UPLOADED");
    expect(screen.getAllByText("Uploaded").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("Submission version 2")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Download file-1.pdf" }));
    await waitFor(() => expect(item).toHaveAttribute("data-file-status", "UNAVAILABLE"));
    expect(screen.getByText("Unavailable")).toBeInTheDocument();
  });

  it("labels selected files as Uploading while pending", () => {
    const onUpload = vi.fn(() => new Promise<boolean>(() => {}));
    const { rerender } = render(
      <SubmissionAttachments attachments={[]} canEdit onUpload={onUpload} />,
    );

    fireEvent.change(screen.getByLabelText("Choose submission attachment files"), {
      target: { files: [new File(["x"], "pending.pdf", { type: "application/pdf" })] },
    });
    expect(screen.getByText("Selected — waiting for upload")).toBeInTheDocument();

    rerender(<SubmissionAttachments attachments={[]} canEdit pending onUpload={onUpload} />);
    expect(screen.getByText("Uploading — request in progress")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Uploading..." })).toBeDisabled();
  });
});
