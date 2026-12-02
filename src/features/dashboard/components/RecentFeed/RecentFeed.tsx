import type { ComponentType } from "react";
import Link from "next/link";
import { EmptyState } from "@/components/ui/EmptyState";
import {
  CheckCircleIcon,
  ContactsIcon,
  FileDocIcon,
  LockIcon,
  ReportsIcon,
  ShieldCheckIcon,
  TodoIcon,
} from "@/components/icons";
import type { IconProps } from "@/components/icons";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import {
  formatActivityCode,
  getActivityActorName,
} from "@/features/activities/utils/activity-display";
import type { ActivityRecord } from "@/features/activities/types/activity.types";
import { resolveActivityTargetHref } from "@/features/activities/utils/activity-target";
import { formatNotificationType } from "@/features/notifications/utils/notification-display";
import { resolveNotificationTargetHref } from "@/features/notifications/utils/notification-target";
import { formatDashboardAsOf } from "../../utils/dashboard-format";
import type {
  SuperAdminDashboardOverview,
  MemberDashboardOverview,
} from "../../types/dashboard.types";
import {
  formatRecentActivityTime,
  resolveRecentActivityPresentation,
  type RecentActivityKind,
  type RecentActivityTone,
} from "./recent-activity.helpers";
import styles from "../DashboardAnalytics.module.css";

const ActivityHeaderIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
  </svg>
);

const NotificationHeaderIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);

/* -------------------------------------------------------------------------- */
/*  DashboardRecentActivity                                                     */
/* -------------------------------------------------------------------------- */

/**
 * The card shell every modernized Dashboard panel uses (VP5-A / VP5-B / VP5-D1):
 * same radius, border, surface gradient, padding and hover depth, so the four
 * Dashboard surfaces read as one system.
 */
const PANEL_SHELL = [
  "flex min-w-0 flex-col gap-3 overflow-hidden rounded-[20px] border border-line",
  "bg-linear-to-br from-elevated to-subtle p-5 shadow-[var(--card-shadow)]",
  "transition-[border-color,box-shadow] duration-200",
  "hover:border-line-strong hover:shadow-[0_10px_24px_rgba(0,0,0,0.25)] motion-reduce:transition-none",
  "max-[768px]:rounded-2xl max-[768px]:p-4",
].join(" ");

/*
 * One glyph per event family, in three tones. Red and emerald are reserved for
 * the two families that carry a real verdict: approved/completed work, and
 * rejected or withdrawn records. Colour never stands alone - the glyph and the
 * action text say the same thing, so a colour-blind reader loses nothing.
 */
const ICON_BY_KIND: Readonly<Record<RecentActivityKind, ComponentType<IconProps>>> = {
  security: LockIcon,
  approved: CheckCircleIcon,
  rejected: ShieldCheckIcon,
  document: FileDocIcon,
  report: ReportsIcon,
  task: TodoIcon,
  people: ContactsIcon,
  generic: ActivityHeaderIcon,
};

const TONE_CLASS: Readonly<Record<RecentActivityTone, string>> = {
  neutral: "border-line bg-subtle text-ink-muted",
  // The light theme needs a deeper shade to keep the 16px glyph legible on a pale
  // tinted well; the dark theme keeps the brighter shade it was designed with.
  positive:
    "border-[rgba(16,185,129,0.28)] bg-[rgba(16,185,129,0.12)] text-[#047857] dark:text-[#34d399]",
  negative:
    "border-[rgba(239,68,68,0.28)] bg-[rgba(239,68,68,0.12)] text-[#b91c1c] dark:text-[#f87171]",
};

/*
 * Icon | event text | timestamp. The timestamp is a real third column as soon as
 * the row has room for one; below 300px of container it moves under the event
 * text instead of squeezing the title. The row is the link when the event has a
 * destination, so the old per-row "Open" chip is gone: nothing here pretends to
 * be clickable when it is not.
 */
const ACTIVITY_ROW_BASE = [
  "-mx-2 grid grid-cols-[auto_minmax(0,1fr)] items-start gap-x-3 gap-y-1 rounded-lg px-2 py-2.5",
  "@min-[300px]/feed:grid-cols-[auto_minmax(0,1fr)_auto]",
].join(" ");

const ACTIVITY_TIME_BASE = [
  "col-start-2 row-start-2 shrink-0 text-[0.72rem] leading-snug font-medium text-ink-muted tabular-nums",
  "@min-[300px]/feed:col-start-3 @min-[300px]/feed:row-start-1 @min-[300px]/feed:pt-0.5",
].join(" ");

/**
 * The recorded time, never a guessed one.
 *
 * A relative label is only used inside a week; older events keep the product's
 * absolute date. Either way `<time dateTime>` carries the machine value, and the
 * relative form adds the absolute date as screen-reader-only text so the visual
 * shorthand never becomes the only information.
 */
const ActivityTimestamp = ({ createdAt, now }: { createdAt: string; now: number }) => {
  const time = formatRecentActivityTime(createdAt, now);

  return (
    <time
      data-recent-activity-time=""
      dateTime={time.iso ?? undefined}
      title={time.absolute ?? undefined}
      className={ACTIVITY_TIME_BASE}
    >
      {time.label === null ? (
        <>
          <span aria-hidden="true">&mdash;</span>
          <span className="sr-only">Timestamp unavailable</span>
        </>
      ) : time.isRelative && time.absolute ? (
        <>
          <span aria-hidden="true">{time.label}</span>
          <span className="sr-only">{time.absolute}</span>
        </>
      ) : (
        time.label
      )}
    </time>
  );
};

const RecentActivityRow = ({ activity, now }: { activity: ActivityRecord; now: number }) => {
  const href = resolveActivityTargetHref(activity);
  const { kind, tone } = resolveRecentActivityPresentation(activity);
  const Icon = ICON_BY_KIND[kind];

  const row = (
    <>
      <span
        aria-hidden="true"
        data-recent-activity-icon=""
        data-recent-activity-kind={kind}
        className={`mt-px flex size-9 shrink-0 items-center justify-center rounded-full border ${TONE_CLASS[tone]}`}
      >
        <Icon size={16} />
      </span>
      <div className="min-w-0">
        <p
          data-recent-activity-title=""
          className="m-0 text-[0.86rem] leading-snug font-semibold break-words text-ink"
        >
          {formatActivityCode(activity.action)}
        </p>
        <p
          data-recent-activity-context=""
          className="mt-0.5 mb-0 text-[0.78rem] leading-snug break-words text-ink-secondary"
        >
          {getActivityActorName(activity)}
        </p>
      </div>
      <ActivityTimestamp createdAt={activity.createdAt} now={now} />
    </>
  );

  return (
    <li data-recent-activity-row="" className="min-w-0">
      {href ? (
        <Link
          href={href}
          className={`${ACTIVITY_ROW_BASE} transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-reduce:transition-none`}
        >
          {row}
        </Link>
      ) : (
        <div className={ACTIVITY_ROW_BASE}>{row}</div>
      )}
    </li>
  );
};

export const DashboardRecentActivity = ({
  activities,
  asOf,
}: {
  activities: SuperAdminDashboardOverview["recentActivity"];
  /**
   * The overview payload's own snapshot time (`context.asOf`). Relative labels
   * are measured against it rather than against the browser clock, so every
   * row on the page describes the same instant as the rest of the Dashboard,
   * the value is server-authoritative (no client clock skew), and rendering
   * stays pure - which is also why there is no timer here. Without a usable
   * snapshot the feed simply shows absolute dates.
   */
  asOf?: string;
}) => {
  const now = asOf ? new Date(asOf).getTime() : Number.NaN;

  return (
    <div
      data-recent-activity=""
      data-recent-activity-count={activities.length}
      className={PANEL_SHELL}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-[rgba(239,68,68,0.12)] text-brand shadow-[0_0_12px_rgba(239,68,68,0.15)]"
          >
            <ActivityHeaderIcon />
          </span>
          <h3 className="m-0 text-[1.05rem] font-extrabold tracking-[-0.01em] text-ink">
            {DASHBOARD_STRINGS.activities.recentActivityTitle}
          </h3>
        </div>
        <Link
          href="/activity"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-subtle px-2.5 py-1 text-[0.76rem] font-bold text-ink-secondary transition-colors hover:border-line-strong hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-reduce:transition-none"
        >
          {DASHBOARD_STRINGS.activities.viewAllActivity}
          <span aria-hidden="true">&rarr;</span>
        </Link>
      </div>

      {activities.length === 0 ? (
        /*
         * Zero events is a measured answer, not a failure. The composed state
         * keeps the panel from collapsing to a one-line note and states nothing
         * the payload does not: no placeholder event, no invented timestamp.
         */
        <div
          data-recent-activity-empty=""
          className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl px-4 py-8 text-center"
        >
          <span
            aria-hidden="true"
            className="flex size-11 items-center justify-center rounded-full border border-line bg-subtle text-ink-muted"
          >
            <ActivityHeaderIcon />
          </span>
          <p className="m-0 text-[0.9rem] font-bold text-ink">
            {DASHBOARD_STRINGS.activities.noRecentActivityTitle}
          </p>
          <p className="m-0 max-w-[32ch] text-[0.78rem] leading-[1.5] font-medium text-ink-secondary">
            {DASHBOARD_STRINGS.activities.noRecentActivityMessage}
          </p>
        </div>
      ) : (
        <ul
          role="list"
          className="@container/feed m-0 flex list-none flex-col divide-y divide-line p-0"
        >
          {activities.map((activity) => (
            <RecentActivityRow key={activity.id} activity={activity} now={now} />
          ))}
        </ul>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/*  DashboardRecentNotifications                                                */
/* -------------------------------------------------------------------------- */

export const DashboardRecentNotifications = ({
  notifications,
}: {
  notifications: MemberDashboardOverview["recentNotifications"];
}) => (
  <div className={styles.preview}>
    <div className={styles.previewHeader}>
      <div className={styles.headerTitleGroup}>
        <span className={styles.headerIconWrap}>
          <NotificationHeaderIcon />
        </span>
        <h3>Recent Notifications</h3>
      </div>
      <Link href="/notifications" className={styles.viewAllLink}>
        View all Notifications &rarr;
      </Link>
    </div>
    {notifications.length === 0 ? (
      <EmptyState
        title="No recent Notifications"
        message="No Notification records were returned."
      />
    ) : (
      <div className={styles.previewList}>
        {notifications.map((notification) => {
          const href = resolveNotificationTargetHref(notification);

          return (
            <article key={notification.id} className={styles.previewItem}>
              <div className={styles.previewContent}>
                <div className={styles.previewMetaTop}>
                  <span className={notification.isRead ? styles.readBadge : styles.unreadBadge}>
                    {!notification.isRead ? <span className={styles.unreadDot} /> : null}
                    {notification.isRead ? "Read" : "Unread"}
                  </span>
                </div>
                <h4 className={styles.previewTitle}>{notification.title}</h4>
                <p className={styles.previewBody}>{notification.body}</p>
                <small className={styles.previewMeta}>
                  {formatNotificationType(notification.type)} ·{" "}
                  {notification.actor?.name ?? "System"} ·{" "}
                  {formatDashboardAsOf(notification.createdAt)}
                </small>
              </div>
              {href ? (
                <Link href={href} className={styles.openBtn}>
                  Open
                </Link>
              ) : null}
            </article>
          );
        })}
      </div>
    )}
  </div>
);
