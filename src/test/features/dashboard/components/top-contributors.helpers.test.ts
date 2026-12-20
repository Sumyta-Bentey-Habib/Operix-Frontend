import { describe, expect, it } from "vitest";
import {
  formatRankOrdinal,
  getMemberInitials,
  isInactiveContributor,
  PODIUM_PEDESTAL,
  PODIUM_PLACEMENT,
  resolvePodiumEntries,
} from "@/features/dashboard/components/TopContributors/top-contributors.helpers";
import { makeThreeContributors, makeTopContributorEntry } from "@/test/support/fixtures/dashboard";

describe("Top Contributors helpers (UI-D05-C3-B3)", () => {
  it("derives a two-letter monogram from a real name", () => {
    expect(getMemberInitials("Rafiq Hasan")).toBe("RH");
    expect(getMemberInitials("  Alexa   S. ")).toBe("AS");
    expect(getMemberInitials("Nusrat")).toBe("NU");
    expect(getMemberInitials("")).toBe("?");
  });

  it("prints place ordinals without inventing a fourth place", () => {
    expect(formatRankOrdinal(1)).toBe("1st");
    expect(formatRankOrdinal(2)).toBe("2nd");
    expect(formatRankOrdinal(3)).toBe("3rd");
  });

  it("treats every non-ACTIVE account as a historical contributor", () => {
    expect(isInactiveContributor("ACTIVE")).toBe(false);
    expect(isInactiveContributor("INACTIVE")).toBe(true);
    expect(isInactiveContributor("SUSPENDED")).toBe(true);
  });

  it("places 2nd, 1st, 3rd visually while the DOM keeps 1, 2, 3", () => {
    // Visual order is carried by the grid cell only, so the reading order stays a
    // plain ranking. The row is pinned too: column-only placement lets the sparse
    // auto-placement cursor wrap rank 2 onto a second row.
    expect(PODIUM_PLACEMENT[1]).toContain("col-start-2");
    expect(PODIUM_PLACEMENT[2]).toContain("col-start-1");
    expect(PODIUM_PLACEMENT[3]).toContain("col-start-3");
    for (const rank of [1, 2, 3]) {
      expect(PODIUM_PLACEMENT[rank]).toContain("row-start-1");
    }
  });

  it("makes the first pedestal taller than second, and second taller than third", () => {
    const height = (rank: number) =>
      Number(PODIUM_PEDESTAL[rank].match(/min-h-\[([\d.]+)rem\]/)?.[1]);

    expect(height(1)).toBeGreaterThan(height(2));
    expect(height(2)).toBeGreaterThan(height(3));
  });

  it("rebuilds rank order and never renders a fourth place", () => {
    const shuffled = [...makeThreeContributors()].reverse();
    const extra = makeTopContributorEntry({ rank: 4, memberId: "member-4", name: "Fourth" });

    expect(resolvePodiumEntries([...shuffled, extra]).map((entry) => entry.rank)).toEqual([
      1, 2, 3,
    ]);
  });
});
