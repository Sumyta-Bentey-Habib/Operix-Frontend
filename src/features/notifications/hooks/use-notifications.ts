"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import type { OperixApiError } from "@/lib/api";
import type { PaginationMeta } from "@/types/pagination";
import { notificationApi } from "../api/notification.api";
import {
  buildNotificationListQuery,
  DEFAULT_NOTIFICATION_FILTERS,
  type NotificationFilterState,
  type OperixNotification,
} from "../types/notification.types";

const DEFAULT_META: PaginationMeta = {
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 0,
};

/**
 * UI-N1 — notifications are owner-scoped state.
 *
 * The list is stored together with the viewer it was loaded for, so a viewer
 * change (sign-out, or an account switch without a reload) can never render the
 * previous account's rows for a frame. This is derived state instead of an
 * effect that clears state after the fact.
 *
 * UI-N2 — removed the local "delete" / "clear all" simulations. The backend has
 * no notification-delete endpoint, so the hook only retrieves authorized rows
 * and reconciles them from the real server state.
 */
const EMPTY_NOTIFICATIONS: OperixNotification[] = [];

interface NotificationListState {
  ownerId: string | null;
  items: OperixNotification[];
}

export const useNotifications = (initialPage = 1, limit = 20, enabled = true) => {
  const auth = useAuth();
  const userId = auth?.viewer?.userId ?? null;

  const [listState, setListState] = useState<NotificationListState>({
    ownerId: userId,
    items: EMPTY_NOTIFICATIONS,
  });
  const [meta, setMeta] = useState<PaginationMeta>({ ...DEFAULT_META, page: initialPage, limit });
  const [page, setPage] = useState(initialPage);
  const [filters, setFilters] = useState<NotificationFilterState>(DEFAULT_NOTIFICATION_FILTERS);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<OperixApiError | Error | null>(null);
  const requestIdRef = useRef(0);

  const notifications = listState.ownerId === userId ? listState.items : EMPTY_NOTIFICATIONS;

  const fetchNotifications = useCallback(
    async (signal?: AbortSignal, requestedPage = page) => {
      if (!enabled) {
        setListState({ ownerId: userId, items: EMPTY_NOTIFICATIONS });
        setLoading(false);
        return;
      }

      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      await Promise.resolve();
      if (signal?.aborted || requestIdRef.current !== requestId) return;
      setLoading(true);
      setError(null);

      try {
        const response = await notificationApi.list(
          buildNotificationListQuery(filters, requestedPage, limit),
          { signal },
        );
        if (signal?.aborted || requestIdRef.current !== requestId) return;
        setListState({ ownerId: userId, items: response.data });
        setMeta(response.meta);

        if (response.meta.totalPages > 0 && requestedPage > response.meta.totalPages) {
          setPage(response.meta.totalPages);
        } else if (response.meta.totalPages === 0 && requestedPage !== 1) {
          setPage(1);
        }
      } catch (fetchError) {
        if (signal?.aborted || requestIdRef.current !== requestId) return;
        setError(fetchError as OperixApiError | Error);
      } finally {
        if (requestIdRef.current === requestId) {
          setLoading(false);
        }
      }
    },
    [enabled, filters, limit, page, userId],
  );

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      void fetchNotifications(controller.signal);
    }, 0);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [enabled, fetchNotifications]);

  const applyFilters = (nextFilters: NotificationFilterState) => {
    setFilters(nextFilters);
    setPage(1);
  };

  const resetFilters = () => {
    setFilters(DEFAULT_NOTIFICATION_FILTERS);
    setPage(1);
  };

  const refresh = useCallback(() => fetchNotifications(undefined), [fetchNotifications]);

  return {
    notifications,
    meta,
    page,
    filters,
    loading: enabled ? loading : false,
    error: enabled ? error : null,
    setPage,
    applyFilters,
    resetFilters,
    refresh,
  };
};
