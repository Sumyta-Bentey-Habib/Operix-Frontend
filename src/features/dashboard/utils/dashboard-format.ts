import { formatDisplayDate } from "@/utils/date";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import type { DashboardTrendDays } from "../types/dashboard.types";

/**
 * Canonical "not available" placeholder for KPI presentation (UI-D04-A).
 *
 * A value the backend does not provide, or a rate/duration that has no valid
 * denominator, must never be rendered as a measured zero. Role dashboards emit
 * this exact value for those metrics; the KPI renderers detect it through
 * `isDashboardUnavailable` and attach an accessible explanation.
 */
export const DASHBOARD_UNAVAILABLE = DASHBOARD_STRINGS.unavailable.value;

/**
 * Whether a rendered value stands for "not available".
 *
 * This is deliberately a value-level check rather than a separate prop: the KPI
 * card contract (`KpiGrid.types.ts`) was outside the UI-D04-A authorized file
 * list, so the placeholder is a documented sentinel produced only by
 * `DASHBOARD_UNAVAILABLE`. Real metrics always start with a digit, so a prefix
 * check cannot collide with genuine data.
 */
export const isDashboardUnavailable = (value: unknown): boolean =>
  typeof value === "string" && value.trim().startsWith(DASHBOARD_UNAVAILABLE);

/**
 * Formats a metric quantity with comma grouping.
 * Defaults to "0" when null or undefined to provide user-friendly KPI counters.
 */
export const formatDashboardNumber = (value: number | null | undefined, fallback = "0"): string =>
  value === null || value === undefined ? fallback : value.toLocaleString();

/**
 * Whether a metric value is a real, displayable number.
 *
 * `null`/`undefined` mean "not computable" or "not supplied"; `NaN`/`Infinity`
 * are invalid data. Neither may be rendered as a plausible measured value.
 */
const isAvailableMetric = (value: number | null | undefined): value is number =>
  typeof value === "number" && Number.isFinite(value);

/**
 * Formats a nullable rate, preserving the backend's "not computable" signal
 * (UI-D04-B1).
 *
 * Use this for any KPI field the role's overview contract declares as
 * `number | null` (`completionRate`, `onTimeRate`). A real `0` renders `0%`;
 * `null` renders the shared `—` placeholder with its accessible explanation.
 */
export const formatDashboardRateOrUnavailable = (value: number | null | undefined): string =>
  isAvailableMetric(value) ? formatDashboardRate(value) : DASHBOARD_UNAVAILABLE;

/**
 * Formats a nullable duration in minutes, preserving "not computable"
 * (UI-D04-B1).
 *
 * `formatDashboardAverageMinutes` treats `0` as a reason to use its fallback,
 * so it must not be called with the `—` fallback directly: a genuine zero-minute
 * average would then be misreported as unavailable.
 */
export const formatDashboardMinutesOrUnavailable = (value: number | null | undefined): string =>
  isAvailableMetric(value) ? formatDashboardAverageMinutes(value, "0 min") : DASHBOARD_UNAVAILABLE;

/**
 * Formats a metric percentage.
 * Defaults to "0%" when null or undefined to prevent unhelpful dash representations.
 *
 * NOTE (UI-D04-B1): a nullable backend rate must go through
 * `formatDashboardRateOrUnavailable` instead - this fallback is for fields whose
 * contract guarantees a number.
 */
export const formatDashboardRate = (value: number | null | undefined, fallback = "0%"): string =>
  value === null || value === undefined ? fallback : `${Number(value.toFixed(2))}%`;

/**
 * Formats average completion minutes into human-readable duration (e.g., "45 min", "2h", "1h 30m").
 * Defaults to "0 min" when null, undefined, or zero.
 */
export const formatDashboardAverageMinutes = (
  minutes: number | null | undefined,
  fallback = "0 min",
): string => {
  if (minutes === null || minutes === undefined || minutes === 0) return fallback;
  if (minutes < 60) return `${Math.round(minutes)} min`;

  const rounded = Math.round(minutes);
  const hours = Math.floor(rounded / 60);
  const remainingMinutes = rounded % 60;

  return remainingMinutes === 0 ? `${hours}h` : `${hours}h ${remainingMinutes}m`;
};

/**
 * Formats a numeric quantity with singular/plural unit labeling (e.g., "0 Teams", "1 Member", "4 Members").
 */
export const formatDashboardQuantity = (
  count: number | null | undefined,
  singular: string,
  plural: string,
): string => {
  const safe = count ?? 0;
  return `${formatDashboardNumber(safe)} ${safe === 1 ? singular : plural}`;
};

/**
 * Formats two numeric quantities with singular/plural unit labeling joined by a separator.
 * E.g., "1 Admin · 1 Member"
 */
export const formatDashboardDualQuantity = (
  countA: number | null | undefined,
  singularA: string,
  pluralA: string,
  countB: number | null | undefined,
  singularB: string,
  pluralB: string,
  separator = " · ",
): string => {
  const partA = formatDashboardQuantity(countA, singularA, pluralA);
  const partB = formatDashboardQuantity(countB, singularB, pluralB);
  return `${partA}${separator}${partB}`;
};

export const formatDashboardAsOf = (asOf: string): string => formatDisplayDate(asOf);

export const formatTrendDays = (days: DashboardTrendDays): string => `${days} Days`;

export const formatTrendBucketDate = (value: string): string => {
  const match = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);

  if (!match) {
    return value;
  }

  const year = Number(match[1]);
  const monthIndex = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, monthIndex, day));

  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
};

/** `IN_PROGRESS` reads as "In Progress". Presentation only; keys are untouched. */
export const formatDashboardStatusLabel = (value: string): string =>
  value
    .split("_")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
