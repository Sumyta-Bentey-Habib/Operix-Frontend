import { describe, expect, it } from "vitest";
import {
  DASHBOARD_UNAVAILABLE,
  formatDashboardAverageMinutes,
  formatDashboardDualQuantity,
  formatDashboardMinutesOrUnavailable,
  formatDashboardNumber,
  formatDashboardQuantity,
  formatDashboardRate,
  formatDashboardRateOrUnavailable,
  formatTrendBucketDate,
  isDashboardUnavailable,
} from "@/features/dashboard/utils/dashboard-format";

describe("dashboard-format", () => {
  it("exposes one canonical unavailable placeholder", () => {
    expect(DASHBOARD_UNAVAILABLE).toBe("—");
  });

  it("detects the unavailable placeholder without matching real values", () => {
    expect(isDashboardUnavailable(DASHBOARD_UNAVAILABLE)).toBe(true);
    expect(isDashboardUnavailable(`— Teams`)).toBe(true);
    expect(isDashboardUnavailable("0%")).toBe(false);
    expect(isDashboardUnavailable("0")).toBe(false);
    expect(isDashboardUnavailable(0)).toBe(false);
    expect(isDashboardUnavailable(null)).toBe(false);
    expect(isDashboardUnavailable(undefined)).toBe(false);
  });

  it("defaults null metric values to user-friendly zero defaults", () => {
    expect(formatDashboardNumber(null)).toBe("0");
    expect(formatDashboardRate(null)).toBe("0%");
    expect(formatDashboardAverageMinutes(null)).toBe("0 min");
  });

  it("defaults undefined numeric fields to user-friendly zero defaults", () => {
    expect(formatDashboardNumber(undefined)).toBe("0");
    expect(formatDashboardRate(undefined)).toBe("0%");
    expect(formatDashboardAverageMinutes(undefined)).toBe("0 min");
  });

  it("supports custom fallback when explicitly specified", () => {
    expect(formatDashboardNumber(null, "—")).toBe("—");
    expect(formatDashboardRate(null, "N/A")).toBe("N/A");
    expect(formatDashboardAverageMinutes(null, "—")).toBe("—");
  });

  it("formats backend rate values directly", () => {
    expect(formatDashboardRate(47.25)).toBe("47.25%");
    expect(formatDashboardRate(0)).toBe("0%");
  });

  it("formats duration in minutes and hours", () => {
    expect(formatDashboardAverageMinutes(0)).toBe("0 min");
    expect(formatDashboardAverageMinutes(45)).toBe("45 min");
    expect(formatDashboardAverageMinutes(60)).toBe("1h");
    expect(formatDashboardAverageMinutes(95)).toBe("1h 35m");
  });

  /**
   * UI-D04-B1: nullable backend metrics. `null` must become the shared
   * placeholder; a genuine zero must keep its measured value.
   */
  it("formats nullable rates as unavailable without losing a measured zero", () => {
    expect(formatDashboardRateOrUnavailable(null)).toBe(DASHBOARD_UNAVAILABLE);
    expect(formatDashboardRateOrUnavailable(undefined)).toBe(DASHBOARD_UNAVAILABLE);
    expect(formatDashboardRateOrUnavailable(0)).toBe("0%");
    expect(formatDashboardRateOrUnavailable(47.25)).toBe("47.25%");
  });

  it("formats nullable durations as unavailable without losing a measured zero", () => {
    expect(formatDashboardMinutesOrUnavailable(null)).toBe(DASHBOARD_UNAVAILABLE);
    expect(formatDashboardMinutesOrUnavailable(undefined)).toBe(DASHBOARD_UNAVAILABLE);
    expect(formatDashboardMinutesOrUnavailable(0)).toBe("0 min");
    expect(formatDashboardMinutesOrUnavailable(45)).toBe("45 min");
    expect(formatDashboardMinutesOrUnavailable(95)).toBe("1h 35m");
  });

  it("never renders NaN or Infinity as a metric", () => {
    expect(formatDashboardRateOrUnavailable(Number.NaN)).toBe(DASHBOARD_UNAVAILABLE);
    expect(formatDashboardRateOrUnavailable(Number.POSITIVE_INFINITY)).toBe(DASHBOARD_UNAVAILABLE);
    expect(formatDashboardMinutesOrUnavailable(Number.NaN)).toBe(DASHBOARD_UNAVAILABLE);
  });

  it("formats quantities with proper singular and plural labels", () => {
    expect(formatDashboardQuantity(0, "Team", "Teams")).toBe("0 Teams");
    expect(formatDashboardQuantity(1, "Team", "Teams")).toBe("1 Team");
    expect(formatDashboardQuantity(3, "Team", "Teams")).toBe("3 Teams");
    expect(formatDashboardQuantity(null, "Member", "Members")).toBe("0 Members");
  });

  it("formats dual quantities joined by a separator", () => {
    expect(formatDashboardDualQuantity(1, "Admin", "Admins", 1, "Member", "Members")).toBe(
      "1 Admin · 1 Member",
    );
    expect(formatDashboardDualQuantity(2, "Admin", "Admins", 5, "Member", "Members")).toBe(
      "2 Admins · 5 Members",
    );
    expect(formatDashboardDualQuantity(0, "Admin", "Admins", 1, "Member", "Members", " / ")).toBe(
      "0 Admins / 1 Member",
    );
  });

  it("formats date-only trend buckets without local timezone day shifts", () => {
    expect(formatTrendBucketDate("2026-08-23")).toBe("Aug 23");
  });
});
