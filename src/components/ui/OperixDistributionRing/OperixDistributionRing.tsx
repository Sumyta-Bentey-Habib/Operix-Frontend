"use client";

import { useId, useState } from "react";

/**
 * UI-LAYOUT-G1 - shared distribution ring.
 *
 * Adapted from Kokonut UI's Spending Ring card
 * (https://kokonutui.com/docs/cards/spending-ring, MIT, @dorianbaffier) into a
 * domain-neutral Operix visualisation:
 *
 * - the signature look is kept: rounded segment caps separated by a real gap, a
 *   restrained track behind the band, and a centre readout that follows the
 *   highlighted segment;
 * - the finance data model is gone: no currency, no monthly change, no demo
 *   categories. A segment is `{ key, label, count, colour }` and the caller owns
 *   the numbers;
 * - the spinning dial is deliberately *not* ported. Flicking a nine-status
 *   distribution around a marker makes it harder to read, so the ring is stable
 *   and selection is an explicit hover/focus, exactly as the batch allows;
 * - every value stays truthful: the centre prints the measured total until a
 *   segment is highlighted, then that segment's real count and its share of the
 *   same total. A zero total draws a neutral track and a genuine `0`, never a
 *   fabricated slice;
 * - all data stays readable without the interaction: callers keep their own
 *   legend list, and `describeSegments` adds a text breakdown for charts that
 *   do not have one.
 *
 * Tailwind CSS v4 utilities only - no CSS file, no `@apply`, no CSS-in-JS.
 */

export interface DistributionSegment {
  /** Stable data key (status, team id, designation...). */
  key: string;
  /** Human label; always rendered as text, never replaced by colour. */
  label: string;
  /** Real measured count. Negative and non-finite values are treated as 0. */
  count: number;
  /** Semantic colour for the segment and its legend dot (any CSS colour). */
  color: string;
}

export interface OperixDistributionRingProps {
  segments: DistributionSegment[];
  /** Caption under the value, e.g. "Total tasks" or "Members". */
  centerLabel: string;
  /** Accessible name for the whole figure. */
  ariaLabel: string;
  /** Rendered diameter of the flat ring, in px. */
  size?: number;
  /**
   * `flat` (default) is the rounded, gapped band used by the Tasks, Members and
   * KPI panels. `raised` is the layered band the Dashboard's status donut has
   * always drawn, kept so that approved panel is not restyled.
   */
  variant?: "flat" | "raised";
  /** Geometry for `raised`; ignored by `flat`. */
  geometry?: { cx: number; cy: number; outerR: number; innerR: number };
  /** Controlled highlight. Omit to let the ring manage its own. */
  activeKey?: string | null;
  onActiveChange?: (key: string | null) => void;
  /** `raised` only: the pre-computed annulus paths from the caller. */
  raisedSlices?: Array<{ key: string; color: string; pathD: string }>;
  /** Print a text breakdown for charts whose legend does not already list it. */
  describeSegments?: boolean;
  /**
   * No measurement exists (loading, out of scope, failed read). The ring draws a
   * neutral track and `—`, so an unknown value can never be read as a zero.
   */
  unavailable?: boolean;
  /**
   * Override the centre total. The `raised` variant receives pre-computed paths
   * instead of counts, so its caller supplies the number the panel already
   * printed. Omit for `flat`, where the total is the sum of the segments.
   */
  total?: number;
  className?: string;
}

const DEFAULT_GEOMETRY = { cx: 85, cy: 85, outerR: 84, innerR: 59 };

/** Percent of the circumference left empty between two segments. */
const GAP = 2.4;

const safeCount = (value: number): number => (Number.isFinite(value) ? Math.max(0, value) : 0);
const formatValue = (value: number): string => Math.round(value).toLocaleString();

/** A point on the ring: 0deg at the top, angles running clockwise. */
function polar(deg: number, radius: number, cx: number, cy: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [cx + radius * Math.sin(rad), cy - radius * Math.cos(rad)];
}

/** One stroked arc, with the endpoints inscribed so the round caps sit inside. */
function arcPath(from: number, to: number, radius: number, cx: number, cy: number): string {
  const [x0, y0] = polar(from, radius, cx, cy);
  const [x1, y1] = polar(to, radius, cx, cy);
  const large = to - from > 180 ? 1 : 0;
  return `M${x0.toFixed(3)} ${y0.toFixed(3)} A${radius} ${radius} 0 ${large} 1 ${x1.toFixed(3)} ${y1.toFixed(3)}`;
}

export function OperixDistributionRing({
  segments,
  centerLabel,
  ariaLabel,
  size = 132,
  variant = "flat",
  geometry,
  activeKey,
  onActiveChange,
  raisedSlices,
  describeSegments = false,
  unavailable = false,
  total: totalOverride,
  className,
}: OperixDistributionRingProps) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const instance = `ring-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  /*
   * Only positive counts can be drawn: a zero-count category is a real zero, but
   * it has no arc, and a negative angle would break the path. Its share is still
   * printed by the caller's legend, and the total below is the sum of the same
   * measured counts.
   */
  const drawable = segments.filter((segment) => safeCount(segment.count) > 0);
  const measuredTotal = drawable.reduce((sum, segment) => sum + safeCount(segment.count), 0);
  const total = totalOverride ?? measuredTotal;

  const highlight = activeKey === undefined ? hoveredKey : activeKey;
  const setHighlight =
    onActiveChange ?? (activeKey === undefined ? setHoveredKey : () => undefined);

  const active = highlight ? drawable.find((segment) => segment.key === highlight) : undefined;
  const activeShare = active && total > 0 ? (safeCount(active.count) / total) * 100 : null;

  const describe = describeSegments ? (
    <ul className="sr-only">
      {segments.map((segment) => (
        <li key={segment.key}>
          {segment.label}: {formatValue(segment.count)}
          {total > 0 ? ` (${Math.round((safeCount(segment.count) / total) * 100)}%)` : null}
        </li>
      ))}
    </ul>
  ) : null;

  if (variant === "raised") {
    return (
      <RaisedRing
        slices={raisedSlices ?? []}
        total={total}
        centerLabel={centerLabel}
        ariaLabel={ariaLabel}
        geometry={geometry ?? DEFAULT_GEOMETRY}
        highlight={highlight}
        onHighlight={setHighlight}
        instance={instance}
        className={className}
      />
    );
  }

  const centre = size / 2;
  const radius = centre - 13;
  const strokeWidth = 17;
  const hasBand = total > 0 && drawable.length > 0;

  /*
   * Each arc's start angle is the cumulative share of the segments before it,
   * accumulated functionally so nothing is mutated during render.
   */
  const single = drawable.length === 1;
  // A lone segment owns the whole ring, so it is drawn as a circle: an arc of
  // exactly 360 degrees has coincident endpoints and renders nothing.
  const arcs = drawable.reduce<{
    list: Array<{
      segment: DistributionSegment;
      single: boolean;
      from: number;
      to: number;
      share: number;
    }>;
    cursor: number;
  }>(
    (acc, segment) => {
      const sweep = (safeCount(segment.count) / total) * 100;
      // The gap is a share of the whole circle, so it is clamped to this
      // segment's own sweep: a 1% status must not be inset by a 2.4% gap and
      // invert its arc.
      const inset = single ? 0 : Math.min(GAP / 2, sweep / 4);
      return {
        cursor: acc.cursor + sweep,
        list: [
          ...acc.list,
          {
            segment,
            single,
            from: (acc.cursor + inset) * 3.6,
            to: (acc.cursor + sweep - inset) * 3.6,
            share: sweep,
          },
        ],
      };
    },
    { list: [], cursor: 0 },
  ).list;

  return (
    <div
      data-distribution-ring=""
      data-ring-total={total}
      className={["relative grid shrink-0 place-items-center", className].filter(Boolean).join(" ")}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="absolute inset-0 size-full"
        aria-hidden="true"
      >
        {/* The track a measured band sits on, and the neutral ring of a zero. */}
        <circle
          cx={centre}
          cy={centre}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-line-strong dark:stroke-[#303032]"
        />
        {hasBand ? (
          <>
            <defs>
              <linearGradient id={`${instance}-sheen`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.3" />
                <stop offset="45%" stopColor="#ffffff" stopOpacity="0.04" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
              </linearGradient>
            </defs>
            {arcs.map(({ segment, single, from, to }) =>
              single ? (
                <circle
                  key={segment.key}
                  cx={centre}
                  cy={centre}
                  r={radius}
                  fill="none"
                  strokeWidth={strokeWidth}
                  stroke={segment.color}
                  strokeDasharray={`${(safeCount(segment.count) / total) * 2 * Math.PI * radius} ${
                    2 * Math.PI * radius
                  }`}
                  strokeLinecap="round"
                  className="cursor-pointer transition-[opacity,stroke-width] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none"
                  onMouseEnter={() => setHighlight(segment.key)}
                  onMouseLeave={() => setHighlight(null)}
                />
              ) : (
                <path
                  key={segment.key}
                  d={arcPath(from, to, radius, centre, centre)}
                  fill="none"
                  strokeWidth={highlight === segment.key ? strokeWidth + 4 : strokeWidth}
                  stroke={segment.color}
                  strokeLinecap="round"
                  className={[
                    "cursor-pointer transition-[opacity,stroke-width] duration-200",
                    "ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
                    highlight && highlight !== segment.key ? "opacity-40" : "opacity-100",
                  ].join(" ")}
                  onMouseEnter={() => setHighlight(segment.key)}
                  onMouseLeave={() => setHighlight(null)}
                />
              ),
            )}
            {/* A light catch over the band, so the ring reads as a rounded edge. */}
            <circle
              cx={centre}
              cy={centre}
              r={radius}
              fill="none"
              strokeWidth={strokeWidth}
              stroke={`url(#${instance}-sheen)`}
              className="pointer-events-none"
            />
          </>
        ) : null}
      </svg>

      <div className="pointer-events-none relative grid place-items-center text-center leading-tight">
        {active ? (
          <>
            <span className="flex items-center gap-1 text-[0.6rem] font-semibold text-ink-secondary">
              <span
                aria-hidden="true"
                className="size-1.5 rounded-full"
                style={{ backgroundColor: active.color }}
              />
              <span className="max-w-[7.5rem] truncate">{active.label}</span>
            </span>
            <strong className="text-xl leading-tight font-bold tabular-nums text-ink">
              {formatValue(safeCount(active.count))}
            </strong>
            <span className="text-[0.6rem] text-ink-secondary tabular-nums">
              {activeShare === null ? "—" : `${Math.round(activeShare)}%`}
            </span>
          </>
        ) : (
          <>
            <strong className="text-2xl leading-none font-bold tabular-nums text-ink">
              {unavailable ? "—" : formatValue(total)}
            </strong>
            <span className="mt-0.5 text-[0.62rem] font-medium text-ink-secondary">
              {unavailable ? centerLabel : total === 0 ? "Nothing measured" : centerLabel}
            </span>
          </>
        )}
      </div>

      {describe}
      <span className="sr-only">{ariaLabel}</span>
    </div>
  );
}

/**
 * The layered ring (UI-D05-C3-B6 geometry). Kept numerically identical to the
 * Dashboard's approved donut: groove, slices, sheen, inner lip and the recessed
 * plate the total sits on, in that order.
 */
function RaisedRing({
  slices,
  total,
  centerLabel,
  ariaLabel,
  geometry,
  highlight,
  onHighlight,
  instance,
  className,
}: {
  slices: Array<{ key: string; color: string; pathD: string }>;
  total: number;
  centerLabel: string;
  ariaLabel: string;
  geometry: { cx: number; cy: number; outerR: number; innerR: number };
  highlight: string | null;
  onHighlight: (key: string | null) => void;
  instance: string;
  className?: string;
}) {
  const { cx, cy, outerR, innerR } = geometry;
  const bandWidth = outerR - innerR;
  const bandMid = (outerR + innerR) / 2;
  const hasSlices = total > 0 && slices.length > 0;

  return (
    <div
      data-status-ring=""
      data-distribution-ring="raised"
      data-ring-total={total}
      className={className}
    >
      <svg
        viewBox={`0 0 ${cx * 2} ${cy * 2}`}
        className="size-full overflow-visible"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id={`${instance}-sheen`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
            <stop offset="38%" stopColor="#ffffff" stopOpacity="0.06" />
            <stop offset="70%" stopColor="#000000" stopOpacity="0.05" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.26" />
          </linearGradient>
          <radialGradient id={`${instance}-plate`} cx="50%" cy="38%" r="72%">
            <stop offset="60%" stopColor="#000000" stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.16" />
          </radialGradient>
        </defs>

        <circle
          cx={cx}
          cy={cy}
          r={bandMid}
          fill="none"
          strokeWidth={bandWidth + 7}
          className="stroke-[rgba(15,23,42,0.10)] dark:stroke-[rgba(0,0,0,0.55)]"
        />

        {hasSlices ? (
          slices.map((slice) => {
            const isHighlighted = highlight === slice.key;
            return (
              <path
                key={slice.key}
                d={slice.pathD}
                fill={slice.color}
                opacity={highlight && !isHighlighted ? 0.55 : 1}
                className={[
                  "cursor-pointer transition-[opacity,filter] duration-200",
                  "ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none",
                  isHighlighted ? "brightness-110" : "",
                ].join(" ")}
                onMouseEnter={() => onHighlight(slice.key)}
                onMouseLeave={() => onHighlight(null)}
              />
            );
          })
        ) : (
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

        {hasSlices ? (
          <circle
            cx={cx}
            cy={cy}
            r={bandMid}
            fill="none"
            stroke={`url(#${instance}-sheen)`}
            strokeWidth={bandWidth}
            className="pointer-events-none"
          />
        ) : null}

        <circle
          cx={cx}
          cy={cy}
          r={innerR}
          fill="none"
          strokeWidth={2}
          className="stroke-[rgba(15,23,42,0.12)] dark:stroke-[rgba(255,255,255,0.10)]"
        />

        <circle
          cx={cx}
          cy={cy}
          r={innerR - 1.5}
          strokeWidth={1}
          className="fill-subtle stroke-[rgba(15,23,42,0.06)] dark:stroke-[rgba(255,255,255,0.05)]"
        />
        <circle cx={cx} cy={cy} r={innerR - 2} fill={`url(#${instance}-plate)`} />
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
          className="fill-ink text-[1.8rem] font-bold tabular-nums"
        >
          {total}
        </text>
        <text
          x={cx}
          y={cy + 19}
          textAnchor="middle"
          className="fill-ink-secondary text-[0.82rem] font-medium"
        >
          {centerLabel}
        </text>
      </svg>
      <span className="sr-only">{ariaLabel}</span>
    </div>
  );
}
