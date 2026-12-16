import { describe, expect, it } from "vitest";
import {
  composeActivityLocalDateTime,
  formatActivityLocalDateKey,
  formatActivityLocalDateTime,
  parseActivityLocalDateKey,
  parseActivityLocalDateTime,
  parseActivityLocalDateTimeParts,
  toActivityDateTimeIso,
} from "@/features/activities/utils/activity-datetime";
import {
  buildActivityListQuery,
  validateActivityDateRange,
} from "@/features/activities/types/activity.types";

describe("activity local date-time helpers", () => {
  it("round-trips unambiguous local date-time strings without changing minutes", () => {
    const value = "2026-12-16T14:37";
    const date = parseActivityLocalDateTime(value);
    expect(date).not.toBeNull();
    expect(formatActivityLocalDateTime(date as Date)).toBe(value);
    expect(parseActivityLocalDateTimeParts(value)).toEqual({
      year: 2026,
      month: 12,
      day: 16,
      hour: 14,
      minute: 37,
    });
  });

  it("rejects impossible dates, out-of-range times and non-canonical values", () => {
    expect(parseActivityLocalDateTime("2026-02-30T10:00")).toBeNull();
    expect(parseActivityLocalDateTime("2026-13-01T10:00")).toBeNull();
    expect(parseActivityLocalDateTime("2026-12-16T24:00")).toBeNull();
    expect(parseActivityLocalDateTime("2026-12-16T10:60")).toBeNull();
    expect(parseActivityLocalDateTime("2026-12-16")).toBeNull();
    expect(parseActivityLocalDateTime("16/12/2026 10:00")).toBeNull();
    expect(toActivityDateTimeIso("not-a-date")).toBeNull();
  });

  it("serializes local fields to the exact local instant across a day boundary", () => {
    const endOfDay = parseActivityLocalDateTime("2026-12-31T23:59");
    const startOfNextDay = parseActivityLocalDateTime("2027-01-01T00:00");
    expect(endOfDay).not.toBeNull();
    expect(startOfNextDay).not.toBeNull();
    expect((endOfDay as Date).getDate()).toBe(31);
    expect((endOfDay as Date).getHours()).toBe(23);
    expect((startOfNextDay as Date).getDate()).toBe(1);
    expect((startOfNextDay as Date).getHours()).toBe(0);
    expect(toActivityDateTimeIso("2026-12-31T23:59")).toBe(
      new Date(2026, 11, 31, 23, 59, 0, 0).toISOString(),
    );
    expect(toActivityDateTimeIso("2027-01-01T00:00")).toBe(
      new Date(2027, 0, 1, 0, 0, 0, 0).toISOString(),
    );
    expect(
      (toActivityDateTimeIso("2027-01-01T00:00") as string) >
        (toActivityDateTimeIso("2026-12-31T23:59") as string),
    ).toBe(true);
  });

  it("keeps the same hours/minutes in the serialized instant for the viewer timezone", () => {
    const localDate = new Date(2026, 11, 16, 10, 30, 0, 0);
    const iso = toActivityDateTimeIso("2026-12-16T10:30") as string;
    expect(new Date(iso).getTime()).toBe(localDate.getTime());
    expect(new Date(iso).getTimezoneOffset()).toBe(localDate.getTimezoneOffset());
    expect(new Date(iso).getHours()).toBe(10);
    expect(new Date(iso).getMinutes()).toBe(30);
  });

  it("composes date keys and local times and preserves midnight", () => {
    expect(composeActivityLocalDateTime("2026-12-16", 9, 5)).toBe("2026-12-16T09:05");
    expect(composeActivityLocalDateTime("2026-12-16", 0, 0)).toBe("2026-12-16T00:00");
    expect(composeActivityLocalDateTime("2026-02-30", 9, 5)).toBeNull();

    const keyDate = parseActivityLocalDateKey("2026-12-16");
    expect(keyDate).not.toBeNull();
    expect(formatActivityLocalDateKey(keyDate as Date)).toBe("2026-12-16");
    expect(parseActivityLocalDateKey("2026-12-16T00:00")).toBeNull();
  });
});

describe("Activity filter query serialization", () => {
  const baseFilters = { action: "", entityType: "", actorId: "", from: "", to: "" };

  it("serializes optional From/To bounds with the exact local instant", () => {
    const query = buildActivityListQuery({
      viewerRole: "ADMIN",
      filters: {
        ...baseFilters,
        from: "2026-12-13T00:30",
        to: "2026-12-16T23:45",
      },
      page: 1,
      limit: 20,
    });

    expect(query.from).toBe(new Date(2026, 11, 13, 0, 30, 0, 0).toISOString());
    expect(query.to).toBe(new Date(2026, 11, 16, 23, 45, 0, 0).toISOString());
  });

  it("omits empty From/To and preserves equality as a valid inclusive range", () => {
    expect(
      buildActivityListQuery({
        viewerRole: "MEMBER",
        filters: baseFilters,
        page: 1,
        limit: 20,
      }),
    ).toEqual({ page: 1, limit: 20 });
    expect(
      validateActivityDateRange({
        ...baseFilters,
        from: "2026-12-16T10:30",
        to: "2026-12-16T10:30",
      }),
    ).toBeNull();
  });

  it("rejects reversed and malformed ranges before any API request", () => {
    expect(
      validateActivityDateRange({
        ...baseFilters,
        from: "2026-12-16T10:31",
        to: "2026-12-16T10:30",
      }),
    ).toBe("From must be earlier than or equal to To.");
    expect(
      validateActivityDateRange({
        ...baseFilters,
        from: "not-a-date",
        to: "2026-12-16T10:30",
      }),
    ).toBe("Enter a valid date range.");
  });
});
