import Link from "next/link";
import { formatDisplayDate } from "@/utils/date";
import type { UserRole } from "@/types/auth";
import { NOTIFICATION_STRINGS } from "../../constants/notification-strings";
import type { OperixNotification } from "../../types/notification.types";
import { resolveNotificationTargetHref } from "../../utils/notification-target";
import { formatRelativeTime } from "../../utils/notification-time";
import { NotificationGlyph, NotificationStatusChips } from "../NotificationVisuals";

export interface NotificationItemProps {
  notification: OperixNotification;
  markingNotificationId?: string | null;
  viewerRole?: UserRole | null;
  onMarkRead?: (notification: OperixNotification) => void;
}

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-card)]";

/**
 * UI-N2 — one row of the full Notifications inbox.
 *
 * Mirrors the finalized dropdown row: neutral surface, one restrained unread
 * signal (brand dot + soft brand icon tile), relative timestamp, shared type
 * icon and neutral business-status chip. Read status stays independent from the
 * underlying job state. There is no dismiss control because the backend has no
 * notification-delete endpoint.
 */
export const NotificationItem = ({
  notification,
  markingNotificationId = null,
  viewerRole,
  onMarkRead,
}: NotificationItemProps) => {
  const href = resolveNotificationTargetHref(notification, viewerRole ?? null);
  const isMarking = markingNotificationId === notification.id;
  const { actionState } = notification;
  const hasTarget = notification.targetType !== null;
  const isUnread = !notification.isRead;
  const canOpen = Boolean(href) && actionState === "ACTIONABLE";
  const showMarkRead = isUnread && Boolean(onMarkRead);
  const showStatus = hasTarget && actionState !== "ACTIONABLE";

  return (
    <article
      className={[
        "group relative flex gap-3 px-4 py-4 transition-colors motion-reduce:transition-none sm:gap-3.5 sm:px-5",
        "hover:bg-[var(--bg-card-hover)] focus-within:bg-[var(--bg-card-hover)]",
      ].join(" ")}
      aria-busy={isMarking || undefined}
      data-unread={isUnread || undefined}
    >
      <span
        aria-hidden="true"
        className={[
          "mt-0.5 flex size-10 shrink-0 items-center justify-center rounded-[11px]",
          isUnread ? "bg-[var(--primary-emerald-muted)] text-brand" : "bg-subtle text-ink-muted",
        ].join(" ")}
      >
        <NotificationGlyph type={notification.type} size={18} />
      </span>

      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex min-w-0 items-start gap-1.5">
              {isUnread && (
                <span
                  aria-hidden="true"
                  className="mt-[0.43rem] size-1.5 shrink-0 rounded-full bg-brand"
                />
              )}
              <h2 className="min-w-0 text-[0.9rem] font-semibold leading-snug text-ink">
                {canOpen ? (
                  <Link
                    href={href as string}
                    aria-disabled={isMarking || undefined}
                    tabIndex={isMarking ? -1 : undefined}
                    className={[
                      "break-words hover:text-brand",
                      // Stretched link: the whole row opens the target while the
                      // read action below remains clickable above the overlay.
                      "after:absolute after:inset-0 after:content-['']",
                      FOCUS_RING,
                      isMarking ? "pointer-events-none opacity-60" : "",
                    ].join(" ")}
                  >
                    {notification.title}
                  </Link>
                ) : (
                  <span className="break-words">{notification.title}</span>
                )}
              </h2>
            </div>
            <p className="mt-1 max-w-[80ch] break-words text-[0.82rem] leading-[1.55] text-ink-secondary">
              {notification.body}
            </p>
          </div>

          <time
            dateTime={notification.createdAt}
            title={formatDisplayDate(notification.createdAt)}
            className="shrink-0 pt-0.5 text-[0.7rem] font-medium leading-snug tabular-nums text-ink-muted"
          >
            {formatRelativeTime(notification.createdAt)}
          </time>
        </div>

        {(showMarkRead || showStatus) && (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {showMarkRead && onMarkRead && (
              <button
                type="button"
                disabled={isMarking}
                aria-label={NOTIFICATION_STRINGS.aria.markNotificationRead}
                onClick={() => onMarkRead(notification)}
                className={[
                  "relative z-10 -mx-2 inline-flex min-h-8 items-center rounded px-2",
                  "text-[0.75rem] font-semibold text-brand",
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
