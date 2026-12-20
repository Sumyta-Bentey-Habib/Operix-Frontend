import { describe, expect, it } from "vitest";
import { resolvePageContext } from "@/components/layout/UtilityHeader";

/**
 * Page context (UI-D03-A).
 *
 * The utility header may only show labels that already exist in navigation
 * metadata or that describe a real route. No label may be derived from a URL
 * identifier, because a UUID is not a page title.
 */
describe("resolvePageContext", () => {
  it.each([
    ["/tasks", "Tasks"],
    ["/kpi", "KPIs"],
    ["/reports", "Reports"],
    ["/members", "Members"],
    ["/teams", "Teams"],
    ["/admins", "Admins"],
    ["/inventory", "Inventory"],
    ["/documents", "Documents"],
    ["/todos", "Todo List"],
    ["/activity", "Activity Feed"],
    ["/history", "Activity Feed"],
    ["/notifications", "Notifications"],
    ["/guide", "User Guide"],
    ["/open-ops", "Open Ops"],
  ])("maps %s to %s", (pathname, expected) => {
    expect(resolvePageContext(pathname)).toBe(expected);
  });

  it.each(["/dashboard", "/dashboard/", "/dashboard?tab=workload"])(
    "returns no context for the self-titled Dashboard route (%s)",
    (pathname) => {
      // The Dashboard renders its own greeting `h1`; the header must not repeat
      // the same heading immediately above it (UI-D05-VP1).
      expect(resolvePageContext(pathname)).toBeNull();
    },
  );

  it.each([
    ["/tasks/1f0f9c1e-6c1a-4a4b-9a67-1f0f9c1e6c1a", "Tasks"],
    ["/tasks/new", "Tasks"],
    ["/members/1f0f9c1e-6c1a-4a4b-9a67-1f0f9c1e6c1a", "Members"],
    ["/teams/team-1", "Teams"],
    ["/admins/admin-1", "Admins"],
    ["/reports/report-1/edit", "Reports"],
    ["/submissions/submission-1", "Tasks"],
    ["/inventory/items/item-1/edit", "Inventory"],
    ["/kpi/members/member-1", "KPIs"],
  ])("resolves dynamic route %s to its stable destination (%s)", (pathname, expected) => {
    expect(resolvePageContext(pathname)).toBe(expected);
  });

  it("ignores query strings, hashes and trailing slashes", () => {
    expect(resolvePageContext("/tasks/?page=2#top")).toBe("Tasks");
    expect(resolvePageContext("/reports/")).toBe("Reports");
  });

  it.each([
    [null, null],
    [undefined, null],
    ["", null],
    ["/", null],
    ["/unknown", null],
    ["/tasks-archive", null],
    ["/dashboard-preview", null],
    // CONNECT-F1-R1: the Contacts route was deleted, so the header must not
    // keep a label for a page that no longer exists.
    ["/contacts", null],
  ])("returns no context for %s", (pathname, expected) => {
    expect(resolvePageContext(pathname)).toBe(expected);
  });

  it("never returns a value that looks like a raw identifier", () => {
    const uuid = "1f0f9c1e-6c1a-4a4b-9a67-1f0f9c1e6c1a";
    for (const pathname of [`/tasks/${uuid}`, `/members/${uuid}`, `/teams/${uuid}`]) {
      const label = resolvePageContext(pathname);
      expect(label).not.toBeNull();
      expect(label).not.toContain(uuid);
      expect(label).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}/i);
    }
  });
});
