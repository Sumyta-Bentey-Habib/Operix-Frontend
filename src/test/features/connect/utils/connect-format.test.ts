import { describe, expect, it } from "vitest";
import {
  buildTypingLabel,
  compareSequence,
  formatDaySeparator,
  getInitials,
  getRoleLabel,
  getVisibilityLabel,
  isSameMessageDay,
  localDayEndIso,
  localDayStartIso,
  shouldGroupWithPrevious,
  truncateText,
} from "@/features/connect/utils/connect-format";

describe("connect formatting", () => {
  it("labels today and yesterday truthfully, never as a fabricated timestamp", () => {
    const now = new Date(2026, 11, 14, 12, 0, 0);

    expect(formatDaySeparator(new Date(2026, 11, 14, 9, 0, 0).toISOString(), now)).toMatch(
      /^Today, /,
    );
    expect(formatDaySeparator(new Date(2026, 11, 13, 9, 0, 0).toISOString(), now)).toMatch(
      /^Yesterday, /,
    );
    expect(formatDaySeparator(new Date(2026, 11, 1, 9, 0, 0).toISOString(), now)).not.toMatch(
      /^Today|^Yesterday/,
    );
  });

  it("groups only consecutive messages from one author inside five minutes", () => {
    const base = "2026-12-14T10:00:00.000Z";

    expect(
      shouldGroupWithPrevious(
        { authorId: "a", createdAt: "2026-12-14T10:04:00.000Z" },
        { authorId: "a", createdAt: base },
      ),
    ).toBe(true);
    expect(
      shouldGroupWithPrevious(
        { authorId: "b", createdAt: "2026-12-14T10:04:00.000Z" },
        { authorId: "a", createdAt: base },
      ),
    ).toBe(false);
    expect(
      shouldGroupWithPrevious(
        { authorId: "a", createdAt: "2026-12-14T10:06:00.000Z" },
        { authorId: "a", createdAt: base },
      ),
    ).toBe(false);
  });

  it("compares decimal sequence strings numerically, not lexically", () => {
    expect(compareSequence("9", "10")).toBeLessThan(0);
    expect(compareSequence("10", "9")).toBeGreaterThan(0);
    expect(compareSequence("10", "10")).toBe(0);
  });

  it("splits day buckets by local calendar day", () => {
    expect(
      isSameMessageDay(
        new Date(2026, 11, 14, 0, 1, 0).toISOString(),
        new Date(2026, 11, 14, 23, 59, 0).toISOString(),
      ),
    ).toBe(true);
    expect(
      isSameMessageDay(
        new Date(2026, 11, 14, 23, 59, 0).toISOString(),
        new Date(2026, 11, 15, 0, 1, 0).toISOString(),
      ),
    ).toBe(false);
  });

  it("converts a local date input to inclusive absolute bounds", () => {
    const start = localDayStartIso("2026-12-14");
    const end = localDayEndIso("2026-12-14");

    expect(start).not.toBeNull();
    expect(end).not.toBeNull();
    expect(new Date(start as string).getTime()).toBeLessThan(new Date(end as string).getTime());
    expect(localDayStartIso("")).toBeNull();
  });

  it("uses the canonical role and visibility labels", () => {
    expect(getRoleLabel("SUPER_ADMIN")).toBe("Super Admin");
    expect(getRoleLabel("ADMIN")).toBe("Admin");
    expect(getRoleLabel("MEMBER")).toBe("Member");
    expect(getVisibilityLabel("ORGANIZATION")).toBe("Organization");
    expect(getVisibilityLabel("TEAM")).toBe("Team");
    expect(getVisibilityLabel("PRIVATE")).toBe("Private");
  });

  it("derives initials without inventing a name", () => {
    expect(getInitials("Avijit Dey")).toBe("AD");
    expect(getInitials("  ")).toBe("?");
    expect(getInitials(null)).toBe("?");
  });

  it("bounds typing and truncation copy", () => {
    expect(buildTypingLabel(["Sara"])).toBe("Sara is typing…");
    expect(buildTypingLabel(["Sara", "Rahul"])).toBe("Sara and Rahul are typing…");
    expect(buildTypingLabel(["Sara", "Rahul", "Aditi"])).toBe("Sara and 2 others are typing…");
    expect(truncateText("abcdef", 4)).toBe("abc…");
    expect(truncateText("abc", 4)).toBe("abc");
  });
});
