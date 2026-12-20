import Link from "next/link";
import type { RefObject } from "react";
import { ArrowRightIcon, BellIcon } from "@/components/icons";
import type { UserRole } from "@/types/auth";
import { NOTIFICATION_STRINGS } from "../../constants/notification-strings";
import { getNotificationErrorMessage } from "../../notification-errors";
import type { OperixNotification } from "../../types/notification.types";
import { NotificationPanelItem } from "./NotificationPanelItem";

export interface NotificationPopoverProps {
  notifications: OperixNotification[];
  unreadCount: number;
  loading: boolean;
  error: unknown;
  markingNotificationId: string | null;
  markingAll?: boolean;
  viewerRole?: UserRole | null;
  onMarkRead: (notification: OperixNotification) => void;
  onMarkAllRead?: () => void;
  onRetry?: () => void;
  onNavigate?: () => void;
  panelRef?: RefObject<HTMLDivElement | null>;
}

const PANEL_ID = "app-notification-panel";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-card)]";

const LoadingRows = () => (
  <div role="status" aria-live="polite" className="px-3.5 py-2">
    <span className="sr-only">{NOTIFICATION_STRINGS.popover.loading}</span>
    {[0, 1, 2].map((row) => (
      <div key={row} className="flex animate-pulse gap-3 py-2.5 motion-reduce:animate-none">
        <span aria-hidden="true" className="size-9 shrink-0 rounded-[10px] bg-subtle" />
        <div className="min-w-0 flex-1">
          <span aria-hidden="true" className="block h-3 w-2/3 rounded bg-subtle" />
          <span aria-hidden="true" className="mt-2 block h-2.5 w-full rounded bg-subtle" />
          <span aria-hidden="true" className="mt-1.5 block h-2.5 w-4/5 rounded bg-subtle" />
        </div>
      </div>
    ))}
  </div>
);

/**
 * UI-N1-R1 — notification dropdown.
 *
 * Rendered only while open (the bell owns the state), so it never affects the
 * initial page paint. Presentation follows the command palette and profile menu:
 * one elevated surface, `px-3.5` rhythm, neutral borders and a single restrained
 * red accent reserved for unread state and the two primary actions.
 *
 * "Mark all read" is always present and disabled when nothing is unread, so the
 * header never changes shape between states.
 */
export const NotificationPopover = ({
  notifications,
  unreadCount,
  loading,
  error,
  markingNotificationId,
  markingAll = false,
  viewerRole,
  onMarkRead,
  onMarkAllRead,
  onRetry,
  onNavigate,
  panelRef,
}: NotificationPopoverProps) => {
  const displayCount = unreadCount > 99 ? "99+" : String(unreadCount);
  const hasUnread = unreadCount > 0;

  return (
    <div
      id={PANEL_ID}
      ref={panelRef}
      role="dialog"
      aria-label={NOTIFICATION_STRINGS.popover.ariaLabel}
      tabIndex={-1}
      className={[
        "fixed left-3 right-3 top-[60px] z-[70] flex max-h-[calc(100dvh-76px)] flex-col",
        "origin-top-right overflow-hidden rounded-[18px] border border-line bg-elevated",
        "shadow-[0_16px_40px_rgba(0,0,0,0.12)] dark:shadow-[0_24px_64px_rgba(0,0,0,0.55)]",
        "transition-[opacity,transform] duration-150 ease-out motion-reduce:transition-none",
        "starting:scale-[0.98] starting:opacity-0",
        "sm:absolute sm:left-auto sm:right-0 sm:top-[calc(100%+16px)] sm:w-[400px]",
        "outline-none",
      ].join(" ")}
    >
      <div className="flex items-center justify-between gap-3 border-b border-line-subtle px-3.5 py-3">
        <div className="flex min-w-0 items-center gap-2">
          <h2 className="truncate text-[0.9rem] font-semibold tracking-tight text-ink">
            {NOTIFICATION_STRINGS.popover.title}
          </h2>
          {hasUnread && (
            <span className="shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-[0.68rem] font-semibold leading-[1.4] text-brand">
              {displayCount} {NOTIFICATION_STRINGS.popover.unreadSuffix}
            </span>
          )}
        </div>

        {onMarkAllRead && (
          <button
            type="button"
            disabled={markingAll || !hasUnread}
            onClick={onMarkAllRead}
            aria-label={NOTIFICATION_STRINGS.aria.markAllNotificationsRead}
            className={[
              "shrink-0 rounded-md px-1.5 py-1 text-[0.72rem] font-semibold",
              "text-ink-secondary transition-colors motion-reduce:transition-none",
              "hover:text-brand disabled:cursor-not-allowed disabled:text-ink-muted disabled:opacity-60",
              FOCUS_RING,
            ].join(" ")}
          >
            {markingAll
              ? NOTIFICATION_STRINGS.actions.markingAllAsRead
              : NOTIFICATION_STRINGS.actions.markAllAsRead}
          </button>
        )}
      </div>

      <div className="min-h-0 max-h-[min(56vh,420px)] flex-1 overflow-y-auto overscroll-contain">
        {loading && notifications.length === 0 && <LoadingRows />}

        {Boolean(error) && !loading && (
          <div
            className={
              notifications.length > 0
                ? "flex items-center justify-between gap-3 border-b border-line-subtle bg-[var(--bg-card-subtle)] px-3.5 py-2"
                : "px-5 py-8 text-center"
            }
          >
            <p className="text-[0.78rem] font-medium leading-[1.45] text-ink">
              {getNotificationErrorMessage(error)}
            </p>
            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className={[
                  "inline-flex h-7 shrink-0 items-center justify-center rounded-lg border border-line",
                  "px-2.5 text-[0.7rem] font-semibold text-ink",
                  "transition-colors motion-reduce:transition-none",
                  "hover:border-line-strong hover:bg-[var(--bg-card-hover)]",
                  notifications.length > 0 ? "" : "mt-3",
                  FOCUS_RING,
                ].join(" ")}
              >
                {NOTIFICATION_STRINGS.popover.retry}
              </button>
            )}
          </div>
        )}

        {!loading && !error && notifications.length === 0 && (
          <div className="px-5 py-9 text-center">
            <span
              aria-hidden="true"
              className="mx-auto flex size-10 items-center justify-center rounded-full bg-subtle text-ink-muted"
            >
              <BellIcon size={18} />
            </span>
            <p className="mt-3 text-[0.82rem] font-semibold text-ink">
              {NOTIFICATION_STRINGS.popover.emptyTitle}
            </p>
            <p className="mt-1 text-[0.72rem] leading-[1.5] text-ink-muted">
              {NOTIFICATION_STRINGS.popover.emptyMessage}
            </p>
          </div>
        )}

        {notifications.length > 0 && (
          <div className="divide-y divide-line-subtle">
            {notifications.map((notification) => (
              <NotificationPanelItem
                key={notification.id}
                notification={notification}
                markingNotificationId={markingNotificationId}
                viewerRole={viewerRole}
                onMarkRead={onMarkRead}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        )}
      </div>

      <div className="border-t border-line-subtle">
        <Link
          href="/notifications"
          onClick={onNavigate}
          className={[
            "group flex items-center justify-between gap-2 px-3.5 py-2.5",
            "text-[0.75rem] font-semibold text-ink-secondary",
            "transition-colors motion-reduce:transition-none",
            "hover:bg-[var(--bg-card-hover)] hover:text-brand",
            FOCUS_RING,
          ].join(" ")}
        >
          <span>{NOTIFICATION_STRINGS.popover.viewAll}</span>
          <ArrowRightIcon
            size={14}
            className="transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0"
          />
        </Link>
      </div>
    </div>
  );
};

export const NOTIFICATION_PANEL_ID = PANEL_ID;
