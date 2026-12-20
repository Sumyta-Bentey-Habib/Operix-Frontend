"use client";

import { useEffect, useState } from "react";
import { BellIcon } from "@/components/icons";
import { useAuth } from "@/context/AuthContext";
import { Pagination } from "@/components/ui/Pagination";
import { notificationApi } from "../../api/notification.api";
import { NOTIFICATION_STRINGS } from "../../constants/notification-strings";
import { getNotificationErrorMessage } from "../../notification-errors";
import { useNotifications } from "../../hooks/use-notifications";
import { useUnreadNotificationCount } from "../../hooks/use-unread-notification-count";
import type { OperixNotification } from "../../types/notification.types";
import {
  dispatchNotificationChangedEvent,
  NOTIFICATIONS_CHANGED_EVENT,
  type NotificationChangedEventDetail,
} from "../../utils/deleted-notifications-storage";
import { NotificationFilters } from "../NotificationFilters";
import { NotificationItem } from "../NotificationItem";

const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--bg-card)]";

const CARD_CLASSNAME = [
  "overflow-hidden rounded-[18px] border border-line bg-elevated",
  "shadow-[0_1px_2px_rgba(0,0,0,0.04),0_4px_12px_rgba(0,0,0,0.03)]",
  "dark:shadow-[0_8px_24px_rgba(0,0,0,0.35)]",
].join(" ");

const LoadingRows = () => (
  <div role="status" aria-live="polite" className="px-4 py-3 sm:px-5">
    <span className="sr-only">{NOTIFICATION_STRINGS.states.loading}</span>
    {[0, 1, 2, 3].map((row) => (
      <div
        key={row}
        className="flex animate-pulse gap-3.5 py-3 motion-reduce:animate-none first:pt-1 last:pb-1"
      >
        <span aria-hidden="true" className="size-10 shrink-0 rounded-[11px] bg-subtle" />
        <div className="min-w-0 flex-1">
          <span aria-hidden="true" className="block h-3 w-2/5 rounded bg-subtle" />
          <span aria-hidden="true" className="mt-2 block h-2.5 w-full rounded bg-subtle" />
          <span aria-hidden="true" className="mt-1.5 block h-2.5 w-3/4 rounded bg-subtle" />
        </div>
      </div>
    ))}
  </div>
);

/**
 * UI-N2 — full Notifications inbox.
 *
 * Aligned with the finalized dropdown: neutral rows, restrained unread marker,
 * shared icons, relative timestamps and neutral business-status chips. There is
 * no Delete or Clear all control because the backend has no notification-delete
 * endpoint; only the authorized read mutations and navigation remain.
 */
export const NotificationList = () => {
  const {
    notifications,
    meta,
    page,
    filters,
    loading,
    error,
    setPage,
    applyFilters,
    resetFilters,
    refresh,
  } = useNotifications();
  const auth = useAuth();
  const viewerRole = auth?.viewer?.role ?? null;
  const [markingNotificationId, setMarkingNotificationId] = useState<string | null>(null);
  const [markAllPending, setMarkAllPending] = useState(false);
  const [mutationError, setMutationError] = useState<string | null>(null);
  const { count: unreadCount } = useUnreadNotificationCount(true);

  const hasUnread = unreadCount > 0;
  const displayCount = unreadCount > 99 ? "99+" : String(unreadCount);

  /**
   * UI-N2 — reconcile the inbox when any surface (another tab/component or the
   * Connect realtime provider) publishes a notification change. Own mutations
   * refresh explicitly, so they broadcast with the "notification-list" source
   * and are ignored here to avoid a duplicate request.
   */
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handleNotificationsChanged = (event: Event) => {
      const detail = (event as CustomEvent<NotificationChangedEventDetail>).detail;
      if (detail?.source === "notification-list") return;
      void refresh();
    };
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, handleNotificationsChanged);
    return () => {
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, handleNotificationsChanged);
    };
  }, [refresh]);

  const handleMarkRead = async (notification: OperixNotification) => {
    if (markingNotificationId || notification.isRead) return;
    setMarkingNotificationId(notification.id);
    setMutationError(null);
    try {
      await notificationApi.markRead(notification.id);
      dispatchNotificationChangedEvent("notification-list");
      await refresh();
    } catch (markError) {
      setMutationError(getNotificationErrorMessage(markError));
      await refresh();
    } finally {
      setMarkingNotificationId(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (markAllPending) return;
    setMarkAllPending(true);
    setMutationError(null);
    try {
      await notificationApi.markAllRead();
      dispatchNotificationChangedEvent("notification-list");
      if (filters.read === "UNREAD" && page > 1) {
        setPage(1);
      } else {
        await refresh();
      }
    } catch (markError) {
      setMutationError(getNotificationErrorMessage(markError));
      await refresh();
    } finally {
      setMarkAllPending(false);
    }
  };

  const showInitialLoading = loading && notifications.length === 0;
  const showError = Boolean(error) && !loading;
  const showEmpty = !loading && !error && notifications.length === 0;
  const showList = !showError && notifications.length > 0;

  return (
    <section className="flex w-full min-w-0 flex-col gap-4">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl leading-tight font-bold text-balance text-ink">
              {NOTIFICATION_STRINGS.header.title}
            </h1>
            {hasUnread && (
              <span className="shrink-0 rounded-full bg-brand-soft px-2 py-0.5 text-[0.68rem] font-semibold leading-[1.4] text-brand">
                {displayCount} {NOTIFICATION_STRINGS.popover.unreadSuffix}
              </span>
            )}
          </div>
          <p className="mt-1 max-w-[70ch] text-sm text-pretty text-ink-secondary">
            {NOTIFICATION_STRINGS.header.description}
          </p>
        </div>

        <button
          type="button"
          disabled={markAllPending || unreadCount === 0}
          aria-label={NOTIFICATION_STRINGS.aria.markAllNotificationsRead}
          onClick={() => void handleMarkAllRead()}
          className={[
            "inline-flex min-h-10 shrink-0 items-center justify-center self-start rounded-lg border border-line",
            "bg-elevated px-3.5 text-xs font-semibold text-ink-secondary",
            "transition-colors motion-reduce:transition-none",
            "hover:border-line-strong hover:bg-hover hover:text-ink",
            "disabled:cursor-not-allowed disabled:opacity-60",
            FOCUS_RING,
            "sm:self-auto",
          ].join(" ")}
        >
          {markAllPending
            ? NOTIFICATION_STRINGS.actions.markingAllAsRead
            : NOTIFICATION_STRINGS.actions.markAllAsRead}
        </button>
      </header>

      <NotificationFilters
        filters={filters}
        onApply={(nextFilters) => {
          setMutationError(null);
          applyFilters(nextFilters);
        }}
        onReset={() => {
          setMutationError(null);
          resetFilters();
        }}
      />

      {mutationError && (
        <p
          role="alert"
          className="rounded-lg border border-line bg-[var(--danger-bg)] px-3 py-2 text-sm font-medium text-critical"
        >
          {mutationError}
        </p>
      )}

      {showInitialLoading && (
        <div className={CARD_CLASSNAME}>
          <LoadingRows />
        </div>
      )}

      {showError && (
        <div
          role="alert"
          className={`${CARD_CLASSNAME} flex flex-col items-center gap-3 px-5 py-9 text-center`}
        >
          <p className="max-w-[60ch] text-sm font-medium leading-[1.5] text-ink">
            {getNotificationErrorMessage(error)}
          </p>
          <button
            type="button"
            onClick={() => void refresh()}
            className={[
              "inline-flex min-h-9 items-center justify-center rounded-lg border border-line",
              "bg-elevated px-3 text-xs font-semibold text-ink",
              "transition-colors motion-reduce:transition-none",
              "hover:border-line-strong hover:bg-hover",
              FOCUS_RING,
            ].join(" ")}
          >
            {NOTIFICATION_STRINGS.popover.retry}
          </button>
        </div>
      )}

      {showEmpty && (
        <div className={`${CARD_CLASSNAME} px-5 py-12 text-center`}>
          <span
            aria-hidden="true"
            className="mx-auto flex size-11 items-center justify-center rounded-full bg-subtle text-ink-muted"
          >
            <BellIcon size={19} />
          </span>
          <h2 className="mt-3 text-[0.9rem] font-semibold text-ink">
            {NOTIFICATION_STRINGS.states.emptyTitle}
          </h2>
          <p className="mt-1 text-[0.78rem] leading-[1.5] text-ink-muted">
            {NOTIFICATION_STRINGS.states.emptyMessage}
          </p>
        </div>
      )}

      {showList && (
        <>
          <div
            className={`${CARD_CLASSNAME} divide-y divide-line-subtle`}
            aria-busy={loading || undefined}
          >
            {notifications.map((notification) => (
              <NotificationItem
                key={notification.id}
                notification={notification}
                markingNotificationId={markingNotificationId}
                viewerRole={viewerRole}
                onMarkRead={(nextNotification) => void handleMarkRead(nextNotification)}
              />
            ))}
          </div>
          <Pagination meta={meta} onPageChange={setPage} disabled={loading} />
        </>
      )}
    </section>
  );
};
