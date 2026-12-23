import type { OperixNotification } from "@/features/notifications/types/notification.types";

/**
 * Presentation mapping for the Dashboard "Recent Notifications" panel
 * (UI-D05-VP5-D3).
 *
 * The panel renders only what the notification record carries: `type`, `title`,
 * `body`, `isRead`, the actor name, `createdAt` and `targetType`/`targetId`. This
 * module decides two things and nothing else:
 *
 *   - which glyph family the record belongs to, and
 *   - which of the three tones that family paints with.
 *
 * It never rewrites the title, paraphrases the body, guesses a priority, or
 * derives a status the record does not state. Notification `type` is a free-form
 * string on the backend (see `prisma/schema/notification.prisma`), so the mapping
 * is built from the exact vocabulary the backend emits today plus a defensive
 * pattern fallback for a type this build has not seen yet.
 *
 * ## Vocabulary this maps
 *
 * `TASK_ASSIGNED`, `TASK_CLAIMED`, `TASK_RELEASED`, `TASK_GLOBAL_DISTRIBUTION`,
 * `TASK_REMINDER`, `TASK_RECURRENCE_BLOCKED`, `TASK_SUBMITTED`,
 * `TASK_RESUBMITTED`, `TASK_APPROVED`, `TASK_REVISION_REQUESTED`,
 * `REPORT_SUBMITTED`, `REPORT_APPROVED`, `REPORT_REVISION_REQUESTED`,
 * `INVENTORY_ASSIGNED`, `REGISTRATION_REQUESTED`, `MEMBER_ASSIGNED_TO_TEAM`,
 * `MEMBER_TRANSFERRED`, `TEAM_ADMIN_REASSIGNED`.
 */

/** What the notification is about, as far as its own type states. */
export type RecentNotificationKind =
  | "task"
  | "reminder"
  | "submission"
  | "approved"
  | "revision"
  | "blocked"
  | "report"
  | "inventory"
  | "people"
  | "registration"
  | "generic";

/** The same three-tone palette the activity feed uses. Red/emerald are semantic. */
export type RecentNotificationTone = "neutral" | "positive" | "negative";

export interface RecentNotificationPresentation {
  kind: RecentNotificationKind;
  tone: RecentNotificationTone;
}

/**
 * Exact type -> kind. Ordered so the more specific outcome wins: an approved task
 * is an approval, not a task, and a revision request is a revision, not a
 * submission.
 */
const TYPE_KINDS: Readonly<Record<string, RecentNotificationKind>> = {
  TASK_ASSIGNED: "task",
  TASK_CLAIMED: "task",
  TASK_RELEASED: "task",
  TASK_GLOBAL_DISTRIBUTION: "task",
  TASK_REMINDER: "reminder",
  TASK_RECURRENCE_BLOCKED: "blocked",
  TASK_SUBMITTED: "submission",
  TASK_RESUBMITTED: "submission",
  TASK_APPROVED: "approved",
  TASK_REVISION_REQUESTED: "revision",
  TASK_COMPLETED: "approved",
  TASK_OVERDUE: "blocked",
  TEAM_TASK_COMPLETED: "approved",
  TEAM_AT_RISK: "blocked",
  GOAL_ACHIEVED: "approved",
  REPORT_SUBMITTED: "report",
  REPORT_APPROVED: "approved",
  REPORT_REVISION_REQUESTED: "revision",
  INVENTORY_ASSIGNED: "inventory",
  REGISTRATION_REQUESTED: "registration",
  MEMBER_ASSIGNED_TO_TEAM: "people",
  MEMBER_TRANSFERRED: "people",
  TEAM_ADMIN_REASSIGNED: "people",
};

/**
 * Fallback for a type this build does not know. Ordered the same way as the
 * activity helper: an outcome keyword beats a subject keyword.
 */
const TYPE_PATTERNS: ReadonlyArray<{ kind: RecentNotificationKind; pattern: RegExp }> = [
  { kind: "revision", pattern: /REVISION/ },
  { kind: "approved", pattern: /APPROV|COMPLET/ },
  { kind: "blocked", pattern: /BLOCK|FAIL|REJECT|CANCEL|OVERDUE/ },
  { kind: "reminder", pattern: /REMIND|DUE|DEADLINE/ },
  { kind: "report", pattern: /REPORT/ },
  { kind: "inventory", pattern: /INVENTORY|STOCK/ },
  { kind: "registration", pattern: /REGISTRATION/ },
  { kind: "people", pattern: /MEMBER|TEAM|ADMIN/ },
  { kind: "submission", pattern: /SUBMIT|RESUBMIT/ },
  { kind: "task", pattern: /TASK/ },
];

/**
 * The entity a notification points at still tells the reader what kind of record
 * moved, which is the only honest fallback for an unknown type.
 */
const TARGET_KINDS: Readonly<Record<string, RecentNotificationKind>> = {
  TASK: "task",
  SUBMISSION: "submission",
  REPORT: "report",
  INVENTORY_ASSIGNMENT: "inventory",
  TEAM: "people",
  REGISTRATION_REQUEST: "registration",
  USER_REGISTRATION: "registration",
};

const TONE_BY_KIND: Readonly<Record<RecentNotificationKind, RecentNotificationTone>> = {
  task: "neutral",
  reminder: "neutral",
  submission: "neutral",
  approved: "positive",
  // A revision request and a blocked recurrence are the two outcomes that ask the
  // reader to act again, so they carry the "needs attention" tone. They are not
  // rejections: the title still states exactly what happened.
  revision: "negative",
  blocked: "negative",
  report: "neutral",
  inventory: "neutral",
  people: "neutral",
  registration: "neutral",
  generic: "neutral",
};

export const resolveRecentNotificationPresentation = ({
  type,
  targetType,
}: Pick<OperixNotification, "type" | "targetType">): RecentNotificationPresentation => {
  const upperType = (type ?? "").toUpperCase();

  const exact = TYPE_KINDS[upperType];
  if (exact) return { kind: exact, tone: TONE_BY_KIND[exact] };

  const matched = TYPE_PATTERNS.find((entry) => entry.pattern.test(upperType));
  if (matched) return { kind: matched.kind, tone: TONE_BY_KIND[matched.kind] };

  const byTarget = TARGET_KINDS[(targetType ?? "").toUpperCase()];
  if (byTarget) return { kind: byTarget, tone: TONE_BY_KIND[byTarget] };

  return { kind: "generic", tone: TONE_BY_KIND.generic };
};
