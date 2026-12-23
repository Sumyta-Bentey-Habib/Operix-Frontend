"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { OperixApiError } from "@/lib/api";
import {
  kpiWorkspaceApi,
  type KpiCadence,
  type KpiPeriodPerformance,
} from "../api/kpi-workspace.api";

/**
 * Weekly/monthly period goal tracker read model.
 *
 * Uses the same `/kpi/periods` contract for both cadences; the backend owns the
 * business-timezone period windows, automatic rollover, historical results and
 * goal-achieved state. Nothing is reset or cached across period boundaries.
 */
export const useKpiPeriods = (teamId: string | undefined, cadence: KpiCadence, period?: string) => {
  const [result, setResult] = useState<{
    key: string;
    data: KpiPeriodPerformance | null;
  }>();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<OperixApiError | Error | null>(null);
  const requestIdRef = useRef(0);
  const key = JSON.stringify([teamId ?? null, cadence, period ?? null]);

  const fetchPeriods = useCallback(
    async (signal?: AbortSignal) => {
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      const local = new AbortController();
      const composed = signal ?? local.signal;
      await Promise.resolve();
      if (composed.aborted || requestIdRef.current !== requestId) return;
      setLoading(true);
      setError(null);
      try {
        const response = await kpiWorkspaceApi.getPeriods({ teamId, cadence, period }, composed);
        if (requestIdRef.current !== requestId) return;
        setResult({ key, data: response });
      } catch (fetchError) {
        if (composed.aborted || requestIdRef.current !== requestId) return;
        setError(fetchError as OperixApiError | Error);
        setResult({ key, data: null });
      } finally {
        if (requestIdRef.current === requestId) setLoading(false);
      }
    },
    [cadence, key, period, teamId],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      void fetchPeriods(controller.signal);
    }, 0);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [fetchPeriods]);

  return {
    data: result?.key === key ? result.data : null,
    loading,
    error,
    refresh: () => fetchPeriods(),
  };
};
