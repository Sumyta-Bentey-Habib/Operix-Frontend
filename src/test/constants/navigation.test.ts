import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { TOP_NAV_GROUPS, TOP_NAV_PRIMARY_TABS, TOP_NAV_TABS } from "@/constants/navigation";

/**
 * Navigation destination integrity (UI-D02-A).
 *
 * The live navigation is metadata driven, so a typo or a stale entry in
 * `src/constants/navigation.ts` produces a link to a 404 with no compile-time
 * signal. This suite ties the metadata to the App Router tree so that a
 * destination can only be removed from the application once it is also removed
 * from the navigation (and vice versa).
 */

const APP_DIR = path.join(process.cwd(), "src", "app");

/**
 * Collects every URL path backed by an App Router `page.tsx`.
 *
 * Route groups - `(dashboardLayout)` - do not participate in the URL, so they
 * are dropped from the accumulated segments. Dynamic segments are kept verbatim
 * (`/tasks/[taskId]`); no static navigation entry should ever match one.
 */
const collectAppRoutes = (): Set<string> => {
  const routes = new Set<string>();

  const walk = (dir: string, segments: string[]): void => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const isRouteGroup = entry.name.startsWith("(") && entry.name.endsWith(")");

      if (entry.isDirectory()) {
        walk(path.join(dir, entry.name), isRouteGroup ? segments : [...segments, entry.name]);
        continue;
      }

      if (entry.isFile() && entry.name === "page.tsx") {
        routes.add(segments.length > 0 ? `/${segments.join("/")}` : "/");
      }
    }
  };

  walk(APP_DIR, []);
  return routes;
};

const APP_ROUTES = collectAppRoutes();

const groupItems = TOP_NAV_GROUPS.flatMap((group) => group.items);

// Uniqueness is asserted on the desktop source of truth; the mobile drawer is
// required to mirror it exactly by the parity test below.
const desktopNavItems = [...TOP_NAV_PRIMARY_TABS, ...groupItems];

describe("navigation destination integrity", () => {
  it("discovers the App Router tree", () => {
    // Guards the scan itself: an empty set would make every assertion below
    // pass for the wrong reason.
    expect(APP_ROUTES.size).toBeGreaterThan(20);
    expect(APP_ROUTES).toContain("/dashboard");
  });

  it("points every primary tab at an existing page", () => {
    for (const tab of TOP_NAV_PRIMARY_TABS) {
      expect(APP_ROUTES, `primary tab "${tab.id}" -> ${tab.href}`).toContain(tab.href);
    }
  });

  it("points every People / Operations entry at an existing page", () => {
    for (const item of groupItems) {
      expect(APP_ROUTES, `group item "${item.id}" -> ${item.href}`).toContain(item.href);
    }
  });

  it("points every mobile drawer entry at an existing page", () => {
    for (const tab of TOP_NAV_TABS) {
      expect(APP_ROUTES, `mobile tab "${tab.id}" -> ${tab.href}`).toContain(tab.href);
    }
  });

  it("keeps the User Guide destination routable", () => {
    // The Guide link is rendered by the utility header rather than declared in
    // the navigation metadata, so it is asserted explicitly here.
    expect(APP_ROUTES).toContain("/guide");
  });

  it("declares each navigation id once", () => {
    const ids = desktopNavItems.map((item) => item.id);
    expect(ids).toHaveLength(new Set(ids).size);
  });

  it("declares each navigation href once", () => {
    const hrefs = desktopNavItems.map((item) => item.href);
    expect(hrefs).toHaveLength(new Set(hrefs).size);
  });

  it("keeps the mobile drawer in parity with the desktop navigation", () => {
    const desktopIds = [...TOP_NAV_PRIMARY_TABS, ...groupItems].map((item) => item.id).sort();
    const mobileIds = TOP_NAV_TABS.map((tab) => tab.id).sort();

    expect(mobileIds).toEqual(desktopIds);
  });

  it("keeps the retired Contacts destination and route out of the application", () => {
    // CONNECT-F1-R1: Contacts had no business function beyond the shared
    // MandatoryPaymentsCard (still used by the Dashboard), so both the sidebar
    // destination and the App Router page were removed together.
    expect(desktopNavItems.map((item) => item.id)).not.toContain("contacts");
    expect(TOP_NAV_TABS.map((tab) => tab.id)).not.toContain("contacts");
    expect(APP_ROUTES).not.toContain("/contacts");
  });

  it("declares Connect as the first People destination and nothing in Operations", () => {
    // CONNECT-F1-R2: Connect sits first in People, immediately before Members,
    // and the Operations group no longer repeats it.
    const people = TOP_NAV_GROUPS.find((group) => group.id === "people");
    const operations = TOP_NAV_GROUPS.find((group) => group.id === "operations");

    expect(people?.items[0].id).toBe("connect");
    expect(people?.items[1].id).toBe("members");
    expect(operations?.items.map((item) => item.id)).not.toContain("connect");

    const connectIds = desktopNavItems.filter((item) => item.id === "connect");
    expect(connectIds).toHaveLength(1);
  });
});
