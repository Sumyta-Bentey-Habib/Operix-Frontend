"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isAbortError } from "@/lib/api";
import { dashboardApi } from "../api/dashboard.api";
import type { DashboardKpiComparisonResponse } from "../types/dashboard.types";

/**
 * Previous-period executive counts (UI-FIDELITY-P2-C).
 *
 * Deliberately a separate request from `overview`. A comparison is optional
 * context: if it fails, the four cards keep their real current values and show a
 * neutral "no baseline" state instead of pretending a delta exists. It also
 * keeps the overview contract untouched.
 */
export const useDashboardKpiComparison = (enabled = true, viewerKey = "") => {
  const [comparison, setComparison] = useState<DashboardKpiComparisonResponse | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<unknown>(null);
  const requestIdRef = useRef(0);

  const fetchComparison = useCallback(
    async (signal?: AbortSignal) => {
      if (!enabled) return;
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      await Promise.resolve();
      if (signal?.aborted || requestIdRef.current !== requestId) return;
      setLoading(true);
      setError(null);
      // A role or scope change must not leave the previous viewer's delta on screen.
      setComparison(null);

      try {
        const response = await dashboardApi.getKpiComparison({ signal });
        if (signal?.aborted || requestIdRef.current !== requestId) return;
        setComparison(response);
      } catch (comparisonError) {
        if (isAbortError(comparisonError) || requestIdRef.current !== requestId) return;
        setError(comparisonError);
        // A failed comparison must not leave a stale delta on screen.
        setComparison(null);
      } finally {
        if (requestIdRef.current === requestId) setLoading(false);
      }
    },
    [enabled],
  );

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      void fetchComparison(controller.signal);
    }, 0);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [enabled, viewerKey, fetchComparison]);

  return { comparison, loading, error, refresh: fetchComparison };
};
