"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { OperixApiError } from "@/lib/api";
import { kpiWorkspaceApi, type KpiWorkspace } from "../api/kpi-workspace.api";

/**
 * Read-only KPI workspace snapshot for one Team (UI-KPI-T1).
 *
 * `/kpi/workspace` is the canonical, server-scoped objective and monthly-target
 * read model for Super Admins and Admins. The Team KPI page consumes it read
 * only: configuration actions stay on the management KPI workspace.
 */
export const useKpiWorkspace = (teamId?: string, period?: string) => {
  const [result, setResult] = useState<{
    key: string;
    data: KpiWorkspace;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<OperixApiError | Error | null>(null);
  const requestIdRef = useRef(0);
  const key = JSON.stringify([teamId ?? null, period ?? null]);

  const fetchWorkspace = useCallback(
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
        const response = await kpiWorkspaceApi.get({ teamId, period }, composed);
        if (requestIdRef.current !== requestId) return;
        setResult({ key, data: response });
      } catch (fetchError) {
        if (composed.aborted || requestIdRef.current !== requestId) return;
        setError(fetchError as OperixApiError | Error);
      } finally {
        if (requestIdRef.current === requestId) setLoading(false);
      }
    },
    [teamId, period, key],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      void fetchWorkspace(controller.signal);
    }, 0);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [fetchWorkspace]);

  return {
    data: result?.key === key ? result.data : null,
    loading,
    error,
    refresh: () => fetchWorkspace(),
  };
};
