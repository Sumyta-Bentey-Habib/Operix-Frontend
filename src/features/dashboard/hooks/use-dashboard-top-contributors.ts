"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isAbortError } from "@/lib/api";
import { dashboardApi } from "../api/dashboard.api";
import type { DashboardTopContributorsResponse } from "../types/dashboard.types";

export interface DashboardTopContributorsState {
  contributors: DashboardTopContributorsResponse | null;
  loading: boolean;
  error: unknown;
  refresh: (signal?: AbortSignal) => Promise<void>;
}

/**
 * Independent Top Contributors read (UI-D05-C3-B3).
 *
 * Deliberately separate from the Overview/trends/workload hooks: a leaderboard
 * failure must leave the KPI band, the Completion Trend and the Task Status
 * Distribution untouched, so it owns its own request, loading, error and retry.
 *
 * `enabled` is the authorization gate. It stays `false` until the viewer is
 * hydrated, so no request is issued while the session is unknown, and `viewerKey`
 * re-issues the read when the authenticated viewer changes instead of leaving
 * one role's ranking on screen for another role.
 */
export const useDashboardTopContributors = (
  enabled: boolean,
  viewerKey = "",
): DashboardTopContributorsState => {
  const [contributors, setContributors] = useState<DashboardTopContributorsResponse | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<unknown>(null);
  const requestIdRef = useRef(0);

  const fetchContributors = useCallback(
    async (signal?: AbortSignal) => {
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      await Promise.resolve();
      if (signal?.aborted || requestIdRef.current !== requestId) return;

      if (!enabled) {
        setContributors(null);
        setError(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const response = await dashboardApi.getTopContributors({ signal });
        if (signal?.aborted || requestIdRef.current !== requestId) return;
        setContributors(response);
      } catch (contributorError) {
        if (isAbortError(contributorError) || requestIdRef.current !== requestId) return;
        setError(contributorError);
      } finally {
        if (requestIdRef.current === requestId) {
          setLoading(false);
        }
      }
    },
    [enabled],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      void fetchContributors(controller.signal);
    }, 0);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [fetchContributors, viewerKey]);

  return {
    contributors,
    loading,
    error,
    refresh: fetchContributors,
  };
};
