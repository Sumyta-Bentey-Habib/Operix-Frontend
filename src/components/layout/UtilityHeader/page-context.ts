import { NAV_DESTINATIONS } from "../navigation-view";

/**
 * Page-context label for the utility header (UI-D03-A).
 *
 * The header shows where the user is, but it must never invent a title and must
 * never surface a raw identifier. Every label therefore comes from existing
 * navigation metadata or from the route itself, and dynamic segments
 * (`/tasks/:id`, `/members/:id`, ...) deliberately resolve to the stable parent
 * destination instead of the id.
 *
 * No authorization is evaluated here: this is presentation only, and the
 * destinations themselves are still filtered by `canSeeNavigationItem` where
 * they are rendered.
 */

interface RouteLabel {
  prefix: string;
  label: string;
}

/**
 * Destinations come from the single navigation source of truth, so a label can
 * never drift from the sidebar. The extra entries are real routes that are not
 * navigation destinations of their own:
 *
 * - `/notifications` is a page without a sidebar destination.
 * - `/submissions/*` is the Task submission workflow (same destination as Tasks).
 * - `/history` is the audit history page; the destination label is Activity Feed.
 */
const ROUTE_LABELS: ReadonlyArray<RouteLabel> = [
  ...NAV_DESTINATIONS.map((destination) => ({
    prefix: destination.href,
    label: destination.label,
  })),
  { prefix: "/notifications", label: "Notifications" },
  { prefix: "/submissions", label: "Tasks" },
  { prefix: "/history", label: "Activity Feed" },
];

const matchesPrefix = (pathname: string, prefix: string): boolean =>
  pathname === prefix || pathname.startsWith(`${prefix}/`);

/** Drops query/hash and trailing slashes without touching the segment itself. */
const normalizePathname = (pathname: string): string => {
  const withoutQuery = pathname.split("?")[0].split("#")[0];
  const trimmed = withoutQuery.replace(/\/+$/, "");
  return trimmed === "" ? "/" : trimmed;
};

/**
 * Resolves the contextual page label for a pathname.
 *
 * Segment-aware longest-prefix matching means `/tasks/task-1` resolves to
 * `Tasks` while `/tasks-archive` matches nothing. Returns `null` when the route
 * is unknown, which lets the header render no context instead of a UUID or a
 * fabricated title.
 */
export const resolvePageContext = (pathname: string | null | undefined): string | null => {
  if (!pathname) return null;

  const normalized = normalizePathname(pathname);
  let bestLabel: string | null = null;
  let bestLength = 0;

  for (const route of ROUTE_LABELS) {
    if (!matchesPrefix(normalized, route.prefix)) continue;
    if (route.prefix.length <= bestLength) continue;
    bestLabel = route.label;
    bestLength = route.prefix.length;
  }

  return bestLabel;
};
