import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { SubmissionFormDialog } from "@/features/submissions/components/SubmissionFormDialog/SubmissionFormDialog";

const pdfFile = (name: string, content = "pdf-content") =>
  new File([content], name, { type: "application/pdf" });

const pngFile = (name: string, content = "png-content") =>
  new File([content], name, { type: "image/png" });

const renderDialog = (overrides: Partial<ComponentProps<typeof SubmissionFormDialog>> = {}) => {
  const onSubmit = overrides.onSubmit ?? vi.fn().mockResolvedValue(true);
  const props = {
    open: true,
    mode: "submit" as const,
    pending: false,
    error: null,
    onSubmit,
    onClose: vi.fn(),
    ...overrides,
  };
  return { ...render(<SubmissionFormDialog {...props} />), onSubmit };
};

describe("SubmissionFormDialog", () => {
  it("appends files selected from separate picker interactions", () => {
    renderDialog();

    const input = screen.getByLabelText("Supporting Files");
    const report = pdfFile("report.pdf");
    const screenshot = pngFile("screenshot.png");

    fireEvent.change(input, { target: { files: [report] } });
    expect(screen.getByText("report.pdf")).toBeInTheDocument();

    // Reopening the picker keeps the previous pending selection.
    fireEvent.click(screen.getByRole("button", { name: "Add Files" }));
    expect(screen.getByText("report.pdf")).toBeInTheDocument();

    fireEvent.change(input, { target: { files: [screenshot] } });

    expect(screen.getByText("report.pdf")).toBeInTheDocument();
    expect(screen.getByText("screenshot.png")).toBeInTheDocument();
    expect(screen.getByText("2 files selected")).toBeInTheDocument();
    expect(screen.getByText(/3 of 5 file slots remaining/)).toBeInTheDocument();
  });

  it("adds multiple files selected in one picker interaction", () => {
    renderDialog();

    const input = screen.getByLabelText("Supporting Files");
    fireEvent.change(input, {
      target: { files: [pdfFile("one.pdf"), pngFile("two.png")] },
    });

    expect(screen.getByText("one.pdf")).toBeInTheDocument();
    expect(screen.getByText("two.png")).toBeInTheDocument();
    expect(screen.getByText("2 files selected")).toBeInTheDocument();
  });

  it("clicks the hidden file input from Add Files", () => {
    renderDialog();

    const input = screen.getByLabelText("Supporting Files") as HTMLInputElement;
    const clickSpy = vi.spyOn(input, "click");

    fireEvent.click(screen.getByRole("button", { name: "Add Files" }));

    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it("preserves selections when the picker is cancelled", () => {
    renderDialog();

    const input = screen.getByLabelText("Supporting Files");
    fireEvent.change(input, { target: { files: [pdfFile("kept.pdf")] } });

    fireEvent.click(screen.getByRole("button", { name: "Add Files" }));
    fireEvent(input, new Event("cancel", { bubbles: true }));

    expect(screen.getByText("kept.pdf")).toBeInTheDocument();
    expect(screen.getByText("1 file selected")).toBeInTheDocument();
  });

  it("removes one pending file without clearing the others", () => {
    renderDialog();

    const input = screen.getByLabelText("Supporting Files");
    fireEvent.change(input, {
      target: { files: [pdfFile("one.pdf"), pngFile("two.png"), pdfFile("three.pdf")] },
    });

    const twoRow = screen.getByText("two.png").closest("li");
    fireEvent.click(within(twoRow!).getByRole("button", { name: "Remove" }));

    expect(screen.queryByText("two.png")).not.toBeInTheDocument();
    expect(screen.getByText("one.pdf")).toBeInTheDocument();
    expect(screen.getByText("three.pdf")).toBeInTheDocument();
    expect(screen.getByText("2 files selected")).toBeInTheDocument();
  });

  it("allows removing and reselecting the same file after resetting the input value", () => {
    renderDialog();

    const input = screen.getByLabelText("Supporting Files") as HTMLInputElement;
    const report = pdfFile("report.pdf");

    fireEvent.change(input, { target: { files: [report] } });
    expect(input.value).toBe("");

    const row = screen.getByText("report.pdf").closest("li");
    fireEvent.click(within(row!).getByRole("button", { name: "Remove" }));
    expect(screen.queryByText("report.pdf")).not.toBeInTheDocument();

    fireEvent.change(input, { target: { files: [report] } });
    expect(screen.getByText("report.pdf")).toBeInTheDocument();
  });

  it("keeps same-named files with different contents as distinct files", async () => {
    const onSubmit = vi.fn().mockResolvedValue(true);
    renderDialog({ onSubmit });

    const input = screen.getByLabelText("Supporting Files");
    const first = pdfFile("report.pdf", "first content");
    const second = pdfFile("report.pdf", "second content is longer");

    fireEvent.change(input, { target: { files: [first] } });
    fireEvent.change(input, { target: { files: [second] } });

    expect(screen.getAllByText("report.pdf")).toHaveLength(2);

    fireEvent.change(screen.getByLabelText(/Submission Text/), {
      target: { value: "Done" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit Work" }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        submissionText: "Done",
        files: [first, second],
      }),
    );
    const submittedFiles = (onSubmit.mock.calls[0]?.[0] as { files: File[] }).files;
    expect(submittedFiles[0]).not.toBe(submittedFiles[1]);
    expect(submittedFiles[0]!.size).not.toBe(submittedFiles[1]!.size);
  });

  it("keeps over-capacity files visible and blocks submission with a clear message", () => {
    renderDialog();

    const input = screen.getByLabelText("Supporting Files");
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
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Each Submission version can include a maximum of 5 files.",
    );
    expect(screen.getByRole("button", { name: "Add Files" })).toBeDisabled();

    fireEvent.change(screen.getByLabelText(/Submission Text/), {
      target: { value: "Done" },
    });
    expect(screen.getByRole("button", { name: "Submit Work" })).toBeDisabled();

    const overflowRow = screen.getByText("6.pdf").closest("li");
    fireEvent.click(within(overflowRow!).getByRole("button", { name: "Remove" }));
    expect(screen.getByRole("button", { name: "Submit Work" })).not.toBeDisabled();
  });

  it("reports oversized and unsupported files without silently discarding them", () => {
    renderDialog();

    const input = screen.getByLabelText("Supporting Files");
    fireEvent.change(input, {
      target: {
        files: [
          pdfFile("valid.pdf"),
          new File([new Uint8Array(10 * 1024 * 1024 + 1)], "large.pdf", {
            type: "application/pdf",
          }),
          new File(["binary"], "virus.exe", { type: "application/octet-stream" }),
        ],
      },
    });

    expect(screen.getByText("valid.pdf")).toBeInTheDocument();
    expect(screen.getByText("large.pdf")).toBeInTheDocument();
    expect(screen.getByText("virus.exe")).toBeInTheDocument();
    expect(screen.getByText("Each attachment must be 10 MiB or smaller.")).toBeInTheDocument();
    expect(screen.getByText("This file type is not supported.")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Submission Text/), {
      target: { value: "Done" },
    });
    expect(screen.getByRole("button", { name: "Submit Work" })).toBeDisabled();
  });

  it("submits all accumulated files and clears pending selection on success", async () => {
    const onSubmit = vi.fn().mockResolvedValue(true);
    renderDialog({ onSubmit });

    const input = screen.getByLabelText("Supporting Files");
    const first = pdfFile("first.pdf");
    const second = pngFile("second.png");

    fireEvent.change(input, { target: { files: [first] } });
    fireEvent.change(input, { target: { files: [second] } });
    fireEvent.change(screen.getByLabelText(/Submission Text/), {
      target: { value: "  Completed work  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit Work" }));

    await waitFor(() =>
      expect(onSubmit).toHaveBeenCalledWith({
        submissionText: "Completed work",
        files: [first, second],
      }),
    );
    await waitFor(() => expect(screen.queryByText("first.pdf")).not.toBeInTheDocument());
    expect(screen.queryByText("second.png")).not.toBeInTheDocument();
  });

  it("preserves pending files when submission fails", async () => {
    const onSubmit = vi.fn().mockResolvedValue(false);
    renderDialog({ onSubmit });

    const input = screen.getByLabelText("Supporting Files");
    fireEvent.change(input, { target: { files: [pdfFile("retry.pdf")] } });
    expect(screen.getByText("Selected — waiting for upload")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Submission Text/), {
      target: { value: "Done" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit Work" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1));
    await waitFor(() =>
      expect(screen.getByText("Failed — upload unsuccessful")).toBeInTheDocument(),
    );
    expect(screen.getByText("retry.pdf")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Submit Work" })).not.toBeDisabled();
  });

  it("shows Uploading status while submission is pending", async () => {
    let resolveSubmit: (value: boolean) => void = () => {};
    const onSubmit = vi.fn(
      () =>
        new Promise<boolean>((resolve) => {
          resolveSubmit = resolve;
        }),
    );
    renderDialog({ onSubmit });

    fireEvent.change(screen.getByLabelText("Supporting Files"), {
      target: {
        files: [
          new File(["ppt"], "pending.pptx", {
            type: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
          }),
        ],
      },
    });
    fireEvent.change(screen.getByLabelText(/Submission Text/), {
      target: { value: "Done" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit Work" }));

    expect(await screen.findByText("Uploading — request in progress")).toBeInTheDocument();
    resolveSubmit(false);
    await waitFor(() =>
      expect(screen.getByText("Failed — upload unsuccessful")).toBeInTheDocument(),
    );
  });
});
