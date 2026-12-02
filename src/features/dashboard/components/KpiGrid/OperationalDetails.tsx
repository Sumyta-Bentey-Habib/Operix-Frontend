import type { ReactNode } from "react";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";

/**
 * Progressive disclosure for detailed operational metrics (UI-D05-VP5-A).
 *
 * The Dashboard page no longer renders it (owner decision: the page ends at the
 * lower operational row). It is retained, with the card builders in
 * `operational-kpis.ts`, for a future approved placement.
 *
 * This wrapper is a native `<details>` element, which gives keyboard operation,
 * the correct disclosure semantics and an accessible name for free. It is closed
 * by default. The summary marker is removed with utilities only (`list-none` plus
 * the `::-webkit-details-marker` variant); no stylesheet is touched.
 */
export const OperationalDetails = ({ children }: { children: ReactNode }) => (
  <details
    data-operational-details=""
    className="group w-full min-w-0 overflow-hidden rounded-2xl border border-line bg-linear-to-br from-elevated to-subtle shadow-[var(--card-shadow)]"
  >
    <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 hover:bg-hover [&::-webkit-details-marker]:hidden">
      <span className="flex min-w-0 items-center gap-2.5">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="shrink-0 text-ink-secondary transition-transform duration-200 group-open:rotate-90 motion-reduce:transition-none"
        >
          <path d="m9 6 6 6-6 6" />
        </svg>
        <span className="truncate text-sm font-bold text-ink">
          {DASHBOARD_STRINGS.executive.detailsSummary}
        </span>
      </span>
      <span className="hidden shrink-0 text-[0.72rem] font-semibold text-ink-secondary sm:inline">
        {DASHBOARD_STRINGS.executive.detailsHint}
      </span>
    </summary>

    <div className="px-4 pb-4">{children}</div>
  </details>
);
