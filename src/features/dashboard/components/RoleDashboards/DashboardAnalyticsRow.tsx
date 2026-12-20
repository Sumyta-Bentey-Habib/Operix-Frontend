import type { ReactNode } from "react";

/**
 * Analytical row: Top Contributors / Completion Trends / Task Status Distribution
 * (UI-D05-C3-B3, balanced in UI-D05-VP5-B).
 *
 * The breakpoints are **container** queries, not viewport queries: the sidebar can
 * be expanded (240px) or collapsed (72px), so the same viewport can leave ~168px
 * more or less room for the row. Measuring the row's own content width is the only
 * value that actually decides whether three panels still fit.
 *
 * - below 900px of content the panels stack in their reading order;
 * - from 900px they sit two-up (contributors + trend) with the distribution
 *   spanning the full width on the second row;
 * - from 1320px all three sit side by side in the source image's 340:592:388
 *   proportions, and still grow when the sidebar collapses.
 *
 * ## Row height (UI-D05-VP5-B)
 *
 * The grid used to declare `items-start`, which made every panel content-sized and
 * top-aligned: with three panels in one row their bottom edges differed by up to
 * 156px, because the tallest panel (the nine-row status legend) set the row height
 * and the two shorter panels simply stopped early, leaving dead space beneath them.
 *
 * The grid now uses the default `align-items: stretch`, so every panel in a row is
 * exactly as tall as the tallest legitimate panel in that row. That is real grid
 * behaviour, not a hardcoded height: if a role, a fixture or a wider legend needs
 * more room, the row grows and the other panels follow. Each panel fills the extra
 * space with its own content rather than with padding.
 *
 * The third panel spans both columns in the two-column range so the second row is
 * not a half-empty row, and returns to a single column once the three-column
 * template applies.
 *
 * `container-type: inline-size` is declared on the outer wrapper, never on the grid
 * itself: a container query only applies to descendants, so the grid cannot size
 * its own columns from its own width.
 *
 * ## Surplus height (UI-LAYOUT-G1)
 *
 * The wrapper is a flex child of the page column, so `flex-1` lets this row and the
 * lower row split whatever height the viewport leaves after the KPI band. `flex-1`
 * carries `flex-basis: 0` and leaves `min-height: auto` intact, which means the
 * row still refuses to shrink below its tallest panel: a short viewport or longer
 * content scrolls the page instead of clipping a chart.
 */
export const DashboardAnalyticsRow = ({ children }: { children: ReactNode }) => (
  <div className="@container/analytics min-w-0 flex-1" data-dashboard-analytics-row="">
    <div
      data-dashboard-analytics=""
      className={[
        "grid h-full min-w-0 grid-cols-1 gap-[18px]",
        "@min-[900px]/analytics:grid-cols-2",
        "@min-[1320px]/analytics:grid-cols-[minmax(0,340fr)_minmax(0,592fr)_minmax(0,388fr)]",
        "@min-[1320px]/analytics:[&>*]:min-h-[300px]",
        "@min-[1320px]/analytics:[@media(max-height:1000px)]:[&>*]:min-h-[276px]",
        // In the two-column range the distribution takes the whole second row;
        // the three-column template above puts it back in its own column.
        "@min-[900px]/analytics:[&>*:nth-child(3)]:col-span-2",
        "@min-[1320px]/analytics:[&>*:nth-child(3)]:col-span-1",
      ].join(" ")}
    >
      {children}
    </div>
  </div>
);
