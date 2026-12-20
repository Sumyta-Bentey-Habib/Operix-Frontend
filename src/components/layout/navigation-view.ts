import { TOP_NAV_GROUPS, TOP_NAV_PRIMARY_TABS, type NavItemDetail } from "@/constants/navigation";
import { canSeeNavigationItem } from "@/lib/auth/permissions";
import type { OperixViewer } from "@/types/auth";

/**
 * Sidebar navigation presentation model (UI-D02-B).
 *
 * This module is the single place that turns the existing navigation metadata
 * into what the sidebar renders. It changes no authorization rule: every item
 * still passes through `canSeeNavigationItem`, and no id or destination is
 * introduced here.
 */

export interface SidebarNavItem {
  id: string;
  label: string;
  href: string;
}

export interface SidebarNavSection {
  /** `primary` is the ungrouped block of top-level destinations. */
  id: string;
  /** `null` for the ungrouped primary block. */
  label: string | null;
  items: SidebarNavItem[];
}

const toNavItem = (item: NavItemDetail): SidebarNavItem => ({
  id: item.id,
  label: item.label,
  href: item.href,
});

/**
 * The Guide is a real, authorized destination that is not part of
 * `TOP_NAV_TABS`. It is rendered by the utility header rather than the sidebar,
 * but active-route resolution still has to recognise it so `/guide` never falls
 * back to another destination.
 */
export const GUIDE_DESTINATION: SidebarNavItem = {
  id: "guide",
  label: "User Guide",
  href: "/guide",
};

/**
 * Dedicated Open Ops AI workspace. It sits in the AI & Support sidebar group
 * with the User Guide and is available to every active role because
 * conversations are owner-private.
 */
export const OPEN_OPS_DESTINATION: SidebarNavItem = {
  id: "open-ops",
  label: "Open Ops",
  href: "/open-ops",
};

/** Every destination the shell can mark as active. */
export const NAV_DESTINATIONS: SidebarNavItem[] = [
  ...TOP_NAV_PRIMARY_TABS.map(toNavItem),
  ...TOP_NAV_GROUPS.flatMap((group) => group.items.map(toNavItem)),
  OPEN_OPS_DESTINATION,
  GUIDE_DESTINATION,
];

/**
 * Routes that intentionally resolve to an existing destination without being
 * that destination's own href.
 *
 * - `/submissions/*` is the Task submission detail workflow, so it belongs to
 *   the Tasks destination.
 * - `/history` is the audit history page; the single "Activity Feed"
 *   destination points at `/activity`. Both routes are the same destination -
 *   no `/history` navigation entry exists or is added.
 */
const ROUTE_ALIASES: ReadonlyArray<{ prefix: string; id: string }> = [
  { prefix: "/submissions", id: "tasks" },
  { prefix: "/history", id: "history" },
];

const matchesPrefix = (pathname: string, prefix: string): boolean =>
  pathname === prefix || pathname.startsWith(`${prefix}/`);

/**
 * Pathname-authoritative active destination.
 *
 * Segment-aware longest-prefix matching, so `/tasks/task-1` resolves to `tasks`
 * while `/tasks-archive` cannot match `/tasks`. Returns `null` when the pathname
 * belongs to no navigation destination (for example `/notifications`), which
 * leaves every destination inactive instead of falsely highlighting Dashboard.
 */
export const resolveNavIdFromPathname = (pathname: string | null): string | null => {
  if (!pathname) return null;

  let bestId: string | null = null;
  let bestLength = 0;

  const consider = (id: string, prefix: string): void => {
    if (!matchesPrefix(pathname, prefix)) return;
    if (prefix.length <= bestLength) return;
    bestId = id;
    bestLength = prefix.length;
  };

  for (const destination of NAV_DESTINATIONS) {
    consider(destination.id, destination.href);
  }
  for (const alias of ROUTE_ALIASES) {
    consider(alias.id, alias.prefix);
  }

  return bestId;
};

/**
 * Resolves the destination to mark with `aria-current="page"`.
 *
 * The pathname is authoritative. `fallbackId` (the shell's historical
 * `activeTab` prop) is only consulted when there is no pathname at all, which
 * keeps the public prop meaningful without letting it contradict the URL.
 */
export const resolveActiveNavId = (
  pathname: string | null,
  fallbackId: string | null = null,
): string | null => (pathname ? resolveNavIdFromPathname(pathname) : fallbackId);

/** Visible sidebar sections, in the order the metadata declares them. */
export const buildSidebarSections = (viewer: OperixViewer | null): SidebarNavSection[] => {
  const sections: SidebarNavSection[] = [];

  const primary = TOP_NAV_PRIMARY_TABS.filter((item) => canSeeNavigationItem(viewer, item.id)).map(
    toNavItem,
  );

  if (primary.length > 0) {
    sections.push({ id: "primary", label: null, items: primary });
  }

  for (const group of TOP_NAV_GROUPS) {
    const items = group.items
      .filter((item) => canSeeNavigationItem(viewer, item.id))
      .map(toNavItem);

    // An empty group is dropped, exactly as the previous navigation did.
    if (items.length > 0) {
      sections.push({ id: group.id, label: group.label, items });
    }
  }

  return sections;
};

/** Whether the utility header may offer the User Guide destination. */
export const canSeeGuide = (viewer: OperixViewer | null): boolean =>
  canSeeNavigationItem(viewer, GUIDE_DESTINATION.id);
