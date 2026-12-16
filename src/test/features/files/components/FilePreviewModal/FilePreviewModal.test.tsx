import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  FilePreviewModal,
  type FilePreviewTarget,
} from "@/features/files/components/FilePreviewModal/FilePreviewModal";

const mocks = vi.hoisted(() => ({
  download: vi.fn(),
  triggerBrowserDownload: vi.fn(),
}));

vi.mock("@/features/files/api/file.api", () => ({
  fileApi: {
    download: mocks.download,
  },
}));

vi.mock("@/features/files/utils/browser-download", () => ({
  triggerBrowserDownload: mocks.triggerBrowserDownload,
}));

const createObjectURL = vi.fn();
const revokeObjectURL = vi.fn();

const baseFile: FilePreviewTarget = {
  id: "file-1",
  originalName: "Report.pdf",
  mimeType: "application/pdf",
  sizeBytes: 2048,
  createdAt: "2026-12-10T10:00:00.000Z",
};

const downloadResult = (blob: Blob, filename = "Report.pdf") => ({
  blob,
  filename,
});

const textBlob = (text: string): Blob => {
  const blob = new Blob([text], { type: "text/plain" });
  Object.defineProperty(blob, "text", {
    configurable: true,
    value: () => Promise.resolve(text),
  });
  return blob;
};

let urlCounter = 0;

const FocusHarness = ({ onDownload }: { onDownload?: () => void }) => {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open report
      </button>
      <button type="button">Background action</button>
      <FilePreviewModal
        open={open}
        file={baseFile}
        onClose={() => setOpen(false)}
        onDownload={onDownload}
      />
    </div>
  );
};

const ReopenHarness = () => {
  const [selected, setSelected] = useState<FilePreviewTarget | null>(null);
  return (
    <div>
      <button type="button" onClick={() => setSelected(baseFile)}>
        Preview report
      </button>
      <button type="button" onClick={() => setSelected({ ...baseFile, id: "file-2" })}>
        Preview second
      </button>
      <FilePreviewModal
        open={selected !== null}
        file={selected}
        onClose={() => setSelected(null)}
      />
    </div>
  );
};

beforeEach(() => {
  vi.clearAllMocks();
  urlCounter = 0;
  createObjectURL.mockImplementation(() => {
    urlCounter += 1;
    return `blob:mock-${urlCounter}`;
  });
  Object.defineProperty(URL, "createObjectURL", {
    configurable: true,
    writable: true,
    value: createObjectURL,
  });
  Object.defineProperty(URL, "revokeObjectURL", {
    configurable: true,
    writable: true,
    value: revokeObjectURL,
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("FilePreviewModal", () => {
  it("renders nothing until open with a file", () => {
    const { rerender } = render(
      <FilePreviewModal open={false} file={baseFile} onClose={vi.fn()} />,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    rerender(<FilePreviewModal open file={null} onClose={vi.fn()} />);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("exposes an accessible dialog title, description and cleaned filename metadata", async () => {
    mocks.download.mockResolvedValue(
      downloadResult(new Blob(["pdf"], { type: "application/pdf" })),
    );
    const mojibakeFile: FilePreviewTarget = {
      ...baseFile,
      originalName: "Screenshot 2026-09-07 at 9.50.11â¯PM.pdf",
    };

    render(<FilePreviewModal open file={mojibakeFile} onClose={vi.fn()} />);

    const dialog = screen.getByRole("dialog", {
      name: "Preview Screenshot 2026-09-07 at 9.50.11 PM.pdf",
    });
    const heading = within(dialog).getByRole("heading", {
      level: 2,
      name: "Preview Screenshot 2026-09-07 at 9.50.11 PM.pdf",
    });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(dialog).toHaveAttribute("aria-labelledby", heading.id);
    expect(dialog).toHaveAttribute("aria-describedby");
    const describedBy = dialog.getAttribute("aria-describedby") ?? "";
    const metadata = document.getElementById(describedBy);
    expect(metadata).not.toBeNull();
    expect(metadata).toHaveTextContent("PDF");
    expect(metadata).toHaveTextContent("2.0 KB");
    expect(metadata).toHaveTextContent("Uploaded 10 Dec 2026");

    expect(within(dialog).getByRole("button", { name: "Close preview" })).toHaveAccessibleName(
      "Close preview",
    );
    expect(
      within(dialog).getByRole("button", {
        name: "Download Screenshot 2026-09-07 at 9.50.11 PM.pdf",
      }),
    ).toBeInTheDocument();

    await waitFor(() =>
      expect(
        document.querySelector("iframe[title='Screenshot 2026-09-07 at 9.50.11 PM.pdf']"),
      ).toBeInTheDocument(),
    );
  });

  it("shows an honest empty-content state for zero-byte files", async () => {
    mocks.download.mockResolvedValue(downloadResult(new Blob([]), "Empty.pdf"));
    render(
      <FilePreviewModal open file={{ ...baseFile, originalName: "Empty.pdf" }} onClose={vi.fn()} />,
    );

    const dialog = screen.getByRole("dialog", { name: "Preview Empty.pdf" });
    expect(await within(dialog).findByText("This file is empty")).toBeInTheDocument();
    expect(
      within(dialog).getByText(
        "There is no content to preview. You can still download the file to inspect its metadata.",
      ),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Download Empty.pdf" })).toBeEnabled();
    expect(within(dialog).queryByRole("img")).not.toBeInTheDocument();
    expect(dialog.querySelector("iframe")).toBeNull();
  });

  it("omits invalid upload dates without crashing", async () => {
    mocks.download.mockResolvedValue(
      downloadResult(new Blob(["pdf"], { type: "application/pdf" })),
    );
    render(
      <FilePreviewModal open file={{ ...baseFile, createdAt: "not-a-date" }} onClose={vi.fn()} />,
    );

    await waitFor(() => expect(screen.queryByRole("status")).not.toBeInTheDocument());
    const dialog = screen.getByRole("dialog");
    const metadata = document.getElementById(dialog.getAttribute("aria-describedby") ?? "");
    expect(metadata).toHaveTextContent("PDF");
    expect(metadata).not.toHaveTextContent("Uploaded");
  });

  it("moves focus into the dialog on open and restores it to the trigger on close", async () => {
    mocks.download.mockResolvedValue(
      downloadResult(new Blob(["pdf"], { type: "application/pdf" })),
    );
    render(<FocusHarness />);

    const trigger = screen.getByRole("button", { name: "Open report" });
    trigger.focus();
    fireEvent.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Preview Report.pdf" });
    const close = within(dialog).getByRole("button", { name: "Close preview" });
    expect(document.activeElement).toBe(close);
    expect(dialog).toContainElement(document.activeElement as HTMLElement);

    fireEvent.keyDown(close, { key: "Escape" });

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(document.activeElement).toBe(trigger);
  });

  it("traps Tab and Shift+Tab inside the dialog and blocks background focus", async () => {
    mocks.download.mockResolvedValue(
      downloadResult(new Blob(["pdf"], { type: "application/pdf" })),
    );
    render(<FocusHarness />);

    fireEvent.click(screen.getByRole("button", { name: "Open report" }));
    const dialog = screen.getByRole("dialog", { name: "Preview Report.pdf" });
    const close = within(dialog).getByRole("button", { name: "Close preview" });
    expect(document.activeElement).toBe(close);

    const openInNewTab = await within(dialog).findByRole("button", { name: "Open in New Tab" });
    const download = within(dialog).getByRole("button", { name: "Download Report.pdf" });

    close.focus();
    fireEvent.keyDown(close, { key: "Tab" });
    expect(document.activeElement).toBe(openInNewTab);

    openInNewTab.focus();
    fireEvent.keyDown(openInNewTab, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(close);

    download.focus();
    fireEvent.keyDown(download, { key: "Tab" });
    expect(document.activeElement).toBe(download);

    const background = screen.getByRole("button", { name: "Background action" });
    background.focus();
    expect(document.activeElement).toBe(close);
  });

  it("closes on Escape without triggering underlying document Escape handlers", async () => {
    mocks.download.mockResolvedValue(
      downloadResult(new Blob(["pdf"], { type: "application/pdf" })),
    );
    const onClose = vi.fn();
    const backgroundEscape = vi.fn();
    document.addEventListener("keydown", backgroundEscape);

    render(<FilePreviewModal open file={baseFile} onClose={onClose} />);
    const dialog = screen.getByRole("dialog", { name: "Preview Report.pdf" });
    const close = within(dialog).getByRole("button", { name: "Close preview" });
    expect(document.activeElement).toBe(close);

    fireEvent.keyDown(close, { key: "Escape" });

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(backgroundEscape).not.toHaveBeenCalled();
    document.removeEventListener("keydown", backgroundEscape);
  });

  it("closes on backdrop click but not on clicks inside the dialog", () => {
    mocks.download.mockResolvedValue(
      downloadResult(new Blob(["pdf"], { type: "application/pdf" })),
    );
    const onClose = vi.fn();
    render(<FilePreviewModal open file={baseFile} onClose={onClose} />);

    const dialog = screen.getByRole("dialog", { name: "Preview Report.pdf" });
    fireEvent.click(dialog);
    expect(onClose).not.toHaveBeenCalled();

    const backdrop = dialog.parentElement;
    expect(backdrop).not.toBeNull();
    if (backdrop) fireEvent.click(backdrop);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("shows loading status and exposes accurate error recovery without losing focus", async () => {
    mocks.download
      .mockRejectedValueOnce(new Error("Preview download failed."))
      .mockResolvedValueOnce(downloadResult(new Blob(["img"], { type: "image/png" }), "Scan.png"));

    render(
      <FilePreviewModal
        open
        file={{ ...baseFile, originalName: "Scan.png", mimeType: "image/png", sizeBytes: 512 }}
        onClose={vi.fn()}
      />,
    );

    const dialog = screen.getByRole("dialog", { name: "Preview Scan.png" });
    expect(dialog).toHaveAttribute("aria-busy", "true");
    expect(within(dialog).getByRole("status")).toHaveTextContent("Loading preview...");
    expect(within(dialog).getByRole("button", { name: "Download Scan.png" })).toBeDisabled();

    const alert = await within(dialog).findByRole("alert");
    expect(alert).toHaveTextContent("Preview download failed.");
    expect(dialog).not.toHaveAttribute("aria-busy");
    expect(within(dialog).getByRole("button", { name: "Download Scan.png" })).toBeDisabled();

    fireEvent.click(within(dialog).getByRole("button", { name: "Retry" }));
    expect(dialog).toHaveAttribute("aria-busy", "true");
    expect(document.activeElement).toBe(dialog);
    expect(within(dialog).getByRole("status")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Close preview" })).toBeInTheDocument();

    const image = await within(dialog).findByRole("img", { name: "Scan.png" });
    expect(image).toHaveAttribute("src", "blob:mock-1");
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).not.toHaveBeenCalled();
  });

  it("renders supported image, PDF, text, video and audio previews from object URLs", async () => {
    const cases: Array<{
      name: string;
      file: FilePreviewTarget;
      blob: Blob;
      assert: (container: HTMLElement) => void;
    }> = [
      {
        name: "image",
        file: { ...baseFile, originalName: "Photo.png", mimeType: "image/png" },
        blob: new Blob(["image"], { type: "image/png" }),
        assert: (container) => {
          const image = screen.getByRole("img", { name: "Photo.png" });
          expect(image).toHaveAttribute("src", "blob:mock-1");
          expect(container.querySelector("img")).toBe(image);
        },
      },
      {
        name: "pdf",
        file: baseFile,
        blob: new Blob(["pdf"], { type: "application/pdf" }),
        assert: (container) => {
          const frame = container.querySelector("iframe");
          expect(frame).not.toBeNull();
          expect(frame).toHaveAttribute("title", "Report.pdf");
          expect(frame).toHaveAttribute("src", "blob:mock-1");
        },
      },
      {
        name: "text",
        file: { ...baseFile, originalName: "Notes.txt", mimeType: "text/plain" },
        blob: textBlob("<script>alert('x')</script>"),
        assert: (container) => {
          expect(screen.getByText("<script>alert('x')</script>")).toBeInTheDocument();
          expect(container.querySelector("script")).toBeNull();
          expect(screen.getByLabelText("Text preview of Notes.txt")).toHaveAttribute(
            "tabindex",
            "0",
          );
        },
      },
      {
        name: "video",
        file: { ...baseFile, originalName: "Clip.mp4", mimeType: "video/mp4" },
        blob: new Blob(["video"], { type: "video/mp4" }),
        assert: (container) => {
          const video = container.querySelector("video");
          expect(video).not.toBeNull();
          expect(video).toHaveAttribute("controls");
          expect(video).toHaveAttribute("src", "blob:mock-1");
        },
      },
      {
        name: "audio",
        file: { ...baseFile, originalName: "Briefing.mp3", mimeType: "audio/mpeg" },
        blob: new Blob(["audio"], { type: "audio/mpeg" }),
        assert: (container) => {
          const audio = container.querySelector("audio");
          expect(audio).not.toBeNull();
          expect(audio).toHaveAttribute("controls");
          expect(audio).toHaveAttribute("src", "blob:mock-1");
        },
      },
    ];

    for (const testCase of cases) {
      urlCounter = 0;
      createObjectURL.mockClear();
      revokeObjectURL.mockClear();
      mocks.download.mockReset();
      mocks.download.mockResolvedValue(downloadResult(testCase.blob, testCase.file.originalName));

      const { container, unmount } = render(
        <FilePreviewModal open file={testCase.file} onClose={vi.fn()} />,
      );

      await waitFor(() => {
        expect(within(screen.getByRole("dialog")).queryByRole("status")).not.toBeInTheDocument();
      });
      await waitFor(() => {
        const dialog = screen.getByRole("dialog");
        const isLoaded =
          testCase.name === "text"
            ? within(dialog).queryByText("<script>alert('x')</script>") !== null
            : dialog.querySelector("img,iframe,video,audio,pre") !== null;
        expect(isLoaded).toBe(true);
      });

      testCase.assert(container);

      act(() => {
        unmount();
      });
      expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock-1");
    }
  });

  it("renders the unsupported-format fallback and preserves open/download actions", async () => {
    const onDownload = vi.fn();
    const docxFile: FilePreviewTarget = {
      ...baseFile,
      id: "file-docx",
      originalName: "Policy.docx",
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      sizeBytes: 4096,
    };
    const blob = new Blob(["doc"], { type: docxFile.mimeType });
    mocks.download.mockResolvedValue(downloadResult(blob, "Policy.docx"));
    const openSpy = vi.spyOn(window, "open").mockReturnValue(null);

    const { unmount } = render(
      <FilePreviewModal open file={docxFile} onClose={vi.fn()} onDownload={onDownload} />,
    );
    const dialog = screen.getByRole("dialog", { name: "Preview Policy.docx" });

    expect(
      await within(dialog).findByText(
        "Inline browser preview is not supported for Word document files. You can open or download the file to inspect it.",
      ),
    ).toBeInTheDocument();

    fireEvent.click(within(dialog).getByRole("button", { name: "Download File" }));
    expect(onDownload).toHaveBeenCalledTimes(1);
    fireEvent.click(within(dialog).getByRole("button", { name: "Download Policy.docx" }));
    expect(onDownload).toHaveBeenCalledTimes(2);

    const openButtons = within(dialog).getAllByRole("button", { name: "Open in New Tab" });
    expect(openButtons).toHaveLength(2);
    for (const button of openButtons) {
      fireEvent.click(button);
    }
    expect(openSpy).toHaveBeenCalledTimes(2);
    expect(openSpy).toHaveBeenCalledWith("blob:mock-1", "_blank", "noopener,noreferrer");

    act(() => {
      unmount();
    });
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock-1");
    expect(mocks.triggerBrowserDownload).not.toHaveBeenCalled();
  });

  it("downloads the loaded blob directly when no onDownload handler is provided", async () => {
    const docxFile: FilePreviewTarget = {
      ...baseFile,
      id: "file-docx",
      originalName: "Policy.docx",
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    };
    const blob = new Blob(["doc"], { type: docxFile.mimeType });
    mocks.download.mockResolvedValue(downloadResult(blob, "Policy.docx"));
    vi.spyOn(window, "open").mockReturnValue(null);

    render(<FilePreviewModal open file={docxFile} onClose={vi.fn()} />);
    const dialog = screen.getByRole("dialog", { name: "Preview Policy.docx" });
    await within(dialog).findByText(/Inline browser preview is not supported/);

    fireEvent.click(within(dialog).getByRole("button", { name: "Download File" }));
    expect(mocks.triggerBrowserDownload).toHaveBeenCalledWith({
      blob,
      filename: "Policy.docx",
      fallbackFilename: "Policy.docx",
    });

    const openButtons = within(dialog).getAllByRole("button", { name: "Open in New Tab" });
    expect(openButtons).toHaveLength(2);
    const fallbackOpen = openButtons[openButtons.length - 1];
    if (fallbackOpen) fireEvent.click(fallbackOpen);
    expect(window.open).toHaveBeenCalledWith("blob:mock-1", "_blank", "noopener,noreferrer");
  });

  it("reports a direct download failure accurately", async () => {
    const docxFile: FilePreviewTarget = {
      ...baseFile,
      id: "file-docx",
      originalName: "Policy.docx",
      mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    };
    mocks.download.mockResolvedValue(downloadResult(new Blob(["doc"]), "Policy.docx"));
    mocks.triggerBrowserDownload.mockImplementationOnce(() => {
      throw new Error("Browser download failed");
    });

    render(<FilePreviewModal open file={docxFile} onClose={vi.fn()} />);
    const dialog = screen.getByRole("dialog", { name: "Preview Policy.docx" });
    await within(dialog).findByText(/Inline browser preview is not supported/);

    fireEvent.click(within(dialog).getByRole("button", { name: "Download File" }));

    expect(within(dialog).getByRole("alert")).toHaveTextContent(
      "Unable to download this file. Try again.",
    );
  });

  it("revokes and cleans object URLs across repeated opens and unmounts", async () => {
    mocks.download.mockResolvedValue(downloadResult(new Blob(["pdf"]), "Report.pdf"));
    const { unmount } = render(<ReopenHarness />);

    fireEvent.click(screen.getByRole("button", { name: "Preview report" }));
    await waitFor(() =>
      expect(screen.getByRole("dialog", { name: "Preview Report.pdf" })).toBeInTheDocument(),
    );
    await waitFor(() => expect(createObjectURL).toHaveBeenCalledTimes(1));
    fireEvent.click(screen.getByRole("button", { name: "Close preview" }));
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock-1");

    fireEvent.click(screen.getByRole("button", { name: "Preview second" }));
    await waitFor(() =>
      expect(screen.getByRole("dialog", { name: "Preview Report.pdf" })).toBeInTheDocument(),
    );
    await waitFor(() => expect(createObjectURL).toHaveBeenCalledTimes(2));
    expect(revokeObjectURL).not.toHaveBeenCalledWith("blob:mock-2");

    act(() => {
      unmount();
    });
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:mock-2");
  });

  it("ignores stale responses when switching files rapidly", async () => {
    let resolveFirst: ((value: ReturnType<typeof downloadResult>) => void) | undefined;
    const firstPromise = new Promise<ReturnType<typeof downloadResult>>((resolve) => {
      resolveFirst = resolve;
    });
    const firstFile: FilePreviewTarget = {
      ...baseFile,
      id: "file-a",
      originalName: "First.txt",
      mimeType: "text/plain",
    };
    const secondFile: FilePreviewTarget = {
      ...baseFile,
      id: "file-b",
      originalName: "Second.txt",
      mimeType: "text/plain",
    };

    mocks.download.mockImplementation((fileId: string) => {
      if (fileId === "file-a") return firstPromise;
      return Promise.resolve(downloadResult(textBlob("second content"), "Second.txt"));
    });

    const { rerender } = render(<FilePreviewModal open file={firstFile} onClose={vi.fn()} />);
    expect(screen.getByRole("dialog", { name: "Preview First.txt" })).toBeInTheDocument();

    rerender(<FilePreviewModal open file={secondFile} onClose={vi.fn()} />);
    expect(await screen.findByText("second content")).toBeInTheDocument();
    expect(createObjectURL).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveFirst?.(downloadResult(textBlob("first content"), "First.txt"));
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(screen.queryByText("first content")).not.toBeInTheDocument();
    expect(screen.getByText("second content")).toBeInTheDocument();
    expect(createObjectURL).toHaveBeenCalledTimes(1);
  });

  it("cleans up when the modal unmounts while a request is still pending", async () => {
    let resolveDownload: ((value: ReturnType<typeof downloadResult>) => void) | undefined;
    const pending = new Promise<ReturnType<typeof downloadResult>>((resolve) => {
      resolveDownload = resolve;
    });
    mocks.download.mockReturnValue(pending);

    const { unmount } = render(<FilePreviewModal open file={baseFile} onClose={vi.fn()} />);
    expect(screen.getByRole("status")).toBeInTheDocument();

    act(() => {
      unmount();
    });

    await act(async () => {
      resolveDownload?.(downloadResult(new Blob(["late"]), "Report.pdf"));
      await Promise.resolve();
    });

    expect(createObjectURL).not.toHaveBeenCalled();
    expect(revokeObjectURL).not.toHaveBeenCalled();
  });
});
