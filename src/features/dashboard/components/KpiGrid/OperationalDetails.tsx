import type { ReactNode } from "react";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";

/**
 * Progressive disclosure for the Dashboard's detailed operational metrics
 * (UI-D05-VP5-A).
 *
 * The primary row is now the four compact executive task-health cards. The older
 * operational cards (Active Workload, Operational Scope, Completion Rate,
 * Management Reports, ...) are not deleted - they still hold the role's full
 * operational detail - but they must no longer force the primary row to be twice
 * the height of the approved design.
 *
 * This wrapper is a native `<details>` element, which gives keyboard operation,
 * the correct disclosure semantics and an accessible name for free. It sits BELOW
 * the analytics row and the lower panels, so opening it never pushes the executive
 * summary or the charts down: it only extends the page. It is closed by default,
 * so the Dashboard's first screen matches the reference's density while every
 * operational metric stays one click away.
 *
 * The summary marker is removed with utilities only (`list-none` plus the
 * `::-webkit-details-marker` variant); no stylesheet is touched.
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
