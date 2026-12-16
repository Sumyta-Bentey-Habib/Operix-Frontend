"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { PaginationMeta } from "@/types/pagination";
import {
  cleanFilename,
  formatFileSize,
  formatFileType,
  MAX_ATTACHMENT_FILE_SIZE,
  MAX_ATTACHMENT_FILES_PER_BATCH,
} from "@/features/files";
import type { DocumentListItem } from "../../types/document.types";

export const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]";

export const CARD_CLASS = [
  "rounded-[14px] border border-line bg-elevated",
  "shadow-[0_1px_2px_rgba(0,0,0,0.04),0_4px_12px_rgba(0,0,0,0.03)]",
  "dark:shadow-[0_6px_20px_rgba(0,0,0,0.32)]",
].join(" ");

export const PRIMARY_BUTTON_CLASS = [
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] border border-brand",
  "bg-brand px-3.5 text-[12px] font-semibold text-ink-inverse",
  "transition-colors motion-reduce:transition-none hover:bg-brand-hover",
  "disabled:cursor-not-allowed disabled:opacity-60",
  FOCUS_RING,
].join(" ");

export const SECONDARY_BUTTON_CLASS = [
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] border border-line",
  "bg-elevated px-3 text-[12px] font-semibold text-ink",
  "transition-colors motion-reduce:transition-none hover:border-line-strong hover:bg-hover",
  "disabled:cursor-not-allowed disabled:opacity-60",
  FOCUS_RING,
].join(" ");

export const GHOST_BUTTON_CLASS = [
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] border border-transparent px-3",
  "text-[12px] font-semibold text-ink-secondary",
  "transition-colors motion-reduce:transition-none hover:bg-hover hover:text-ink",
  "disabled:cursor-not-allowed disabled:opacity-60",
  FOCUS_RING,
].join(" ");

export const COMPACT_SECONDARY_BUTTON_CLASS = [
  "inline-flex h-8 items-center justify-center gap-1.5 rounded-[9px] border border-line",
  "bg-elevated px-2.5 text-[11.5px] font-semibold text-ink-secondary",
  "transition-colors motion-reduce:transition-none hover:border-line-strong hover:bg-hover hover:text-ink",
  "disabled:cursor-not-allowed disabled:opacity-60",
  FOCUS_RING,
].join(" ");

export const ICON_BUTTON_CLASS = [
  "inline-flex size-7 shrink-0 items-center justify-center rounded-[7px] text-ink-secondary",
  "transition-colors motion-reduce:transition-none hover:bg-hover hover:text-ink",
  "disabled:cursor-not-allowed disabled:opacity-50",
  FOCUS_RING,
].join(" ");

export const FIELD_CONTROL_CLASS = [
  "h-9 w-full rounded-[10px] border border-line bg-field px-3 text-[12px] text-ink outline-none",
  "transition-colors motion-reduce:transition-none placeholder:text-ink-muted",
  "focus:border-brand focus:ring-2 focus:ring-[var(--primary-emerald-glow)]",
  "[color-scheme:light] dark:[color-scheme:dark]",
].join(" ");

export type StatusTone = "positive" | "caution" | "critical" | "neutral" | "brand";

const TONE_STYLES: Record<StatusTone, string> = {
  positive: "border-positive/25 bg-positive/10 text-positive",
  caution: "border-caution/25 bg-caution/10 text-caution",
  critical: "border-critical/25 bg-critical/10 text-critical",
  neutral: "border-line bg-subtle text-ink-secondary",
  brand: "border-brand/25 bg-brand-soft text-brand",
};

interface IconProps {
  size?: number;
  className?: string;
}

const IconBase = ({ size = 16, className, children }: IconProps & { children: ReactNode }) => (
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
    className={className}
  >
    {children}
  </svg>
);

export const DocumentStackIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="8" y1="13" x2="16" y2="13" />
    <line x1="8" y1="17" x2="14" y2="17" />
  </IconBase>
);

export const SearchIcon = (props: IconProps) => (
  <IconBase {...props}>
    <circle cx="11" cy="11" r="7.5" />
    <line x1="21" y1="21" x2="16.4" y2="16.4" />
  </IconBase>
);

export const ChevronDownIcon = (props: IconProps) => (
  <IconBase {...props}>
    <polyline points="6 9 12 15 18 9" />
  </IconBase>
);

export const ChevronLeftIcon = (props: IconProps) => (
  <IconBase {...props}>
    <polyline points="15 18 9 12 15 6" />
  </IconBase>
);

export const ChevronRightIcon = (props: IconProps) => (
  <IconBase {...props}>
    <polyline points="9 18 15 12 9 6" />
  </IconBase>
);

export const HistoryIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M3 3v5h5" />
    <path d="M3.05 13A9 9 0 1 0 6 5.3L3 8" />
    <polyline points="12 7 12 12 15.5 14" />
  </IconBase>
);

export const UserIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </IconBase>
);

export const TeamIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </IconBase>
);

export const RefreshIcon = (props: IconProps) => (
  <IconBase {...props}>
    <polyline points="23 4 23 10 17 10" />
    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
  </IconBase>
);

export const EyeIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z" />
    <circle cx="12" cy="12" r="3" />
  </IconBase>
);

export const DownloadIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M12 3v12" />
    <polyline points="7 10 12 15 17 10" />
    <path d="M5 21h14" />
  </IconBase>
);

export const SparklesIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="m12 3-1.9 5.1L5 10l5.1 1.9L12 17l1.9-5.1L19 10l-5.1-1.9Z" />
    <path d="M5 3v3M3.5 4.5h3M19 17v4M17 19h4" />
  </IconBase>
);

export const ShieldIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
    <polyline points="9 12 11 14 15 10" />
  </IconBase>
);

export const UploadIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M12 21V9" />
    <polyline points="7 14 12 9 17 14" />
    <path d="M5 3h14" />
  </IconBase>
);

export const ArrowRightIcon = (props: IconProps) => (
  <IconBase {...props}>
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12 5 19 12 12 19" />
  </IconBase>
);

export const FileTextIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="8" y1="13" x2="16" y2="13" />
    <line x1="8" y1="17" x2="14" y2="17" />
  </IconBase>
);

export const TableIcon = (props: IconProps) => (
  <IconBase {...props}>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <line x1="3" y1="10" x2="21" y2="10" />
    <line x1="9" y1="10" x2="9" y2="20" />
  </IconBase>
);

export const PresentationIcon = (props: IconProps) => (
  <IconBase {...props}>
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <line x1="12" y1="16" x2="12" y2="21" />
    <line x1="8" y1="21" x2="16" y2="21" />
  </IconBase>
);

export const ImageIcon = (props: IconProps) => (
  <IconBase {...props}>
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <circle cx="8.5" cy="9.5" r="1.5" />
    <path d="m21 15-5-5L5 20" />
  </IconBase>
);

export const FileQuestionIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
    <polyline points="14 2 14 8 20 8" />
    <path d="M9.5 13a2.5 2.5 0 1 1 4.1 1.9c-.9.7-1.6 1.2-1.6 2.1" />
    <line x1="12" y1="19.5" x2="12.01" y2="19.5" />
  </IconBase>
);

export const LinkIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M10 13a5 5 0 0 0 7.5.5l2-2a5 5 0 0 0-7-7l-1.1 1.1" />
    <path d="M14 11a5 5 0 0 0-7.5-.5l-2 2a5 5 0 0 0 7 7l1.1-1.1" />
  </IconBase>
);

export const FilterIcon = (props: IconProps) => (
  <IconBase {...props}>
    <line x1="4" y1="6" x2="20" y2="6" />
    <line x1="7" y1="12" x2="17" y2="12" />
    <line x1="10" y1="18" x2="14" y2="18" />
  </IconBase>
);

export interface DocumentTypeInfo {
  extension: string;
  label: string;
  tone: StatusTone;
  kind: "pdf" | "word" | "sheet" | "slides" | "image" | "other";
}

export const getDocumentTypeInfo = (name: string, mimeType: string): DocumentTypeInfo => {
  const cleanName = cleanFilename(name);
  const dotIndex = cleanName.lastIndexOf(".");
  const rawExtension = dotIndex > 0 ? cleanName.slice(dotIndex + 1).toLowerCase() : "";
  const label = formatFileType(mimeType, cleanName);
  const normalized = rawExtension || label.toLowerCase().split(" ")[0] || "file";
  const upper = normalized.slice(0, 4).toUpperCase();

  if (normalized === "pdf" || mimeType === "application/pdf") {
    return { extension: "PDF", label, tone: "brand", kind: "pdf" };
  }
  if (["doc", "docx"].includes(normalized) || label === "Word document") {
    return { extension: "DOCX", label, tone: "neutral", kind: "word" };
  }
  if (["xls", "xlsx"].includes(normalized) || label === "Excel workbook") {
    return { extension: "XLSX", label, tone: "positive", kind: "sheet" };
  }
  if (["ppt", "pptx"].includes(normalized) || label === "PowerPoint deck") {
    return { extension: "PPTX", label, tone: "caution", kind: "slides" };
  }
  if (["jpg", "jpeg", "png", "webp"].includes(normalized) || mimeType.startsWith("image/")) {
    return { extension: upper || "IMG", label, tone: "neutral", kind: "image" };
  }
  return { extension: upper || "FILE", label, tone: "neutral", kind: "other" };
};

const GLYPH_ICONS = {
  pdf: FileTextIcon,
  word: FileTextIcon,
  sheet: TableIcon,
  slides: PresentationIcon,
  image: ImageIcon,
  other: FileQuestionIcon,
} as const;

export const FileTypeGlyph = ({
  name,
  mimeType,
  size = "sm",
}: {
  name: string;
  mimeType: string;
  size?: "sm" | "md" | "lg";
}) => {
  const type = getDocumentTypeInfo(name, mimeType);
  const Icon = GLYPH_ICONS[type.kind];
  const sizeClass =
    size === "lg"
      ? "size-12 rounded-[12px] [&_svg]:size-[22px]"
      : size === "md"
        ? "size-10 rounded-[10px] [&_svg]:size-[18px]"
        : "size-8 rounded-[8px] [&_svg]:size-[15px]";
  const labelClass =
    size === "lg" ? "text-[9px]" : size === "md" ? "text-[8px]" : "text-[6.5px] tracking-[0.04em]";

  return (
    <span
      aria-hidden="true"
      className={[
        "flex shrink-0 flex-col items-center justify-center gap-[1px] border",
        sizeClass,
        TONE_STYLES[type.tone],
      ].join(" ")}
    >
      <Icon />
      <span className={`${labelClass} leading-none font-bold`}>{type.extension}</span>
    </span>
  );
};

export const FileTypeChip = ({
  document,
}: {
  document: Pick<DocumentListItem, "name" | "mimeType">;
}) => {
  const type = getDocumentTypeInfo(document.name, document.mimeType);
  const Icon = GLYPH_ICONS[type.kind];
  return (
    <span
      title={type.label}
      className={`inline-flex h-6 max-w-full items-center gap-1 rounded-[7px] border px-1.5 text-[10px] font-bold ${TONE_STYLES[type.tone]}`}
    >
      <Icon size={12} className="shrink-0" />
      <span className="truncate">{type.extension}</span>
    </span>
  );
};

export const DocumentSelectField = ({
  label,
  value,
  onChange,
  icon,
  children,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) => (
  <div className={`relative min-w-0 ${className}`}>
    {icon ? (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-2.5 flex -translate-y-1/2 items-center text-ink-muted"
      >
        {icon}
      </span>
    ) : null}
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={`${FIELD_CONTROL_CLASS} appearance-none truncate pr-8 ${icon ? "pl-8" : "pl-3"}`}
    >
      {children}
    </select>
    <ChevronDownIcon
      size={13}
      className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-muted"
    />
  </div>
);

export const StatusChip = ({
  tone = "neutral",
  icon,
  children,
}: {
  tone?: StatusTone;
  icon?: ReactNode;
  children: ReactNode;
}) => (
  <span
    className={`inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] leading-4 font-semibold whitespace-nowrap ${TONE_STYLES[tone]}`}
  >
    {icon}
    <span className="truncate">{children}</span>
  </span>
);

export const formatDocumentSource = (document: Pick<DocumentListItem, "source">): string => {
  if (document.source.type === "SUBMISSION_ATTACHMENT") {
    const version = document.source.submission?.version;
    return version === undefined || version === null ? "Submission" : `Submission · V${version}`;
  }
  return "Task";
};

export const getDisplayDocumentName = (name: string): string => {
  const cleaned = cleanFilename(name);
  return cleaned || name || "Untitled document";
};

export const getDocumentInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0]?.[0] ?? "";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return `${first}${last}`.toUpperCase() || "?";
};

export const DocumentPageHeader = ({
  description,
  actions,
}: {
  description: string;
  actions?: ReactNode;
}) => (
  <header className="flex min-w-0 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
    <div className="min-w-0">
      <div className="flex min-w-0 items-center gap-2">
        <h1 className="m-0 min-w-0 text-[27px] leading-none font-bold tracking-[-0.025em] text-ink">
          Documents
        </h1>
        <DocumentStackIcon size={20} className="shrink-0 text-brand" />
      </div>
      <p className="m-0 mt-1.5 max-w-[110ch] text-[12px] leading-snug text-pretty text-ink-secondary">
        {description}
      </p>
    </div>
    {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
  </header>
);

export const SummaryCard = ({
  label,
  value,
  hint,
  icon,
  emphasise = false,
  loading = false,
  valueClassName = "text-[22px]",
  dataKey,
}: {
  label: string;
  value: string;
  hint: string;
  icon: ReactNode;
  emphasise?: boolean;
  loading?: boolean;
  valueClassName?: string;
  dataKey: string;
}) => (
  <div
    data-document-summary={dataKey}
    aria-busy={loading || undefined}
    className={`${CARD_CLASS} relative flex h-[80px] min-w-0 items-center gap-3 overflow-hidden px-3.5 py-3 ${
      emphasise ? "border-brand/60 shadow-[0_0_24px_-10px_var(--primary-emerald-glow)]" : ""
    }`}
  >
    {emphasise ? (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-brand/20 via-brand/[0.06] to-transparent"
      />
    ) : null}
    <span
      aria-hidden="true"
      className={[
        "relative flex size-10 shrink-0 items-center justify-center rounded-full border",
        emphasise
          ? "border-brand/40 bg-gradient-to-br from-brand/30 to-brand/10 text-brand shadow-[0_0_16px_-4px_var(--primary-emerald-glow)]"
          : "border-brand/20 bg-brand/10 text-brand",
      ].join(" ")}
    >
      {icon}
    </span>
    <div className="relative min-w-0 flex-1">
      <p className="m-0 truncate text-[11px] leading-[14px] font-semibold tracking-[0.01em] text-ink">
        {label}
      </p>
      {loading ? (
        <span
          aria-hidden="true"
          className="mt-1 block h-[22px] w-20 animate-pulse rounded bg-subtle motion-reduce:animate-none"
        />
      ) : (
        <p
          data-document-summary-value={dataKey}
          className={`${valueClassName} m-0 mt-1 truncate leading-[22px] font-bold tracking-[-0.02em] text-ink tabular-nums`}
        >
          {value}
        </p>
      )}
      <p className="m-0 mt-0.5 truncate text-[10px] leading-[12px] text-ink-muted">{hint}</p>
    </div>
  </div>
);

export type PageItem = number | "ellipsis";

export const buildPageItems = (page: number, totalPages: number): PageItem[] => {
  const safeTotal = Math.max(0, totalPages);
  const safePage = Math.min(Math.max(1, page), Math.max(1, safeTotal));
  if (safeTotal <= 0) return [];
  if (safeTotal <= 7) return Array.from({ length: safeTotal }, (_, index) => index + 1);
  if (safePage <= 4) return [1, 2, 3, 4, 5, "ellipsis", safeTotal];
  if (safePage >= safeTotal - 3) {
    return [1, "ellipsis", safeTotal - 4, safeTotal - 3, safeTotal - 2, safeTotal - 1, safeTotal];
  }
  return [1, "ellipsis", safePage - 1, safePage, safePage + 1, "ellipsis", safeTotal];
};

export const DocumentPagination = ({
  meta,
  onPageChange,
  disabled = false,
}: {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}) => {
  const totalPages = Math.max(0, meta.totalPages);
  const safePage = Math.max(1, meta.page);
  const start = meta.total === 0 ? 0 : Math.min(meta.total, (safePage - 1) * meta.limit + 1);
  const end = Math.min(meta.total, safePage * meta.limit);
  const pages = buildPageItems(safePage, totalPages);

  const arrowClass = [
    "inline-flex size-7 items-center justify-center rounded-[7px] border border-line bg-elevated text-ink-secondary",
    "transition-colors motion-reduce:transition-none hover:border-line-strong hover:bg-hover hover:text-ink",
    "disabled:cursor-not-allowed disabled:opacity-40",
    FOCUS_RING,
  ].join(" ");

  return (
    <div
      data-document-pagination=""
      className="flex min-h-[40px] flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3.5 py-1.5"
    >
      <p className="m-0 text-[11px] text-ink-secondary">
        {meta.total === 0 ? (
          "No documents to show"
        ) : (
          <>
            Showing{" "}
            <span className="font-semibold text-ink tabular-nums">
              {start}–{end}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-ink tabular-nums">
              {meta.total.toLocaleString("en-US")}
            </span>{" "}
            {meta.total === 1 ? "document" : "documents"}
          </>
        )}
      </p>
      {totalPages > 0 && (
        <nav aria-label="Pagination" className="flex flex-wrap items-center gap-1">
          <button
            type="button"
            aria-label="Previous page"
            disabled={disabled || safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
            className={arrowClass}
          >
            <ChevronLeftIcon size={13} />
          </button>
          {pages.map((item, index) =>
            item === "ellipsis" ? (
              <span
                key={`ellipsis-${index}`}
                aria-hidden="true"
                className="px-0.5 text-[11px] text-ink-muted"
              >
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                aria-label={`Page ${item}`}
                aria-current={item === safePage ? "page" : undefined}
                disabled={disabled}
                onClick={() => onPageChange(item)}
                className={[
                  "inline-flex size-7 items-center justify-center rounded-[7px] border text-[11px] font-semibold tabular-nums",
                  "transition-colors motion-reduce:transition-none disabled:cursor-not-allowed disabled:opacity-60",
                  FOCUS_RING,
                  item === safePage
                    ? "border-brand bg-brand text-ink-inverse"
                    : "border-line bg-elevated text-ink-secondary hover:border-line-strong hover:bg-hover hover:text-ink",
                ].join(" ")}
              >
                {item}
              </button>
            ),
          )}
          <button
            type="button"
            aria-label="Next page"
            disabled={disabled || safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
            className={arrowClass}
          >
            <ChevronRightIcon size={13} />
          </button>
        </nav>
      )}
    </div>
  );
};

const PanelActionLink = ({ children }: { children: ReactNode }) => (
  <span
    className={`inline-flex h-6 shrink-0 items-center gap-1 rounded-[7px] border border-line bg-subtle px-2 text-[10px] font-semibold text-ink-secondary transition-colors motion-reduce:transition-none group-hover:border-line-strong group-hover:bg-hover group-hover:text-ink`}
  >
    {children}
  </span>
);

const MAX_FILE_MIB = Math.round(MAX_ATTACHMENT_FILE_SIZE / (1024 * 1024));

const FORMAT_GROUPS: Array<{
  label: string;
  formats: string;
  icon: ReactNode;
  tone: StatusTone;
}> = [
  {
    label: "Documents",
    formats: "PDF · DOCX",
    icon: <FileTextIcon size={12} />,
    tone: "brand",
  },
  {
    label: "Spreadsheets",
    formats: "XLSX",
    icon: <TableIcon size={12} />,
    tone: "positive",
  },
  {
    label: "Presentations",
    formats: "PPTX",
    icon: <PresentationIcon size={12} />,
    tone: "caution",
  },
  {
    label: "Images",
    formats: "JPG · PNG · WEBP",
    icon: <ImageIcon size={12} />,
    tone: "neutral",
  },
];

const INFO_PANEL_CLASS = `${CARD_CLASS} flex min-h-[186px] min-w-0 flex-col p-3`;

const InfoPanelHeader = ({
  icon,
  title,
  id,
  action,
}: {
  icon: ReactNode;
  title: string;
  id?: string;
  action?: ReactNode;
}) => (
  <header className="flex min-w-0 items-center justify-between gap-2">
    <div className="flex min-w-0 items-center gap-2">
      <span aria-hidden="true" className="flex shrink-0 items-center text-brand">
        {icon}
      </span>
      <h2 id={id} className="m-0 truncate text-[12px] leading-tight font-bold text-ink">
        {title}
      </h2>
    </div>
    {action}
  </header>
);

const InfoRow = ({ icon, label, value }: { icon?: ReactNode; label: string; value: string }) => (
  <div className="flex min-h-[26px] min-w-0 items-center gap-1.5">
    {icon}
    <span className="min-w-0 flex-1 truncate text-[10.5px] leading-tight font-medium text-ink-secondary">
      {label}
    </span>
    <span className="shrink-0 text-right text-[10px] leading-tight font-semibold text-ink tabular-nums">
      {value}
    </span>
  </div>
);

const PanelMiniIcon = ({ tone, children }: { tone: StatusTone; children: ReactNode }) => (
  <span
    className={`flex size-6 items-center justify-center rounded-[7px] border ${TONE_STYLES[tone]}`}
  >
    {children}
  </span>
);

const Dot = ({ tone }: { tone: StatusTone }) => {
  const dotColor: Record<StatusTone, string> = {
    positive: "bg-positive",
    caution: "bg-caution",
    critical: "bg-critical",
    neutral: "bg-ink-muted",
    brand: "bg-brand",
  };
  return (
    <span className="flex size-5 items-center justify-center">
      <span aria-hidden="true" className={`size-2 rounded-full ${dotColor[tone]}`} />
    </span>
  );
};

export const DocumentNotes = () => (
  <div className="grid min-w-0 shrink-0 gap-2.5 @min-[420px]/docs:grid-cols-2 @min-[760px]/docs:grid-cols-4">
    <section aria-labelledby="documents-workflow-panel" className={INFO_PANEL_CLASS}>
      <InfoPanelHeader
        id="documents-workflow-panel"
        icon={<LinkIcon size={15} />}
        title="Workflow sources"
        action={
          <Link
            href="/tasks"
            aria-label="Open Tasks"
            className="group inline-flex shrink-0 items-center gap-1 rounded-[8px] outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]"
          >
            <PanelActionLink>
              Tasks
              <ArrowRightIcon size={11} />
            </PanelActionLink>
          </Link>
        }
      />
      <div className="mt-2.5 grid flex-1 content-start gap-0.5">
        <InfoRow
          icon={
            <PanelMiniIcon tone="brand">
              <FileTextIcon size={12} />
            </PanelMiniIcon>
          }
          label="Task attachments"
          value="Tasks"
        />
        <InfoRow
          icon={
            <PanelMiniIcon tone="neutral">
              <UploadIcon size={12} />
            </PanelMiniIcon>
          }
          label="Submission files"
          value="Submissions"
        />
        <InfoRow
          icon={
            <PanelMiniIcon tone="neutral">
              <LinkIcon size={12} />
            </PanelMiniIcon>
          }
          label="Library listing"
          value="Automatic"
        />
      </div>
    </section>

    <section aria-labelledby="documents-formats-panel" className={INFO_PANEL_CLASS}>
      <InfoPanelHeader
        id="documents-formats-panel"
        icon={<UploadIcon size={15} />}
        title="Accepted formats"
        action={
          <span className="shrink-0 rounded-full border border-line bg-subtle px-2 py-0.5 text-[9.5px] font-semibold text-ink-secondary">
            7 types
          </span>
        }
      />
      <div className="mt-2.5 grid flex-1 content-start gap-0.5">
        {FORMAT_GROUPS.map((group) => (
          <InfoRow
            key={group.label}
            icon={<PanelMiniIcon tone={group.tone}>{group.icon}</PanelMiniIcon>}
            label={group.label}
            value={group.formats}
          />
        ))}
      </div>
    </section>

    <section aria-labelledby="documents-limits-panel" className={INFO_PANEL_CLASS}>
      <InfoPanelHeader
        id="documents-limits-panel"
        icon={<ShieldIcon size={15} />}
        title="Upload limits"
      />
      <div className="mt-2.5 grid flex-1 content-start gap-0.5">
        <InfoRow
          icon={<Dot tone="brand" />}
          label="File size limit"
          value={`${MAX_FILE_MIB} MiB`}
        />
        <InfoRow
          icon={<Dot tone="positive" />}
          label="Files per upload"
          value={`${MAX_ATTACHMENT_FILES_PER_BATCH}`}
        />
        <InfoRow icon={<Dot tone="caution" />} label="Accepted types" value="7 formats" />
        <InfoRow icon={<Dot tone="neutral" />} label="Upload from" value="Tasks & Submissions" />
      </div>
    </section>

    <section aria-labelledby="documents-ai-panel" className={INFO_PANEL_CLASS}>
      <InfoPanelHeader
        id="documents-ai-panel"
        icon={<SparklesIcon size={15} />}
        title="AI insights"
        action={
          <span className="shrink-0 rounded-full border border-caution/25 bg-caution/10 px-2 py-0.5 text-[9.5px] font-semibold text-caution">
            Advisory
          </span>
        }
      />
      <div className="mt-2.5 grid flex-1 content-start gap-0.5">
        <InfoRow icon={<Dot tone="brand" />} label="Mode" value="Advisory only" />
        <InfoRow icon={<Dot tone="positive" />} label="Text formats" value="4 supported" />
        <InfoRow icon={<Dot tone="caution" />} label="Confidence" value="Low · Medium · High" />
        <InfoRow icon={<Dot tone="neutral" />} label="Images" value="Not available" />
      </div>
    </section>
  </div>
);

export const DocumentEmptyState = ({
  title,
  message,
  filtered,
  onResetFilters,
}: {
  title: string;
  message: string;
  filtered: boolean;
  onResetFilters: () => void;
}) => (
  <div className="flex min-h-[278px] flex-1 flex-col items-center justify-center gap-2 px-4 py-5 text-center">
    <span
      aria-hidden="true"
      className="flex size-10 items-center justify-center rounded-full border border-line bg-subtle text-ink-muted"
    >
      <DocumentStackIcon size={18} />
    </span>
    <h2 className="m-0 text-[13px] font-semibold text-ink">{title}</h2>
    <p className="m-0 max-w-[48ch] text-[11.5px] leading-relaxed text-pretty text-ink-secondary">
      {message}
    </p>
    {filtered ? (
      <button type="button" onClick={onResetFilters} className={SECONDARY_BUTTON_CLASS}>
        Reset filters
      </button>
    ) : null}
  </div>
);

export const DocumentErrorState = ({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) => (
  <div
    role="alert"
    className="flex min-h-[278px] flex-1 flex-col items-center justify-center gap-2 px-4 py-5 text-center"
  >
    <span
      aria-hidden="true"
      className="flex size-10 items-center justify-center rounded-full border border-critical/25 bg-critical/10 text-critical"
    >
      <FileQuestionIcon size={18} />
    </span>
    <p className="m-0 max-w-[56ch] text-[12px] leading-snug font-medium text-ink">{message}</p>
    <button type="button" onClick={onRetry} className={SECONDARY_BUTTON_CLASS}>
      Try again
    </button>
  </div>
);

export const formatDocumentSize = (sizeBytes: number): string => formatFileSize(sizeBytes);

export const formatDocumentType = (name: string, mimeType: string): string =>
  formatFileType(mimeType, cleanFilename(name));
