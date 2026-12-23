import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { TaskAttachmentUploader } from "@/features/tasks/components/TaskAttachmentUploader/TaskAttachmentUploader";

const pdfFile = (name: string, content = "pdf-content") =>
  new File([content], name, { type: "application/pdf" });

const pngFile = (name: string, content = "png-content") =>
  new File([content], name, { type: "image/png" });

const renderUploader = (overrides: Partial<ComponentProps<typeof TaskAttachmentUploader>> = {}) => {
  const onUpload = overrides.onUpload ?? vi.fn().mockResolvedValue(true);
  const props = {
    currentAttachmentCount: 0,
    pending: false,
    error: null,
    onUpload,
    ...overrides,
  };
  return { ...render(<TaskAttachmentUploader {...props} />), onUpload };
};

describe("TaskAttachmentUploader", () => {
  it("renders Add Files and keeps Upload disabled when no files are selected", () => {
    renderUploader();

    const addButton = screen.getByRole("button", { name: "Add Files" });
    const uploadButton = screen.getByRole("button", { name: "Upload" });

    expect(addButton).toBeInTheDocument();
    expect(addButton).not.toBeDisabled();
    expect(uploadButton).toBeDisabled();
  });

  it("clicks the file input when Add Files is clicked", () => {
    renderUploader();

    const input = screen.getByLabelText("Add attachments") as HTMLInputElement;
    const clickSpy = vi.spyOn(input, "click");

    fireEvent.click(screen.getByRole("button", { name: "Add Files" }));

    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it("uploads selected files when Upload is clicked after choosing files", async () => {
    const onUpload = vi.fn().mockResolvedValue(true);
    renderUploader({ onUpload });

    const input = screen.getByLabelText("Add attachments");
    const testFile = pdfFile("document.pdf");

    fireEvent.change(input, {
      target: { files: [testFile] },
    });

    expect(screen.getByText("document.pdf")).toBeInTheDocument();
    expect(screen.getByText("1 file selected")).toBeInTheDocument();

    const uploadButton = screen.getByRole("button", { name: "Upload" });
    expect(uploadButton).not.toBeDisabled();

    fireEvent.click(uploadButton);

    await waitFor(() => {
      expect(onUpload).toHaveBeenCalledWith([testFile]);
    });
  });

  it("appends files selected from separate picker interactions without losing earlier selections", () => {
    renderUploader();

    const input = screen.getByLabelText("Add attachments");
    const report = pdfFile("report.pdf");
    const screenshot = pngFile("screenshot.png");

    fireEvent.change(input, { target: { files: [report] } });
    expect(screen.getByText("report.pdf")).toBeInTheDocument();
    expect(screen.queryByText("screenshot.png")).not.toBeInTheDocument();

    // Reopening the picker does not clear the pending selection.
    fireEvent.click(screen.getByRole("button", { name: "Add Files" }));
    expect(screen.getByText("report.pdf")).toBeInTheDocument();

    fireEvent.change(input, { target: { files: [screenshot] } });

    expect(screen.getByText("report.pdf")).toBeInTheDocument();
    expect(screen.getByText("screenshot.png")).toBeInTheDocument();
    expect(screen.getByText("2 files selected")).toBeInTheDocument();
    expect(screen.getByText(/3 of 5 attachment slots remaining/)).toBeInTheDocument();
  });

  it("accumulates three files through three separate picker interactions", async () => {
    const onUpload = vi.fn().mockResolvedValue(true);
    renderUploader({ onUpload });

    const input = screen.getByLabelText("Add attachments");
    const first = pdfFile("first.pdf");
    const second = pngFile("second.png");
    const third = pdfFile("third.pdf");

    fireEvent.change(input, { target: { files: [first] } });
    fireEvent.change(input, { target: { files: [second] } });
    fireEvent.change(input, { target: { files: [third] } });

    expect(screen.getByText("3 files selected")).toBeInTheDocument();
    expect(screen.getByText("first.pdf")).toBeInTheDocument();
    expect(screen.getByText("second.png")).toBeInTheDocument();
    expect(screen.getByText("third.pdf")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Upload" }));
    await waitFor(() => expect(onUpload).toHaveBeenCalledWith([first, second, third]));
  });

  it("adds multiple files selected in one picker interaction", () => {
    renderUploader();

    const input = screen.getByLabelText("Add attachments");
    const first = pdfFile("batch-a.pdf");
    const second = pngFile("batch-b.png");

    fireEvent.change(input, { target: { files: [first, second] } });

    expect(screen.getByText("batch-a.pdf")).toBeInTheDocument();
    expect(screen.getByText("batch-b.png")).toBeInTheDocument();
    expect(screen.getByText("2 files selected")).toBeInTheDocument();
  });

  it("preserves existing selections when the picker is cancelled", () => {
    renderUploader();

    const input = screen.getByLabelText("Add attachments");
    fireEvent.change(input, { target: { files: [pdfFile("kept.pdf")] } });
    expect(screen.getByText("kept.pdf")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Add Files" }));
    fireEvent(input, new Event("cancel", { bubbles: true }));

    expect(screen.getByText("kept.pdf")).toBeInTheDocument();
    expect(screen.getByText("1 file selected")).toBeInTheDocument();
  });

  it("removes one pending file while keeping the others", () => {
    renderUploader();

    const input = screen.getByLabelText("Add attachments");
    fireEvent.change(input, {
      target: { files: [pdfFile("one.pdf"), pngFile("two.png"), pdfFile("three.pdf")] },
    });

    const twoRow = screen.getByText("two.png").closest("li");
    expect(twoRow).not.toBeNull();
    fireEvent.click(within(twoRow!).getByRole("button", { name: "Remove" }));

    expect(screen.queryByText("two.png")).not.toBeInTheDocument();
    expect(screen.getByText("one.pdf")).toBeInTheDocument();
    expect(screen.getByText("three.pdf")).toBeInTheDocument();
    expect(screen.getByText("2 files selected")).toBeInTheDocument();
  });

  it("allows removing and reselecting the same file after resetting the input value", () => {
    renderUploader();

    const input = screen.getByLabelText("Add attachments") as HTMLInputElement;
    const report = pdfFile("report.pdf");

    fireEvent.change(input, { target: { files: [report] } });
    expect(input.value).toBe("");

    const row = screen.getByText("report.pdf").closest("li");
    fireEvent.click(within(row!).getByRole("button", { name: "Remove" }));
    expect(screen.queryByText("report.pdf")).not.toBeInTheDocument();

    fireEvent.change(input, { target: { files: [report] } });
    expect(screen.getByText("report.pdf")).toBeInTheDocument();
    expect(screen.getByText("1 file selected")).toBeInTheDocument();
  });

  it("keeps same-named files with different contents as distinct pending files", async () => {
    const onUpload = vi.fn().mockResolvedValue(true);
    renderUploader({ onUpload });

    const input = screen.getByLabelText("Add attachments");
    const first = pdfFile("report.pdf", "first content");
    const second = pdfFile("report.pdf", "second content is longer");

    fireEvent.change(input, { target: { files: [first] } });
    fireEvent.change(input, { target: { files: [second] } });

    expect(screen.getAllByText("report.pdf")).toHaveLength(2);
    expect(screen.getByText("2 files selected")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Upload" }));
    await waitFor(() => expect(onUpload).toHaveBeenCalledWith([first, second]));
    const uploaded = onUpload.mock.calls[0]?.[0] as File[];
    expect(uploaded).toHaveLength(2);
    expect(uploaded[0]).not.toBe(uploaded[1]);
    expect(uploaded[0]!.size).toBe(first.size);
    expect(uploaded[1]!.size).toBe(second.size);
    expect(uploaded[0]!.size).not.toBe(uploaded[1]!.size);
  });

  it("keeps over-capacity selections visible and blocks upload with a clear message", () => {
    renderUploader();

    const input = screen.getByLabelText("Add attachments");
    fireEvent.change(input, {
      target: {
        files: [
          pdfFile("1.pdf"),
          pdfFile("2.pdf"),
          pdfFile("3.pdf"),
          pdfFile("4.pdf"),
          pdfFile("5.pdf"),
        ],
      },
    });
    fireEvent.change(input, { target: { files: [pdfFile("6.pdf")] } });

    expect(screen.getAllByText(/\.pdf$/)).toHaveLength(6);
    expect(screen.getByRole("alert")).toHaveTextContent("Only 5 attachment slots remain.");
    expect(screen.getByRole("button", { name: "Upload" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Add Files" })).toBeDisabled();

    const overflowRow = screen.getByText("6.pdf").closest("li");
    fireEvent.click(within(overflowRow!).getByRole("button", { name: "Remove" }));

    expect(screen.getByText("5 files selected")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upload" })).not.toBeDisabled();
  });

  it("reports oversized and unsupported files without silently discarding them", () => {
    renderUploader();

    const input = screen.getByLabelText("Add attachments");
    const valid = pdfFile("valid.pdf");
    const oversized = new File([new Uint8Array(10 * 1024 * 1024 + 1)], "large.pdf", {
      type: "application/pdf",
    });
    const unsupported = new File(["binary"], "virus.exe", {
      type: "application/octet-stream",
    });

    fireEvent.change(input, { target: { files: [valid, oversized, unsupported] } });

    expect(screen.getByText("valid.pdf")).toBeInTheDocument();
    expect(screen.getByText("large.pdf")).toBeInTheDocument();
    expect(screen.getByText("virus.exe")).toBeInTheDocument();
    expect(screen.getByText("Each attachment must be 10 MiB or smaller.")).toBeInTheDocument();
    expect(screen.getByText("This file type is not supported.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Upload" })).toBeDisabled();
  });

  it("clears pending files after a successful upload", async () => {
    const onUpload = vi.fn().mockResolvedValue(true);
    renderUploader({ onUpload });

    const input = screen.getByLabelText("Add attachments");
    fireEvent.change(input, { target: { files: [pdfFile("uploaded.pdf")] } });
    fireEvent.click(screen.getByRole("button", { name: "Upload" }));

    await waitFor(() => expect(onUpload).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByText("uploaded.pdf")).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Upload" })).toBeDisabled();
  });

  it("keeps pending files after a failed upload so the user can retry", async () => {
    const onUpload = vi.fn().mockResolvedValue(false);
    renderUploader({ onUpload });

    const input = screen.getByLabelText("Add attachments");
    fireEvent.change(input, { target: { files: [pdfFile("retry.pdf")] } });
    expect(screen.getByText("Selected — waiting for upload")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Upload" }));

    await waitFor(() => expect(onUpload).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByText("Failed — upload unsuccessful")).toBeInTheDocument(),
    );
    expect(screen.getByText("retry.pdf")).toBeInTheDocument();
    expect(screen.getByText("retry.pdf")).toHaveAttribute("title", "retry.pdf");
    expect(screen.getByRole("button", { name: "Upload" })).not.toBeDisabled();
  });

  it("shows Uploading status while the request is in progress", async () => {
    let resolveUpload: (value: boolean) => void = () => {};
    const onUpload = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          resolveUpload = resolve;
        }),
    );
    renderUploader({ onUpload });

    const input = screen.getByLabelText("Add attachments");
    fireEvent.change(input, { target: { files: [pdfFile("slow.pdf")] } });
    fireEvent.click(screen.getByRole("button", { name: "Upload" }));

    expect(await screen.findByText("Uploading — request in progress")).toBeInTheDocument();
    resolveUpload(false);
    await waitFor(() =>
      expect(screen.getByText("Failed — upload unsuccessful")).toBeInTheDocument(),
    );
  });

  it("shows the parent upload error state", () => {
    renderUploader({ error: "File storage is unavailable." });

    expect(screen.getByRole("alert")).toHaveTextContent("File storage is unavailable.");
  });

  it("disables buttons and shows Uploading... when pending is true", () => {
    renderUploader({ pending: true });

    const button = screen.getByRole("button", { name: "Uploading..." });
    expect(button).toBeDisabled();
    expect(screen.getByRole("button", { name: "Add Files" })).toBeDisabled();
  });

  it("appends drag and drop files to the existing pending selection", () => {
    renderUploader();

    const input = screen.getByLabelText("Add attachments");
    fireEvent.change(input, { target: { files: [pdfFile("first.pdf")] } });

    const dropZone = screen.getByText("Add attachments").parentElement!;
    fireEvent.dragOver(dropZone);
    fireEvent.drop(dropZone, {
      dataTransfer: { files: [pngFile("dropped.png")] },
    });

    expect(screen.getByText("first.pdf")).toBeInTheDocument();
    expect(screen.getByText("dropped.png")).toBeInTheDocument();
    expect(screen.getByText("2 files selected")).toBeInTheDocument();
  });

  it("shows the persisted attachment limit note when all slots are already used", () => {
    renderUploader({ currentAttachmentCount: 5 });

    expect(
      screen.getByText("This Task already has the maximum of 5 attachments."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Add Files" })).not.toBeInTheDocument();
  });
});
