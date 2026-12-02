import { formatDisplayDate } from "@/utils/date";

/**
 * Presentation mapping for the Dashboard "Recent Activity" feed (UI-D05-VP5-D1).
 *
 * The feed renders only what the backend activity record actually carries:
 * `action`, `entityType`, the actor name and `createdAt`. Nothing here reads
 * `metadata`, invents a description, or infers a status the record does not
 * state - the icon and the timestamp are the only things this module decides.
 *
 * ## Why this is a separate mapping from `ActivityItem`
 *
 * The full Activity Feed route classifies its rows in
 * `features/activities/components/ActivityItem/ActivityItem.tsx` and colours them
 * with CSS-module tone classes. That file is shared by `/activity` and is out of
 * scope for this batch, so the Dashboard preview keeps its own presentation-only
 * mapping instead of importing a private helper. The **keyword classes are the
 * same** (password/auth/lock, approve/complete, reject/cancel/delete,
 * document/import/attach, task, report), so one event keeps the same identity in
 * both places; only the palette is narrowed to the three tones the modernized
 * Dashboard uses. Unifying the two maps is a separate cleanup.
 */

/** What the event is about, as far as its own action code states. */
export type RecentActivityKind =
  "security" | "approved" | "rejected" | "document" | "report" | "task" | "people" | "generic";

/** Three-tone palette. Red/emerald are semantic; everything else is neutral. */
export type RecentActivityTone = "neutral" | "positive" | "negative";

export interface RecentActivityPresentation {
  kind: RecentActivityKind;
  tone: RecentActivityTone;
}

/**
 * Ordered, deterministic classification. Order matters: a task attachment is a
 * document event before it is a task event, and an approved task is an approval
 * before it is a task.
 *
 * The patterns are derived from the real action vocabulary in
 * `backend/src/shared/activity/activity-metadata.helper.ts`.
 */
const ACTION_CLASSES: ReadonlyArray<{ kind: RecentActivityKind; pattern: RegExp }> = [
  { kind: "security", pattern: /PASSWORD|AUTH|SECURITY|LOCK|SETUP_RESENT|SESSION/ },
  { kind: "rejected", pattern: /REJECT|DENY|CANCEL|DELETE|REVOKE|PURGE|_REMOVED/ },
  { kind: "approved", pattern: /APPROV|COMPLET|SUCCESS|ACTIVATED|ENABLED/ },
  { kind: "document", pattern: /DOCUMENT|FILE|UPLOAD|ATTACH|IMPORT|INVENTORY|EXPORT/ },
  { kind: "report", pattern: /REPORT/ },
  { kind: "task", pattern: /(^|_)TASK(_|$)/ },
];

/**
 * Fallback for action codes this build does not know: the entity type still
 * tells the reader what kind of record moved. Unknown on both axes falls back to
 * `generic`, which is the only value that makes no claim at all.
 */
const ENTITY_CLASSES: Readonly<Record<string, RecentActivityKind>> = {
  USER: "people",
  TEAM: "people",
  MEMBERSHIP: "people",
  TASK: "task",
  SUBMISSION: "task",
  REPORT: "report",
  IMPORT: "document",
  INVENTORY_CATEGORY: "document",
  INVENTORY_ITEM: "document",
  INVENTORY_ASSIGNMENT: "document",
};

const TONE_BY_KIND: Readonly<Record<RecentActivityKind, RecentActivityTone>> = {
  security: "neutral",
  approved: "positive",
  rejected: "negative",
  document: "neutral",
  report: "neutral",
  task: "neutral",
  people: "neutral",
  generic: "neutral",
};

export const resolveRecentActivityPresentation = ({
  action,
  entityType,
}: {
  action: string;
  entityType: string;
}): RecentActivityPresentation => {
  const upperAction = action.toUpperCase();

  const matched = ACTION_CLASSES.find((entry) => entry.pattern.test(upperAction));
  const kind = matched?.kind ?? ENTITY_CLASSES[entityType.toUpperCase()] ?? "generic";

  return { kind, tone: TONE_BY_KIND[kind] };
};

/* -------------------------------------------------------------------------- */
/*  Timestamps                                                                */
/* -------------------------------------------------------------------------- */

const MINUTE_MS = 60_000;
const HOUR_MS = 3_600_000;
const DAY_MS = 86_400_000;

/**
 * Relative labels are only used inside a week. Beyond that the existing
 * application convention (`formatDisplayDate`, en-GB "23 Aug 2026") is more
 * readable than "101d ago", and it is the same string the rest of the product
 * shows for an absolute date.
 */
const RELATIVE_WINDOW_MS = 7 * DAY_MS;

export interface RecentActivityTime {
  /** Visible label; `null` when the record carries no readable timestamp. */
  label: string | null;
  /** Full absolute date, used as the accessible alternative and the tooltip. */
  absolute: string | null;
  /** ISO value for `<time dateTime>`; `null` when unreadable. */
  iso: string | null;
  /** True when `label` is relative and therefore needs the absolute alternative. */
  isRelative: boolean;
}

const EMPTY_TIME: RecentActivityTime = {
  label: null,
  absolute: null,
  iso: null,
  isRelative: false,
};

/**
 * Formats one activity timestamp against an explicit `now`.
 *
 * `now` is passed in rather than read here: the Dashboard measures against the
 * overview payload's own `asOf` snapshot, every row of one render agrees on it,
 * and the helper stays a pure function that is testable without freezing the
 * clock. There is deliberately no interval - a dashboard is a snapshot, and a
 * self-updating clock would be a timer no requirement asks for.
 *
 * - unreadable or missing timestamp -> `null` label (rendered as unavailable);
 * - missing or unreadable `now` -> the absolute date, never a guessed "ago";
 * - timestamp in the future (clock skew) -> absolute date, never "in 3h";
 * - under 7 days -> "Just now" / "5m ago" / "2h ago" / "3d ago";
 * - 7 days and older -> the application's absolute date.
 *
 * Relative arithmetic is epoch-based, so it is timezone-independent. The
 * absolute fallback uses the product's existing en-GB date formatter, which is
 * what every other screen already renders.
 */
export const formatRecentActivityTime = (value: string, now: number): RecentActivityTime => {
  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    return EMPTY_TIME;
  }

  const absolute = formatDisplayDate(value);
  const iso = parsed.toISOString();

  if (!Number.isFinite(now)) {
    return { label: absolute, absolute, iso, isRelative: false };
  }

  const elapsed = now - parsed.getTime();

  if (elapsed < 0 || elapsed >= RELATIVE_WINDOW_MS) {
    return { label: absolute, absolute, iso, isRelative: false };
  }

  if (elapsed < MINUTE_MS) {
    return { label: "Just now", absolute, iso, isRelative: true };
  }

  if (elapsed < HOUR_MS) {
    return { label: `${Math.floor(elapsed / MINUTE_MS)}m ago`, absolute, iso, isRelative: true };
  }

  if (elapsed < DAY_MS) {
    return { label: `${Math.floor(elapsed / HOUR_MS)}h ago`, absolute, iso, isRelative: true };
  }

  return { label: `${Math.floor(elapsed / DAY_MS)}d ago`, absolute, iso, isRelative: true };
};
