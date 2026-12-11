"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { registrationApi } from "@/features/auth/api/registrationApi";
import type { OperixApiError } from "@/lib/api";

export type RegistrationStatusCounts = Record<"PENDING" | "APPROVED" | "REJECTED", number>;

interface RegistrationSummaryState {
  counts: RegistrationStatusCounts | null;
  loading: boolean;
  error: OperixApiError | Error | null;
}

/**
 * Real review totals for the Pending workspace summary.
 *
 * Values come from `meta.total` of the existing registration list endpoint for
 * each review state. Nothing is estimated: when the requests fail the counts stay
 * `null` and the UI renders "Unavailable" rather than a fabricated number.
 */
export const useRegistrationSummary = () => {
  const [state, setState] = useState<RegistrationSummaryState>({
    counts: null,
    loading: true,
    error: null,
  });
  const requestIdRef = useRef(0);

  const fetchSummary = useCallback(async (signal?: AbortSignal) => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    await Promise.resolve();
    if (signal?.aborted || requestIdRef.current !== requestId) return;
    setState((current) => ({ ...current, loading: true, error: null }));

    try {
      const counts = await registrationApi.getStatusCounts({ signal });
      if (signal?.aborted || requestIdRef.current !== requestId) return;
      setState({ counts, loading: false, error: null });
    } catch (error) {
      if (signal?.aborted || requestIdRef.current !== requestId) return;
      setState({
        counts: null,
        loading: false,
        error: error as OperixApiError | Error,
      });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      void fetchSummary(controller.signal);
    }, 0);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [fetchSummary]);

  return { ...state, refresh: () => fetchSummary() };
};
