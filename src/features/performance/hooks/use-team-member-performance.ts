"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { OperixApiError } from "@/lib/api";
import { performanceApi } from "../api/performance.api";
import type { TeamMemberPerformanceResponse } from "../types/performance.types";

/**
 * Complete Team member population (UI-KPI-T1).
 *
 * The endpoint is deliberately unpaginated: the Team KPI page orders the whole
 * authorised membership, never a page sample. A Team change resets the result so
 * one Team's rows can never be shown under another Team's header.
 */
export const useTeamMemberPerformance = (teamId: string) => {
  const [result, setResult] = useState<{
    teamId: string;
    data: TeamMemberPerformanceResponse;
  } | null>(null);
  const [loading, setLoading] = useState(Boolean(teamId));
  const [error, setError] = useState<OperixApiError | Error | null>(null);
  const requestIdRef = useRef(0);

  const fetchMembers = useCallback(
    async (signal?: AbortSignal) => {
      if (!teamId) {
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
        const response = await performanceApi.getTeamMembers(teamId, { signal });
        if (requestIdRef.current !== requestId) return;
        setResult({ teamId, data: response });
      } catch (fetchError) {
        if (signal?.aborted || requestIdRef.current !== requestId) return;
        setError(fetchError as OperixApiError | Error);
      } finally {
        if (requestIdRef.current === requestId) setLoading(false);
      }
    },
    [teamId],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      void fetchMembers(controller.signal);
    }, 0);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [fetchMembers]);

  return {
    data: result?.teamId === teamId ? result.data : null,
    loading: loading || (!error && !(result?.teamId === teamId)),
    error,
    refresh: () => fetchMembers(),
  };
};
