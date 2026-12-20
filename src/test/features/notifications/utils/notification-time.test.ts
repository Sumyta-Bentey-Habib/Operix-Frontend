import { describe, expect, it } from "vitest";
import { formatRelativeTime } from "@/features/notifications/utils/notification-time";

const NOW = new Date("2026-12-14T12:00:00.000Z").getTime();

describe("formatRelativeTime", () => {
  it("reads a just-created notification as now", () => {
    expect(formatRelativeTime("2026-12-14T11:59:30.000Z", NOW)).toBe("now");
  });

  it("counts whole minutes, hours and days", () => {
    expect(formatRelativeTime("2026-12-14T11:56:00.000Z", NOW)).toBe("4m");
    expect(formatRelativeTime("2026-12-14T08:00:00.000Z", NOW)).toBe("4h");
    expect(formatRelativeTime("2026-12-12T12:00:00.000Z", NOW)).toBe("2d");
  });

  it("never renders a zero-unit value for a sub-minute elapsed time", () => {
    expect(formatRelativeTime("2026-12-14T11:59:20.000Z", NOW)).toBe("now");
    expect(formatRelativeTime("2026-12-14T11:58:59.000Z", NOW)).toBe("1m");
  });

  it("falls back to the absolute date after a week", () => {
    expect(formatRelativeTime("2026-11-30T12:00:00.000Z", NOW)).toBe("30 Nov 2026");
  });

  it("treats clock skew as now instead of a negative value", () => {
    expect(formatRelativeTime("2026-12-14T12:05:00.000Z", NOW)).toBe("now");
  });

  it("returns an empty string for an unparseable timestamp", () => {
    expect(formatRelativeTime("not-a-date", NOW)).toBe("");
  });
});
