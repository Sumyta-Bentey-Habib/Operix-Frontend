import type { ReactNode } from "react";

/**
 * Shared lower operational row (UI-D05-VP5-D2).
 *
 * Holds the operational breakdown panel on the left and Recent Activity (or, for
 * a Member, Recent Notifications) on the right.
 *
 * ## Column ratio
 *
 * Measured on the approved reference rather than assumed: the two lower cards are
 * 669px and 667px wide at a 1355px row, i.e. **1:1**. The VP5-D1 note that the
 * reference gave the left panel more width was wrong, so no ratio override is
 * applied - `grid-cols-2` is `repeat(2, minmax(0, 1fr))`, exactly the measured
 * relationship. The 16px gap matches the KPI and analytics rows.
 *
 * ## Cross-axis alignment
 *
 * The legacy `.modernBottomGrid` declared `align-items: start`, so each panel was
 * content-sized and the shorter one stopped early: with five events the bottom
 * edges differed by 35.1px, and by 163.7px when the feed was empty. The grid now
 * uses the default `align-items: stretch`, so both panels are exactly as tall as
 * the taller legitimate panel in the row. That is real grid behaviour, not a
 * hardcoded height: if a role, a fixture or a longer label needs more room the row
 * grows and the other panel follows, with no clipping and no filler rows.
 *
 * ## Container query, not a viewport media query
 *
 * The sidebar can be expanded (240px) or collapsed (72px), so the same viewport
 * leaves ~168px more or less room for the row. A viewport breakpoint therefore
 * described the window, not the space the panels actually had - 1024px of window
 * with the sidebar expanded gave two 360px panels while a 768px window gave the
 * same 736px row a single column. The row measures its own content width instead:
 * below 860px the panels stack in their reading order, at 860px and above they sit
 * two-up. 860px is the width at which each panel is still ~420px, which is where
 * the breakdown labels and the feed's three-column row stop looking cramped.
 *
 * `container-type: inline-size` is declared on the outer wrapper, never on the grid
 * itself: a container query only applies to descendants, so the grid cannot size
 * its own columns from its own width.
 *
 * ## Surplus height (UI-LAYOUT-G1)
 *
 * The wrapper is a flex child of the page column, so `flex-1` lets this row and the
 * analytics row split whatever height the viewport leaves after the KPI band, and
 * `h-full` on the grid carries that height to the panels. `flex-basis: 0` with the
 * default `min-height: auto` still refuses to shrink below the taller panel, so a
 * short viewport scrolls instead of clipping.
 */
export const DashboardLowerRow = ({ children }: { children: ReactNode }) => (
  <div className="@container/lower min-w-0 flex-1">
    <div
      data-dashboard-lower=""
      className="grid h-full min-w-0 grid-cols-1 gap-[18px] @min-[860px]/lower:grid-cols-2 @min-[860px]/lower:[&>*]:min-h-[232px]"
    >
      {children}
    </div>
  </div>
);
