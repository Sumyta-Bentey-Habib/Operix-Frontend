"use client";

import type { ReactNode } from "react";
import type { PaginationMeta } from "@/types/pagination";
import { formatInventoryNumber } from "../../utils/inventory-display";

export const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]";

export const CARD_CLASS = [
  "rounded-[18px] border border-line bg-elevated",
  "shadow-[0_1px_2px_rgba(0,0,0,0.04),0_4px_12px_rgba(0,0,0,0.03)]",
  "dark:shadow-[0_8px_24px_rgba(0,0,0,0.35)]",
].join(" ");

export const PRIMARY_BUTTON_CLASS = [
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-[10px] border border-brand",
  "bg-brand px-3.5 text-[12.5px] font-semibold text-ink-inverse",
  "transition-colors motion-reduce:transition-none hover:bg-brand-hover",
  "disabled:cursor-not-allowed disabled:opacity-60",
  FOCUS_RING,
].join(" ");

export const SECONDARY_BUTTON_CLASS = [
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-[10px] border border-line",
  "bg-elevated px-3 text-[12.5px] font-semibold text-ink",
  "transition-colors motion-reduce:transition-none hover:border-line-strong hover:bg-hover",
  "disabled:cursor-not-allowed disabled:opacity-60",
  FOCUS_RING,
].join(" ");

export const COMPACT_SECONDARY_BUTTON_CLASS = [
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-[9px] border border-line",
  "bg-elevated px-2.5 text-[12px] font-semibold text-ink-secondary",
  "transition-colors motion-reduce:transition-none hover:border-line-strong hover:bg-hover hover:text-ink",
  "disabled:cursor-not-allowed disabled:opacity-60",
  FOCUS_RING,
].join(" ");

export const COMPACT_APPLY_BUTTON_CLASS = [
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-[9px] border border-brand/30",
  "bg-brand-soft px-3 text-[12px] font-semibold text-brand",
  "transition-colors motion-reduce:transition-none hover:bg-brand-muted",
  "disabled:cursor-not-allowed disabled:opacity-60",
  FOCUS_RING,
].join(" ");

export const ICON_BUTTON_CLASS = [
  "inline-flex size-9 shrink-0 items-center justify-center rounded-[9px] border border-line",
  "bg-elevated text-ink-secondary",
  "transition-colors motion-reduce:transition-none hover:border-line-strong hover:bg-hover hover:text-ink",
  "disabled:cursor-not-allowed disabled:opacity-50",
  FOCUS_RING,
].join(" ");

export const HEADER_ICON_BUTTON_CLASS = [
  "inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-[10px] border border-line",
  "bg-elevated text-ink-secondary",
  "transition-colors motion-reduce:transition-none hover:border-line-strong hover:bg-hover hover:text-ink",
  "disabled:cursor-not-allowed disabled:opacity-50",
  FOCUS_RING,
].join(" ");

export const FILTER_INPUT_CLASS = [
  "h-9 w-full rounded-[9px] border border-line bg-field px-2.5 text-[12px] text-ink outline-none",
  "transition-colors placeholder:text-ink-muted",
  "focus:border-brand focus:ring-2 focus:ring-[var(--primary-emerald-glow)]",
  "[color-scheme:light] dark:[color-scheme:dark]",
].join(" ");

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

export const BoxIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
    <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
    <line x1="12" y1="22.08" x2="12" y2="12" />
  </IconBase>
);

export const ArchiveIcon = (props: IconProps) => (
  <IconBase {...props}>
    <rect x="2" y="4" width="20" height="5" rx="1.5" />
    <path d="M4 9v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9" />
    <line x1="10" y1="13" x2="14" y2="13" />
  </IconBase>
);

export const AlertTriangleIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </IconBase>
);

export const XCircleIcon = (props: IconProps) => (
  <IconBase {...props}>
    <circle cx="12" cy="12" r="9" />
    <line x1="15" y1="9" x2="9" y2="15" />
    <line x1="9" y1="9" x2="15" y2="15" />
  </IconBase>
);

export const CheckCircleIcon = (props: IconProps) => (
  <IconBase {...props}>
    <circle cx="12" cy="12" r="9" />
    <polyline points="8.5 12.5 11 15 16 9.5" />
  </IconBase>
);

export const UsersIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
    <path d="M16 3.13a4 4 0 0 1 0 7.75" />
  </IconBase>
);

export const TeamIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M3 21h18" />
    <path d="M5 21V7l7-4 7 4v14" />
    <path d="M9 21v-5h6v5" />
    <path d="M9 10h.01M15 10h.01" />
  </IconBase>
);

export const SearchIcon = (props: IconProps) => (
  <IconBase {...props}>
    <circle cx="11" cy="11" r="7.5" />
    <line x1="21" y1="21" x2="16.4" y2="16.4" />
  </IconBase>
);

export const PlusIcon = (props: IconProps) => (
  <IconBase {...props}>
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </IconBase>
);

export const RefreshIcon = (props: IconProps) => (
  <IconBase {...props}>
    <polyline points="23 4 23 10 17 10" />
    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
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

export const ChevronDownIcon = (props: IconProps) => (
  <IconBase {...props}>
    <polyline points="6 9 12 15 18 9" />
  </IconBase>
);

export const ArrowRightIcon = (props: IconProps) => (
  <IconBase {...props}>
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12 5 19 12 12 19" />
  </IconBase>
);

export const TagIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M20.59 13.41 13.42 20.58a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82Z" />
    <line x1="7" y1="7" x2="7.01" y2="7" />
  </IconBase>
);

export const BellAlertIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M18 8a6 6 0 0 0-12 0c0 7-3 8-3 8h18s-3-1-3-8" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
    <line x1="12" y1="2" x2="12" y2="4" />
  </IconBase>
);

export const HistoryIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M3 3v5h5" />
    <path d="M3.05 13A9 9 0 1 0 6 5.3L3 8" />
    <polyline points="12 7 12 12 15.5 14" />
  </IconBase>
);

const LaptopIcon = (props: IconProps) => (
  <IconBase {...props}>
    <rect x="3" y="4" width="18" height="12" rx="2" />
    <path d="M2 20h20" />
  </IconBase>
);

const KeyboardIcon = (props: IconProps) => (
  <IconBase {...props}>
    <rect x="2" y="5" width="20" height="14" rx="2" />
    <path d="M6 9h.01M10 9h.01M14 9h.01M18 9h.01M8 13h.01M12 13h.01M16 13h.01M7 17h10" />
  </IconBase>
);

const MonitorIcon = (props: IconProps) => (
  <IconBase {...props}>
    <rect x="2" y="3" width="20" height="14" rx="2" />
    <line x1="8" y1="21" x2="16" y2="21" />
    <line x1="12" y1="17" x2="12" y2="21" />
  </IconBase>
);

const ChairIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M6 13V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8" />
    <path d="M5 13h14a2 2 0 0 1 2 2v3H3v-3a2 2 0 0 1 2-2Z" />
    <line x1="6" y1="18" x2="5" y2="22" />
    <line x1="18" y1="18" x2="19" y2="22" />
  </IconBase>
);

const PrinterIcon = (props: IconProps) => (
  <IconBase {...props}>
    <polyline points="6 9 6 2 18 2 18 9" />
    <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
    <rect x="6" y="14" width="12" height="8" />
  </IconBase>
);

const PaperIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z" />
    <polyline points="14 2 14 8 20 8" />
    <line x1="8" y1="13" x2="16" y2="13" />
    <line x1="8" y1="17" x2="13" y2="17" />
  </IconBase>
);

const NetworkIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M5 12.55a11 11 0 0 1 14.08 0" />
    <path d="M8.5 16.03a6 6 0 0 1 7 0" />
    <line x1="12" y1="20" x2="12.01" y2="20" />
    <path d="M1.42 9a16 16 0 0 1 21.16 0" />
  </IconBase>
);

const ShieldIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z" />
    <polyline points="9 12 11 14 15 10" />
  </IconBase>
);

type GlyphKind =
  "laptop" | "keyboard" | "monitor" | "chair" | "printer" | "paper" | "network" | "shield" | "box";

export const getItemGlyphKind = (name: string, categoryName?: string | null): GlyphKind => {
  const text = `${name} ${categoryName ?? ""}`.toLowerCase();
  if (/(chair|desk|cabinet|lamp|furniture)/.test(text)) return "chair";
  if (/(printer|toner|cartridge)/.test(text)) return "printer";
  if (/(paper|marker|stationer|supplies)/.test(text)) return "paper";
  if (/(cable|router|switch|network|access point|wi-fi)/.test(text)) return "network";
  if (/(helmet|vest|mask|safety|ppe)/.test(text)) return "shield";
  if (/(keyboard|mouse|presenter|dock|adapter|charger)/.test(text)) return "keyboard";
  if (/(monitor|display|screen)/.test(text)) return "monitor";
  if (/(laptop|computer)/.test(text) || /it equipment/.test(text)) return "laptop";
  return "box";
};

const GLYPH_COMPONENTS: Record<GlyphKind, (props: IconProps) => ReactNode> = {
  laptop: LaptopIcon,
  keyboard: KeyboardIcon,
  monitor: MonitorIcon,
  chair: ChairIcon,
  printer: PrinterIcon,
  paper: PaperIcon,
  network: NetworkIcon,
  shield: ShieldIcon,
  box: BoxIcon,
};

/**
 * Presentation-only category/name glyph. No image assets exist in Inventory
 * V1, so the reference's product tiles become a neutral icon plate.
 */
export const InventoryItemGlyph = ({
  name,
  categoryName,
  size = 17,
  className,
}: {
  name: string;
  categoryName?: string | null;
  size?: number;
  className?: string;
}) => {
  const Glyph = GLYPH_COMPONENTS[getItemGlyphKind(name, categoryName)];
  return <Glyph size={size} className={className} />;
};

export type StatusTone = "positive" | "caution" | "critical" | "neutral" | "brand";

const TONE_STYLES: Record<StatusTone, string> = {
  positive: "border-positive/25 bg-positive/10 text-positive",
  caution: "border-caution/25 bg-caution/10 text-caution",
  critical: "border-critical/25 bg-critical/10 text-critical",
  neutral: "border-line bg-subtle text-ink-secondary",
  brand: "border-brand/25 bg-brand-soft text-brand",
};

export const KPI_TILE_STYLES: Record<StatusTone, string> = {
  positive: "border-positive/20 bg-positive/10 text-positive",
  caution: "border-caution/20 bg-caution/10 text-caution",
  critical: "border-critical/20 bg-critical/10 text-critical",
  neutral: "border-line bg-subtle text-ink-secondary",
  brand: "border-brand/20 bg-brand-soft text-brand",
};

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
    className={`inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] leading-4 font-semibold whitespace-nowrap ${TONE_STYLES[tone]}`}
  >
    {icon}
    <span className="truncate">{children}</span>
  </span>
);

export const SelectControl = ({
  value,
  onChange,
  ariaLabel,
  icon,
  children,
  className = "",
}: {
  value: string;
  onChange: (value: string) => void;
  ariaLabel: string;
  icon?: ReactNode;
  children: ReactNode;
  className?: string;
}) => (
  <div className={`relative min-w-0 ${className}`}>
    {icon && (
      <span
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-2.5 flex -translate-y-1/2 items-center text-ink-muted"
      >
        {icon}
      </span>
    )}
    <select
      aria-label={ariaLabel}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={[
        "h-9 w-full appearance-none rounded-[9px] border border-line bg-field pr-6 text-[12px] font-medium text-ink outline-none",
        "transition-colors motion-reduce:transition-none",
        "focus:border-brand focus:ring-2 focus:ring-[var(--primary-emerald-glow)]",
        "[color-scheme:light] dark:[color-scheme:dark]",
        icon ? "pl-7" : "pl-2.5",
      ].join(" ")}
    >
      {children}
    </select>
    <ChevronDownIcon
      size={13}
      className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2 text-ink-muted"
    />
  </div>
);

export type PageItem = number | "ellipsis";

/**
 * Compact numbered pagination window: first, last and the current neighbours.
 */
export const buildPageItems = (page: number, totalPages: number): PageItem[] => {
  const safeTotal = Math.max(0, totalPages);
  const safePage = Math.min(Math.max(1, page), Math.max(1, safeTotal));
  if (safeTotal <= 0) return [];
  if (safeTotal <= 7) {
    return Array.from({ length: safeTotal }, (_, index) => index + 1);
  }
  if (safePage <= 4) {
    return [1, 2, 3, 4, 5, "ellipsis", safeTotal];
  }
  if (safePage >= safeTotal - 3) {
    return [1, "ellipsis", safeTotal - 4, safeTotal - 3, safeTotal - 2, safeTotal - 1, safeTotal];
  }
  return [1, "ellipsis", safePage - 1, safePage, safePage + 1, "ellipsis", safeTotal];
};

export const InventoryPagination = ({
  meta,
  onPageChange,
  disabled = false,
  itemLabel,
  pageSizeControl,
}: {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
  disabled?: boolean;
  itemLabel: string;
  pageSizeControl?: ReactNode;
}) => {
  const totalPages = Math.max(0, meta.totalPages);
  const safePage = Math.max(1, meta.page);
  const start = meta.total === 0 ? 0 : Math.min(meta.total, (safePage - 1) * meta.limit + 1);
  const end = Math.min(meta.total, safePage * meta.limit);
  const pages = buildPageItems(safePage, totalPages);

  const arrowClass = [
    "inline-flex size-8 items-center justify-center rounded-lg border border-line bg-elevated text-ink-secondary",
    "transition-colors motion-reduce:transition-none hover:border-line-strong hover:bg-hover hover:text-ink",
    "disabled:cursor-not-allowed disabled:opacity-40",
    FOCUS_RING,
  ].join(" ");

  return (
    <div
      data-inventory-pagination=""
      className="flex flex-col gap-2.5 border-t border-line px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="text-[11.5px] text-ink-secondary">
        {meta.total === 0 ? (
          `No ${itemLabel} to show`
        ) : (
          <>
            Showing{" "}
            <span className="font-semibold text-ink tabular-nums">
              {start}–{end}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-ink tabular-nums">
              {formatInventoryNumber(meta.total)}
            </span>{" "}
            {itemLabel}
          </>
        )}
      </p>
      <div className="flex flex-wrap items-center gap-3">
        {pageSizeControl}
        {totalPages > 0 && (
          <nav aria-label="Pagination" className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Previous page"
              disabled={disabled || safePage <= 1}
              onClick={() => onPageChange(safePage - 1)}
              className={arrowClass}
            >
              <ChevronLeftIcon size={14} />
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
                    "inline-flex size-8 items-center justify-center rounded-lg border text-[11.5px] font-semibold tabular-nums",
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
              <ChevronRightIcon size={14} />
            </button>
          </nav>
        )}
      </div>
    </div>
  );
};
