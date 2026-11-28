import type { StatusPieLegendItemProps } from "./KpiGrid.types";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";

/**
 * One status row (UI-D05-C1c, styled with Tailwind in UI-D05-C1c-R2).
 *
 * Layout only: the label, the count and the percentage are the same values in the
 * same order as before, but on a single ~22px line instead of a two-line 55px tile
 * with its own border, surface and hover translate. Nine of those tiles were 559px
 * of the analytical row.
 *
 * The colour dot repeats the slice colour and is decorative - the status name is
 * always spelled out, so nothing is communicated by colour alone. The slice colour
 * itself stays a data-driven inline value; every other property is a utility.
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
      className={`flex min-w-0 items-center gap-2 rounded-lg px-1.5 py-[3px] transition-colors duration-150 hover:bg-subtle motion-reduce:transition-none ${
        isHovered ? "bg-subtle" : ""
      }`}
      onMouseEnter={() => onHover(item.key)}
      onMouseLeave={() => onHover(null)}
    >
      <span
        className="size-2 shrink-0 rounded-full"
        style={{ backgroundColor: item.color }}
        aria-hidden="true"
      />
      <span className="min-w-0 flex-1 truncate text-[0.72rem] font-semibold tracking-[0.01em] text-ink uppercase">
        {item.label}
      </span>
      <span className="shrink-0 text-[0.7rem] font-medium text-ink-muted tabular-nums">
        {item.count}{" "}
        {item.count === 1 ? DASHBOARD_STRINGS.units.task : DASHBOARD_STRINGS.units.tasks}
      </span>
      <span
        className={`min-w-8 shrink-0 text-right text-[0.72rem] tabular-nums ${
          hasCount ? "font-extrabold" : "font-bold text-ink-secondary"
        }`}
        style={hasCount ? { color: item.color } : undefined}
      >
        {percentage}%
      </span>
    </li>
  );
};
