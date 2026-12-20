import { describe, expect, it } from "vitest";
import { TOP_NAV_GROUPS, TOP_NAV_PRIMARY_TABS, TOP_NAV_TABS } from "@/constants/navigation";
import { canSeeNavigationItem } from "@/lib/auth/permissions";
import type { OperixViewer, UserRole } from "@/types/auth";

/**
 * Navigation authorization baseline (UI-D02-A).
 *
 * These assertions pin the *current* authorized navigation surface before the
 * horizontal top navigation is replaced by a collapsible sidebar. They describe
 * the contract the replacement has to preserve; they do not redefine it.
 *
 * The expected sets below are written out explicitly rather than derived from
 * `NAV_ROLES`, so that a silent widening of navigation authorization fails here
 * instead of being mirrored by the test.
 */

const ROLES: UserRole[] = ["SUPER_ADMIN", "ADMIN", "MEMBER"];

const scopeFor = (role: UserRole): OperixViewer["scope"] => {
  if (role === "SUPER_ADMIN") return { type: "GLOBAL" };
  if (role === "ADMIN") return { type: "ADMIN", teamIds: ["team-1"] };
  return { type: "MEMBER", teamId: "team-1" };
};

const makeViewer = (role: UserRole): OperixViewer => ({
  userId: `user-${role.toLowerCase()}`,
  role,
  status: "ACTIVE",
  scope: scopeFor(role),
});

/** Desktop primary links, in `TOP_NAV_PRIMARY_TABS` order. */
const VISIBLE_PRIMARY_TAB_IDS: Record<UserRole, string[]> = {
  SUPER_ADMIN: ["dashboard", "tasks", "kpi", "reports"],
  ADMIN: ["dashboard", "tasks", "kpi", "reports"],
  MEMBER: ["dashboard", "tasks", "kpi"],
};

/** People + Operations dropdown entries, flattened in `TOP_NAV_GROUPS` order. */
const VISIBLE_GROUP_ITEM_IDS: Record<UserRole, string[]> = {
  SUPER_ADMIN: [
    "connect",
    "members",
    "teams",
    "admins",
    "inventory",
    "documents",
    "todos",
    "history",
  ],
  ADMIN: ["connect", "members", "teams", "inventory", "documents", "todos", "history"],
  MEMBER: ["connect", "inventory", "documents", "history"],
};

/** Mobile drawer links, in `TOP_NAV_TABS` order (groups are flattened there). */
const VISIBLE_MOBILE_TAB_IDS: Record<UserRole, string[]> = {
  SUPER_ADMIN: [
    "dashboard",
    "admins",
    "members",
    "teams",
    "tasks",
    "kpi",
    "reports",
    "inventory",
    "documents",
    "todos",
    "history",
    "connect",
  ],
  ADMIN: [
    "dashboard",
    "members",
    "teams",
    "tasks",
    "kpi",
    "reports",
    "inventory",
    "documents",
    "todos",
    "history",
    "connect",
  ],
  MEMBER: ["dashboard", "tasks", "kpi", "inventory", "documents", "history", "connect"],
};

const visibleIds = (viewer: OperixViewer | null, items: { id: string }[]): string[] =>
  items.filter((item) => canSeeNavigationItem(viewer, item.id)).map((item) => item.id);

const groupItems = TOP_NAV_GROUPS.flatMap((group) => group.items);

describe("navigation visibility matrix", () => {
  describe.each(ROLES)("%s", (role) => {
    const viewer = makeViewer(role);

    it("sees exactly the authorized primary tabs", () => {
      expect(visibleIds(viewer, TOP_NAV_PRIMARY_TABS)).toEqual(VISIBLE_PRIMARY_TAB_IDS[role]);
    });

    it("sees exactly the authorized People / Operations entries", () => {
      expect(visibleIds(viewer, groupItems)).toEqual(VISIBLE_GROUP_ITEM_IDS[role]);
    });

    it("sees exactly the authorized flat navigation entries", () => {
      expect(visibleIds(viewer, TOP_NAV_TABS)).toEqual(VISIBLE_MOBILE_TAB_IDS[role]);
    });

    it("is authorized to open the User Guide", () => {
      expect(canSeeNavigationItem(viewer, "guide")).toBe(true);
    });

    it("is authorized to open the owner-private Open Ops workspace", () => {
      expect(canSeeNavigationItem(viewer, "open-ops")).toBe(true);
    });
  });

  it("hides every navigation destination from an unauthenticated viewer", () => {
    const everyLiveId = new Set([
      ...TOP_NAV_PRIMARY_TABS.map((tab) => tab.id),
      ...groupItems.map((item) => item.id),
      ...TOP_NAV_TABS.map((tab) => tab.id),
      "guide",
      "open-ops",
    ]);

    for (const id of everyLiveId) {
      expect(canSeeNavigationItem(null, id), id).toBe(false);
    }
  });

  it("restricts Admins management to SUPER_ADMIN", () => {
    expect(visibleIds(makeViewer("SUPER_ADMIN"), groupItems)).toContain("admins");
    expect(visibleIds(makeViewer("ADMIN"), groupItems)).not.toContain("admins");
    expect(visibleIds(makeViewer("MEMBER"), groupItems)).not.toContain("admins");
  });

  it("keeps People management away from MEMBER while leaving Connect", () => {
    const peopleItems = TOP_NAV_GROUPS.find((group) => group.id === "people")?.items ?? [];

    expect(visibleIds(makeViewer("MEMBER"), peopleItems)).toEqual(["connect"]);
  });

  it("retires the Contacts destination for every role", () => {
    // `canSeeNavigationItem` treats an undeclared id as visible (fail-open), so
    // the guarantee is that no renderer can ever ask about Contacts again: the
    // id is gone from both the destination metadata and the role table.
    expect(groupItems.map((item) => item.id)).not.toContain("contacts");
    expect(TOP_NAV_TABS.map((tab) => tab.id)).not.toContain("contacts");
    expect(groupItems.map((item) => item.href)).not.toContain("/contacts");
  });
});
