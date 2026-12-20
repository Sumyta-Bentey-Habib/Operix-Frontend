"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { memberApi } from "../api/member.api";
import type { Member } from "../types/member.types";
import type { OperixApiError } from "@/lib/api";
import type { PaginationMeta } from "@/types/pagination";

const DEFAULT_META: PaginationMeta = {
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 0,
};

/**
 * Loads the Member page.
 *
 * `teamId` is optional. When it is supplied the backend also applies its own
 * Team eligibility predicate (active Member, current Team membership), so this
 * hook is a display convenience and never an authorization boundary.
 *
 * A Team switch invalidates the current page: the page resets to 1, and the
 * previous in-flight request is aborted by the effect cleanup, so a stale
 * response from the old Team can never overwrite the new list.
 */
export const useMembers = (initialPage = 1, limit = 20, teamId: string | null = null) => {
  const [members, setMembers] = useState<Member[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({
    ...DEFAULT_META,
    page: initialPage,
    limit,
  });
  const [page, setPage] = useState(initialPage);
  const [activeTeamId, setActiveTeamId] = useState<string | null>(teamId);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<OperixApiError | Error | null>(null);
  const requestIdRef = useRef(0);

  // Adjust state during render so the Team switch and the page reset commit
  // together, before the fetch effect runs. That keeps it to one request per
  // Team change instead of fetching the old page for the new Team first.
  if (activeTeamId !== teamId) {
    setActiveTeamId(teamId);
    setPage(1);
  }

  const fetchMembers = useCallback(
    async (signal?: AbortSignal) => {
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      await Promise.resolve();
      if (signal?.aborted || requestIdRef.current !== requestId) return;
      setLoading(true);
      setError(null);

      try {
        const response = await memberApi.list(
          {
            page,
            limit,
            ...(teamId ? { teamId } : {}),
          },
          { signal },
        );
        if (requestIdRef.current !== requestId) return;
        setMembers(response.data);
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
    [limit, page, teamId],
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
    members,
    meta,
    page,
    loading,
    error,
    setPage,
    refresh: () => fetchMembers(),
  };
};
