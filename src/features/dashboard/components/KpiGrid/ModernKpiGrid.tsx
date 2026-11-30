import type { ModernKpiGridProps } from "./KpiGrid.types";
import { ModernKpiCard } from "./ModernKpiCard";

/**
 * Four-card KPI band (UI-D05-C2, UI-D05-VP2).
 *
 * The column ladder is the one the retired module declared, but it is measured
 * against the band's own container instead of the viewport. The sidebar can be
 * expanded (240px) or collapsed (72px), so the same viewport leaves ~168px more
 * or less room for the cards; a viewport breakpoint would keep the old column
 * count after the sidebar released that width.
 *
 * Thresholds are the previous viewport values translated into live content
 * width, so the visual result at any given content width is unchanged:
 * - 649px: at a 681px viewport the sidebar is a drawer and the page padding is
 *   `sm:px-4`, i.e. 681 - 32 = 649px of content. Below that, one column.
 * - 1077px: at a 1381px viewport the expanded sidebar (240) plus `xl:px-8` (64)
 *   left 1077px, which is the widest layout that previously had to hold four
 *   cards. That stays the minimum for four columns, so no card gets narrower
 *   than the approved compact card.
 *
 * `container-type: inline-size` lives on the wrapper, never on the grid itself:
 * a container query cannot size the element it queries.
 *
 * UI-D05-C3-B4: the grid passes `emphasis` to the first card only. Position is the
 * one thing a card cannot know about itself, and the reference's red border/wash
 * is positional rather than semantic - keying it on a data attribute (e.g. the
 * badge type) would silently move the emphasis if a role's card order changed.
 */
export const ModernKpiGrid = ({ cards }: ModernKpiGridProps) => (
  <div className="@container/kpi w-full min-w-0">
    <div
      data-kpi-band=""
      className="grid w-full grid-cols-1 gap-3.5 @min-[649px]/kpi:grid-cols-2 @min-[649px]/kpi:gap-4 @min-[1077px]/kpi:grid-cols-4"
    >
      {cards.map((card, index) => (
        <ModernKpiCard key={card.title} card={card} emphasis={index === 0} />
      ))}
    </div>
  </div>
);
