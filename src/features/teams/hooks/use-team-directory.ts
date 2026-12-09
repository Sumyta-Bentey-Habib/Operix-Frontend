"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { OperixApiError } from "@/lib/api";
import type { PaginationMeta } from "@/types/pagination";
import { teamApi } from "../api/team.api";
import type { TeamDirectoryRow, TeamDirectoryTotals } from "../types/team.types";

const DEFAULT_META: PaginationMeta = {
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 0,
};

const EMPTY_TOTALS: TeamDirectoryTotals = {
  teamCount: 0,
  memberCount: 0,
  activeTasks: 0,
  overdueTasks: 0,
  teamsAtRisk: 0,
};

/**
 * Teams directory read hook (UI-FIDELITY-P2-B).
 *
 * Fetching the aggregate directory happens once per page rather than through a
 * per-Team fan-out: the old page asked the dashboard and performance modules for
 * each Team's numbers, which mixed three endpoints to draw one card. This hook
 * owns a single scoped request and keeps the existing loading/error/refresh
 * contract the page already relied on.
 */
export const useTeamDirectory = (initialPage = 1, limit = 20) => {
  const [rows, setRows] = useState<TeamDirectoryRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ ...DEFAULT_META, page: initialPage, limit });
  const [totals, setTotals] = useState<TeamDirectoryTotals>(EMPTY_TOTALS);
  const [scope, setScope] = useState<"ORGANIZATION" | "TEAMS">("TEAMS");
  const [page, setPage] = useState(initialPage);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<OperixApiError | Error | null>(null);
  const requestIdRef = useRef(0);

  const fetchDirectory = useCallback(
    async (signal?: AbortSignal) => {
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      await Promise.resolve();
      if (signal?.aborted || requestIdRef.current !== requestId) return;
      setLoading(true);
      setError(null);

      try {
        const response = await teamApi.directory({ page, limit }, { signal });
        if (requestIdRef.current !== requestId) return;
        setRows(response.data);
        setMeta(response.meta);
        setTotals(response.totals);
        setScope(response.scope);
      } catch (fetchError) {
        if (signal?.aborted || requestIdRef.current !== requestId) return;
        setError(fetchError as OperixApiError | Error);
      } finally {
        if (requestIdRef.current === requestId) {
          setLoading(false);
        }
      }
    },
    [limit, page],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      void fetchDirectory(controller.signal);
    }, 0);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [fetchDirectory]);

  return {
    rows,
    meta,
    totals,
    scope,
    page,
    loading,
    error,
    setPage,
    refresh: () => fetchDirectory(),
  };
};
