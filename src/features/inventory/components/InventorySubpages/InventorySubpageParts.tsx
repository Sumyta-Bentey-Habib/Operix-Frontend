"use client";

import Link from "next/link";
import { useEffect, useId, useRef, type ReactNode } from "react";
import {
  AlertTriangleIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  COMPACT_SECONDARY_BUTTON_CLASS,
  FOCUS_RING,
  HistoryIcon,
  RefreshIcon,
  TagIcon,
  UsersIcon,
} from "../InventoryLanding/InventoryLandingParts";

export const SUBPAGE_ROOT_CLASS = "flex min-h-[calc(100dvh-90px)] w-full min-w-0 flex-col gap-3.5";

export const FORM_LABEL_CLASS = "text-[12px] font-semibold text-ink";

export const FORM_HELP_CLASS = "text-[11.5px] leading-snug text-ink-muted";

export const FORM_CONTROL_CLASS = [
  "h-10 w-full rounded-[9px] border border-line bg-field px-3 text-[12.5px] text-ink outline-none",
  "transition-colors placeholder:text-ink-muted",
  "focus:border-brand focus:ring-2 focus:ring-[var(--primary-emerald-glow)]",
  "disabled:cursor-not-allowed disabled:bg-subtle disabled:opacity-70",
  "[color-scheme:light] dark:[color-scheme:dark]",
].join(" ");

export const FORM_TEXTAREA_CLASS = [
  "min-h-[88px] w-full resize-y rounded-[9px] border border-line bg-field px-3 py-2.5",
  "text-[12.5px] leading-relaxed text-ink outline-none transition-colors placeholder:text-ink-muted",
  "focus:border-brand focus:ring-2 focus:ring-[var(--primary-emerald-glow)]",
  "disabled:cursor-not-allowed disabled:bg-subtle disabled:opacity-70",
].join(" ");

export const DIALOG_ERROR_CLASS =
  "rounded-[9px] border border-critical/35 bg-critical/10 px-3 py-2 text-[12px] leading-snug text-critical";

export const TABLE_HEAD_CLASS =
  "px-3 py-2.5 text-[11px] leading-tight font-semibold text-ink-secondary";

export const TABLE_CELL_CLASS = "px-3 py-2.5 align-middle";

interface IconProps {
  size?: number;
  className?: string;
}

const SubpageIconBase = ({
  size = 16,
  className,
  children,
}: IconProps & { children: ReactNode }) => (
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

export const HomeIcon = (props: IconProps) => (
  <SubpageIconBase {...props}>
    <path d="M3 10.5 12 3l9 7.5" />
    <path d="M5.5 9.5V20h13V9.5" />
  </SubpageIconBase>
);

export const ArrowLeftIcon = (props: IconProps) => (
  <SubpageIconBase {...props}>
    <line x1="19" y1="12" x2="5" y2="12" />
    <polyline points="12 19 5 12 12 5" />
  </SubpageIconBase>
);

export const PencilIcon = (props: IconProps) => (
  <SubpageIconBase {...props}>
    <path d="M12 20h9" />
    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z" />
  </SubpageIconBase>
);

export const XIcon = (props: IconProps) => (
  <SubpageIconBase {...props}>
    <path d="M6 6l12 12M18 6 6 18" />
  </SubpageIconBase>
);

export const SlidersIcon = (props: IconProps) => (
  <SubpageIconBase {...props}>
    <line x1="21" y1="4" x2="14" y2="4" />
    <line x1="10" y1="4" x2="3" y2="4" />
    <line x1="21" y1="12" x2="12" y2="12" />
    <line x1="8" y1="12" x2="3" y2="12" />
    <line x1="21" y1="20" x2="16" y2="20" />
    <line x1="12" y1="20" x2="3" y2="20" />
    <line x1="14" y1="2" x2="14" y2="6" />
    <line x1="8" y1="10" x2="8" y2="14" />
    <line x1="16" y1="18" x2="16" y2="22" />
  </SubpageIconBase>
);

export const ArrowDownToLineIcon = (props: IconProps) => (
  <SubpageIconBase {...props}>
    <path d="M12 3v12" />
    <polyline points="7 10 12 15 17 10" />
    <path d="M5 21h14" />
  </SubpageIconBase>
);

export const ArrowUpFromLineIcon = (props: IconProps) => (
  <SubpageIconBase {...props}>
    <path d="M12 15V3" />
    <polyline points="7 8 12 3 17 8" />
    <path d="M5 21h14" />
  </SubpageIconBase>
);

export const UserPlusIcon = (props: IconProps) => (
  <SubpageIconBase {...props}>
    <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
    <circle cx="9" cy="7" r="4" />
    <line x1="19" y1="8" x2="19" y2="14" />
    <line x1="22" y1="11" x2="16" y2="11" />
  </SubpageIconBase>
);

export const ReturnIcon = (props: IconProps) => (
  <SubpageIconBase {...props}>
    <polyline points="9 14 4 9 9 4" />
    <path d="M20 20v-7a4 4 0 0 0-4-4H4" />
  </SubpageIconBase>
);

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

const BREADCRUMB_LINK =
  "inline-flex min-w-0 items-center gap-1 rounded-md px-1 py-0.5 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";

export const InventoryBreadcrumb = ({ items }: { items: BreadcrumbItem[] }) => (
  <nav
    aria-label="Breadcrumb"
    className="flex min-w-0 flex-wrap items-center gap-1 text-[12px] font-medium text-ink-muted"
  >
    <Link href="/dashboard" aria-label="Dashboard" className={BREADCRUMB_LINK}>
      <HomeIcon size={13} />
    </Link>
    {items.map((item, index) => {
      const isLast = index === items.length - 1;
      return (
        <span key={`${item.label}-${index}`} className="flex min-w-0 items-center gap-1">
          <ChevronRightIcon size={12} className="shrink-0 opacity-50" />
          {item.href && !isLast ? (
            <Link href={item.href} className={BREADCRUMB_LINK}>
              {item.label}
            </Link>
          ) : (
            <span
              aria-current={isLast ? "page" : undefined}
              className="max-w-[38ch] truncate px-1 font-semibold text-ink"
              title={item.label}
            >
              {item.label}
            </span>
          )}
        </span>
      );
    })}
  </nav>
);

export const InventoryPageHeader = ({
  icon,
  title,
  description,
  meta,
  actions,
}: {
  icon: ReactNode;
  title: string;
  description?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
}) => (
  <header className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
    <div className="flex min-w-0 items-start gap-3">
      <span
        aria-hidden="true"
        className="grid size-10 shrink-0 place-items-center rounded-[12px] border border-brand/30 bg-brand-soft text-brand"
      >
        {icon}
      </span>
      <div className="min-w-0">
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          <h1 className="min-w-0 text-[26px] leading-tight font-bold tracking-[-0.02em] text-balance text-ink wrap-anywhere">
            {title}
          </h1>
          {meta}
        </div>
        {description ? (
          <p className="mt-1 max-w-[75ch] text-[12.5px] leading-snug text-pretty text-ink-secondary">
            {description}
          </p>
        ) : null}
      </div>
    </div>
    {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
  </header>
);

export const SectionHeading = ({
  icon,
  title,
  description,
  titleId,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  titleId: string;
}) => (
  <div className="flex items-start gap-2.5">
    <span
      aria-hidden="true"
      className="flex size-8 shrink-0 items-center justify-center rounded-[9px] border border-line bg-subtle text-ink-secondary"
    >
      {icon}
    </span>
    <div className="min-w-0">
      <h2 id={titleId} className="text-[13px] font-semibold text-ink">
        {title}
      </h2>
      <p className="mt-0.5 text-[11px] leading-snug text-ink-secondary">{description}</p>
    </div>
  </div>
);

const SECTION_LINKS: Array<{
  id: "categories" | "assignments" | "transactions";
  label: string;
  href: string;
  icon: ReactNode;
}> = [
  {
    id: "categories",
    label: "Categories",
    href: "/inventory/categories",
    icon: <TagIcon size={13} />,
  },
  {
    id: "assignments",
    label: "Assignments",
    href: "/inventory/assignments",
    icon: <UsersIcon size={13} />,
  },
  {
    id: "transactions",
    label: "Transactions",
    href: "/inventory/transactions",
    icon: <HistoryIcon size={13} />,
  },
];

export const InventorySectionNav = ({
  active,
}: {
  active: "categories" | "assignments" | "transactions";
}) => (
  <nav
    aria-label="Inventory sections"
    className="flex w-fit max-w-full flex-wrap items-center gap-1 rounded-[12px] border border-line bg-subtle p-1"
  >
    {SECTION_LINKS.map((link) => {
      const isActive = link.id === active;
      return (
        <Link
          key={link.id}
          href={link.href}
          aria-current={isActive ? "page" : undefined}
          className={[
            "inline-flex min-h-8 items-center gap-1.5 rounded-[9px] border px-2.5 text-[12px] font-semibold transition-colors",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
            isActive
              ? "border-brand/30 bg-brand-soft text-brand"
              : "border-transparent text-ink-secondary hover:bg-hover hover:text-ink",
          ].join(" ")}
        >
          {link.icon}
          {link.label}
        </Link>
      );
    })}
  </nav>
);

export const DetailField = ({
  label,
  children,
  className = "",
}: {
  label: string;
  children: ReactNode;
  className?: string;
}) => (
  <div
    className={`grid min-w-0 content-start gap-1 rounded-[12px] border border-line bg-subtle px-3 py-2.5 ${className}`}
  >
    <span className="text-[10.5px] font-semibold tracking-[0.04em] text-ink-muted uppercase">
      {label}
    </span>
    <div className="min-w-0 text-[12.5px] leading-snug font-semibold wrap-anywhere text-ink">
      {children}
    </div>
  </div>
);

export const FormField = ({
  label,
  hint,
  error,
  children,
  className = "",
}: {
  label: ReactNode;
  hint?: ReactNode;
  error?: string | null;
  children: ReactNode;
  className?: string;
}) => (
  <div className={`grid min-w-0 content-start gap-1.5 ${className}`}>
    <label className="grid min-w-0 content-start gap-1.5">
      <span className={FORM_LABEL_CLASS}>{label}</span>
      {children}
    </label>
    {hint ? <span className={FORM_HELP_CLASS}>{hint}</span> : null}
    {error ? (
      <span role="alert" className="text-[11px] leading-snug font-medium text-critical">
        {error}
      </span>
    ) : null}
  </div>
);

export const FormSelect = ({
  value,
  onChange,
  ariaLabel,
  disabled = false,
  children,
  className = "",
  id,
}: {
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
  disabled?: boolean;
  children: ReactNode;
  className?: string;
  id?: string;
}) => (
  <div className={`relative min-w-0 ${className}`}>
    <select
      id={id}
      aria-label={ariaLabel}
      value={value}
      disabled={disabled}
      onChange={(event) => onChange(event.target.value)}
      className={`${FORM_CONTROL_CLASS} appearance-none pr-8`}
    >
      {children}
    </select>
    <ChevronDownIcon
      size={14}
      className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-ink-muted"
    />
  </div>
);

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

export const InventoryDialog = ({
  title,
  description,
  onClose,
  pending = false,
  maxWidthClass = "max-w-[520px]",
  children,
}: {
  title: string;
  description?: string;
  onClose: () => void;
  pending?: boolean;
  maxWidthClass?: string;
  children: ReactNode;
}) => {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const preferred = dialog.querySelector<HTMLElement>("[data-autofocus]");
    const initial = preferred ?? getFocusableElements(dialog)[0] ?? dialog;
    initial.focus();

    return () => {
      const previous = previouslyFocusedRef.current;
      previouslyFocusedRef.current = null;
      if (previous?.isConnected) previous.focus();
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (!pending) {
          event.stopPropagation();
          onClose();
        }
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

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, pending]);

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-black/65 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={(event) => {
        if (!pending && event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        aria-busy={pending || undefined}
        tabIndex={-1}
        className={`relative my-auto flex max-h-[calc(100dvh-2rem)] w-full ${maxWidthClass} min-w-0 flex-col overflow-hidden rounded-[16px] border border-line bg-elevated shadow-[var(--shadow-card)]`}
        onClick={(event) => event.stopPropagation()}
      >
        <header className="flex items-start justify-between gap-3 border-b border-line-subtle px-5 pt-5 pb-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg leading-tight font-bold text-ink">
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="mt-1 text-[12px] text-pretty text-ink-secondary">
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            aria-label={`Close ${title}`}
            className={`grid size-9 shrink-0 place-items-center rounded-[9px] border border-line bg-field text-ink-secondary hover:bg-hover hover:text-ink disabled:cursor-not-allowed disabled:opacity-60 ${FOCUS_RING}`}
          >
            <XIcon size={15} />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
      </section>
    </div>
  );
};

export const RefreshActionButton = ({
  label,
  ariaLabel,
  onClick,
  loading = false,
  disabled = false,
}: {
  label: string;
  ariaLabel?: string;
  onClick: () => void;
  loading?: boolean;
  disabled?: boolean;
}) => (
  <button
    type="button"
    aria-label={ariaLabel}
    onClick={onClick}
    disabled={disabled || loading}
    className={COMPACT_SECONDARY_BUTTON_CLASS}
  >
    <RefreshIcon
      size={13}
      className={loading ? "animate-spin motion-reduce:animate-none" : undefined}
    />
    {label}
  </button>
);

export const ListTableHeader = ({
  title,
  countLabel,
  actions,
}: {
  title: string;
  countLabel?: string | null;
  actions?: ReactNode;
}) => (
  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3.5 py-2.5">
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <h2 className="text-[13px] font-semibold text-ink">{title}</h2>
      {countLabel ? (
        <span className="rounded-full border border-line bg-subtle px-2 py-0.5 text-[10.5px] font-semibold text-ink-secondary tabular-nums">
          {countLabel}
        </span>
      ) : null}
    </div>
    {actions ? <div className="flex items-center gap-2">{actions}</div> : null}
  </div>
);

export const TableSkeleton = ({ label, rows = 5 }: { label: string; rows?: number }) => (
  <div role="status" aria-live="polite" className="px-4 py-2">
    <span className="sr-only">{label}</span>
    {Array.from({ length: rows }, (_, row) => (
      <div
        key={row}
        aria-hidden="true"
        className="flex animate-pulse items-center gap-3 border-b border-line-subtle py-3 last:border-b-0 motion-reduce:animate-none"
      >
        <span className="size-8 shrink-0 rounded-lg bg-subtle" />
        <span className="h-3 w-1/4 rounded bg-subtle" />
        <span className="ml-auto h-3 w-1/6 rounded bg-subtle" />
        <span className="h-5 w-16 rounded-full bg-subtle" />
      </div>
    ))}
  </div>
);

export const InlineErrorState = ({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) => (
  <div role="alert" className="flex flex-col items-center gap-2.5 px-5 py-9 text-center">
    <span
      aria-hidden="true"
      className="flex size-10 items-center justify-center rounded-full bg-subtle text-ink-muted"
    >
      <AlertTriangleIcon size={18} />
    </span>
    <p className="max-w-[60ch] text-[12.5px] font-medium text-ink">{message}</p>
    <button type="button" onClick={onRetry} className={COMPACT_SECONDARY_BUTTON_CLASS}>
      Try again
    </button>
  </div>
);

export const InlineEmptyState = ({
  icon,
  title,
  message,
  action,
}: {
  icon: ReactNode;
  title: string;
  message: string;
  action?: ReactNode;
}) => (
  <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
    <span
      aria-hidden="true"
      className="flex size-11 items-center justify-center rounded-full bg-subtle text-ink-muted"
    >
      {icon}
    </span>
    <h2 className="text-[13px] font-semibold text-ink">{title}</h2>
    <p className="max-w-[50ch] text-[12px] leading-relaxed text-ink-secondary">{message}</p>
    {action}
  </div>
);
