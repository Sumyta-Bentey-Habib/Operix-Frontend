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
 * both re-issues the read when the authenticated viewer changes and invalidates
 * the previous viewer's payload during that same render, so one role's ranking
 * is never readable by another role - not even for a frame, and not while the
 * new viewer's request is pending or after it fails.
 */
interface KeyedContributors {
  viewerKey: string;
  data: DashboardTopContributorsResponse;
}

export const useDashboardTopContributors = (
  enabled: boolean,
  viewerKey = "",
): DashboardTopContributorsState => {
  const [payload, setPayload] = useState<KeyedContributors | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<unknown>(null);
  const requestIdRef = useRef(0);

  /*
   * UI-D05-C3-B3: a payload is readable only while it still belongs to the
   * current viewer. Invalidating during render (rather than on a later tick)
   * means a pending or failed read for the new viewer can never paint the
   * previous viewer's ranking. Same-viewer refreshes keep the last good payload.
   */
  const isStale = payload !== null && payload.viewerKey !== viewerKey;
  const contributors = isStale ? null : (payload?.data ?? null);

  const fetchContributors = useCallback(
    async (signal?: AbortSignal) => {
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      await Promise.resolve();
      if (signal?.aborted || requestIdRef.current !== requestId) return;

      if (!enabled) {
        setPayload(null);
        setError(null);
        setLoading(false);
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const response = await dashboardApi.getTopContributors({ signal });
        if (signal?.aborted || requestIdRef.current !== requestId) return;
        setPayload({ viewerKey, data: response });
      } catch (contributorError) {
        if (isAbortError(contributorError) || requestIdRef.current !== requestId) return;
        setPayload((current) => (current && current.viewerKey !== viewerKey ? null : current));
        setError(contributorError);
      } finally {
        if (requestIdRef.current === requestId) {
          setLoading(false);
        }
      }
    },
    [enabled, viewerKey],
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
    loading: loading || isStale,
    error,
    refresh: fetchContributors,
  };
};
