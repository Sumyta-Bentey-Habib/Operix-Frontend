"use client";

import type { FormEvent, ReactNode } from "react";
import {
  BarChartIcon,
  CalendarIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FilterEditIcon,
  PlusIcon,
  SearchIcon,
  ShieldCheckIcon,
  TodoIcon,
} from "@/components/icons";
import type { PaginationMeta } from "@/types/pagination";
import { CATEGORY_OPTIONS, PRIORITY_OPTIONS, TODO_STRINGS } from "../../constants/todo-strings";
import type { TodoCategory, TodoItem, TodoPriority, TodoStats } from "../../types/todo.types";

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
  "bg-elevated px-2.5 text-[11px] font-semibold text-ink-secondary",
  "transition-colors motion-reduce:transition-none hover:border-line-strong hover:bg-hover hover:text-ink",
  "disabled:cursor-not-allowed disabled:opacity-60",
  FOCUS_RING,
].join(" ");

export const CLEAR_COMPLETED_BUTTON_CLASS = [
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-[10px] border border-line",
  "bg-elevated px-2.5 text-[11px] font-semibold text-ink-secondary",
  "transition-colors motion-reduce:transition-none hover:border-critical/40 hover:bg-critical/10 hover:text-critical",
  "disabled:cursor-not-allowed disabled:opacity-60",
  FOCUS_RING,
].join(" ");

export const ICON_BUTTON_CLASS = [
  "inline-flex size-7 shrink-0 items-center justify-center rounded-[7px] text-ink-muted",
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

export type Tone = "positive" | "caution" | "critical" | "neutral" | "brand";

const TONE_CHIP_CLASS: Record<Tone, string> = {
  positive: "border-positive/25 bg-positive/10 text-positive",
  caution: "border-caution/25 bg-caution/10 text-caution",
  critical: "border-critical/25 bg-critical/10 text-critical",
  neutral: "border-line bg-subtle text-ink-secondary",
  brand: "border-brand/25 bg-brand-soft text-brand",
};

const TONE_ICON_WRAP_CLASS: Record<Tone, string> = {
  positive: "border-positive/25 bg-positive/10 text-positive",
  caution: "border-caution/25 bg-caution/10 text-caution",
  critical: "border-critical/25 bg-critical/10 text-critical",
  neutral: "border-line bg-subtle text-ink-secondary",
  brand: "border-brand/25 bg-brand/10 text-brand",
};

const TONE_DOT_CLASS: Record<Tone, string> = {
  positive: "bg-positive",
  caution: "bg-caution",
  critical: "bg-critical",
  neutral: "bg-ink-muted",
  brand: "bg-brand",
};

const PRIORITY_TONE: Record<TodoPriority, Tone> = {
  URGENT: "critical",
  HIGH: "caution",
  MEDIUM: "neutral",
  LOW: "neutral",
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

export const AlertTriangleIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M10.3 3.7 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0Z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </IconBase>
);

export const LayersIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="m12 2 9 5-9 5-9-5 9-5Z" />
    <path d="m3 12 9 5 9-5" />
    <path d="m3 17 9 5 9-5" />
  </IconBase>
);

export const CloseIcon = (props: IconProps) => (
  <IconBase {...props}>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </IconBase>
);

export const RefreshIcon = (props: IconProps) => (
  <IconBase {...props}>
    <polyline points="23 4 23 10 17 10" />
    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
  </IconBase>
);

export const getPriorityLabel = (priority: TodoPriority): string =>
  PRIORITY_OPTIONS.find((option) => option.value === priority)?.label ?? priority;

export const getCategoryLabel = (category: TodoCategory): string =>
  CATEGORY_OPTIONS.find((option) => option.value === category)?.label ?? category;

const DUE_DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export const formatTodoDueDate = (value: string): string => {
  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return value;
  return DUE_DATE_FORMATTER.format(date);
};

export const formatTodoCount = (value: number): string => value.toLocaleString("en-US");

export const TodoPageHeader = ({
  description,
  actions,
}: {
  description: string;
  actions?: ReactNode;
}) => (
  <header className="flex min-w-0 shrink-0 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
    <div className="min-w-0">
      <div className="flex min-w-0 items-center gap-2">
        <h1 className="m-0 min-w-0 text-[27px] leading-none font-bold tracking-[-0.025em] text-ink">
          {TODO_STRINGS.pageTitle}
        </h1>
        <TodoIcon size={20} className="shrink-0 text-brand" />
      </div>
      <p className="m-0 mt-1.5 max-w-[110ch] text-[12px] leading-snug text-pretty text-ink-secondary">
        {description}
      </p>
    </div>
    {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
  </header>
);

export const TodoSummaryCard = ({
  label,
  value,
  hint,
  icon,
  tone = "brand",
  emphasise = false,
  loading = false,
  dataKey,
}: {
  label: string;
  value: string;
  hint: string;
  icon: ReactNode;
  tone?: Tone;
  emphasise?: boolean;
  loading?: boolean;
  dataKey: string;
}) => (
  <div
    data-todo-summary={dataKey}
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
          : TONE_ICON_WRAP_CLASS[tone],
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
          className="mt-1 block h-[22px] w-16 animate-pulse rounded bg-subtle motion-reduce:animate-none"
        />
      ) : (
        <p
          data-todo-summary-value={dataKey}
          className="m-0 mt-1 truncate text-[22px] leading-[22px] font-bold tracking-[-0.02em] text-ink tabular-nums"
        >
          {value}
        </p>
      )}
      <p className="m-0 mt-0.5 truncate text-[10px] leading-[12px] text-ink-muted">{hint}</p>
    </div>
  </div>
);

export const TodoStatusChip = ({
  tone = "neutral",
  icon,
  children,
}: {
  tone?: Tone;
  icon?: ReactNode;
  children: ReactNode;
}) => (
  <span
    className={`inline-flex max-w-full items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] leading-4 font-semibold whitespace-nowrap ${TONE_CHIP_CLASS[tone]}`}
  >
    {icon}
    <span className="truncate">{children}</span>
  </span>
);

export const TodoItemRow = ({
  todo,
  disabled,
  onToggle,
  onEdit,
  onDelete,
}: {
  todo: TodoItem;
  disabled: boolean;
  onToggle: (id: string) => void;
  onEdit: (todo: TodoItem) => void;
  onDelete: (id: string) => void;
}) => {
  const overdue = !todo.completed && todo.isOverdue;
  const priorityTone = PRIORITY_TONE[todo.priority];

  return (
    <article
      data-todo-row={todo.id}
      data-completed={todo.completed || undefined}
      className={`border-b border-line-subtle transition-colors last:border-b-0 motion-reduce:transition-none hover:bg-hover ${
        todo.completed ? "bg-subtle/40" : ""
      }`}
    >
      <div className="flex items-start gap-3 px-3.5 py-3">
        <input
          type="checkbox"
          className={`mt-0.5 size-[17px] shrink-0 cursor-pointer rounded-[4px] accent-[var(--primary-emerald)] ${FOCUS_RING}`}
          checked={todo.completed}
          onChange={() => onToggle(todo.id)}
          disabled={disabled}
          aria-label={`Toggle ${todo.title}`}
        />

        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-start justify-between gap-3">
            <div className="min-w-0">
              <h3
                className={`m-0 text-[12.5px] leading-snug font-semibold break-words ${
                  todo.completed ? "text-ink-muted line-through" : "text-ink"
                }`}
              >
                {todo.title}
              </h3>
              {todo.description ? (
                <p className="m-0 mt-1 line-clamp-2 text-[11px] leading-relaxed break-words text-ink-secondary">
                  {todo.description}
                </p>
              ) : null}
            </div>

            <div className="flex shrink-0 items-center gap-0.5">
              <button
                type="button"
                className={ICON_BUTTON_CLASS}
                onClick={() => onEdit(todo)}
                aria-label={`${TODO_STRINGS.actions.edit}: ${todo.title}`}
                title={TODO_STRINGS.actions.edit}
                disabled={disabled}
              >
                <FilterEditIcon size={14} />
              </button>
              <button
                type="button"
                className={`${ICON_BUTTON_CLASS} hover:bg-critical/10 hover:text-critical`}
                onClick={() => onDelete(todo.id)}
                aria-label={`${TODO_STRINGS.actions.delete}: ${todo.title}`}
                title={TODO_STRINGS.actions.delete}
                disabled={disabled}
              >
                <CloseIcon size={14} />
              </button>
            </div>
          </div>

          <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-1.5">
            <TodoStatusChip tone={priorityTone}>{getPriorityLabel(todo.priority)}</TodoStatusChip>

            <TodoStatusChip tone="neutral" icon={<LayersIcon size={10} className="shrink-0" />}>
              {getCategoryLabel(todo.category)}
            </TodoStatusChip>

            {todo.dueDate ? (
              <TodoStatusChip
                tone={overdue ? "critical" : "neutral"}
                icon={<CalendarIcon size={11} className="shrink-0" />}
              >
                {overdue
                  ? `${TODO_STRINGS.labels.overdue} · ${formatTodoDueDate(todo.dueDate)}`
                  : `${TODO_STRINGS.labels.duePrefix} ${formatTodoDueDate(todo.dueDate)}`}
              </TodoStatusChip>
            ) : null}

            {todo.tags.map((tag) => (
              <span
                key={tag}
                className="max-w-full truncate rounded-full border border-line-subtle bg-subtle px-1.5 py-0.5 text-[9.5px] leading-4 text-ink-muted"
              >
                #{tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </article>
  );
};

const PANEL_CLASS = `${CARD_CLASS} flex min-w-0 flex-col p-3`;

const PanelHeader = ({ icon, title, id }: { icon: ReactNode; title: string; id: string }) => (
  <header className="flex min-w-0 shrink-0 items-center gap-2">
    <span aria-hidden="true" className="flex shrink-0 items-center text-brand">
      {icon}
    </span>
    <h2 id={id} className="m-0 truncate text-[12px] leading-tight font-bold text-ink">
      {title}
    </h2>
  </header>
);

const InfoRow = ({ icon, label, value }: { icon?: ReactNode; label: string; value: string }) => (
  <div className="flex min-h-[24px] min-w-0 items-center gap-1.5">
    {icon}
    <span className="min-w-0 flex-1 truncate text-[10.5px] leading-tight font-medium text-ink-secondary">
      {label}
    </span>
    <span className="shrink-0 text-right text-[10px] leading-tight font-semibold text-ink tabular-nums">
      {value}
    </span>
  </div>
);

const Dot = ({ tone }: { tone: Tone }) => (
  <span className="flex size-5 shrink-0 items-center justify-center">
    <span aria-hidden="true" className={`size-2 rounded-full ${TONE_DOT_CLASS[tone]}`} />
  </span>
);

const CompletionRing = ({
  percent,
  label,
  loading,
  unavailable,
}: {
  percent: number;
  label: string;
  loading: boolean;
  unavailable: boolean;
}) => {
  const size = 112;
  const stroke = 10;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  const dash = (clamped / 100) * circumference;

  return (
    <div
      data-todo-progress=""
      role="img"
      aria-label={
        loading ? "Loading task completion" : unavailable ? "Task completion unavailable" : label
      }
      className="relative flex size-[112px] shrink-0 items-center justify-center"
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        aria-hidden="true"
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--border-default)"
          strokeWidth={stroke}
        />
        {!loading && !unavailable && clamped > 0 ? (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="var(--primary-emerald)"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={`${dash} ${circumference - dash}`}
          />
        ) : null}
      </svg>
      <div
        aria-hidden="true"
        className="absolute inset-0 flex flex-col items-center justify-center"
      >
        {loading ? (
          <span className="block h-6 w-12 animate-pulse rounded bg-subtle motion-reduce:animate-none" />
        ) : (
          <>
            <span className="text-[22px] leading-none font-bold tracking-[-0.02em] text-ink tabular-nums">
              {unavailable ? "—" : `${clamped}%`}
            </span>
            <span className="mt-1 text-[9.5px] leading-none font-semibold text-ink-muted">
              {TODO_STRINGS.progress.centerLabel}
            </span>
          </>
        )}
      </div>
    </div>
  );
};

export const TodoProgressPanel = ({
  stats,
  loading,
  unavailable,
}: {
  stats: TodoStats;
  loading: boolean;
  unavailable: boolean;
}) => {
  const value = (count: number) => (unavailable ? "—" : formatTodoCount(count));

  return (
    <section
      aria-labelledby="todo-progress-heading"
      className={`${PANEL_CLASS} min-h-[190px] sm:col-span-2 @min-[1180px]/todos:col-span-1 @min-[1180px]/todos:min-h-0 @min-[1180px]/todos:flex-1`}
    >
      <PanelHeader
        id="todo-progress-heading"
        icon={<BarChartIcon size={15} />}
        title={TODO_STRINGS.progress.title}
      />
      <div className="mt-2 flex min-h-0 flex-1 flex-wrap items-center justify-center gap-x-4 gap-y-3 overflow-auto">
        <CompletionRing
          percent={stats.completionRate}
          label={`${stats.completionRate}% ${TODO_STRINGS.progress.centerLabel.toLowerCase()}`}
          loading={loading}
          unavailable={unavailable}
        />
        <div className="grid min-w-[132px] flex-1 content-center gap-0.5">
          <InfoRow
            icon={<Dot tone="positive" />}
            label={TODO_STRINGS.stats.completed}
            value={value(stats.completed)}
          />
          <InfoRow
            icon={<Dot tone="brand" />}
            label={TODO_STRINGS.stats.active}
            value={value(stats.active)}
          />
          <InfoRow
            icon={<Dot tone="critical" />}
            label={TODO_STRINGS.stats.overdue}
            value={value(stats.overdue)}
          />
          <div className="my-1 border-t border-line-subtle" />
          <InfoRow
            icon={<Dot tone="neutral" />}
            label={TODO_STRINGS.stats.total}
            value={value(stats.total)}
          />
        </div>
      </div>
    </section>
  );
};

export const TodoQuickAddPanel = ({
  title,
  onChange,
  onSubmit,
  saving,
}: {
  title: string;
  onChange: (value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  saving: boolean;
}) => (
  <section aria-labelledby="todo-quick-add-heading" className={`${PANEL_CLASS} shrink-0`}>
    <PanelHeader
      id="todo-quick-add-heading"
      icon={<PlusIcon size={15} />}
      title={TODO_STRINGS.quickAdd.title}
    />
    <form onSubmit={onSubmit} className="mt-2.5 flex min-w-0 flex-col gap-2">
      <label className="min-w-0">
        <span className="sr-only">{TODO_STRINGS.quickAdd.inputLabel}</span>
        <input
          type="text"
          className={FIELD_CONTROL_CLASS}
          placeholder={TODO_STRINGS.quickAdd.placeholder}
          value={title}
          onChange={(event) => onChange(event.target.value)}
          disabled={saving}
          maxLength={180}
        />
      </label>
      <button
        type="submit"
        className={`${SECONDARY_BUTTON_CLASS} w-full`}
        disabled={!title.trim() || saving}
      >
        <PlusIcon size={14} />
        <span>{saving ? TODO_STRINGS.saving : TODO_STRINGS.quickAdd.button}</span>
      </button>
      <p className="m-0 text-[10px] leading-snug text-ink-muted">{TODO_STRINGS.quickAdd.helper}</p>
    </form>
  </section>
);

const SCOPE_ROWS: Array<{ label: string; value: string; icon: ReactNode }> = [
  {
    label: TODO_STRINGS.scope.visibilityLabel,
    value: TODO_STRINGS.scope.visibilityValue,
    icon: <Dot tone="brand" />,
  },
  {
    label: TODO_STRINGS.scope.rolesLabel,
    value: TODO_STRINGS.scope.rolesValue,
    icon: <Dot tone="neutral" />,
  },
  {
    label: TODO_STRINGS.scope.dueDatesLabel,
    value: TODO_STRINGS.scope.dueDatesValue,
    icon: <Dot tone="neutral" />,
  },
  {
    label: TODO_STRINGS.scope.categoriesLabel,
    value: TODO_STRINGS.scope.categoriesValue,
    icon: <Dot tone="positive" />,
  },
];

export const TodoScopePanel = () => (
  <section aria-labelledby="todo-scope-heading" className={`${PANEL_CLASS} shrink-0`}>
    <PanelHeader
      id="todo-scope-heading"
      icon={<ShieldCheckIcon size={15} />}
      title={TODO_STRINGS.scope.title}
    />
    <div className="mt-2.5 grid min-w-0 content-start gap-0.5">
      {SCOPE_ROWS.map((row) => (
        <InfoRow key={row.label} icon={row.icon} label={row.label} value={row.value} />
      ))}
    </div>
  </section>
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

export const TodoPagination = ({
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
      data-todo-pagination=""
      className="flex min-h-[40px] min-w-0 shrink-0 flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3.5 py-1.5"
    >
      <p className="m-0 text-[11px] text-ink-secondary">
        {meta.total === 0 ? (
          TODO_STRINGS.pagination.none
        ) : (
          <>
            Showing{" "}
            <span className="font-semibold text-ink tabular-nums">
              {start}–{end}
            </span>{" "}
            of{" "}
            <span className="font-semibold text-ink tabular-nums">
              {formatTodoCount(meta.total)}
            </span>{" "}
            {meta.total === 1 ? TODO_STRINGS.pagination.single : TODO_STRINGS.pagination.plural}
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

export const TodoSelectField = ({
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
      className={`${FIELD_CONTROL_CLASS} cursor-pointer appearance-none truncate pr-8 ${
        icon ? "pl-8" : "pl-3"
      }`}
    >
      {children}
    </select>
    <ChevronDownIcon
      size={13}
      className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-ink-muted"
    />
  </div>
);

export const TodoEmptyState = ({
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
      {filtered ? <SearchIcon size={17} /> : <CheckCircleIcon size={18} />}
    </span>
    <h3 className="m-0 text-[13px] font-semibold text-ink">{title}</h3>
    <p className="m-0 max-w-[48ch] text-[11.5px] leading-relaxed text-pretty text-ink-secondary">
      {message}
    </p>
    {filtered ? (
      <button type="button" onClick={onResetFilters} className={SECONDARY_BUTTON_CLASS}>
        {TODO_STRINGS.filters.resetFilters}
      </button>
    ) : null}
  </div>
);

export const TodoErrorState = ({
  title,
  message,
  onRetry,
}: {
  title: string;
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
      <AlertTriangleIcon size={18} />
    </span>
    <h3 className="m-0 text-[13px] font-semibold text-ink">{title}</h3>
    <p className="m-0 max-w-[56ch] text-[11.5px] leading-snug font-medium text-ink-secondary">
      {message}
    </p>
    <button type="button" onClick={onRetry} className={SECONDARY_BUTTON_CLASS}>
      {TODO_STRINGS.retry}
    </button>
  </div>
);

const SKELETON_ROWS = Array.from({ length: 7 }, (_, index) => index);

export const TodoListSkeleton = () => (
  <div aria-hidden="true" className="min-w-0">
    {SKELETON_ROWS.map((row) => (
      <div
        key={row}
        className="flex items-start gap-3 border-b border-line-subtle px-3.5 py-3 last:border-b-0"
      >
        <span className="mt-0.5 size-[17px] shrink-0 animate-pulse rounded-[4px] bg-subtle motion-reduce:animate-none" />
        <div className="min-w-0 flex-1 animate-pulse motion-reduce:animate-none">
          <span className="block h-2.5 w-48 max-w-[55%] rounded bg-subtle" />
          <span className="mt-2 block h-2 w-32 max-w-[40%] rounded bg-subtle" />
          <div className="mt-2 flex gap-1.5">
            <span className="block h-5 w-14 rounded-full bg-subtle" />
            <span className="block h-5 w-20 rounded-full bg-subtle" />
            <span className="hidden h-5 w-24 rounded-full bg-subtle sm:block" />
          </div>
        </div>
        <span className="h-7 w-14 shrink-0 rounded-[7px] bg-subtle" />
      </div>
    ))}
  </div>
);

export const TodoInlineAlert = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <div
    role="alert"
    className="flex shrink-0 flex-wrap items-center justify-between gap-2 rounded-[12px] border border-critical/25 bg-critical/10 px-3.5 py-2.5 text-[12px] font-semibold text-critical"
  >
    <span className="min-w-0 flex-1 break-words">{message}</span>
    <button
      type="button"
      onClick={onRetry}
      className={`${COMPACT_SECONDARY_BUTTON_CLASS} border-current text-critical`}
    >
      <RefreshIcon size={12} />
      {TODO_STRINGS.retry}
    </button>
  </div>
);
