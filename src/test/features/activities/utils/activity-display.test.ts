import { describe, expect, it } from "vitest";
import {
  formatActivityCode,
  formatActivityDate,
  formatActivityFilterDateTime,
  formatActivityGroupDate,
  formatActivityTime,
  getActivityDateKey,
  getActivityInitials,
} from "@/features/activities/utils/activity-display";

describe("activity display helpers", () => {
  it("formats unknown future action codes safely", () => {
    expect(formatActivityCode("SOME_FUTURE_ACTION")).toBe("Some Future Action");
  });

  it("formats timestamps safely and falls back for unreadable values", () => {
    expect(formatActivityDate("2026-12-16T10:42:00.000Z")).toMatch(/2026/);
    expect(formatActivityTime("not-a-date")).toBe("—");
    expect(formatActivityDate("not-a-date")).toBe("Unavailable");
    expect(getActivityDateKey("not-a-date")).toBe("unknown");
    expect(formatActivityGroupDate("unknown")).toBe("Unknown date");
  });

  it("formats local filter datetimes for the scope panel", () => {
    expect(formatActivityFilterDateTime("2026-12-16T10:00")).toContain("2026");
    expect(formatActivityFilterDateTime("not-a-date")).toBe("not-a-date");
  });

  it("builds compact initials for actor monograms", () => {
    expect(getActivityInitials("Priya Malhotra")).toBe("PM");
    expect(getActivityInitials("System")).toBe("SY");
    expect(getActivityInitials("  ")).toBe("?");
  });
});
