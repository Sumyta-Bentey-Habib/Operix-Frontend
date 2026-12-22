"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isAbortError } from "@/lib/api";
import { fileApi } from "../api/file.api";
import type { FileStorageCapabilities } from "../types/file.types";

/**
 * Reads the backend's safe storage capability report. When the report says
 * storage is disabled the upload surfaces render a truthful unavailable state
 * instead of offering an upload that can only fail with 503.
 */
export const useFileStorageCapabilities = () => {
  const [capabilities, setCapabilities] = useState<FileStorageCapabilities | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const requestIdRef = useRef(0);

  const load = useCallback(async (signal?: AbortSignal) => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setLoading(true);
    setError(null);
    try {
      const next = await fileApi.getCapabilities(signal ? { signal } : undefined);
      if (signal?.aborted || requestIdRef.current !== requestId) return;
      setCapabilities(next);
    } catch (fetchError) {
      if (isAbortError(fetchError) || requestIdRef.current !== requestId) return;
      setError(fetchError);
    } finally {
      if (requestIdRef.current === requestId) setLoading(false);
    }
  }, []);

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
    capabilities,
    loading,
    error,
    refresh: () => load(),
  };
};
