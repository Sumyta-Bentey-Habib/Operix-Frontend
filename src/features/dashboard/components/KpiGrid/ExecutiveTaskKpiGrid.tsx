import { ExecutiveTaskKpiCard } from "./ExecutiveTaskKpiCard";
import type { ExecutiveTaskKpi } from "./executive-task-kpis";

/**
 * The Dashboard's primary four-card executive band (UI-D05-VP5-A).
 *
 * The column ladder is the VP2 ladder unchanged: it is measured against the band's
 * own container, not the viewport, so collapsing the sidebar (240px -> 72px) lets
 * the same four cards breathe instead of keeping an old column count. The
 * thresholds are the same 649px / 1077px content widths `ModernKpiGrid` uses, so
 * the executive row and the operational row break at exactly the same points.
 *
 * `container-type: inline-size` lives on the wrapper, never on the grid itself: a
 * container query cannot size the element it queries.
 *
 * The first card carries the reference's red border/wash. Emphasis is positional
 * (index 0), never derived from a metric or a status, so it cannot silently move
 * if a role's card order changes.
 */
export interface ExecutiveTaskKpiGridProps {
  kpis: ExecutiveTaskKpi[];
}

export const ExecutiveTaskKpiGrid = ({ kpis }: ExecutiveTaskKpiGridProps) => (
  <div className="@container/kpi w-full min-w-0">
    <div
      data-exec-kpi-band=""
      className="grid w-full grid-cols-1 gap-3.5 @min-[649px]/kpi:grid-cols-2 @min-[649px]/kpi:gap-4 @min-[1077px]/kpi:grid-cols-4"
    >
      {kpis.map((kpi, index) => (
        <ExecutiveTaskKpiCard key={kpi.key} kpi={kpi} emphasis={index === 0} />
      ))}
    </div>
  </div>
);
