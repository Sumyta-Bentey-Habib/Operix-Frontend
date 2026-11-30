import { TOP_NAV_GROUPS, TOP_NAV_PRIMARY_TABS } from "@/constants/navigation";
import { canSeeNavigationItem } from "@/lib/auth/permissions";
import type { OperixViewer } from "@/types/auth";
import { GUIDE_DESTINATION } from "../navigation-view";

/**
 * Searchable entries for the header command palette (UI-D05-VP3-A).
 *
 * ## Why this is a navigation palette and not a global search
 *
 * The capability audit for this batch found no cross-entity search anywhere in
 * Operix: the backend exposes no `search` route or query contract over tasks,
 * members or reports (the only `search` parameter in the API is
 * `GET /documents?search=`), and the frontend only filters one list at a time
 * inside its own feature. A field in the header that promised "tasks, members,
 * reports" would therefore be an inert imitation that either returns nothing or
 * has to query one page of records and claim completeness.
 *
 * So the palette searches exactly what this application can truthfully answer
 * without a new backend contract: **the destinations the signed-in viewer is
 * already allowed to open**, plus the one shell action this component can invoke
 * without duplicating auth or theme logic (Ask Operix).
 *
 * ## Why it cannot leak a hidden destination
 *
 * Entries are derived from the same `TOP_NAV_*` metadata the sidebar renders and
 * pass through the same `canSeeNavigationItem` gate. There is no second
 * permission table, no duplicated role list and no client-side "isAdmin" check,
 * so a destination the shell hides (for example `admins` for a Member) cannot
 * appear here even if the metadata changes.
 */

export type CommandPaletteKind = "page" | "action";

export interface CommandPaletteEntry {
  id: string;
  kind: CommandPaletteKind;
  label: string;
  description: string | null;
  /** Destination for a page; `null` for an action, which is invoked instead. */
  href: string | null;
  /** Group heading the entry is listed under. */
  group: string;
}

/** Id of the one shell action the palette can trigger. */
export const ASK_OPERIX_ACTION_ID = "action-ask-operix";

const PAGES_GROUP = "Pages";

const PAGE_GROUP_LABELS: Record<string, string> = { people: "People", operations: "Operations" };

/** Action entry, only offered when the shell actually wires the handler. */
export const createAskOperixAction = (label: string, description: string): CommandPaletteEntry => ({
  id: ASK_OPERIX_ACTION_ID,
  kind: "action",
  label,
  description,
  href: null,
  group: "Actions",
});

/**
 * Every destination the viewer may open, in the order the navigation metadata
 * declares them. The User Guide is included only when the shell would offer it.
 */
export const buildPalettePages = (viewer: OperixViewer | null): CommandPaletteEntry[] => {
  if (!viewer) return [];

  const entries: CommandPaletteEntry[] = [];

  for (const item of TOP_NAV_PRIMARY_TABS) {
    if (!canSeeNavigationItem(viewer, item.id)) continue;
    entries.push({
      id: item.id,
      kind: "page",
      label: item.label,
      description: item.description ?? null,
      href: item.href,
      group: PAGES_GROUP,
    });
  }

  for (const group of TOP_NAV_GROUPS) {
    for (const item of group.items) {
      if (!canSeeNavigationItem(viewer, item.id)) continue;
      entries.push({
        id: item.id,
        kind: "page",
        label: item.label,
        description: item.description ?? null,
        href: item.href,
        group: PAGE_GROUP_LABELS[group.id] ?? group.label,
      });
    }
  }

  if (canSeeNavigationItem(viewer, GUIDE_DESTINATION.id)) {
    entries.push({
      id: GUIDE_DESTINATION.id,
      kind: "page",
      label: GUIDE_DESTINATION.label,
      description: "How to use Operix",
      href: GUIDE_DESTINATION.href,
      group: PAGES_GROUP,
    });
  }

  return entries;
};

/** Lowercase, accent-folded form used for every comparison. */
export const normalizeSearchText = (value: string): string =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();

const scoreToken = (entry: CommandPaletteEntry, token: string): number => {
  const label = normalizeSearchText(entry.label);
  const description = entry.description ? normalizeSearchText(entry.description) : "";

  if (label === token) return 120;
  if (label.startsWith(token)) return 90;

  // A word inside the label, so "list" still finds "Todo List".
  if (label.split(/[^a-z0-9]+/).some((word) => word.startsWith(token))) return 70;
  if (label.includes(token)) return 60;
  if (description.split(/[^a-z0-9]+/).some((word) => word.startsWith(token))) return 34;
  if (description.includes(token)) return 28;
  if (entry.group && normalizeSearchText(entry.group).includes(token)) return 22;
  if (entry.href && normalizeSearchText(entry.href).includes(token)) return 18;

  return 0;
};

/**
 * Filter and rank entries for a query.
 *
 * Every whitespace-separated token has to match somewhere, so "people member"
 * narrows instead of widening. An empty query returns every entry in metadata
 * order - the palette opens as a complete list of what the viewer may open, so
 * no query is needed to discover it.
 */
export const filterPaletteEntries = (
  entries: readonly CommandPaletteEntry[],
  query: string,
): CommandPaletteEntry[] => {
  const normalized = normalizeSearchText(query);
  if (!normalized) return [...entries];

  const tokens = normalized.split(/\s+/).filter(Boolean);

  return entries
    .map((entry, index) => {
      let score = 0;
      for (const token of tokens) {
        const tokenScore = scoreToken(entry, token);
        if (tokenScore === 0) return { entry, score: 0, index };
        score += tokenScore;
      }
      return { entry, score, index };
    })
    .filter((candidate) => candidate.score > 0)
    .sort((a, b) => (b.score === a.score ? a.index - b.index : b.score - a.score))
    .map((candidate) => candidate.entry);
};

/** The listbox id, shared by the combobox's `aria-controls` and the listbox. */
export const PALETTE_LISTBOX_ID = "app-command-palette-listbox";

/** Stable option id so `aria-activedescendant` can point at the active row. */
export const paletteOptionId = (entryId: string): string => `app-command-palette-option-${entryId}`;

export interface PaletteGroup {
  label: string;
  entries: CommandPaletteEntry[];
}

/** Group labels in navigation order, so the list never reshuffles between groups. */
export const paletteGroupOrder = (entries: readonly CommandPaletteEntry[]): string[] => {
  const order: string[] = [];
  for (const entry of entries) {
    if (!order.includes(entry.group)) order.push(entry.group);
  }
  return order;
};

/**
 * Group ranked entries for rendering.
 *
 * Ranking decides the order *inside* a group; `order` (derived from the
 * unfiltered navigation metadata) decides the order *of* the groups. Without
 * that split a strong match in Operations would jump above Pages and the list
 * would reshuffle on every keystroke, moving the row under the reader's eyes.
 */
export const groupPaletteEntries = (
  entries: readonly CommandPaletteEntry[],
  order: readonly string[],
): PaletteGroup[] => {
  const buckets = new Map<string, CommandPaletteEntry[]>();
  for (const label of order) buckets.set(label, []);

  for (const entry of entries) {
    const bucket = buckets.get(entry.group);
    if (bucket) bucket.push(entry);
    else buckets.set(entry.group, [entry]);
  }

  return [...buckets.entries()]
    .filter(([, list]) => list.length > 0)
    .map(([label, list]) => ({ label, entries: list }));
};
