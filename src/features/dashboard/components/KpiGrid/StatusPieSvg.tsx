import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { OperixDistributionRing } from "@/components/ui/OperixDistributionRing";
import type { StatusPieSvgProps } from "./KpiGrid.types";

/**
 * The Dashboard's donut ring (UI-D05-C1c, dimensional pass in UI-D05-C3-B6,
 * extracted into the shared ring in UI-LAYOUT-G1).
 *
 * The five layers, the geometry and the hover contract are unchanged; they now
 * live in `OperixDistributionRing`'s `raised` variant so the Tasks, Members and
 * KPI panels can draw the same family of ring. This adapter only supplies the
 * dashboard's own numbers: the pre-computed annulus paths, the total and the
 * centre caption.
 *
 * Gradient ids are still derived per instance inside the shared component, so
 * two charts on one page cannot share a definition, and the id stays stable
 * between the server render and hydration.
 */
export const StatusPieSvg = ({
  slices,
  total,
  hoveredKey,
  onHover,
  cx = 85,
  cy = 85,
  outerR = 84,
  innerR = 59,
}: StatusPieSvgProps) => (
  <OperixDistributionRing
    variant="raised"
    segments={[]}
    ariaLabel={`${total} ${DASHBOARD_STRINGS.charts.totalItems}`}
    centerLabel={DASHBOARD_STRINGS.charts.totalItems}
    geometry={{ cx, cy, outerR, innerR }}
    raisedSlices={slices.map((slice) => ({
      key: slice.key,
      color: slice.color,
      pathD: slice.pathD,
    }))}
    activeKey={hoveredKey}
    onActiveChange={onHover}
    total={total}
    className={[
      "relative flex size-[148px] max-w-full shrink-0 items-center justify-center",
      "@min-[310px]/status:size-[162px]",
      // The ring is the one element on this card that is meant to look raised,
      // so it carries a real (but restrained) cast shadow. Light mode gets a
      // soft slate shadow; dark mode gets a deeper one, because a black shadow
      // on a black canvas is invisible.
      "drop-shadow-[0_4px_12px_rgba(15,23,42,0.10)] dark:drop-shadow-[0_10px_22px_rgba(0,0,0,0.55)]",
    ].join(" ")}
  />
);
