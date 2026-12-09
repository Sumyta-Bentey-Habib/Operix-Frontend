import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { OperixDistributionRing } from "@/components/ui/OperixDistributionRing";
import type { StatusPieSvgProps } from "./KpiGrid.types";

/**
 * The Dashboard's status ring (UI-D05-C1c -> UI-FIDELITY-P2-D).
 *
 * The panel now draws the shared Kokonut-style dial instead of the older layered
 * donut: rounded caps, a real gap, a fixed marker and a rotatable band. The
 * approved premium surface (track, sheen, real centre total) is preserved, and
 * the nine statuses, their colours and their counts are untouched.
 *
 * Selection is presentation only: the dial calls `onHover`, which the panel uses
 * to highlight the matching legend row. No filter, request or count is changed.
 *
 * The adapter supplies the dashboard's own numbers. `slices` is still accepted so
 * the panel's legacy contract stays intact, but the flat ring derives its arcs
 * from the same `items` counts, which are the source of the paths anyway.
 */
export const StatusPieSvg = ({ items, total, hoveredKey, onHover }: StatusPieSvgProps) => (
  <OperixDistributionRing
    variant="flat"
    interactive
    statusRing
    segments={items}
    total={total}
    ariaLabel={`${total} ${DASHBOARD_STRINGS.charts.totalItems}`}
    centerLabel={DASHBOARD_STRINGS.charts.totalItems}
    activeKey={hoveredKey}
    onActiveChange={onHover}
    size={168}
    className="drop-shadow-[0_4px_12px_rgba(15,23,42,0.10)] dark:drop-shadow-[0_10px_22px_rgba(0,0,0,0.55)]"
  />
);
