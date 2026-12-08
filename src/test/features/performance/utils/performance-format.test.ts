import { describe, expect, it } from "vitest";
import {
  describeCountMetric,
  describeRateMetric,
  formatRate,
} from "@/features/performance/utils/performance-format";

/**
 * UI-CAL-S1 - zero versus unavailable.
 *
 * The KPI cards must show a real `0` / `0%`, and must never turn a metric that
 * cannot be measured into a zero. The backend contract is: `undefined` = the
 * snapshot is unavailable, `null` on a rate = no eligible denominator.
 */

describe("KPI value display contract", () => {
  it("keeps a measured zero as a real zero", () => {
    expect(describeCountMetric(0)).toEqual({ value: "0", missing: "" });
    expect(describeRateMetric(0, "No eligible tasks to measure")).toEqual({
      value: "0%",
      missing: "",
    });
    expect(formatRate(0)).toBe("0%");
  });

  it("keeps a measured value", () => {
    expect(describeCountMetric(142)).toEqual({ value: "142", missing: "" });
    expect(describeRateMetric(66.2, "No eligible tasks to measure")).toEqual({
      value: "66.2%",
      missing: "",
    });
  });

  it("reports an unavailable snapshot instead of zero", () => {
    expect(describeCountMetric(undefined)).toEqual({
      value: null,
      missing: "Not available in this snapshot",
    });
    expect(describeRateMetric(undefined, "No eligible tasks to measure")).toEqual({
      value: null,
      missing: "Not available in this snapshot",
    });
  });

  it("reports an undefined rate as not measurable, not as 0%", () => {
    expect(describeRateMetric(null, "No completions with a deadline")).toEqual({
      value: null,
      missing: "No completions with a deadline",
    });
  });
});
