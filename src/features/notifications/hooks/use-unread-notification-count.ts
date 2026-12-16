"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import type { OperixApiError } from "@/lib/api";
import { notificationApi } from "../api/notification.api";
import { NOTIFICATIONS_CHANGED_EVENT } from "../utils/deleted-notifications-storage";

interface UnreadCountState {
  ownerId: string | null;
  count: number;
}

/**
 * UI-N1 — the unread badge is authoritative server data, scoped to its viewer.
 *
 * The count is stored with the viewer that fetched it, so it can never survive a
 * sign-out or leak across an account switch, and a disabled hook never reports a
 * stale number.
 */
export const useUnreadNotificationCount = (enabled: boolean) => {
  const auth = useAuth();
  const userId = auth?.viewer?.userId ?? null;
  const [countState, setCountState] = useState<UnreadCountState>({
    ownerId: userId,
    count: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<OperixApiError | Error | null>(null);
  const requestIdRef = useRef(0);

  const refresh = useCallback(
    async (signal?: AbortSignal) => {
      if (!enabled) {
        setCountState({ ownerId: userId, count: 0 });
        setLoading(false);
        setError(null);
        return;
      }

      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      setLoading(true);
      setError(null);

      try {
        const response = await notificationApi.getUnreadCount({ signal });
        if (signal?.aborted || requestIdRef.current !== requestId) return;
        setCountState({ ownerId: userId, count: response.count });
      } catch (fetchError) {
        if (signal?.aborted || requestIdRef.current !== requestId) return;
        setError(fetchError as OperixApiError | Error);
      } finally {
        if (requestIdRef.current === requestId) {
          setLoading(false);
        }
      }
    },
    [enabled, userId],
  );

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      void refresh(controller.signal);
    }, 0);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [enabled, refresh]);

  useEffect(() => {
    if (!enabled || typeof window === "undefined") return;
    const handleNotificationsChanged = () => {
      void refresh();
    };
    window.addEventListener(NOTIFICATIONS_CHANGED_EVENT, handleNotificationsChanged);
    return () => {
      window.removeEventListener(NOTIFICATIONS_CHANGED_EVENT, handleNotificationsChanged);
    };
  }, [enabled, refresh]);

  return {
    count: enabled && countState.ownerId === userId ? countState.count : 0,
    loading: enabled ? loading : false,
    error: enabled ? error : null,
    refresh,
  };
};
