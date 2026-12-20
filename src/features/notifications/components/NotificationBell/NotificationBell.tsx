"use client";

import { useEffect, useRef, useState, type MouseEvent as ReactMouseEvent } from "react";
import { BellIcon } from "@/components/icons";
import { useAuth } from "@/context/AuthContext";
import { notificationApi } from "../../api/notification.api";
import { useNotifications } from "../../hooks/use-notifications";
import { useUnreadNotificationCount } from "../../hooks/use-unread-notification-count";
import { getNotificationErrorMessage } from "../../notification-errors";
import type { OperixNotification } from "../../types/notification.types";
import {
  dispatchNotificationChangedEvent,
  NOTIFICATIONS_CHANGED_EVENT,
} from "../../utils/deleted-notifications-storage";
import { NOTIFICATION_PANEL_ID, NotificationPopover } from "../NotificationPopover";
import styles from "./NotificationBell.module.css";

export interface NotificationBellProps {
  ariaLabel?: string;
  title?: string;
}

export const NotificationBell = ({
  ariaLabel = "View notifications",
  title,
}: NotificationBellProps) => {
  const { hydrationStatus, viewer } = useAuth();
  const enabled = hydrationStatus === "AUTHENTICATED";
  const { count, refresh: refreshCount } = useUnreadNotificationCount(enabled);
  const {
    notifications,
    loading,
    error,
    refresh: refreshPreview,
  } = useNotifications(1, 5, enabled);
  const [isOpen, setIsOpen] = useState(false);
  const [markingNotificationId, setMarkingNotificationId] = useState<string | null>(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [mutationError, setMutationError] = useState<Error | null>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const pendingPanelFocusRef = useRef(false);

  /* Outside pointer closes the preview. Escape and focus return are handled below. */
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  /* Escape closes the dialog and returns focus to the bell that opened it. */
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setIsOpen(false);
      triggerRef.current?.focus();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  /* A keyboard-opened dialog takes focus once the panel has actually mounted. */
  useEffect(() => {
    if (!isOpen || !pendingPanelFocusRef.current) return;
    pendingPanelFocusRef.current = false;
    panelRef.current?.focus();
  }, [isOpen]);

  /**
   * Live notifications reuse the existing window event the Connect provider
   * dispatches. The unread-count hook already reconciles the count, so this
   * listener only refreshes the preview list while the panel is open.
   */
  useEffect(() => {
    if (!isOpen) return;
    const handleNotificationsChanged = () => {
      void refreshPreview();
    };
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, handleNotificationsChanged);
    return () => {
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, handleNotificationsChanged);
    };
  }, [isOpen, refreshPreview]);

  const handleOpen = (event: ReactMouseEvent<HTMLButtonElement>) => {
    const nextOpen = !isOpen;
    setIsOpen(nextOpen);

    if (!nextOpen) return;

    // `detail === 0` is a keyboard activation; a pointer press keeps focus where
    // the user clicked instead of yanking it into the panel.
    pendingPanelFocusRef.current = event.detail === 0;

    if (enabled) {
      void refreshCount();
      void refreshPreview();
    }
  };

  const closePanel = () => setIsOpen(false);

  /**
   * UI-N2 — read mutations broadcast on the existing notification event bus so
   * the full inbox, the header count and this preview all reconcile from the
   * same server response instead of keeping separate stale copies.
   */
  const handleMarkRead = async (notification: OperixNotification) => {
    if (markingNotificationId || notification.isRead) return;
    setMarkingNotificationId(notification.id);
    setMutationError(null);
    try {
      await notificationApi.markRead(notification.id);
      dispatchNotificationChangedEvent("notification-popover");
    } catch (markError) {
      setMutationError(new Error(getNotificationErrorMessage(markError)));
      await Promise.all([refreshCount(), refreshPreview()]);
    } finally {
      setMarkingNotificationId(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (markingAll) return;
    setMarkingAll(true);
    setMutationError(null);
    try {
      await notificationApi.markAllRead();
      dispatchNotificationChangedEvent("notification-popover");
    } catch (markError) {
      setMutationError(new Error(getNotificationErrorMessage(markError)));
      await Promise.all([refreshCount(), refreshPreview()]);
    } finally {
      setMarkingAll(false);
    }
  };

  const displayCount = count > 99 ? "99+" : String(count);

  return (
    <div className={styles.wrapper} ref={wrapperRef}>
      <button
        ref={triggerRef}
        type="button"
        className={styles.button}
        aria-label={count > 0 ? `${ariaLabel}. ${count} unread.` : ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={isOpen ? NOTIFICATION_PANEL_ID : undefined}
        title={title}
        onClick={handleOpen}
      >
        <BellIcon size={18} />
        {enabled && count > 0 && (
          <span className={styles.badge} aria-hidden="true">
            {displayCount}
          </span>
        )}
      </button>
      {isOpen && (
        <NotificationPopover
          panelRef={panelRef}
          notifications={notifications}
          unreadCount={count}
          loading={loading}
          error={mutationError ?? error}
          markingNotificationId={markingNotificationId}
          markingAll={markingAll}
          viewerRole={viewer?.role ?? null}
          onMarkRead={(notification) => void handleMarkRead(notification)}
          onMarkAllRead={() => void handleMarkAllRead()}
          onRetry={() => {
            void refreshCount();
            void refreshPreview();
          }}
          onNavigate={closePanel}
        />
      )}
    </div>
  );
};
