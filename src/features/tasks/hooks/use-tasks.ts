"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { OperixApiError } from "@/lib/api";
import type { OperixViewer } from "@/types/auth";
import type { PaginationMeta } from "@/types/pagination";
import { taskApi } from "../api/task.api";
import {
  buildTaskListQuery,
  DEFAULT_TASK_FILTERS,
  DEFAULT_TASK_PAGE_SIZE,
  defaultTaskView,
  resolveTaskView,
  type Task,
  type TaskFilterState,
} from "../types/task.types";

export const TASK_MAX_PAGE_SIZE = 100;

const normalizeLimit = (value: number): number => {
  if (!Number.isFinite(value)) return DEFAULT_TASK_PAGE_SIZE;
  return Math.min(TASK_MAX_PAGE_SIZE, Math.max(1, Math.trunc(value)));
};

const normalizePage = (value: number): number => {
  if (!Number.isFinite(value)) return 1;
  return Math.max(1, Math.trunc(value));
};

export const useTasks = (
  viewer: OperixViewer | null,
  initialPage = 1,
  initialLimit: number = DEFAULT_TASK_PAGE_SIZE,
) => {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [limit, setLimitState] = useState(() => normalizeLimit(initialLimit));
  const [meta, setMeta] = useState<PaginationMeta>({
    page: normalizePage(initialPage),
    limit: normalizeLimit(initialLimit),
    total: 0,
    totalPages: 0,
  });
  const [page, setPageState] = useState(() => normalizePage(initialPage));
  const [filters, setFilters] = useState<TaskFilterState>(DEFAULT_TASK_FILTERS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<OperixApiError | Error | null>(null);
  const requestIdRef = useRef(0);

  const fetchTasks = useCallback(
    async (signal?: AbortSignal) => {
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      await Promise.resolve();
      if (signal?.aborted || requestIdRef.current !== requestId || !viewer) return;
      setLoading(true);
      setError(null);

      try {
        const response = await taskApi.list(buildTaskListQuery(viewer, filters, page, limit), {
          signal,
        });
        if (requestIdRef.current !== requestId) return;

        // A deletion, cancellation or narrower filter can shrink the result set
        // past the page the user was viewing. Correct to the last valid page (or
        // Page 1 when the result is empty) instead of rendering an empty page.
        const lastValidPage = Math.max(1, response.meta.totalPages);
        if (response.meta.page > lastValidPage) {
          setPageState(lastValidPage);
          setMeta((current) => ({ ...current, page: lastValidPage }));
          return;
        }

        setTasks(response.data);
        setMeta(response.meta);
      } catch (fetchError) {
        if (signal?.aborted || requestIdRef.current !== requestId) return;
        setError(fetchError as OperixApiError | Error);
      } finally {
        if (requestIdRef.current === requestId) {
          setLoading(false);
        }
      }
    },
    [filters, limit, page, viewer],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      void fetchTasks(controller.signal);
    }, 0);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [fetchTasks]);

  const setPage = useCallback((nextPage: number) => {
    setPageState(normalizePage(nextPage));
  }, []);

  const setLimit = useCallback((nextLimit: number) => {
    const normalized = normalizeLimit(nextLimit);
    setLimitState(normalized);
    setPageState(1);
  }, []);

  const applyFilters = (nextFilters: TaskFilterState) => {
    setFilters(nextFilters);
    setPageState(1);
  };

  const clearFilters = () => {
    setFilters({ ...DEFAULT_TASK_FILTERS, view: filters.view });
    setPageState(1);
  };

  const refresh = useCallback(() => fetchTasks(), [fetchTasks]);

  return {
    tasks,
    meta,
    page,
    limit,
    filters,
    view: resolveTaskView(viewer, filters),
    defaultView: defaultTaskView(viewer),
    loading,
    error,
    setPage,
    setLimit,
    applyFilters,
    clearFilters,
    refresh,
  };
};
