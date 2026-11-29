import type { ModernKpiGridProps } from "./KpiGrid.types";
import { ModernKpiCard } from "./ModernKpiCard";

/**
 * Four-card KPI band (UI-D05-C2).
 *
 * The column ladder is the one the retired module declared, expressed as
 * Tailwind utilities: one column on a phone, two columns once there is room for
 * a readable card, four across only when the dashboard can actually hold four
 * (the shell sidebar consumes ~310px of the viewport, so the four-column case
 * starts well above a tablet width).
 */
export const ModernKpiGrid = ({ cards }: ModernKpiGridProps) => (
  <div
    data-kpi-band=""
    className="grid w-full grid-cols-1 gap-3.5 min-[681px]:grid-cols-2 min-[681px]:gap-4 min-[1381px]:grid-cols-4"
  >
    {cards.map((card) => (
      <ModernKpiCard key={card.title} card={card} />
    ))}
  </div>
);
