"use client";

import type { ReactNode } from "react";
import { ChevronLeftIcon, ChevronRightIcon, HistoryIcon } from "@/components/icons";
import type { UserRole } from "@/types/auth";
import type { PaginationMeta } from "@/types/pagination";
import {
  ACTIVITY_ROLE_DESCRIPTIONS,
  ACTIVITY_ROLE_LABELS,
  ACTIVITY_STRINGS,
} from "../../constants/activity-strings";
import type { ActivityFilterState } from "../../types/activity.types";
import { formatActivityFilterDateTime } from "../../utils/activity-display";

export const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-canvas)]";

export const CARD_CLASS = [
  "rounded-[14px] border border-line bg-elevated",
  "shadow-[0_1px_2px_rgba(0,0,0,0.04),0_4px_12px_rgba(0,0,0,0.03)]",
  "dark:shadow-[0_6px_20px_rgba(0,0,0,0.32)]",
].join(" ");

export const PRIMARY_BUTTON_CLASS = [
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-[12px] border border-brand",
  "bg-brand px-4 text-[12px] font-semibold text-ink-inverse",
  "transition-colors motion-reduce:transition-none hover:bg-brand-hover",
  "disabled:cursor-not-allowed disabled:opacity-60",
  FOCUS_RING,
].join(" ");

export const SECONDARY_BUTTON_CLASS = [
  "inline-flex h-10 items-center justify-center gap-1.5 rounded-[12px] border border-line",
  "bg-elevated px-4 text-[12px] font-semibold text-ink",
  "transition-colors motion-reduce:transition-none hover:border-line-strong hover:bg-hover",
  "disabled:cursor-not-allowed disabled:opacity-60",
  FOCUS_RING,
].join(" ");

export const COMPACT_SECONDARY_BUTTON_CLASS = [
  "inline-flex h-8 items-center justify-center gap-1 rounded-[9px] border border-line",
  "bg-elevated px-2.5 text-[11px] font-semibold text-ink-secondary",
  "transition-colors motion-reduce:transition-none hover:border-line-strong hover:bg-hover hover:text-ink",
  "disabled:cursor-not-allowed disabled:opacity-50",
  FOCUS_RING,
].join(" ");

export const FILTER_CONTROL_CLASS = [
  "flex h-10 min-w-0 items-center gap-2 rounded-[12px] border border-line bg-elevated px-3",
  "transition-[border-color,box-shadow,background-color] motion-reduce:transition-none",
  "focus-within:border-brand focus-within:ring-2 focus-within:ring-[var(--primary-emerald-glow)]",
].join(" ");

export const FILTER_CONTROL_ACTIVE_CLASS =
  "border-brand/45 bg-brand-soft/60 dark:border-brand/45 dark:bg-brand-soft/30";

export const FILTER_INPUT_CLASS = [
  "h-full min-w-0 flex-1 bg-transparent text-[12px] text-ink outline-none",
  "placeholder:text-ink-muted [color-scheme:light] dark:[color-scheme:dark]",
].join(" ");

export const formatActivityCount = (value: number): string => value.toLocaleString("en-US");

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

export const ActivityPulseIcon = (props: IconProps) => (
  <IconBase {...props}>
    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
  </IconBase>
);

export const AlertTriangleIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M10.3 3.7 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0Z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </IconBase>
);

export const RefreshIcon = (props: IconProps) => (
  <IconBase {...props}>
    <polyline points="23 4 23 10 17 10" />
    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" />
  </IconBase>
);

export const InventoryBoxIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="m21 8-9-5-9 5 9 5 9-5Z" />
    <path d="M3 8v8l9 5 9-5V8" />
    <path d="M12 13v8" />
  </IconBase>
);

export const ActivityPageHeader = ({ description }: { description: string }) => (
  <header className="flex min-w-0 shrink-0 flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
    <div className="min-w-0">
      <div className="flex min-w-0 items-center gap-2">
        <h1 className="m-0 min-w-0 text-[27px] leading-none font-bold tracking-[-0.025em] text-ink">
          {ACTIVITY_STRINGS.pageTitle}
        </h1>
        <ActivityPulseIcon size={20} className="shrink-0 text-brand" />
      </div>
      <p className="m-0 mt-1.5 max-w-[110ch] text-[12px] leading-snug text-pretty text-ink-secondary">
        {description}
      </p>
    </div>
  </header>
);

interface AppliedFilterRow {
  key: string;
  label: string;
  value: string;
}

const getAppliedFilterRows = (filters: ActivityFilterState, role: UserRole): AppliedFilterRow[] => {
  const rows: AppliedFilterRow[] = [];
  const action = filters.action.trim();
  const entityType = filters.entityType.trim();
  const actorId = filters.actorId.trim();
  const from = filters.from.trim();
  const to = filters.to.trim();

  if (action) {
    rows.push({
      key: "action",
      label: ACTIVITY_STRINGS.scope.filterLabels.action,
      value: action,
    });
  }
  if (entityType) {
    rows.push({
      key: "entityType",
      label: ACTIVITY_STRINGS.scope.filterLabels.entityType,
      value: entityType,
    });
  }
  if (actorId && role !== "MEMBER") {
    rows.push({
      key: "actorId",
      label: ACTIVITY_STRINGS.scope.filterLabels.actorId,
      value: actorId,
    });
  }
  if (from) {
    rows.push({
      key: "from",
      label: ACTIVITY_STRINGS.scope.filterLabels.from,
      value: formatActivityFilterDateTime(from),
    });
  }
  if (to) {
    rows.push({
      key: "to",
      label: ACTIVITY_STRINGS.scope.filterLabels.to,
      value: formatActivityFilterDateTime(to),
    });
  }

  return rows;
};

export const ActivityScopePanel = ({
  role,
  meta,
  appliedFilters,
  loading,
  hasError,
}: {
  role: UserRole;
  meta: PaginationMeta;
  appliedFilters: ActivityFilterState;
  loading: boolean;
  hasError: boolean;
}) => {
  const filterRows = getAppliedFilterRows(appliedFilters, role);
  const resultsValue = hasError || loading ? "—" : formatActivityCount(meta.total);
  const resultsDetail = hasError
    ? ACTIVITY_STRINGS.scope.unavailable
    : loading
      ? ACTIVITY_STRINGS.scope.loading
      : meta.total === 1
        ? "record"
        : ACTIVITY_STRINGS.scope.recordsSuffix;
  const showPageLine = !hasError && !loading;

  return (
    <aside
      aria-label="Activity scope and current query"
      className="flex min-w-0 flex-col @min-[1180px]/activity:min-h-0"
    >
      <div
        data-activity-scope=""
        className={`${CARD_CLASS} flex min-w-0 flex-col overflow-hidden @min-[1180px]/activity:min-h-0 @min-[1180px]/activity:flex-1`}
      >
        <header className="flex min-w-0 shrink-0 items-start gap-3 border-b border-line-subtle px-4 py-3.5">
          <span
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-full border border-brand/30 bg-brand-soft text-brand"
          >
            <HistoryIcon size={17} />
          </span>
          <div className="min-w-0">
            <h2 className="m-0 text-[14px] leading-snug font-bold tracking-[-0.01em] text-ink">
              {ACTIVITY_STRINGS.scope.panelTitle}
            </h2>
            <p className="m-0 mt-1 text-[11px] leading-snug text-pretty text-ink-secondary">
              {ACTIVITY_STRINGS.scope.panelSubtitle}
            </p>
          </div>
        </header>

        <div className="flex min-w-0 flex-col gap-4 px-4 py-3.5 @min-[1180px]/activity:min-h-0 @min-[1180px]/activity:flex-1 @min-[1180px]/activity:overflow-y-auto">
          <section className="flex min-w-0 flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <p className="m-0 text-[10px] font-bold tracking-[0.08em] text-ink-muted uppercase">
                {ACTIVITY_STRINGS.scope.roleLabel}
              </p>
              <span
                data-activity-role=""
                className="shrink-0 rounded-full border border-line bg-subtle px-2.5 py-0.5 text-[10.5px] leading-4 font-semibold text-ink"
              >
                {ACTIVITY_ROLE_LABELS[role]}
              </span>
            </div>
            <p className="m-0 text-[11.5px] leading-relaxed text-pretty text-ink-secondary">
              {ACTIVITY_ROLE_DESCRIPTIONS[role]}
            </p>
          </section>

          <div className="h-px w-full shrink-0 bg-line-subtle" aria-hidden="true" />

          <section className="flex min-w-0 flex-col gap-2">
            <h3 className="m-0 text-[11px] font-bold tracking-[0.02em] text-ink">
              {ACTIVITY_STRINGS.scope.queryTitle}
            </h3>
            {filterRows.length === 0 ? (
              <p
                data-activity-query-empty=""
                className="m-0 text-[11.5px] leading-relaxed text-ink-muted"
              >
                {ACTIVITY_STRINGS.scope.noFilters}
              </p>
            ) : (
              <dl data-activity-query-filters="" className="m-0 grid min-w-0 gap-1.5">
                {filterRows.map((row) => (
                  <div
                    key={row.key}
                    data-activity-query-filter={row.key}
                    className="flex min-w-0 items-baseline justify-between gap-3 text-[11px] leading-relaxed"
                  >
                    <dt className="shrink-0 text-ink-muted">{row.label}</dt>
                    <dd
                      className="m-0 min-w-0 text-right font-medium break-words text-ink [overflow-wrap:anywhere]"
                      title={row.value}
                    >
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            )}
          </section>

          <div className="h-px w-full shrink-0 bg-line-subtle" aria-hidden="true" />

          <section className="flex min-w-0 flex-col gap-1.5">
            <div className="flex min-w-0 items-baseline justify-between gap-2">
              <h3 className="m-0 text-[11px] font-bold tracking-[0.02em] text-ink">
                {ACTIVITY_STRINGS.scope.resultsTitle}
              </h3>
              {showPageLine ? (
                <span className="shrink-0 text-[10.5px] text-ink-muted tabular-nums">
                  {ACTIVITY_STRINGS.scope.pageLabel} {meta.page} {ACTIVITY_STRINGS.scope.ofLabel}{" "}
                  {Math.max(meta.totalPages, 1)}
                </span>
              ) : null}
            </div>
            <div className="flex min-w-0 items-baseline gap-1.5">
              <span
                data-activity-total=""
                className="text-[24px] leading-none font-bold tracking-[-0.02em] text-ink tabular-nums"
              >
                {resultsValue}
              </span>
              <span className="text-[11px] text-ink-secondary">{resultsDetail}</span>
            </div>
          </section>
        </div>

        <p className="m-0 shrink-0 border-t border-line-subtle px-4 py-3 text-[10.5px] leading-relaxed text-pretty text-ink-muted">
          {ACTIVITY_STRINGS.scope.footerNote}
        </p>
      </div>
    </aside>
  );
};

export const ActivityPagination = ({
  meta,
  onPageChange,
  disabled = false,
}: {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
  disabled?: boolean;
}) => {
  const start = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const end = Math.min(meta.page * meta.limit, meta.total);

  return (
    <nav
      aria-label={ACTIVITY_STRINGS.pagination.label}
      data-activity-pagination=""
      className="flex min-w-0 shrink-0 flex-col gap-2 border-t border-line-subtle pt-3 sm:flex-row sm:items-center sm:justify-between"
    >
      <p className="m-0 text-[11px] leading-snug text-ink-secondary tabular-nums">
        {ACTIVITY_STRINGS.pagination.showing} {start}–{end} {ACTIVITY_STRINGS.pagination.of}{" "}
        {formatActivityCount(meta.total)} {ACTIVITY_STRINGS.pagination.records}
      </p>
      <div className="flex min-w-0 items-center gap-2">
        <button
          type="button"
          className={COMPACT_SECONDARY_BUTTON_CLASS}
          disabled={disabled || meta.page <= 1}
          onClick={() => onPageChange(meta.page - 1)}
        >
          <span aria-hidden="true" className="inline-flex">
            <ChevronLeftIcon size={13} />
          </span>
          <span>{ACTIVITY_STRINGS.pagination.previous}</span>
        </button>
        <span className="shrink-0 text-[11px] text-ink-muted tabular-nums">
          {ACTIVITY_STRINGS.pagination.page} {meta.page} {ACTIVITY_STRINGS.pagination.of}{" "}
          {Math.max(meta.totalPages, 1)}
        </span>
        <button
          type="button"
          className={COMPACT_SECONDARY_BUTTON_CLASS}
          disabled={disabled || meta.page >= meta.totalPages}
          onClick={() => onPageChange(meta.page + 1)}
        >
          <span>{ACTIVITY_STRINGS.pagination.next}</span>
          <span aria-hidden="true" className="inline-flex">
            <ChevronRightIcon size={13} />
          </span>
        </button>
      </div>
    </nav>
  );
};

export const ActivityListSkeleton = () => (
  <div
    role="status"
    aria-label={ACTIVITY_STRINGS.loading}
    data-activity-loading=""
    className="flex min-h-[320px] min-w-0 flex-1 flex-col gap-4 py-1"
  >
    <span className="sr-only">{ACTIVITY_STRINGS.loading}</span>
    <div
      aria-hidden="true"
      className="h-4 w-40 animate-pulse rounded-md bg-subtle motion-reduce:animate-none"
    />
    <div aria-hidden="true" className="grid min-w-0 gap-3">
      {Array.from({ length: 5 }).map((_, index) => (
        <div key={index} className={`${CARD_CLASS} flex min-w-0 items-start gap-3 p-4`}>
          <span className="size-10 shrink-0 animate-pulse rounded-full bg-subtle motion-reduce:animate-none" />
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <span className="h-3.5 w-2/5 max-w-[220px] animate-pulse rounded bg-subtle motion-reduce:animate-none" />
            <span className="h-3 w-3/5 max-w-[320px] animate-pulse rounded bg-subtle motion-reduce:animate-none" />
            <span className="mt-1 h-6 w-36 animate-pulse rounded-[8px] bg-subtle motion-reduce:animate-none" />
          </div>
          <span className="hidden h-6 w-24 shrink-0 animate-pulse rounded-full bg-subtle motion-reduce:animate-none sm:block" />
        </div>
      ))}
    </div>
  </div>
);

export const ActivityEmptyState = ({
  filtered,
  onResetFilters,
}: {
  filtered: boolean;
  onResetFilters: () => void;
}) => (
  <div
    data-activity-empty={filtered ? "filtered" : "true"}
    className="flex min-h-[320px] min-w-0 flex-1 flex-col items-center justify-center gap-2.5 rounded-[14px] border border-dashed border-line bg-subtle/50 px-4 py-10 text-center"
  >
    <span
      aria-hidden="true"
      className="grid size-11 shrink-0 place-items-center rounded-full border border-line bg-elevated text-ink-muted"
    >
      <HistoryIcon size={20} />
    </span>
    <h2 className="m-0 text-[13px] font-semibold text-ink">
      {filtered ? ACTIVITY_STRINGS.empty.filteredTitle : ACTIVITY_STRINGS.empty.title}
    </h2>
    <p className="m-0 max-w-[46ch] text-[11.5px] leading-relaxed text-pretty text-ink-secondary">
      {filtered ? ACTIVITY_STRINGS.empty.filteredMessage : ACTIVITY_STRINGS.empty.message}
    </p>
    {filtered ? (
      <button type="button" className={SECONDARY_BUTTON_CLASS} onClick={onResetFilters}>
        {ACTIVITY_STRINGS.empty.resetFilters}
      </button>
    ) : null}
  </div>
);

export const ActivityErrorState = ({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) => (
  <div
    role="alert"
    data-activity-error=""
    className="flex min-h-[320px] min-w-0 flex-1 flex-col items-center justify-center gap-2.5 rounded-[14px] border border-critical/25 bg-critical/[0.04] px-4 py-10 text-center"
  >
    <span
      aria-hidden="true"
      className="grid size-11 shrink-0 place-items-center rounded-full border border-critical/25 bg-critical/10 text-critical"
    >
      <AlertTriangleIcon size={20} />
    </span>
    <h2 className="m-0 text-[13px] font-semibold text-ink">{ACTIVITY_STRINGS.error.title}</h2>
    <p className="m-0 max-w-[46ch] text-[11.5px] leading-relaxed text-pretty text-ink-secondary">
      {message}
    </p>
    <button type="button" className={SECONDARY_BUTTON_CLASS} onClick={onRetry}>
      <span aria-hidden="true" className="inline-flex">
        <RefreshIcon size={13} />
      </span>
      <span>{ACTIVITY_STRINGS.retry}</span>
    </button>
  </div>
);
