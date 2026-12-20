import type { ComponentType, ReactNode } from "react";
import Link from "next/link";
import {
  BellIcon,
  CheckCircleIcon,
  ClockIcon,
  ContactsIcon,
  FileDocIcon,
  FilterEditIcon,
  LockIcon,
  ReportsIcon,
  SendIcon,
  ShieldCheckIcon,
  TodoIcon,
} from "@/components/icons";
import type { IconProps } from "@/components/icons";
import { useOptionalAuth } from "@/context/AuthContext";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import {
  formatActivityCode,
  getActivityActorName,
} from "@/features/activities/utils/activity-display";
import type { ActivityRecord } from "@/features/activities/types/activity.types";
import { resolveActivityTargetHref } from "@/features/activities/utils/activity-target";
import {
  formatNotificationType,
  getNotificationActorName,
} from "@/features/notifications/utils/notification-display";
import { resolveNotificationTargetHref } from "@/features/notifications/utils/notification-target";
import type { OperixNotification } from "@/features/notifications/types/notification.types";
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
import {
  resolveRecentNotificationPresentation,
  type RecentNotificationKind,
} from "./recent-notification.helpers";

const ActivityHeaderIcon = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
  </svg>
);

const NotificationHeaderIcon = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);

/* -------------------------------------------------------------------------- */
/*  Shared feed substrate                                                      */
/* -------------------------------------------------------------------------- */

/**
 * The card shell every modernized Dashboard panel uses (VP5-A / VP5-B / VP5-D1 /
 * VP5-D2 / VP5-D3): same radius, border, surface gradient, padding and hover
 * depth, so the Dashboard surfaces read as one system.
 */
const PANEL_SHELL = [
  "flex min-w-0 flex-col gap-2.5 overflow-hidden rounded-[16px] border border-line",
  "bg-linear-to-br from-elevated to-subtle px-[18px] pt-3 pb-1 min-[769px]:ps-[22px] min-[769px]:pe-4 shadow-[var(--card-shadow)] dark:border-[#39383b] dark:from-[#1b1b1d] dark:to-[#111113]",
  "transition-[border-color,box-shadow] duration-200",
  "hover:border-line-strong hover:shadow-[0_10px_24px_rgba(0,0,0,0.25)] motion-reduce:transition-none",
  "max-[768px]:p-4",
].join(" ");

/*
 * One palette for both feeds. Red and emerald are reserved for the two families
 * that carry a real verdict: approved/completed work, and rejected, withdrawn or
 * revision-required records. Colour never stands alone - the glyph and the title
 * say the same thing, so a colour-blind reader loses nothing.
 */
const TONE_CLASS: Readonly<Record<RecentActivityTone, string>> = {
  neutral: "border-line bg-hover text-ink dark:border-transparent dark:bg-[#29292c]",
  // The light theme needs a deeper shade to keep the 16px glyph legible on a pale
  // tinted well; the dark theme keeps the brighter shade it was designed with.
  positive:
    "border-[rgba(16,185,129,0.28)] bg-[rgba(16,185,129,0.12)] text-[#047857] dark:border-transparent dark:bg-[#0f2c1b] dark:text-[#34d399]",
  negative:
    "border-[rgba(239,68,68,0.28)] bg-[rgba(239,68,68,0.12)] text-[#b91c1c] dark:border-transparent dark:bg-[#381215] dark:text-[#f87171]",
};

/*
 * Icon | event text | timestamp. The timestamp is a real third column as soon as
 * the row has room for one; below 300px of container it moves under the event
 * text instead of squeezing the title. The row is the link when the event has a
 * destination, so there is no per-row "Open" chip: nothing here pretends to be
 * clickable when it is not. Row padding gives the reference's ~56px rhythm.
 */
const FEED_ROW_BASE = [
  "-mx-2 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1 rounded-lg px-2 py-[6.5px] min-[769px]:gap-x-[22px]",
  "@min-[300px]/feed:grid-cols-[auto_minmax(0,1fr)_auto]",
].join(" ");

const FEED_TIME_BASE = [
  "col-start-2 row-start-2 shrink-0 text-[0.84rem] leading-snug font-medium text-ink-secondary tabular-nums",
  "@min-[300px]/feed:col-start-3 @min-[300px]/feed:row-start-1",
].join(" ");

/**
 * The recorded time, never a guessed one.
 *
 * A relative label is only used inside a week; older records keep the product's
 * absolute date. Either way `<time dateTime>` carries the machine value, and the
 * relative form adds the absolute date as screen-reader-only text so the visual
 * shorthand never becomes the only information.
 *
 * `now` is the overview payload's own `context.asOf` snapshot, so every row of one
 * render describes the same instant as the rest of the page, the value is
 * server-authoritative, and rendering stays pure - which is also why there is no
 * timer here.
 *
 * The two feeds keep distinct DOM markers so a test or a probe can always tell
 * which panel a row belongs to.
 */
const FeedTimestamp = ({
  createdAt,
  now,
  marker,
}: {
  createdAt: string;
  now: number;
  marker: "activity" | "notification";
}) => {
  const time = formatRecentActivityTime(createdAt, now);

  return (
    <time
      data-recent-activity-time={marker === "activity" ? "" : undefined}
      data-notification-time={marker === "notification" ? "" : undefined}
      dateTime={time.iso ?? undefined}
      title={time.absolute ?? undefined}
      className={FEED_TIME_BASE}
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

/**
 * Panel header shared by both feeds: a 36px glyph plate, the heading, an optional
 * explanatory line and the "View all" affordance.
 *
 * The plate colour is the same restrained red the Dashboard already uses for the
 * activity and notification families, and it is `aria-hidden` because the heading
 * beside it already names the panel.
 */
const FeedPanelHeader = ({
  title,
  subtitle,
  icon,
  href,
  linkLabel,
}: {
  title: string;
  subtitle?: string;
  icon: ReactNode;
  href: string;
  linkLabel: string;
}) => (
  /*
   * The header wraps instead of squeezing: on a phone the "View all" affordance
   * drops onto its own right-aligned line rather than shrinking the title to one
   * word per line. Nothing is hidden at any width.
   */
  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
    <div className="flex min-w-0 items-start gap-3 min-[769px]:gap-[26px]">
      {/* UI-D05-VP5-E1-R1: bare glyph beside the heading, per the owner reference
          (no plate, no tint, no glow). `items-start` aligns the glyph to the title
          line whether or not the panel carries a subtitle - Recent Activity is
          title-only, Recent Notifications has one. It inherits `text-ink`. */}
      <span
        aria-hidden="true"
        className="flex size-6 shrink-0 items-center justify-center text-ink"
      >
        {icon}
      </span>
      <div className="min-w-0">
        <h3 className="m-0 text-[1.08rem] leading-snug font-bold tracking-[-0.01em] text-ink">
          {title}
        </h3>
        {subtitle ? (
          <p className="mt-0.5 mb-0 text-[0.8rem] leading-[1.4] text-ink-secondary">{subtitle}</p>
        ) : null}
      </div>
    </div>
    <Link
      href={href}
      className="ml-auto inline-flex min-h-8 shrink-0 items-center gap-1.5 rounded-[7px] border border-line-strong bg-subtle px-3 text-[0.8rem] font-semibold text-ink transition-colors hover:border-line-strong hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-reduce:transition-none"
    >
      {linkLabel}
      <span aria-hidden="true">&rarr;</span>
    </Link>
  </div>
);

/**
 * The composed "nothing here" state. Zero records is a measured answer, not a
 * failure: the panel keeps its height, and the state states nothing the payload
 * does not - no placeholder row, no invented timestamp, no nested heading.
 */
const FeedEmptyState = ({
  icon,
  title,
  message,
  marker,
}: {
  icon: ReactNode;
  title: string;
  message: string;
  marker: "activity" | "notification";
}) => (
  <div
    data-recent-activity-empty={marker === "activity" ? "" : undefined}
    data-notification-empty={marker === "notification" ? "" : undefined}
    className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl px-4 py-8 text-center"
  >
    <span
      aria-hidden="true"
      className="flex size-11 items-center justify-center rounded-full border border-line bg-subtle text-ink-muted"
    >
      {icon}
    </span>
    <p className="m-0 text-[0.9rem] font-bold text-ink">{title}</p>
    <p className="m-0 max-w-[32ch] text-[0.78rem] leading-[1.5] font-medium text-ink-secondary">
      {message}
    </p>
  </div>
);

/* -------------------------------------------------------------------------- */
/*  DashboardRecentActivity                                                    */
/* -------------------------------------------------------------------------- */

/*
 * One glyph per event family, in three tones. The keyword classes are the same
 * ones the full Activity Feed route uses, so one event keeps the same identity in
 * both places.
 */
const ACTIVITY_ICON_BY_KIND: Readonly<Record<RecentActivityKind, ComponentType<IconProps>>> = {
  security: LockIcon,
  approved: CheckCircleIcon,
  rejected: ShieldCheckIcon,
  document: FileDocIcon,
  report: ReportsIcon,
  task: TodoIcon,
  people: ContactsIcon,
  generic: ActivityHeaderIcon,
};

const RecentActivityRow = ({ activity, now }: { activity: ActivityRecord; now: number }) => {
  const href = resolveActivityTargetHref(activity);
  const { kind, tone } = resolveRecentActivityPresentation(activity);
  const Icon = ACTIVITY_ICON_BY_KIND[kind];
  const layout = `${FEED_ROW_BASE} h-full min-[1280px]:[@media(max-height:1000px)]:py-1`;

  const row = (
    <>
      <span
        aria-hidden="true"
        data-recent-activity-icon=""
        data-recent-activity-kind={kind}
        className={`flex size-[42px] shrink-0 items-center justify-center rounded-full border min-[1280px]:[@media(max-height:1000px)]:size-8 ${TONE_CLASS[tone]}`}
      >
        <Icon size={20} />
      </span>
      <div className="min-w-0">
        <p
          data-recent-activity-title=""
          className="m-0 text-[0.94rem] leading-snug font-semibold break-words text-ink min-[1280px]:[@media(max-height:1000px)]:leading-tight"
        >
          {formatActivityCode(activity.action)}
        </p>
        <p
          data-recent-activity-context=""
          className="mt-0.5 mb-0 text-[0.84rem] leading-snug break-words text-ink-secondary min-[1280px]:[@media(max-height:1000px)]:leading-tight"
        >
          {getActivityActorName(activity)}
        </p>
      </div>
      <FeedTimestamp createdAt={activity.createdAt} now={now} marker="activity" />
    </>
  );

  return (
    <li data-recent-activity-row="" className="flex-auto min-w-0">
      {href ? (
        <Link
          href={href}
          className={`${layout} transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand motion-reduce:transition-none`}
        >
          {row}
        </Link>
      ) : (
        <div className={layout}>{row}</div>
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
   * are measured against it rather than against the browser clock. Without a
   * usable snapshot the feed simply shows absolute dates.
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
      <FeedPanelHeader
        title={DASHBOARD_STRINGS.activities.recentActivityTitle}
        icon={<ActivityHeaderIcon />}
        href="/activity"
        linkLabel={DASHBOARD_STRINGS.activities.viewAllActivity}
      />

      {activities.length === 0 ? (
        <FeedEmptyState
          marker="activity"
          icon={<ActivityHeaderIcon />}
          title={DASHBOARD_STRINGS.activities.noRecentActivityTitle}
          message={DASHBOARD_STRINGS.activities.noRecentActivityMessage}
        />
      ) : (
        <ul
          role="list"
          className="@container/feed m-0 flex min-h-0 flex-1 list-none flex-col divide-y divide-line border-t border-line p-0"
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
/*  DashboardRecentNotifications                                               */
/* -------------------------------------------------------------------------- */

/*
 * One glyph per notification family. The families come from
 * `recent-notification.helpers`, which is built from the exact type vocabulary
 * the backend emits, so a notification is never classified by guesswork.
 */
const NOTIFICATION_ICON_BY_KIND: Readonly<
  Record<RecentNotificationKind, ComponentType<IconProps>>
> = {
  task: TodoIcon,
  reminder: ClockIcon,
  submission: SendIcon,
  approved: CheckCircleIcon,
  revision: FilterEditIcon,
  blocked: ShieldCheckIcon,
  report: ReportsIcon,
  inventory: FileDocIcon,
  people: ContactsIcon,
  registration: LockIcon,
  generic: BellIcon,
};

const RecentNotificationRow = ({
  notification,
  now,
}: {
  notification: OperixNotification;
  now: number;
}) => {
  // UI-N2 — in the live app, restrict management destinations to the viewer's
  // role. Standalone renders without an AuthProvider keep the legacy resolver
  // behavior because no role context exists to evaluate.
  const auth = useOptionalAuth();
  const viewerRole = auth ? (auth.viewer?.role ?? null) : undefined;
  const href = resolveNotificationTargetHref(notification, viewerRole);
  const { kind, tone } = resolveRecentNotificationPresentation(notification);
  const Icon = NOTIFICATION_ICON_BY_KIND[kind];
  const isRead = notification.isRead;

  const row = (
    <>
      <span
        aria-hidden="true"
        data-notification-icon=""
        data-notification-kind={kind}
        className={`mt-px flex size-9 shrink-0 items-center justify-center rounded-full border ${TONE_CLASS[tone]}`}
      >
        <Icon size={16} />
      </span>
      <div className="min-w-0">
        <p
          data-notification-title=""
          className={`m-0 text-[0.86rem] leading-snug break-words text-ink ${
            isRead ? "font-semibold" : "font-bold"
          }`}
        >
          {notification.title}
        </p>
        <p
          data-notification-body=""
          className="mt-0.5 mb-0 line-clamp-2 text-[0.78rem] leading-snug break-words text-ink-secondary"
        >
          {notification.body}
        </p>
        {/*
         * Read state is spelled out, never colour-only: "Unread" is brand-tinted
         * and semibold, "Read" is muted, and both are always present. The type and
         * the actor follow, so the old meta line loses nothing.
         */}
        <p
          data-notification-meta=""
          className="mt-0.5 mb-0 flex min-w-0 flex-wrap items-center gap-x-1 text-[0.72rem] leading-snug text-ink-muted"
        >
          <span
            data-notification-state={isRead ? "read" : "unread"}
            className={isRead ? "font-medium" : "font-bold text-brand"}
          >
            {isRead ? "Read" : "Unread"}
          </span>
          <span aria-hidden="true">{" · "}</span>
          <span className="min-w-0 truncate">{formatNotificationType(notification.type)}</span>
          <span aria-hidden="true">{" · "}</span>
          <span className="min-w-0 truncate">{getNotificationActorName(notification)}</span>
        </p>
      </div>
      <FeedTimestamp createdAt={notification.createdAt} now={now} marker="notification" />
    </>
  );

  return (
    <li
      data-notification-row=""
      data-notification-read={isRead ? "" : undefined}
      data-notification-unread={isRead ? undefined : ""}
      className="min-w-0"
    >
      {href ? (
        <Link
          href={href}
          className={`${FEED_ROW_BASE} transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand motion-reduce:transition-none`}
        >
          {row}
        </Link>
      ) : (
        <div className={FEED_ROW_BASE}>{row}</div>
      )}
    </li>
  );
};

/**
 * Recent Notifications (UI-D05-VP5-D3).
 *
 * Presentation only. The panel renders exactly the records the Member overview
 * returned, in payload order: no filtering, no re-sorting, no de-duplication and
 * no synthesized row. Read/unread is stated per row, every row with a resolvable
 * target is the link itself, and the timestamp is measured against the overview's
 * own `asOf` snapshot - the same clock the rest of the Dashboard uses.
 *
 * The composition is the one the Recent Activity feed already uses: shared card
 * surface, 36px glyph plate, one divider between rows, and a three-column row of
 * glyph, text and time. That is the visual parity this batch was asked for; the
 * notification-specific parts are the four lines of content and the read state.
 */
export const DashboardRecentNotifications = ({
  notifications,
  asOf,
}: {
  notifications: MemberDashboardOverview["recentNotifications"];
  /** The overview payload's own snapshot time (`context.asOf`). */
  asOf?: string;
}) => {
  const now = asOf ? new Date(asOf).getTime() : Number.NaN;

  return (
    <div
      data-recent-notifications=""
      data-recent-notifications-count={notifications.length}
      className={PANEL_SHELL}
    >
      <FeedPanelHeader
        title={DASHBOARD_STRINGS.notifications.recentNotificationsTitle}
        subtitle={DASHBOARD_STRINGS.notifications.recentNotificationsSubtitle}
        icon={<NotificationHeaderIcon />}
        href="/notifications"
        linkLabel={DASHBOARD_STRINGS.notifications.viewAllNotifications}
      />

      {notifications.length === 0 ? (
        <FeedEmptyState
          marker="notification"
          icon={<NotificationHeaderIcon />}
          title={DASHBOARD_STRINGS.notifications.noRecentNotificationsTitle}
          message={DASHBOARD_STRINGS.notifications.noRecentNotificationsMessage}
        />
      ) : (
        <ul
          role="list"
          className="@container/feed m-0 flex list-none flex-col divide-y divide-line p-0"
        >
          {notifications.map((notification) => (
            <RecentNotificationRow key={notification.id} notification={notification} now={now} />
          ))}
        </ul>
      )}
    </div>
  );
};
