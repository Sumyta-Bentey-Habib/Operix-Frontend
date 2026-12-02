import type { CompletionTrendPoint } from "../../types/dashboard.types";
import { formatDashboardNumber } from "../../utils/dashboard-format";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";

/**
 * Completion Trends presentation helpers (UI-D05-A).
 *
 * Verified contract: `GET /dashboard/trends` returns one bucket per calendar day
 * for the requested window (7 / 30 / 90), each with an explicit integer
 * `completedTasks`, zero-filled by the backend. There is no "missing day" shape,
 * so these helpers never interpolate, average or infer a value. Their only job is
 * to read the real series and decide how to present it.
 */

export interface TrendSeries {
  /** Only points that can be rendered truthfully. */
  points: CompletionTrendPoint[];
  maxValue: number;
  totalCompleted: number;
  /**
   * `false` when the payload is not an array or contains a value that cannot be
   * a task count (negative, fractional, NaN/Infinity, non-numeric). The chart
   * then reports the series as unavailable instead of drawing a plausible chart.
   */
  isValid: boolean;
  /** Points rejected as unreadable. */
  invalidCount: number;
}

const isTrendPoint = (point: CompletionTrendPoint | null | undefined): boolean =>
  Boolean(point) &&
  typeof point?.date === "string" &&
  point.date.length > 0 &&
  Number.isInteger(point.completedTasks) &&
  point.completedTasks >= 0;

export const readTrendSeries = (
  points: readonly CompletionTrendPoint[] | null | undefined,
): TrendSeries => {
  if (!Array.isArray(points)) {
    return { points: [], maxValue: 0, totalCompleted: 0, isValid: false, invalidCount: 0 };
  }

  const validPoints = points.filter(isTrendPoint);
  const invalidCount = points.length - validPoints.length;

  return {
    points: validPoints,
    maxValue: Math.max(0, ...validPoints.map((point) => point.completedTasks)),
    totalCompleted: validPoints.reduce((sum, point) => sum + point.completedTasks, 0),
    isValid: invalidCount === 0,
    invalidCount,
  };
};

/**
 * Bar height as a percentage of the plot, so the chart fills whatever height the
 * card is given. Scaling is linear from 0 to the window maximum: no truncated
 * axis and no inflated baseline. A zero (or an all-zero window) has no bar at all
 * rather than a decorative stub that could be read as a small value.
 */
export const calculateBarPercent = (value: number, maxValue: number): number => {
  if (value <= 0 || maxValue <= 0) return 0;
  return Math.min(100, (value / maxValue) * 100);
};

/**
 * Tooltip geometry (UI-D05-C3-B5).
 *
 * The tooltip floats above its bar, `TOOLTIP_GAP_PX` clear of the bar's top
 * edge. Two things can wreck that:
 *
 * - a full-height bar would push the tooltip against the card's top edge, and
 *   the panel's `overflow-hidden` would clip it. The offset is therefore capped
 *   at `TOOLTIP_MAX_OFFSET_PERCENT` of the plot height, which keeps the whole
 *   tooltip inside the plot box at both the desktop (176px) and phone (150px)
 *   plot heights - so it never covers the value labels above the bars;
 * - a bar near the left or right edge would centre a wide tooltip half outside the
 *   plot. `getTooltipAlignment` pins the first two and last two buckets, and any
 *   other bucket in the outer quarter of the plot.
 *
 * These are positioning rules only: they never change a value, a height or a
 * count.
 */
export const TOOLTIP_GAP_PX = 6;

/** Highest the tooltip may sit, as a percentage of the plot height. */
export const TOOLTIP_MAX_OFFSET_PERCENT = 62;

export const getTooltipOffset = (heightPercent: number): number => {
  if (!Number.isFinite(heightPercent)) return 0;

  return Math.min(Math.max(heightPercent, 0), TOOLTIP_MAX_OFFSET_PERCENT);
};

export type TrendTooltipAlign = "start" | "center" | "end";

/**
 * Full bucket date for the tooltip header (UI-D05-C3-B5).
 *
 * `formatTrendBucketDate` prints "Nov 29" because it belongs on an axis where the
 * year is obvious from context and horizontal room is scarce. Inside a tooltip
 * the full date is the point: it says exactly which day is being read, in the
 * reference's own tooltip style ("Nov 27, 2026").
 *
 * It keeps the same parsing and the same UTC convention as the axis formatter -
 * a bucket is a calendar day, not an instant - and falls back to the raw value
 * when the payload is not `YYYY-MM-DD`, so it can never print `Invalid Date`.
 */
export const formatTrendBucketFullDate = (value: string): string => {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (!match) return value;

  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
};

/** Share of the plot at each end where a centred tooltip would not fit on a phone. */
const TOOLTIP_EDGE_FRACTION = 0.25;

/**
 * Horizontal anchoring for a bucket's tooltip.
 *
 * Pinning by count alone is not enough: at 30 and 90 days a bucket is a few
 * pixels wide, so the third or tenth bucket is still close enough to the edge for
 * a centred tooltip to spill outside the card. The bucket's position in the plot
 * decides; the two end buckets stay pinned in short windows.
 */
export const getTooltipAlignment = (index: number, bucketCount: number): TrendTooltipAlign => {
  if (bucketCount <= 1) return "center";
  const position = (index + 0.5) / bucketCount;
  if (index <= 1 || position < TOOLTIP_EDGE_FRACTION) return "start";
  if (index >= bucketCount - 2 || position > 1 - TOOLTIP_EDGE_FRACTION) return "end";

  return "center";
};

/**
 * Header subtitle. With real buckets it states the measured total; with no
 * buckets it keeps the neutral purpose line instead of claiming a zero.
 */
export const getTrendSubtitle = (totalCompleted: number, bucketCount: number): string => {
  if (bucketCount === 0) return DASHBOARD_STRINGS.charts.completionTrendsSubtitle;

  return `${formatDashboardNumber(totalCompleted)} ${DASHBOARD_STRINGS.charts.tasksCompletedWindow}`;
};

/**
 * Value labels above every bar are only legible while the columns are wide
 * enough. Above this width the exact numbers live in the tooltip and the
 * screen-reader summary instead of colliding.
 */
export const shouldShowTrendValues = (bucketCount: number): boolean =>
  bucketCount > 0 && bucketCount <= 14;

/**
 * Label thinning for 30- and 90-day windows. Labels are anchored on the most
 * recent bucket, so "today" is always labelled and the spacing stays even.
 *
 * UI-D05-C1a: the step is also bounded by how much room the axis actually has.
 * A rendered label ("Nov 29") is ~31px wide, so the number of labels has to fall
 * as the card narrows - otherwise the labels overlap instead of clipping, which
 * is the same defect in a different costume. The caller measures the label row
 * and passes that width; with no measurement (server render, unit tests) the
 * width-independent maximum is used, which keeps the desktop axis identical to
 * the D05-A result.
 */
export const MIN_TREND_LABEL_SPACING = 48;

/**
 * A 7-day axis is a continuous daily scale, so its labels sit closer together
 * than the anchors of a thinned window. 34px is the measured rendering width of
 * "Nov 29" at the phone type scale plus a hairline gap; it is the point below
 * which the day labels genuinely touch.
 */
export const MIN_TREND_LABEL_SPACING_WEEK = 34;

/** Hard ceiling on visible labels: past this the axis reads as noise. */
export const MAX_TREND_LABELS = 8;

/**
 * How many date labels fit in `availableWidth`.
 *
 * `null`/unmeasured means "assume the widest budget" rather than "show none", so
 * a server-rendered or jsdom chart still prints a complete axis.
 */
export const getTrendLabelCapacity = (
  availableWidth: number | null | undefined,
  minSpacing: number = MIN_TREND_LABEL_SPACING,
): number => {
  if (availableWidth === null || availableWidth === undefined) return MAX_TREND_LABELS;
  if (!Number.isFinite(availableWidth) || availableWidth <= 0) return MAX_TREND_LABELS;

  const spacing =
    Number.isFinite(minSpacing) && minSpacing > 0 ? minSpacing : MIN_TREND_LABEL_SPACING;
  const capacity = Math.floor(availableWidth / spacing);

  // Two labels (the window start and the window end) always fit and always say
  // something useful, even on a very narrow card.
  return Math.min(MAX_TREND_LABELS, Math.max(2, capacity));
};

/**
 * @param bucketCount days in the window
 * @param availableWidth measured label-row width in px, or `null` when unmeasured
 */
export const getTrendLabelStep = (
  bucketCount: number,
  availableWidth: number | null = null,
): number => {
  const isWeek = bucketCount <= 8;
  const capacity = getTrendLabelCapacity(
    availableWidth,
    isWeek ? MIN_TREND_LABEL_SPACING_WEEK : MIN_TREND_LABEL_SPACING,
  );

  // Every day is labelled in a week unless the card is too narrow to hold them,
  // in which case the day labels thin out instead of overlapping.
  if (bucketCount <= capacity) return 1;

  return Math.ceil(bucketCount / capacity);
};

export const isTrendLabelVisible = (index: number, bucketCount: number, step: number): boolean =>
  (bucketCount - 1 - index) % step === 0;
