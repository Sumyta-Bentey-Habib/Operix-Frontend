"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isAbortError } from "@/lib/api";
import type { PaginationMeta } from "@/types/pagination";
import { adminPromotionApi } from "../api/admin-promotion.api";
import type {
  AdminPromotionRequest,
  AdminPromotionRequestStatus,
} from "../types/admin-promotion.types";

interface HookInput {
  status: AdminPromotionRequestStatus | "ALL";
  q: string;
  page: number;
  limit?: number;
}

export const useAdminPromotionRequests = ({ status, q, page, limit = 10 }: HookInput) => {
  const [requests, setRequests] = useState<AdminPromotionRequest[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ page, limit, total: 0, totalPages: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const requestIdRef = useRef(0);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      setLoading(true);
      setError(null);
      try {
        const response = await adminPromotionApi.list(
          {
            page,
            limit,
            ...(status !== "ALL" ? { status } : {}),
            ...(q.trim() ? { q: q.trim() } : {}),
          },
          signal ? { signal } : undefined,
        );
        if (signal?.aborted || requestIdRef.current !== requestId) return;
        setRequests(response.data);
        setMeta(response.meta);
      } catch (fetchError) {
        if (isAbortError(fetchError) || requestIdRef.current !== requestId) return;
        setError(fetchError);
      } finally {
        if (requestIdRef.current === requestId) setLoading(false);
      }
    },
    [limit, page, q, status],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      void load(controller.signal);
    }, 0);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [load]);

  return {
    requests,
    meta,
    loading,
    error,
    refresh: () => load(),
  };
};
