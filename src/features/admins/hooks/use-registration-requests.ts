"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { registrationApi } from "@/features/auth/api/registrationApi";
import type {
  RegistrationRequest,
  RegistrationRequestStatus,
} from "@/features/auth/types/registration.types";
import type { OperixApiError } from "@/lib/api";
import type { PaginationMeta } from "@/types/pagination";

interface UseRegistrationRequestsOptions {
  /** Server-side search term. Omitted entirely while empty. */
  q?: string;
  /** Server-side page. Omitted on the first page so the default request stays minimal. */
  page?: number;
}

const EMPTY_META: PaginationMeta = { page: 1, limit: 20, total: 0, totalPages: 0 };

export const useRegistrationRequests = (
  status: RegistrationRequestStatus,
  options: UseRegistrationRequestsOptions = {},
) => {
  const { q, page = 1 } = options;
  const [requests, setRequests] = useState<RegistrationRequest[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>(EMPTY_META);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<OperixApiError | Error | null>(null);
  const requestIdRef = useRef(0);

  const fetchRequests = useCallback(
    async (signal?: AbortSignal) => {
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      await Promise.resolve();
      if (signal?.aborted || requestIdRef.current !== requestId) return;
      setLoading(true);
      setError(null);

      const params: {
        status: RegistrationRequestStatus;
        q?: string;
        page?: number;
      } = { status };
      if (q) params.q = q;
      if (page > 1) params.page = page;

      try {
        const response = await registrationApi.listRequests(params, { signal });
        if (requestIdRef.current !== requestId) return;
        setRequests(response.data);
        setMeta(response.meta);
      } catch (fetchError) {
        if (signal?.aborted || requestIdRef.current !== requestId) return;
        setError(fetchError as OperixApiError | Error);
      } finally {
        if (requestIdRef.current === requestId) {
          setLoading(false);
        }
      }
    },
    [page, q, status],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      () => {
        void fetchRequests(controller.signal);
      },
      q ? 250 : 0,
    );
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [fetchRequests, q]);

  return {
    requests,
    meta,
    loading,
    error,
    refresh: () => fetchRequests(),
  };
};
