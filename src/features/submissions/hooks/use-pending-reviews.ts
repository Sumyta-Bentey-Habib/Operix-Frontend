"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isAbortError } from "@/lib/api";
import { reviewApi } from "../api/review.api";
import type { PendingReviewItem } from "../types/review.types";

/**
 * Authorized pending-review discovery for current reviewers. The backend
 * returns only submissions in the viewer's live review authority scope.
 */
export const usePendingReviews = (enabled: boolean) => {
  const [items, setItems] = useState<PendingReviewItem[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<unknown>(null);
  const requestIdRef = useRef(0);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      if (!enabled) {
        setItems([]);
        setLoading(false);
        setError(null);
        return;
      }
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      setLoading(true);
      setError(null);
      try {
        const next = await reviewApi.listPending(signal);
        if (signal?.aborted || requestIdRef.current !== requestId) return;
        setItems(next);
      } catch (fetchError) {
        if (isAbortError(fetchError) || requestIdRef.current !== requestId) return;
        setItems([]);
        setError(fetchError);
      } finally {
        if (requestIdRef.current === requestId) setLoading(false);
      }
    },
    [enabled],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      if (!enabled) {
        requestIdRef.current += 1;
        setItems([]);
        setLoading(false);
        setError(null);
        return;
      }
      void load(controller.signal);
    }, 0);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [enabled, load]);

  return {
    items,
    loading,
    error,
    refresh: () => load(),
  };
};
