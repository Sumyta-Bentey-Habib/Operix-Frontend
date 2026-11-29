import type { ReactNode } from "react";

/**
 * Analytical row: Top Contributors / Completion Trends / Task Status Distribution
 * (UI-D05-C3-B3).
 *
 * The breakpoints are **container** queries, not viewport queries: the sidebar can
 * be expanded (240px) or collapsed (72px), so the same viewport can leave ~168px
 * more or less room for the row. Measuring the row's own content width is the only
 * value that actually decides whether three panels still fit.
 *
 * - below 900px of content the panels stack in their reading order;
 * - from 900px they sit two-up (contributors + trend) with the distribution on the
 *   second row at one column, so its ring and nine-row legend keep their compact
 *   side-by-side form instead of being stretched full width;
 * - from 1320px all three sit side by side: 420px / flexible / 436px, the measured
 *   widths from the approved design.
 *
 * `container-type: inline-size` is declared on the outer wrapper, never on the grid
 * itself: a container query only applies to descendants, so the grid cannot size
 * its own columns from its own width.
 */
export const DashboardAnalyticsRow = ({ children }: { children: ReactNode }) => (
  <div className="@container/analytics min-w-0" data-dashboard-analytics-row="">
    <div
      data-dashboard-analytics=""
      className="grid min-w-0 grid-cols-1 items-start gap-4 @min-[900px]/analytics:grid-cols-2 @min-[1320px]/analytics:grid-cols-[420px_minmax(0,1fr)_436px]"
    >
      {children}
    </div>
  </div>
);
