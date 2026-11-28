import type { StatusPieSvgProps } from "./KpiGrid.types";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";

/**
 * The donut ring (UI-D05-C1c, styled with Tailwind in UI-D05-C1c-R2).
 *
 * Geometry stays data-driven: every coordinate, radius and path comes from
 * `KpiGrid.helpers`, and the slice colour stays a data-driven `fill` attribute.
 * Only presentation is utility-based, so the ring renders at 136px beside the
 * legend instead of 170px above it.
 */
export const StatusPieSvg = ({
  slices,
  total,
  hoveredKey,
  onHover,
  cx = 85,
  cy = 85,
  outerR = 72,
  innerR = 46,
}: StatusPieSvgProps) => {
  const activeSlice = slices.find((s) => s.key === hoveredKey);

  return (
    <div className="relative flex size-[136px] max-w-full shrink-0 items-center justify-center">
      {/*
       * Decorative: every slice value is printed in the legend beside it, and the
       * centre total is announced by the surrounding summary. Keeping the SVG out
       * of the accessibility tree avoids announcing the same numbers twice.
       */}
      <svg
        viewBox="0 0 170 170"
        className="size-full overflow-visible"
        aria-hidden="true"
        focusable="false"
      >
        {total === 0 ? (
          <circle
            cx={cx}
            cy={cy}
            r={(outerR + innerR) / 2}
            fill="none"
            stroke="var(--border-default)"
            strokeWidth={outerR - innerR}
            strokeDasharray="4 4"
          />
        ) : (
          slices.map((slice) => {
            const isHovered = hoveredKey === slice.key;
            return (
              <path
                key={slice.key}
                d={slice.pathD}
                fill={slice.color}
                opacity={hoveredKey && !isHovered ? 0.35 : 1}
                className="cursor-pointer transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
                style={{
                  transform: isHovered ? "scale(1.05)" : "scale(1)",
                  transformOrigin: `${cx}px ${cy}px`,
                }}
                onMouseEnter={() => onHover(slice.key)}
                onMouseLeave={() => onHover(null)}
              />
            );
          })
        )}
        <text
          x={cx}
          y={cy - 4}
          textAnchor="middle"
          className="fill-ink text-[1.85rem] font-extrabold"
        >
          {activeSlice ? activeSlice.count : total}
        </text>
        <text
          x={cx}
          y={cy + 16}
          textAnchor="middle"
          className="fill-ink-muted text-[0.78rem] font-bold tracking-[0.05em] uppercase"
        >
          {activeSlice ? activeSlice.label : DASHBOARD_STRINGS.charts.totalItems}
        </text>
      </svg>
    </div>
  );
};
