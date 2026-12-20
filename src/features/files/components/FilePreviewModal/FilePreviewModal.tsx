"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { formatDisplayDate } from "@/utils/date";
import { cleanFilename } from "../../utils/clean-filename";
import { formatFileSize, formatFileType } from "../../utils/format-file-size";
import { triggerBrowserDownload } from "../../utils/browser-download";
import { fileApi } from "../../api/file.api";

export interface FilePreviewTarget {
  id: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  createdAt?: string;
}

export interface FilePreviewModalProps {
  open: boolean;
  file: FilePreviewTarget | null;
  onClose: () => void;
  onDownload?: () => void;
}

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

const getFocusableElements = (root: HTMLElement | null): HTMLElement[] =>
  root ? Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)) : [];

const isImageFile = (mimeType: string, filename: string): boolean => {
  const lower = filename.toLowerCase();
  const mime = mimeType.toLowerCase();
  return (
    mime.startsWith("image/") ||
    lower.endsWith(".png") ||
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    lower.endsWith(".webp") ||
    lower.endsWith(".gif") ||
    lower.endsWith(".svg")
  );
};

const isPdfFile = (mimeType: string, filename: string): boolean => {
  const lower = filename.toLowerCase();
  return mimeType.toLowerCase() === "application/pdf" || lower.endsWith(".pdf");
};

const isVideoFile = (mimeType: string, filename: string): boolean => {
  const lower = filename.toLowerCase();
  const mime = mimeType.toLowerCase();
  return (
    mime.startsWith("video/") ||
    lower.endsWith(".mp4") ||
    lower.endsWith(".webm") ||
    lower.endsWith(".ogg")
  );
};

const isAudioFile = (mimeType: string, filename: string): boolean => {
  const lower = filename.toLowerCase();
  const mime = mimeType.toLowerCase();
  return (
    mime.startsWith("audio/") ||
    lower.endsWith(".mp3") ||
    lower.endsWith(".wav") ||
    lower.endsWith(".ogg") ||
    lower.endsWith(".aac")
  );
};

const isTextFile = (mimeType: string, filename: string): boolean => {
  const lower = filename.toLowerCase();
  const mime = mimeType.toLowerCase();
  return (
    mime.startsWith("text/") ||
    lower.endsWith(".txt") ||
    lower.endsWith(".json") ||
    lower.endsWith(".csv") ||
    lower.endsWith(".md") ||
    lower.endsWith(".log")
  );
};

const formatPreviewDate = (value?: string): string | null => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  try {
    return formatDisplayDate(value);
  } catch {
    return null;
  }
};

const FOCUS_RING =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

const SECONDARY_ACTION_CLASS = [
  "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-[9px] border border-line",
  "bg-subtle px-2.5 text-[12px] font-semibold text-ink-secondary",
  "transition-colors motion-reduce:transition-none hover:border-line-strong hover:bg-hover hover:text-ink",
  "disabled:cursor-not-allowed disabled:opacity-50",
  FOCUS_RING,
].join(" ");

const PRIMARY_ACTION_CLASS = [
  "inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-[9px] border border-brand",
  "bg-brand px-2.5 text-[12px] font-semibold text-ink-inverse",
  "transition-colors motion-reduce:transition-none hover:bg-brand-hover",
  "disabled:cursor-not-allowed disabled:opacity-50",
  FOCUS_RING,
].join(" ");

const ICON_BUTTON_CLASS = [
  "inline-flex size-9 shrink-0 items-center justify-center rounded-[9px] border border-line",
  "bg-subtle text-ink-secondary",
  "transition-colors motion-reduce:transition-none hover:border-line-strong hover:bg-hover hover:text-ink",
  "disabled:cursor-not-allowed disabled:opacity-50",
  FOCUS_RING,
].join(" ");

const GLYPH_TONE_CLASSES = {
  brand: "border-brand/25 bg-brand-soft text-brand",
  neutral: "border-line bg-subtle text-ink-secondary",
  positive: "border-positive/25 bg-positive/10 text-positive",
  caution: "border-caution/25 bg-caution/10 text-caution",
} as const;

type GlyphTone = keyof typeof GLYPH_TONE_CLASSES;
type PreviewGlyphKind =
  "pdf" | "word" | "sheet" | "slides" | "image" | "video" | "audio" | "text" | "other";

interface PreviewGlyphInfo {
  kind: PreviewGlyphKind;
  extension: string;
  tone: GlyphTone;
}

const getPreviewGlyphInfo = (
  file: Pick<FilePreviewTarget, "originalName" | "mimeType">,
): PreviewGlyphInfo => {
  const cleanName = cleanFilename(file.originalName);
  const dotIndex = cleanName.lastIndexOf(".");
  const extension = dotIndex > 0 ? cleanName.slice(dotIndex + 1).toUpperCase() : "";
  const mime = file.mimeType.toLowerCase();

  if (isPdfFile(mime, cleanName)) {
    return { kind: "pdf", extension: "PDF", tone: "brand" };
  }
  if (isImageFile(mime, cleanName)) {
    return { kind: "image", extension: (extension || "IMG").slice(0, 4), tone: "neutral" };
  }
  if (isVideoFile(mime, cleanName)) {
    return { kind: "video", extension: (extension || "VID").slice(0, 4), tone: "neutral" };
  }
  if (isAudioFile(mime, cleanName)) {
    return { kind: "audio", extension: (extension || "AUD").slice(0, 4), tone: "neutral" };
  }
  if (mime.includes("wordprocessingml") || extension === "DOC" || extension === "DOCX") {
    return { kind: "word", extension: (extension || "DOC").slice(0, 4), tone: "neutral" };
  }
  if (mime.includes("spreadsheetml") || extension === "XLS" || extension === "XLSX") {
    return { kind: "sheet", extension: (extension || "XLSX").slice(0, 4), tone: "positive" };
  }
  if (mime.includes("presentationml") || extension === "PPT" || extension === "PPTX") {
    return { kind: "slides", extension: (extension || "PPTX").slice(0, 4), tone: "caution" };
  }
  if (isTextFile(mime, cleanName)) {
    return { kind: "text", extension: (extension || "TXT").slice(0, 4), tone: "neutral" };
  }
  return { kind: "other", extension: (extension || "FILE").slice(0, 4), tone: "neutral" };
};

const GlyphBase = ({ children, size = 18 }: { children: ReactNode; size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const GlyphIcon = ({ kind }: { kind: PreviewGlyphKind }) => {
  if (kind === "image") {
    return (
      <GlyphBase>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="8.5" cy="9.5" r="1.5" />
        <path d="m21 15-5-5L5 20" />
      </GlyphBase>
    );
  }
  if (kind === "sheet") {
    return (
      <GlyphBase>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <line x1="3" y1="10" x2="21" y2="10" />
        <line x1="9" y1="10" x2="9" y2="20" />
      </GlyphBase>
    );
  }
  if (kind === "slides") {
    return (
      <GlyphBase>
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <line x1="12" y1="16" x2="12" y2="21" />
        <line x1="8" y1="21" x2="16" y2="21" />
      </GlyphBase>
    );
  }
  if (kind === "video") {
    return (
      <GlyphBase>
        <rect x="3" y="5" width="18" height="14" rx="2" />
        <polygon points="10 9 15.5 12 10 15 10 9" fill="currentColor" stroke="none" />
      </GlyphBase>
    );
  }
  if (kind === "audio") {
    return (
      <GlyphBase>
        <path d="M9 18V5l10-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="16" cy="16" r="3" />
      </GlyphBase>
    );
  }
  if (kind === "other") {
    return (
      <GlyphBase>
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
        <polyline points="14 2 14 8 20 8" />
        <path d="M9.5 13a2.5 2.5 0 1 1 4.1 1.9c-.9.7-1.6 1.2-1.6 2.1" />
        <line x1="12" y1="19.5" x2="12.01" y2="19.5" />
      </GlyphBase>
    );
  }
  return (
    <GlyphBase>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
      <polyline points="14 2 14 8 20 8" />
      <line x1="8" y1="13" x2="16" y2="13" />
      <line x1="8" y1="17" x2="14" y2="17" />
    </GlyphBase>
  );
};

const PreviewTypeGlyph = ({
  file,
  size = "md",
}: {
  file: Pick<FilePreviewTarget, "originalName" | "mimeType">;
  size?: "md" | "lg";
}) => {
  const info = getPreviewGlyphInfo(file);
  const sizeClass =
    size === "lg"
      ? "size-14 rounded-[14px] gap-0.5 [&_svg]:size-[24px]"
      : "size-10 rounded-[11px] gap-0.5 [&_svg]:size-[18px]";
  const labelClass = size === "lg" ? "text-[10px]" : "text-[8.5px]";

  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 flex-col items-center justify-center border ${sizeClass} ${GLYPH_TONE_CLASSES[info.tone]}`}
    >
      <GlyphIcon kind={info.kind} />
      <span className={`${labelClass} leading-none font-bold tracking-wide`}>{info.extension}</span>
    </span>
  );
};

const CloseIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M6 6L18 18M18 6L6 18" />
  </svg>
);

const ExternalLinkIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M15 3h6v6" />
    <path d="M10 14 21 3" />
    <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
  </svg>
);

const DownloadIcon = () => (
  <svg
    width="15"
    height="15"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 3v12" />
    <polyline points="7 10 12 15 17 10" />
    <path d="M5 21h14" />
  </svg>
);

const AlertIcon = () => (
  <svg
    width="20"
    height="20"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M10.3 3.6 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.6a2 2 0 0 0-3.4 0Z" />
    <line x1="12" y1="9" x2="12" y2="13.5" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);

interface ActivePreviewProps {
  file: FilePreviewTarget;
  onClose: () => void;
  onDownload?: () => void;
}

const ActivePreviewDialog = ({ file, onClose, onDownload }: ActivePreviewProps) => {
  const titleId = useId();
  const metaId = useId();
  const dialogRef = useRef<HTMLElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const isOpenRef = useRef(true);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [textContent, setTextContent] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    isOpenRef.current = true;
    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const preferred = dialog.querySelector<HTMLElement>("[data-autofocus]");
    const initial = preferred ?? getFocusableElements(dialog)[0] ?? dialog;
    initial.focus();

    return () => {
      isOpenRef.current = false;
      const previous = previouslyFocusedRef.current;
      previouslyFocusedRef.current = null;
      if (previous?.isConnected) previous.focus();
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (event.defaultPrevented || event.isComposing) return;
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        onClose();
        return;
      }

      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;
      if (!dialog) return;

      const focusables = getFocusableElements(dialog);
      if (focusables.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (!first || !last) return;

      const active = document.activeElement;
      const inside = active instanceof Node && dialog.contains(active);

      if (event.shiftKey) {
        if (!inside || active === first) {
          event.preventDefault();
          last.focus();
        }
        return;
      }

      if (!inside || active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown, true);
    return () => document.removeEventListener("keydown", handleKeyDown, true);
  }, [onClose]);

  useEffect(() => {
    const handleFocusIn = (event: FocusEvent) => {
      if (!isOpenRef.current) return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const target = event.target;
      if (target instanceof Node && dialog.contains(target)) return;

      const fallback =
        dialog.querySelector<HTMLElement>("[data-autofocus]") ??
        getFocusableElements(dialog)[0] ??
        dialog;
      fallback.focus();
    };

    document.addEventListener("focusin", handleFocusIn);
    return () => document.removeEventListener("focusin", handleFocusIn);
  }, []);

  useEffect(() => {
    let isSubscribed = true;
    let activeUrl: string | null = null;

    const loadBlob = async () => {
      try {
        const result = await fileApi.download(file.id);
        if (!isSubscribed) return;

        const url = URL.createObjectURL(result.blob);
        activeUrl = url;
        setBlob(result.blob);
        setBlobUrl(url);

        if (isTextFile(file.mimeType, file.originalName)) {
          const text = await result.blob.text();
          if (isSubscribed) {
            setTextContent(text);
          }
        }
      } catch (err: unknown) {
        if (!isSubscribed) return;
        if (activeUrl) {
          URL.revokeObjectURL(activeUrl);
          activeUrl = null;
        }
        setBlob(null);
        setBlobUrl(null);
        setTextContent(null);
        const message = err instanceof Error ? err.message : "Failed to load file preview.";
        setError(message);
      } finally {
        if (isSubscribed) {
          setLoading(false);
        }
      }
    };

    void loadBlob();

    return () => {
      isSubscribed = false;
      if (activeUrl) {
        URL.revokeObjectURL(activeUrl);
      }
    };
  }, [file.id, file.mimeType, file.originalName, attempt]);

  const displayName = cleanFilename(file.originalName) || file.originalName || "Untitled file";
  const typeDisplay = formatFileType(file.mimeType, displayName);
  const sizeDisplay = formatFileSize(file.sizeBytes);
  const uploadedDisplay = formatPreviewDate(file.createdAt);

  const handleOpenNewTab = () => {
    if (!blobUrl) return;
    window.open(blobUrl, "_blank", "noopener,noreferrer");
  };

  const handleDownloadClick = () => {
    setDownloadError(null);
    try {
      if (onDownload) {
        onDownload();
        return;
      }
      if (blob) {
        triggerBrowserDownload({
          blob,
          filename: displayName,
          fallbackFilename: displayName,
        });
      }
    } catch {
      setDownloadError("Unable to download this file. Try again.");
    }
  };

  const handleRetry = () => {
    dialogRef.current?.focus();
    setLoading(true);
    setError(null);
    setBlob(null);
    setBlobUrl(null);
    setTextContent(null);
    setDownloadError(null);
    setAttempt((value) => value + 1);
  };

  const downloadDisabled = !onDownload && !blob;

  const renderContent = () => {
    if (loading) {
      return (
        <div
          role="status"
          aria-live="polite"
          className="m-auto flex flex-col items-center gap-3 px-4 py-10 text-center"
        >
          <span
            aria-hidden="true"
            className="size-8 animate-spin rounded-full border-2 border-line border-t-brand motion-reduce:animate-none"
          />
          <p className="m-0 text-[12.5px] font-medium text-ink-secondary">Loading preview...</p>
        </div>
      );
    }

    if (error) {
      return (
        <div className="m-auto flex w-full max-w-[440px] flex-col items-center gap-3 rounded-[16px] border border-critical/25 bg-elevated p-5 text-center shadow-[var(--shadow-card)] sm:p-6">
          <span
            aria-hidden="true"
            className="flex size-11 items-center justify-center rounded-full border border-critical/25 bg-critical/10 text-critical"
          >
            <AlertIcon />
          </span>
          <p
            role="alert"
            className="m-0 max-w-[38ch] text-[12.5px] leading-relaxed font-medium text-pretty text-ink"
          >
            {error}
          </p>
          <button type="button" onClick={handleRetry} className={SECONDARY_ACTION_CLASS}>
            Retry
          </button>
        </div>
      );
    }

    if (!blobUrl) return null;

    if (blob?.size === 0) {
      return (
        <div className="m-auto flex w-full max-w-[440px] flex-col items-center gap-3 rounded-[16px] border border-line bg-elevated p-5 text-center shadow-[var(--shadow-card)] sm:p-6">
          <PreviewTypeGlyph file={file} size="lg" />
          <p className="m-0 text-[13px] font-semibold text-ink">This file is empty</p>
          <p className="m-0 max-w-[38ch] text-[12px] leading-relaxed text-pretty text-ink-secondary">
            There is no content to preview. You can still download the file to inspect its metadata.
          </p>
        </div>
      );
    }

    if (isImageFile(file.mimeType, file.originalName)) {
      return (
        <div className="m-auto flex min-h-0 w-full flex-1 items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={blobUrl}
            alt={displayName}
            className="max-h-full max-w-full rounded-[10px] object-contain shadow-[var(--shadow-card)]"
          />
        </div>
      );
    }

    if (isPdfFile(file.mimeType, file.originalName)) {
      return (
        <iframe
          src={blobUrl}
          title={displayName}
          className="min-h-[320px] w-full flex-1 rounded-[10px] border border-line bg-surface"
        />
      );
    }

    if (isVideoFile(file.mimeType, file.originalName)) {
      return (
        <div className="m-auto flex min-h-0 w-full flex-1 items-center justify-center">
          <video controls src={blobUrl} className="max-h-full max-w-full rounded-[10px] bg-canvas">
            Your browser does not support the video tag.
          </video>
        </div>
      );
    }

    if (isAudioFile(file.mimeType, file.originalName)) {
      return (
        <div className="m-auto w-full max-w-[480px] p-4">
          <audio controls src={blobUrl} className="w-full">
            Your browser does not support the audio element.
          </audio>
        </div>
      );
    }

    if (textContent !== null) {
      return (
        <pre
          tabIndex={0}
          aria-label={`Text preview of ${displayName}`}
          className="m-0 min-h-0 w-full flex-1 overflow-auto rounded-[10px] border border-line bg-elevated p-4 text-left font-mono text-[12px] leading-relaxed break-words whitespace-pre-wrap text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
        >
          <code>{textContent}</code>
        </pre>
      );
    }

    return (
      <div className="m-auto flex w-full max-w-[480px] flex-col items-center gap-3.5 rounded-[16px] border border-line bg-elevated p-5 text-center shadow-[var(--shadow-card)] sm:p-6">
        <PreviewTypeGlyph file={file} size="lg" />
        <div className="min-w-0">
          <p className="m-0 text-[15px] leading-snug font-bold wrap-anywhere text-ink">
            {displayName}
          </p>
          <p className="mt-1.5 text-[12px] leading-relaxed text-pretty text-ink-secondary">
            Inline browser preview is not supported for {typeDisplay} files. You can open or
            download the file to inspect it.
          </p>
        </div>
        <div className="mt-1 flex w-full flex-wrap items-center justify-center gap-2">
          <button
            type="button"
            onClick={handleDownloadClick}
            disabled={downloadDisabled}
            className={PRIMARY_ACTION_CLASS}
          >
            Download File
          </button>
          <button type="button" onClick={handleOpenNewTab} className={SECONDARY_ACTION_CLASS}>
            Open in New Tab
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm max-sm:p-0"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={metaId}
        aria-busy={loading || undefined}
        tabIndex={-1}
        className="relative flex h-[min(92dvh,860px)] max-h-[calc(100dvh-2rem)] w-[min(94vw,980px)] min-h-0 flex-col overflow-hidden rounded-[18px] border border-line bg-elevated shadow-[var(--shadow-card)] outline-none max-sm:h-[100dvh] max-sm:max-h-none max-sm:w-full max-sm:max-w-none max-sm:rounded-none max-sm:border-0"
      >
        <header className="flex shrink-0 items-center gap-3 border-b border-line bg-elevated px-3 py-3 sm:px-5 sm:py-4">
          <PreviewTypeGlyph file={file} />
          <div className="min-w-0 flex-1">
            <h2
              id={titleId}
              title={displayName}
              aria-label={`Preview ${displayName}`}
              className="line-clamp-2 text-[14px] leading-snug font-bold wrap-anywhere text-ink sm:text-[16.5px]"
            >
              {displayName}
            </h2>
            <div
              id={metaId}
              className="mt-1 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11px] leading-snug text-ink-secondary sm:text-[11.5px]"
            >
              <span className="font-semibold">{typeDisplay}</span>
              <span aria-hidden="true" className="text-ink-muted">
                •
              </span>
              <span className="tabular-nums">{sizeDisplay}</span>
              {uploadedDisplay ? (
                <>
                  <span aria-hidden="true" className="text-ink-muted">
                    •
                  </span>
                  <span>Uploaded {uploadedDisplay}</span>
                </>
              ) : null}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {blobUrl ? (
              <button
                type="button"
                onClick={handleOpenNewTab}
                aria-label="Open in New Tab"
                title="Open in New Tab"
                className={`${SECONDARY_ACTION_CLASS} w-9 px-0 sm:w-auto sm:px-3`}
              >
                <ExternalLinkIcon />
                <span className="hidden sm:inline">Open in New Tab</span>
              </button>
            ) : null}
            <button
              type="button"
              onClick={handleDownloadClick}
              disabled={downloadDisabled}
              aria-label={`Download ${displayName}`}
              title="Download"
              className={`${PRIMARY_ACTION_CLASS} w-9 px-0 sm:w-auto sm:px-3`}
            >
              <DownloadIcon />
              <span className="hidden sm:inline">Download</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              data-autofocus
              aria-label="Close preview"
              title="Close preview"
              className={ICON_BUTTON_CLASS}
            >
              <CloseIcon />
            </button>
          </div>
        </header>

        {downloadError ? (
          <p
            role="alert"
            className="m-0 shrink-0 border-b border-critical/25 bg-critical/10 px-3 py-2 text-[11.5px] font-semibold text-critical sm:px-5"
          >
            {downloadError}
          </p>
        ) : null}

        <div className="flex min-h-0 flex-1 flex-col overflow-auto bg-canvas p-2 sm:p-4">
          {renderContent()}
        </div>
      </section>
    </div>
  );
};

export const FilePreviewModal = ({ open, file, onClose, onDownload }: FilePreviewModalProps) => {
  if (!open || !file) return null;

  return (
    <ActivePreviewDialog
      key={`${file.id}:${file.mimeType}:${file.originalName}`}
      file={file}
      onClose={onClose}
      onDownload={onDownload}
    />
  );
};
