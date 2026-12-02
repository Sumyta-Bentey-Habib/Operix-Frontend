import type { StatusPieLegendItemProps } from "./KpiGrid.types";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";

/**
 * One status row (UI-D05-C1c, refined in UI-D05-C3-B6).
 *
 * Layout only: the label, the count and the percentage are the same values in the
 * same order as before, on one line. B6 tightened the row's horizontal padding so
 * the ring could grow by 12px without the longest label ("REVISION REQUIRED")
 * losing a character, and strengthened the count so the numeric pair reads as a
 * single right-aligned column.
 *
 * The colour dot repeats the slice colour. It is decorative and it is never the
 * only signal: every status name is spelled out in full, and the full label stays
 * in the DOM even if a very long name ever ellipsises.
 */
export const StatusPieLegendItem = ({
  item,
  percentage,
  isHovered,
  onHover,
}: StatusPieLegendItemProps) => {
  const hasCount = item.count > 0;

  return (
    <li
      className={`flex min-w-0 items-center gap-1.5 @max-[360px]/status:gap-1 rounded-lg px-0.5 py-[2px] leading-tight transition-colors duration-150 hover:bg-subtle motion-reduce:transition-none ${
        isHovered ? "bg-subtle" : ""
      }`}
      onMouseEnter={() => onHover(item.key)}
      onMouseLeave={() => onHover(null)}
    >
      <span
        className="size-2 shrink-0 rounded-full ring-1 ring-white/25 ring-inset"
        style={{ backgroundColor: item.color }}
        aria-hidden="true"
      />
      <span className="min-w-0 flex-1 text-[0.78rem] leading-tight wrap-anywhere text-ink">
        {item.label}
      </span>
      {/* The column is a count of tasks by construction, so the unit is spoken, not repeated. */}
      <span
        data-status-legend-count=""
        className={`min-w-6 shrink-0 @max-[360px]/status:min-w-5 text-right text-[0.8rem] font-bold tabular-nums ${
          hasCount ? "text-ink" : "text-ink-muted"
        }`}
      >
        {item.count}
        <span className="sr-only">
          {" "}
          {item.count === 1 ? DASHBOARD_STRINGS.units.task : DASHBOARD_STRINGS.units.tasks}
        </span>
      </span>
      <span
        className={`min-w-8 shrink-0 @max-[360px]/status:min-w-7 text-right text-[0.8rem] font-medium tabular-nums ${
          hasCount ? "text-ink-secondary" : "text-ink-muted"
        }`}
      >
        {percentage}%
      </span>
    </li>
  );
};
