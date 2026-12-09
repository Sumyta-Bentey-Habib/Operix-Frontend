"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isAbortError } from "@/lib/api";
import {
  DASHBOARD_TREND_DAYS,
  type DashboardTrendDays,
  type DashboardTrendsResponse,
} from "../types/dashboard.types";
import { dashboardApi } from "../api/dashboard.api";

/**
 * Completion trend for the viewer's own scope, or for one Team when `teamId` is
 * supplied (UI-KPI-T1). The Team id is part of the cached result key, so a
 * response is never shown for a different Team or window.
 */
export const useDashboardTrends = (initialDays: DashboardTrendDays = 7, teamId?: string) => {
  const [days, setDaysState] = useState<DashboardTrendDays>(initialDays);
  // Kept with the window and Team it answers, so it is never shown for another.
  const [result, setResult] = useState<{
    days: DashboardTrendDays;
    teamId?: string;
    response: DashboardTrendsResponse;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const requestIdRef = useRef(0);

  const setDays = useCallback((nextDays: DashboardTrendDays) => {
    if (DASHBOARD_TREND_DAYS.includes(nextDays)) {
      setDaysState(nextDays);
    }
  }, []);

  const fetchTrends = useCallback(
    async (signal?: AbortSignal) => {
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      await Promise.resolve();
      if (signal?.aborted || requestIdRef.current !== requestId) return;
      setLoading(true);
      setError(null);

      try {
        const response = await dashboardApi.getTrends({ days, teamId }, { signal });
        if (signal?.aborted || requestIdRef.current !== requestId) return;
        setResult({ days, teamId, response });
      } catch (trendError) {
        if (isAbortError(trendError) || requestIdRef.current !== requestId) return;
        setError(trendError);
      } finally {
        if (requestIdRef.current === requestId) {
          setLoading(false);
        }
      }
    },
    [days, teamId],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      void fetchTrends(controller.signal);
    }, 0);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [fetchTrends]);

  const trends = result?.days === days && result?.teamId === teamId ? result.response : null;

  return {
    trends,
    days,
    setDays,
    loading: loading || (!trends && !error),
    error,
    refresh: fetchTrends,
  };
};
