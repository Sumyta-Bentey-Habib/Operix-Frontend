import { useId } from "react";
import type { StatusPieSvgProps } from "./KpiGrid.types";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";

/**
 * The donut ring (UI-D05-C1c, dimensional pass in UI-D05-C3-B6).
 *
 * Geometry stays data-driven: every coordinate, radius and path comes from
 * `KpiGrid.helpers`, and each slice colour stays a data-driven `fill` attribute.
 * Neither the slice maths nor the shares changed in B6 - only the surface.
 *
 * ## The five layers, bottom to top
 *
 * 1. **Inset channel** - an invisible-width ring slightly wider than the band,
 *    drawn in a dark tone, so the coloured band sits in a groove instead of
 *    floating on the card.
 * 2. **Slices** - the same paths as before, on their authoritative status colour.
 * 3. **Sheen** - one vertical white-to-black gradient stroked exactly over the
 *    band, which is what makes a flat ring read as a lit, rounded band. It is
 *    `pointer-events-none` so it can never swallow a hover.
 * 4. **Inner lip** - a hairline at the hole's mouth: dark in light mode, a light
 *    catch in dark mode.
 * 5. **Centre plate** - a recessed disc that carries the total.
 *
 * The channel, sheen, lip and plate are all `<circle>` elements, so the SVG still
 * contains exactly one `<path>` per populated status (and none at all when the
 * distribution is empty). That keeps the ring's shape count a function of the
 * data, which the existing tests assert.
 *
 * Gradient ids are derived from `useId`, so two charts on one page cannot share
 * a definition, and the id is stable between the server render and hydration.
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
}: StatusPieSvgProps) => {
  const bandWidth = outerR - innerR;
  const bandMid = (outerR + innerR) / 2;
  const hasSlices = total > 0;

  // React ids can contain characters that are awkward inside an IRI fragment.
  const instance = `status-ring-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const sheenId = `${instance}-sheen`;
  const plateId = `${instance}-plate`;

  return (
    <div
      data-status-ring=""
      className={[
        "relative flex size-[148px] max-w-full shrink-0 items-center justify-center",
        "@min-[470px]/status:size-[168px]",
        // The ring is the one element on this card that is meant to look raised,
        // so it carries a real (but restrained) cast shadow. Light mode gets a
        // soft slate shadow; dark mode gets a deeper one, because a black shadow
        // on a black canvas is invisible.
        "drop-shadow-[0_4px_12px_rgba(15,23,42,0.10)] dark:drop-shadow-[0_10px_22px_rgba(0,0,0,0.55)]",
      ].join(" ")}
    >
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
        <defs>
          <linearGradient id={sheenId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
            <stop offset="38%" stopColor="#ffffff" stopOpacity="0.06" />
            <stop offset="70%" stopColor="#000000" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.26" />
          </linearGradient>
          <radialGradient id={plateId} cx="50%" cy="38%" r="72%">
            <stop offset="60%" stopColor="#000000" stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.16" />
          </radialGradient>
        </defs>

        {/* 1. The groove the band sits in. */}
        <circle
          cx={cx}
          cy={cy}
          r={bandMid}
          fill="none"
          strokeWidth={bandWidth + 7}
          className="stroke-[rgba(15,23,42,0.10)] dark:stroke-[rgba(0,0,0,0.55)]"
        />

        {/* 2. The authoritative distribution. */}
        {hasSlices ? (
          slices.map((slice) => {
            const isHovered = hoveredKey === slice.key;
            return (
              <path
                key={slice.key}
                d={slice.pathD}
                fill={slice.color}
                opacity={hoveredKey && !isHovered ? 0.55 : 1}
                className={[
                  "cursor-pointer transition-[opacity,filter] duration-200",
                  "ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
                  isHovered ? "brightness-110" : "",
                ].join(" ")}
                onMouseEnter={() => onHover(slice.key)}
                onMouseLeave={() => onHover(null)}
              />
            );
          })
        ) : (
          /*
           * Measured zero: an empty slot, not a distribution. A neutral track
           * carries the donut's silhouette and a dashed centreline says "nothing
           * to plot yet", so this can never be mistaken for populated slices. The
           * dashes use butt caps and an explicit gap: round caps on a 25-unit
           * stroke would swell each dash into the next and fill the ring solid.
           */
          <>
            <circle
              cx={cx}
              cy={cy}
              r={bandMid}
              fill="none"
              strokeWidth={bandWidth}
              className="stroke-line"
            />
            <circle
              cx={cx}
              cy={cy}
              r={bandMid}
              fill="none"
              strokeWidth={3}
              strokeDasharray="7 7"
              className="stroke-line-strong"
            />
          </>
        )}

        {/* 3. The sheen. Only over a real distribution: lighting a dashed empty
            channel would read as a faint populated ring. */}
        {hasSlices ? (
          <circle
            cx={cx}
            cy={cy}
            r={bandMid}
            fill="none"
            stroke={`url(#${sheenId})`}
            strokeWidth={bandWidth}
            className="pointer-events-none"
          />
        ) : null}

        {/* 4. The hole's mouth. */}
        <circle
          cx={cx}
          cy={cy}
          r={innerR}
          fill="none"
          strokeWidth={2}
          className="stroke-[rgba(15,23,42,0.12)] dark:stroke-[rgba(255,255,255,0.10)]"
        />

        {/* 5. The recessed plate the total sits on: a surface one step off the
              card, plus a vignette so the hole reads as a hole in both themes. */}
        <circle
          cx={cx}
          cy={cy}
          r={innerR - 1.5}
          strokeWidth={1}
          className="fill-subtle stroke-[rgba(15,23,42,0.06)] dark:stroke-[rgba(255,255,255,0.05)]"
        />
        <circle cx={cx} cy={cy} r={innerR - 2} fill={`url(#${plateId})`} />
        <circle
          cx={cx}
          cy={cy}
          r={innerR - 2}
          fill="none"
          strokeWidth={2.5}
          className="stroke-[rgba(15,23,42,0.10)] dark:stroke-[rgba(0,0,0,0.45)]"
        />

        <text
          x={cx}
          y={cy - 3}
          textAnchor="middle"
          className="fill-ink text-[2rem] font-extrabold tracking-[-0.02em] tabular-nums"
        >
          {total}
        </text>
        <text
          x={cx}
          y={cy + 19}
          textAnchor="middle"
          className="fill-ink-muted text-[0.62rem] font-semibold tracking-[0.14em] uppercase"
        >
          {DASHBOARD_STRINGS.charts.totalItems}
        </text>
      </svg>
    </div>
  );
};
