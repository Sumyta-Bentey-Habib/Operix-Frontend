import Link from "next/link";
import { formatDisplayDate } from "@/utils/date";
import type { UserRole } from "@/types/auth";
import { NOTIFICATION_STRINGS } from "../../constants/notification-strings";
import type { OperixNotification } from "../../types/notification.types";
import { resolveNotificationTargetHref } from "../../utils/notification-target";
import { formatRelativeTime } from "../../utils/notification-time";
import { NotificationGlyph, NotificationStatusChips } from "../NotificationVisuals";

export interface NotificationPanelItemProps {
  notification: OperixNotification;
  markingNotificationId?: string | null;
  viewerRole?: UserRole | null;
  onMarkRead?: (notification: OperixNotification) => void;
  onNavigate?: () => void;
}

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-card)]";

/**
 * UI-N1-R1 — one row of the notification preview.
 *
 * Read status and business status are independent and shown separately: the
 * unread marker plus "Mark as read" describe the notification, while the neutral
 * status chip describes the underlying job. There is deliberately no dismiss
 * button: the backend has no delete endpoint, and a local hide must not look
 * like permanent deletion.
 */
export const NotificationPanelItem = ({
  notification,
  markingNotificationId = null,
  viewerRole,
  onMarkRead,
  onNavigate,
}: NotificationPanelItemProps) => {
  const href = resolveNotificationTargetHref(notification, viewerRole ?? null);
  const isMarking = markingNotificationId === notification.id;
  const { actionState } = notification;
  const hasTarget = notification.targetType !== null;
  const isUnread = !notification.isRead;
  const canOpen = Boolean(href) && actionState === "ACTIONABLE";

  return (
    <article
      className={[
        "group relative flex gap-3 px-3.5 py-3 transition-colors",
        "motion-reduce:transition-none hover:bg-[var(--bg-card-hover)] focus-within:bg-[var(--bg-card-hover)]",
      ].join(" ")}
      aria-busy={isMarking || undefined}
      data-unread={isUnread || undefined}
    >
      <span
        aria-hidden="true"
        className={[
          "mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-[10px]",
          isUnread ? "bg-[var(--primary-emerald-muted)] text-brand" : "bg-subtle text-ink-muted",
        ].join(" ")}
      >
        <NotificationGlyph type={notification.type} size={17} />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-center gap-1.5">
              {isUnread && (
                <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-brand" />
              )}
              {canOpen ? (
                <Link
                  href={href as string}
                  onClick={(event) => {
                    if (isMarking) {
                      event.preventDefault();
                      return;
                    }
                    onNavigate?.();
                  }}
                  aria-disabled={isMarking || undefined}
                  tabIndex={isMarking ? -1 : undefined}
                  className={[
                    "min-w-0 truncate text-[0.82rem] font-semibold leading-snug text-ink",
                    "hover:text-brand",
                    // Stretched link: the whole row opens the target, while the
                    // read action below sits above the overlay.
                    "after:absolute after:inset-0 after:content-['']",
                    FOCUS_RING,
                    isMarking ? "pointer-events-none opacity-60" : "",
                  ].join(" ")}
                >
                  {notification.title}
                </Link>
              ) : (
                <h3 className="min-w-0 truncate text-[0.82rem] font-semibold leading-snug text-ink">
                  {notification.title}
                </h3>
              )}
            </div>
            <p className="mt-1 line-clamp-2 text-[0.75rem] leading-[1.5] text-ink-secondary">
              {notification.body}
            </p>
          </div>

          <time
            dateTime={notification.createdAt}
            title={formatDisplayDate(notification.createdAt)}
            className="shrink-0 text-[0.7rem] font-medium leading-snug tabular-nums text-ink-muted"
          >
            {formatRelativeTime(notification.createdAt)}
          </time>
        </div>

        {(isUnread || (hasTarget && actionState !== "ACTIONABLE")) && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {isUnread && onMarkRead && (
              <button
                type="button"
                disabled={isMarking}
                aria-label={NOTIFICATION_STRINGS.aria.markNotificationRead}
                onClick={() => onMarkRead(notification)}
                className={[
                  "relative z-10 -mx-1 inline-flex min-h-6 items-center rounded px-1",
                  "text-[0.7rem] font-semibold text-brand",
                  "hover:underline disabled:cursor-not-allowed disabled:no-underline disabled:opacity-60",
                  FOCUS_RING,
                ].join(" ")}
              >
                {isMarking
                  ? NOTIFICATION_STRINGS.actions.markingAsRead
                  : NOTIFICATION_STRINGS.actions.markAsRead}
              </button>
            )}

            <NotificationStatusChips actionState={actionState} hasTarget={hasTarget} />
          </div>
        )}
      </div>
    </article>
  );
};
