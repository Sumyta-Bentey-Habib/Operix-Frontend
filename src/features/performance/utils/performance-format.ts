import { formatDisplayDate } from "@/utils/date";
import type { PerformanceWindow } from "../types/performance.types";

export const formatPerformanceWindow = (window: PerformanceWindow): string => {
  if (window === "ALL_TIME") return "All Time";
  return window;
};

export const formatMetricAsOf = (asOf: string): string => formatDisplayDate(asOf);

export const formatRate = (value: number | null): string =>
  value === null ? "—" : `${Number(value.toFixed(2))}%`;

export const formatNumber = (value: number): string => value.toLocaleString();

/**
 * UI-CAL-S1 - KPI value display contract.
 *
 * A measured zero is a real result and keeps the full numeric treatment
 * (`"0"` / `"0%"`). Only an unmeasurable metric returns `null`, and it always
 * carries the reason so the UI can never present it as zero.
 */
export interface MetricDisplay {
  /** Formatted value, or `null` when the metric cannot be measured. */
  value: string | null;
  /** Truthful reason shown in place of the detail line when `value` is null. */
  missing: string;
}

export const describeCountMetric = (value: number | undefined): MetricDisplay =>
  value === undefined
    ? { value: null, missing: "Not available in this snapshot" }
    : { value: formatNumber(value), missing: "" };

export const describeRateMetric = (
  value: number | null | undefined,
  missingReason: string,
): MetricDisplay =>
  value === undefined
    ? { value: null, missing: "Not available in this snapshot" }
    : value === null
      ? { value: null, missing: missingReason }
      : { value: formatRate(value), missing: "" };

export const formatAverageMinutes = (minutes: number | null): string => {
  if (minutes === null) return "—";
  if (minutes < 60) return `${Math.round(minutes)} min`;

  const rounded = Math.round(minutes);
  const hours = Math.floor(rounded / 60);
  const remainingMinutes = rounded % 60;

  return remainingMinutes === 0 ? `${hours}h` : `${hours}h ${remainingMinutes}m`;
};
