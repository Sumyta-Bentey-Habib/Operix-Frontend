"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

/**
 * UI-LAYOUT-G1 / UI-FIDELITY-P2-D - shared distribution ring.
 *
 * Adapted from Kokonut UI's Spending Ring card
 * (https://kokonutui.com/docs/cards/spending-ring, MIT, @dorianbaffier) into a
 * domain-neutral Operix visualisation:
 *
 * - the signature look is kept: rounded segment caps separated by a real gap, a
 *   restrained track, a fixed marker and a centre readout that follows the
 *   highlighted segment;
 * - the finance data model is gone: no currency, no monthly change, no demo
 *   categories. A segment is `{ key, label, count, colour }` and the caller owns
 *   the numbers;
 * - `interactive` brings back the reference's **dial**: drag the ring (or use the
 *   keyboard) and it settles with one category under the marker. It never spins on
 *   its own, ignores input under `prefers-reduced-motion`, and changes only
 *   presentation - never a count, filter or request;
 * - every value stays truthful: the centre prints the measured total until a
 *   segment is selected, then that segment's real count and share of the same
 *   total. A zero total draws a neutral track and a genuine `0`, never a
 *   fabricated slice;
 * - all data stays readable without the interaction: callers keep their own
 *   legend list, and `describeSegments` adds a text breakdown for charts that do
 *   not have one.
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
   * `flat` (default) is the rounded, gapped band used on every panel. `raised`
   * is the older layered band, kept for any consumer that still opts into it.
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
  /** Enable the reference's drag/keyboard dial. Defaults to false. */
  interactive?: boolean;
  /** Mark the root as the dashboard status ring for structural tests/tools. */
  statusRing?: boolean;
  className?: string;
}

const DEFAULT_GEOMETRY = { cx: 85, cy: 85, outerR: 84, innerR: 59 };

/** Degrees of circumference left empty between two segments (Kokonut's 2.4). */
const GAP = 2.4;
/** Spring constants for the dial: rate in rad/s and damping ratio. */
const RATE = 11;
const DAMPING = 0.78;
/** How far a flick is projected when choosing where it lands, in seconds. */
const PROJECT = 0.2;
/** Movement under this many pixels is a tap, not a spin. */
const TAP_SLOP = 5;

const safeCount = (value: number): number => (Number.isFinite(value) ? Math.max(0, value) : 0);
const formatValue = (value: number): string => Math.round(value).toLocaleString();
const wrap = (deg: number): number => ((((deg + 180) % 360) + 360) % 360) - 180;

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

interface Span {
  segment: DistributionSegment;
  from: number;
  to: number;
  mid: number;
  sweep: number;
}

/** The segment whose span covers an angle (0 at the marker, clockwise). */
function spanAt(spans: readonly Span[], deg: number): number {
  const angle = ((deg % 360) + 360) % 360;
  const index = spans.findIndex((span) => angle >= span.from && angle < span.to);
  return index === -1 ? 0 : index;
}

/** One step of a damped spring, in small slices for stability. */
function springStep(state: { a: number; v: number }, target: number, dt: number): boolean {
  const slices = Math.ceil(dt / (1 / 240));
  const h = dt / slices;
  for (let i = 0; i < slices; i += 1) {
    const accel = -RATE * RATE * (state.a - target) - 2 * DAMPING * RATE * state.v;
    state.v += accel * h;
    state.a += state.v * h;
  }
  return Math.abs(state.a - target) < 0.05 && Math.abs(state.v) < 2;
}

const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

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
  interactive = false,
  statusRing = false,
  className,
}: OperixDistributionRingProps) {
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
        highlight={activeKey ?? null}
        onHighlight={onActiveChange ?? (() => undefined)}
        instance={instance}
        className={className}
      />
    );
  }

  return (
    <FlatRing
      spans={buildSpans(drawable, total)}
      drawable={drawable}
      total={total}
      size={size}
      centerLabel={centerLabel}
      ariaLabel={ariaLabel}
      unavailable={unavailable}
      activeKey={activeKey}
      onActiveChange={onActiveChange}
      interactive={interactive}
      statusRing={statusRing}
      describe={describe}
      className={className}
      instance={instance}
    />
  );
}

function buildSpans(drawable: DistributionSegment[], total: number): Span[] {
  if (total <= 0 || drawable.length === 0) return [];
  const single = drawable.length === 1;
  let cursor = 0;
  return drawable.map((segment) => {
    const sweep = (safeCount(segment.count) / total) * 360;
    const from = cursor;
    cursor += sweep;
    // The gap is clamped to this segment's own sweep so a 1% status cannot be
    // inset by the full gap and invert its arc.
    const inset = single ? 0 : Math.min(GAP / 2, sweep / 4);
    return {
      segment,
      from: from + inset,
      to: from + sweep - inset,
      mid: from + sweep / 2,
      sweep,
    };
  });
}

function FlatRing({
  spans,
  drawable,
  total,
  size,
  centerLabel,
  ariaLabel,
  unavailable,
  activeKey,
  onActiveChange,
  interactive,
  statusRing,
  describe,
  className,
  instance,
}: {
  spans: Span[];
  drawable: DistributionSegment[];
  total: number;
  size: number;
  centerLabel: string;
  ariaLabel: string;
  unavailable: boolean;
  activeKey: string | null | undefined;
  onActiveChange?: (key: string | null) => void;
  interactive: boolean;
  statusRing: boolean;
  describe: React.ReactNode;
  className?: string;
  instance: string;
}) {
  const centre = size / 2;
  const radius = centre - 13;
  const strokeWidth = 17;
  const hasBand = total > 0 && spans.length > 0;
  const single = drawable.length === 1;

  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);

  const groupRef = useRef<SVGGElement | null>(null);
  const sim = useRef({
    a: 0,
    v: 0,
    target: 0,
    raf: 0,
    last: 0,
    drag: null as null | {
      id: number;
      angle: number;
      time: number;
      moved: number;
      x: number;
      y: number;
    },
  });

  const spansRef = useRef(spans);
  const selectedIndexRef = useRef<number | null>(null);

  const paint = useCallback(() => {
    groupRef.current?.setAttribute(
      "transform",
      `rotate(${sim.current.a.toFixed(3)} ${centre} ${centre})`,
    );
  }, [centre]);

  const commitSelection = useCallback(
    (index: number | null) => {
      const key = index === null ? null : (spans[index]?.segment.key ?? null);
      setSelectedIndex(index);
      setSelectedKey(key);
      selectedIndexRef.current = index;
      onActiveChange?.(key);
    },
    [onActiveChange, spans],
  );

  const tick = useCallback(
    function step(now: number) {
      const s = sim.current;
      s.raf = 0;
      if (s.drag) return;
      const dt = s.last ? Math.min((now - s.last) / 1000, 1 / 30) : 1 / 60;
      s.last = now;
      const state = { a: s.a, v: s.v };
      const settled = springStep(state, s.target, dt);
      s.a = settled ? s.target : state.a;
      s.v = settled ? 0 : state.v;
      paint();
      if (settled) {
        s.last = 0;
      } else {
        s.raf = requestAnimationFrame(step);
      }
    },
    [paint],
  );

  const settleTo = useCallback(
    (index: number, rest = sim.current.a) => {
      const s = sim.current;
      const goal = -(spans[index]?.mid ?? 0);
      s.target = rest + wrap(goal - rest);
      s.v = 0;
      commitSelection(index);
      if (prefersReducedMotion()) {
        s.a = s.target;
        paint();
        return;
      }
      if (!s.raf) {
        s.last = 0;
        s.raf = requestAnimationFrame(tick);
      }
    },
    [commitSelection, paint, spans, tick],
  );

  useEffect(() => () => cancelAnimationFrame(sim.current.raf), []);

  // Keep the chosen category under the marker if the data changes underneath it.
  const spansKey = spans.map((span) => `${span.from.toFixed(2)}-${span.to.toFixed(2)}`).join("|");
  useEffect(() => {
    spansRef.current = spans;
  });
  useEffect(() => {
    selectedIndexRef.current = selectedIndex;
  }, [selectedIndex]);
  useEffect(() => {
    if (!interactive) return;
    const index = selectedIndexRef.current;
    if (index === null) return;
    const current = spansRef.current;
    const goal = -(current[Math.min(index, current.length - 1)]?.mid ?? 0);
    sim.current.a = goal;
    sim.current.target = goal;
    sim.current.v = 0;
    paint();
  }, [interactive, spansKey, paint]);

  const pointerAngle = (event: React.PointerEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left - rect.width / 2;
    const y = event.clientY - rect.top - rect.height / 2;
    return (Math.atan2(x, -y) * 180) / Math.PI;
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!interactive || spans.length === 0) return;
    const s = sim.current;
    if (s.drag || (event.pointerType === "mouse" && event.button !== 0)) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    cancelAnimationFrame(s.raf);
    s.raf = 0;
    s.v = 0;
    s.drag = {
      id: event.pointerId,
      angle: pointerAngle(event),
      time: event.timeStamp,
      moved: 0,
      x: event.clientX,
      y: event.clientY,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const s = sim.current;
    const drag = s.drag;
    if (!interactive || !drag || drag.id !== event.pointerId) return;
    drag.moved = Math.max(drag.moved, Math.hypot(event.clientX - drag.x, event.clientY - drag.y));
    if (drag.moved < TAP_SLOP) return;
    const angle = pointerAngle(event);
    const delta = wrap(angle - drag.angle);
    const dt = Math.max((event.timeStamp - drag.time) / 1000, 1 / 240);
    s.a += delta;
    s.v = s.v * 0.6 + (delta / dt) * 0.4;
    drag.angle = angle;
    drag.time = event.timeStamp;
    setDragging(true);
    paint();
    // The readout follows whatever passes the marker while the ring coasts.
    const index = spanAt(spans, -s.a);
    if (spans[index]?.segment.key !== selectedKey) {
      commitSelection(index);
    }
  };

  const release = (event: React.PointerEvent<HTMLDivElement>) => {
    const s = sim.current;
    const drag = s.drag;
    if (!drag || drag.id !== event.pointerId) return;
    s.drag = null;
    setDragging(false);
    if (spans.length === 0) return;

    if (drag.moved < TAP_SLOP) {
      // A tap inside the band selects the slice under the finger; the middle is
      // only a readout.
      const rect = event.currentTarget.getBoundingClientRect();
      const r = Math.hypot(
        event.clientX - rect.left - rect.width / 2,
        event.clientY - rect.top - rect.height / 2,
      );
      if (r > (centre - strokeWidth / 2) * (rect.width / size)) {
        settleTo(spanAt(spans, pointerAngle(event) - s.a));
      }
      return;
    }

    if (event.timeStamp - drag.time > 80) s.v = 0;
    s.v = Math.max(-1440, Math.min(1440, s.v));
    const rest = s.a + s.v * PROJECT;
    settleTo(spanAt(spans, -rest), rest);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (!interactive || spans.length === 0) return;
    const current = selectedIndex ?? null;
    const step: Record<string, number> = {
      ArrowRight: 1,
      ArrowDown: 1,
      ArrowLeft: -1,
      ArrowUp: -1,
    };
    let next: number | null = null;
    if (event.key in step) {
      next =
        current === null
          ? step[event.key] > 0
            ? 0
            : spans.length - 1
          : (current + step[event.key] + spans.length) % spans.length;
    } else if (event.key === "Home") {
      next = 0;
    } else if (event.key === "End") {
      next = spans.length - 1;
    } else if (event.key === "Escape") {
      event.preventDefault();
      setSelectedIndex(null);
      setSelectedKey(null);
      onActiveChange?.(null);
      return;
    }
    if (next !== null) {
      event.preventDefault();
      settleTo(next);
    }
  };

  // For interactive rings the caller's key (legend hover) wins, then the dial's
  // own selection. Non-interactive rings keep their local hover behaviour.
  const resolvedKey = interactive
    ? (activeKey ?? selectedKey)
    : activeKey !== undefined
      ? activeKey
      : hoveredKey;
  const active = resolvedKey ? drawable.find((segment) => segment.key === resolvedKey) : undefined;
  const activeShare = active && total > 0 ? (safeCount(active.count) / total) * 100 : null;
  const activeIndex = active ? drawable.findIndex((segment) => segment.key === active.key) : -1;

  const interactiveProps = interactive
    ? {
        role: "slider" as const,
        tabIndex: 0,
        "aria-label": `${ariaLabel}. Use the arrow keys to turn the ring.`,
        "aria-valuemin": 1,
        "aria-valuemax": drawable.length,
        "aria-valuenow": (selectedIndex ?? 0) + 1,
        "aria-valuetext": active ? `${active.label}, ${formatValue(active.count)}` : centerLabel,
        onKeyDown: handleKeyDown,
        onPointerDown: handlePointerDown,
        onPointerMove: handlePointerMove,
        onPointerUp: release,
        onPointerCancel: release,
        onLostPointerCapture: release,
      }
    : {};

  const group = (
    <g ref={groupRef} data-ring-rotation="">
      {single && drawable[0] ? (
        <circle
          cx={centre}
          cy={centre}
          r={radius}
          fill="none"
          stroke={drawable[0].color}
          strokeWidth={interactive && activeIndex >= 0 ? strokeWidth + 8 : strokeWidth}
          strokeLinecap="round"
          className="transition-[stroke-width] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none"
        />
      ) : (
        spans.map((span) => {
          const isOn = activeIndex >= 0 ? span.segment.key === active?.key : false;
          return (
            <path
              key={span.segment.key}
              d={arcPath(span.from, span.to, radius, centre, centre)}
              fill="none"
              stroke={span.segment.color}
              strokeWidth={interactive && isOn ? strokeWidth + 8 : strokeWidth}
              strokeLinecap="round"
              opacity={interactive && activeIndex >= 0 && !isOn ? 0.45 : 1}
              className={[
                "transition-[stroke-width,opacity] duration-200",
                "ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
                interactive ? "cursor-grab" : "cursor-pointer",
              ].join(" ")}
              onMouseEnter={interactive ? undefined : () => setHoveredKey(span.segment.key)}
              onMouseLeave={interactive ? undefined : () => setHoveredKey(null)}
            />
          );
        })
      )}
    </g>
  );

  return (
    <div
      data-distribution-ring=""
      data-ring-total={total}
      {...(statusRing ? { "data-status-ring": "" } : {})}
      {...(interactive ? { "data-ring-interactive": "" } : {})}
      {...interactiveProps}
      className={[
        "relative grid shrink-0 touch-none place-items-center rounded-full select-none",
        "outline-none focus-visible:ring-2 focus-visible:ring-brand/70 focus-visible:ring-offset-2 focus-visible:ring-offset-elevated",
        interactive && (dragging ? "cursor-grabbing" : "cursor-grab"),
        className,
      ]
        .filter(Boolean)
        .join(" ")}
      style={{ width: size, height: size }}
    >
      <svg
        viewBox={`0 0 ${size} ${size}`}
        className="absolute inset-0 size-full"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id={`${instance}-sheen`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.26" />
            <stop offset="45%" stopColor="#ffffff" stopOpacity="0.03" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.22" />
          </linearGradient>
        </defs>
        {/* The track a measured band sits on, and the neutral ring of a zero. */}
        <circle
          cx={centre}
          cy={centre}
          r={radius}
          fill="none"
          strokeWidth={strokeWidth}
          className="stroke-line-strong dark:stroke-[#303032]"
        />
        {hasBand ? group : null}
        {hasBand ? (
          <circle
            cx={centre}
            cy={centre}
            r={radius}
            fill="none"
            strokeWidth={strokeWidth}
            stroke={`url(#${instance}-sheen)`}
            className="pointer-events-none"
          />
        ) : null}
        {interactive && hasBand ? (
          <path
            d={`M${centre - 5} 2 L${centre + 5} 2 L${centre} 11 Z`}
            className="fill-ink"
            aria-hidden="true"
          />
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
 * The layered ring (UI-D05-C3-B6 geometry). Kept for any caller that still opts
 * into it; the Dashboard now uses the flat interactive dial.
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
