import type { PaginationMeta } from "@/types/pagination";
import { GlideSelect } from "../GlideSelect";
import styles from "./Pagination.module.css";

export type PageItem = number | "ellipsis";

/**
 * Compact numbered pagination window: first, last and the current neighbours.
 */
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

export interface PaginationProps {
  meta: PaginationMeta;
  onPageChange: (page: number) => void;
  disabled?: boolean;
  /** Plural item label. When provided, the summary uses the range style. */
  itemLabel?: string;
  /** Shows numbered page buttons with a compact ellipsis window. */
  showPageNumbers?: boolean;
  pageSize?: number;
  pageSizeOptions?: readonly number[];
  onPageSizeChange?: (pageSize: number) => void;
  pageSizeLabel?: string;
}

export const Pagination = ({
  meta,
  onPageChange,
  disabled = false,
  itemLabel,
  showPageNumbers = false,
  pageSize,
  pageSizeOptions,
  onPageSizeChange,
  pageSizeLabel = "Rows per page",
}: PaginationProps) => {
  const total = Math.max(0, meta.total);
  const totalPages = Math.max(0, meta.totalPages);
  const safePage =
    totalPages > 0 ? Math.min(Math.max(1, meta.page), totalPages) : Math.max(1, meta.page);
  const start = total === 0 ? 0 : Math.min(total, (safePage - 1) * meta.limit + 1);
  const end = Math.min(total, safePage * meta.limit);
  const showPageSize = Boolean(
    pageSizeOptions && pageSizeOptions.length > 0 && pageSize !== undefined && onPageSizeChange,
  );
  const rich = Boolean(itemLabel || showPageNumbers || showPageSize);

  if (!rich) {
    return (
      <div className={styles.pagination}>
        <p className={styles.summary}>
          Showing {start} to {end} of {meta.total} records
        </p>
        <div className={styles.controls}>
          <button
            type="button"
            className={styles.button}
            disabled={disabled || meta.page <= 1}
            onClick={() => onPageChange(meta.page - 1)}
          >
            Previous
          </button>
          <span className={styles.summary}>
            Page {meta.page} of {Math.max(meta.totalPages, 1)}
          </span>
          <button
            type="button"
            className={styles.button}
            disabled={disabled || meta.page >= meta.totalPages}
            onClick={() => onPageChange(meta.page + 1)}
          >
            Next
          </button>
        </div>
      </div>
    );
  }

  const pages = buildPageItems(safePage, totalPages);
  const summary =
    total === 0
      ? `Showing 0–0 of 0 ${itemLabel ?? "records"}`
      : `Showing ${start}–${end} of ${total.toLocaleString("en-US")} ${itemLabel ?? "records"}`;

  return (
    <div className={`${styles.pagination} ${styles.rich}`}>
      <p className={styles.summary}>{summary}</p>
      <div className={styles.richControls}>
        {showPageSize && pageSizeOptions && pageSize !== undefined && onPageSizeChange && (
          <div className={styles.pageSize}>
            <span className={styles.pageSizeLabel}>{pageSizeLabel}</span>
            <GlideSelect
              options={pageSizeOptions.map((size) => ({
                value: String(size),
                label: String(size),
              }))}
              value={String(pageSize)}
              onChange={(next) => {
                const parsed = Number(next);
                if (Number.isInteger(parsed) && pageSizeOptions.includes(parsed)) {
                  onPageSizeChange(parsed);
                }
              }}
              ariaLabel={pageSizeLabel}
              variant="field"
              size="auto"
              disabled={disabled}
              className="w-[62px]"
              triggerClassName="min-h-10 w-full rounded-[9px] px-2.5 text-sm text-ink"
            />
          </div>
        )}
        <nav aria-label="Pagination" className={styles.pageNav}>
          <button
            type="button"
            className={`${styles.button} ${styles.navTextButton}`}
            aria-label="Previous page"
            disabled={disabled || safePage <= 1}
            onClick={() => onPageChange(safePage - 1)}
          >
            Previous
          </button>
          {showPageNumbers &&
            pages.map((item, index) =>
              item === "ellipsis" ? (
                <span key={`ellipsis-${index}`} className={styles.ellipsis} aria-hidden="true">
                  …
                </span>
              ) : (
                <button
                  key={item}
                  type="button"
                  className={`${styles.pageButton} ${item === safePage ? styles.pageButtonActive : ""}`}
                  aria-label={`Page ${item}`}
                  aria-current={item === safePage ? "page" : undefined}
                  disabled={disabled}
                  onClick={() => {
                    if (item !== safePage) onPageChange(item);
                  }}
                >
                  {item}
                </button>
              ),
            )}
          <button
            type="button"
            className={`${styles.button} ${styles.navTextButton}`}
            aria-label="Next page"
            disabled={disabled || safePage >= totalPages}
            onClick={() => onPageChange(safePage + 1)}
          >
            Next
          </button>
        </nav>
      </div>
    </div>
  );
};
