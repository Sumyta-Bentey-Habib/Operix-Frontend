import { describe, expect, it } from "vitest";
import {
  buildSidebarSections,
  canSeeGuide,
  NAV_DESTINATIONS,
  resolveActiveNavId,
  resolveNavIdFromPathname,
} from "@/components/layout/navigation-view";
import type { OperixViewer, UserRole } from "@/types/auth";

/**
 * Sidebar navigation model (UI-D02-B).
 *
 * Pathname-authoritative active resolution replaced the previous prop override.
 * These tests pin the corrected behaviour and the exact visible structure per
 * role, without touching authorization rules.
 */

const makeViewer = (role: UserRole): OperixViewer => ({
  userId: `user-${role.toLowerCase()}`,
  role,
  status: "ACTIVE",
  scope:
    role === "SUPER_ADMIN"
      ? { type: "GLOBAL" }
      : role === "ADMIN"
        ? { type: "ADMIN", teamIds: ["team-1"] }
        : { type: "MEMBER", teamId: "team-1" },
});

const idsOf = (viewer: OperixViewer | null): string[] =>
  buildSidebarSections(viewer).flatMap((section) => section.items.map((item) => item.id));

describe("resolveNavIdFromPathname", () => {
  const CASES: Array<[string, string]> = [
    ["/dashboard", "dashboard"],
    ["/tasks", "tasks"],
    ["/tasks/new", "tasks"],
    ["/tasks/task-1", "tasks"],
    ["/submissions/submission-1", "tasks"],
    ["/kpi", "kpi"],
    ["/kpi/teams/team-1", "kpi"],
    ["/kpi/members/member-1", "kpi"],
    ["/reports", "reports"],
    ["/reports/new", "reports"],
    ["/reports/report-1", "reports"],
    ["/reports/report-1/edit", "reports"],
    ["/members", "members"],
    ["/members/member-1", "members"],
    ["/teams", "teams"],
    ["/teams/team-1", "teams"],
    ["/admins", "admins"],
    ["/admins/admin-1", "admins"],
    ["/inventory", "inventory"],
    ["/inventory/items/item-1", "inventory"],
    ["/inventory/items/item-1/edit", "inventory"],
    ["/inventory/categories/category-1", "inventory"],
    ["/documents", "documents"],
    ["/todos", "todos"],
    ["/activity", "history"],
    ["/history", "history"],
    ["/guide", "guide"],
    ["/open-ops", "open-ops"],
  ];

  it.each(CASES)("resolves %s to %s", (pathname, expectedId) => {
    expect(resolveNavIdFromPathname(pathname)).toBe(expectedId);
  });

  const UNMATCHED = [
    "/notifications",
    "/",
    "/tasks-archive",
    "/reporting",
    "/dashboards",
    // CONNECT-F1-R1: the Contacts destination and its route were retired, so
    // the pathname must resolve to no destination rather than a stale one.
    "/contacts",
  ];

  it.each(UNMATCHED)("leaves %s without an active destination", (pathname) => {
    expect(resolveNavIdFromPathname(pathname)).toBeNull();
  });

  it("returns no destination for a missing pathname", () => {
    expect(resolveNavIdFromPathname(null)).toBeNull();
  });

  it("matches on whole segments only", () => {
    expect(resolveNavIdFromPathname("/tasks-archive")).toBeNull();
    expect(resolveNavIdFromPathname("/tasks/archive")).toBe("tasks");
    expect(resolveNavIdFromPathname("/kpis")).toBeNull();
  });
});

describe("resolveActiveNavId", () => {
  it("is pathname-authoritative when the destination is known", () => {
    expect(resolveActiveNavId("/kpi", "tasks")).toBe("kpi");
  });

  it("does not resurrect a conflicting legacy tab id", () => {
    // `/notifications` has no navigation destination; it must stay inactive
    // instead of highlighting Dashboard through the shell's default tab.
    expect(resolveActiveNavId("/notifications", "dashboard")).toBeNull();
  });

  it("keeps /guide as the Guide destination, never Dashboard", () => {
    expect(resolveActiveNavId("/guide", "dashboard")).toBe("guide");
  });

  it("uses the fallback only when there is no pathname", () => {
    expect(resolveActiveNavId(null, "todos")).toBe("todos");
    expect(resolveActiveNavId("", "dashboard")).toBe("dashboard");
    expect(resolveActiveNavId(null)).toBeNull();
  });
});

describe("buildSidebarSections", () => {
  it("lists primary, People and Operations for SUPER_ADMIN", () => {
    const sections = buildSidebarSections(makeViewer("SUPER_ADMIN"));

    expect(sections.map((section) => section.id)).toEqual(["primary", "people", "operations"]);
    expect(sections[0].label).toBeNull();
    expect(sections[1].label).toBe("People");
    expect(sections[2].label).toBe("Operations");
    expect(idsOf(makeViewer("SUPER_ADMIN"))).toEqual([
      "dashboard",
      "tasks",
      "kpi",
      "reports",
      "connect",
      "members",
      "teams",
      "admins",
      "inventory",
      "documents",
      "todos",
      "history",
    ]);
  });

  it("lists People for ADMIN without Admins management", () => {
    const sections = buildSidebarSections(makeViewer("ADMIN"));
    const people = sections.find((section) => section.id === "people");

    expect(people?.items.map((item) => item.id)).toEqual(["connect", "members", "teams"]);
    expect(sections[0].items.map((item) => item.id)).toEqual([
      "dashboard",
      "tasks",
      "kpi",
      "reports",
    ]);
  });

  it("keeps People for MEMBER with Connect as its only destination", () => {
    const sections = buildSidebarSections(makeViewer("MEMBER"));

    expect(sections.map((section) => section.id)).toEqual(["primary", "people", "operations"]);
    expect(sections[1].items.map((item) => item.id)).toEqual(["connect"]);
    expect(idsOf(makeViewer("MEMBER"))).toEqual([
      "dashboard",
      "tasks",
      "kpi",
      "connect",
      "inventory",
      "documents",
      "history",
    ]);
  });

  it("places Connect immediately before Members in People for every role", () => {
    for (const role of ["SUPER_ADMIN", "ADMIN", "MEMBER"] as const) {
      const people = buildSidebarSections(makeViewer(role)).find(
        (section) => section.id === "people",
      );
      const ids = people?.items.map((item) => item.id) ?? [];

      expect(ids[0], role).toBe("connect");
      if (role !== "MEMBER") expect(ids[1], role).toBe("members");
      expect(ids, role).not.toContain("contacts");
    }
  });

  it("renders nothing for an unauthenticated viewer", () => {
    expect(buildSidebarSections(null)).toEqual([]);
  });

  it("emits only declared destinations, never dormant sidebar routes", () => {
    const allowed = new Set([...NAV_DESTINATIONS.map((destination) => destination.id)]);
    const allowedHrefs = new Set(NAV_DESTINATIONS.map((destination) => destination.href));

    for (const section of buildSidebarSections(makeViewer("SUPER_ADMIN"))) {
      for (const item of section.items) {
        expect(allowed.has(item.id)).toBe(true);
        expect(allowedHrefs.has(item.href)).toBe(true);
      }
    }

    expect(allowedHrefs.has("/workspace")).toBe(false);
    expect(allowedHrefs.has("/settings")).toBe(false);
    expect(allowedHrefs.has("/contacts")).toBe(false);
  });

  it("exposes the User Guide destination to every role", () => {
    expect(canSeeGuide(makeViewer("SUPER_ADMIN"))).toBe(true);
    expect(canSeeGuide(makeViewer("ADMIN"))).toBe(true);
    expect(canSeeGuide(makeViewer("MEMBER"))).toBe(true);
    expect(canSeeGuide(null)).toBe(false);
  });

  it("keeps Open Ops as a declared support destination", () => {
    expect(NAV_DESTINATIONS).toContainEqual({
      id: "open-ops",
      label: "Open Ops",
      href: "/open-ops",
    });
  });
});
