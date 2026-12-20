"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { OperixApiError } from "@/lib/api";
import type { PaginationMeta } from "@/types/pagination";
import { teamApi } from "../api/team.api";
import type { TeamDirectoryRow, TeamDirectoryTotals } from "../types/team.types";

const DEFAULT_META: PaginationMeta = {
  page: 1,
  limit: 4,
  total: 0,
  totalPages: 0,
};

const MAX_FETCH_LIMIT = 100;

const EMPTY_TOTALS: TeamDirectoryTotals = {
  teamCount: 0,
  memberCount: 0,
  activeTasks: 0,
  overdueTasks: 0,
  teamsAtRisk: 0,
};

export interface UseTeamDirectoryOptions {
  /**
   * Fetch the complete authorised collection across the backend's pages so
   * client-side search/workload/status filters can run before pagination.
   */
  fetchAll?: boolean;
}

/**
 * Teams directory read hook (UI-FIDELITY-P2-B).
 *
 * Fetching the aggregate directory happens once per page rather than through a
 * per-Team fan-out: the old page asked the dashboard and performance modules for
 * each Team's numbers, which mixed three endpoints to draw one card. This hook
 * owns a single scoped request and keeps the existing loading/error/refresh
 * contract the page already relied on.
 *
 * UI-WORKSPACE-LAYOUT-F1: the directory endpoint already supports server-side
 * pagination, so the normal directory requests four Teams per page and relies on
 * the backend's authoritative total/totalPages. When a client-side filter is
 * active, the hook walks the same scoped pages at the backend's maximum page
 * size so filtering and pagination operate on the complete authorised set rather
 * than a partial page. Page state is clamped to the returned page count when a
 * refresh shrinks the scoped collection.
 */
export const useTeamDirectory = (
  initialPage = 1,
  limit = 4,
  options: UseTeamDirectoryOptions = {},
) => {
  const fetchAll = options.fetchAll ?? false;
  const [rows, setRows] = useState<TeamDirectoryRow[]>([]);
  const [meta, setMeta] = useState<PaginationMeta>({ ...DEFAULT_META, page: initialPage, limit });
  const [totals, setTotals] = useState<TeamDirectoryTotals>(EMPTY_TOTALS);
  const [scope, setScope] = useState<"ORGANIZATION" | "TEAMS">("TEAMS");
  const [page, setPage] = useState(initialPage);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<OperixApiError | Error | null>(null);
  const requestIdRef = useRef(0);
  const requestPage = fetchAll ? 1 : page;

  const fetchDirectory = useCallback(
    async (signal?: AbortSignal) => {
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      await Promise.resolve();
      if (signal?.aborted || requestIdRef.current !== requestId) return;
      setLoading(true);
      setError(null);

      try {
        if (fetchAll) {
          const first = await teamApi.directory({ page: 1, limit: MAX_FETCH_LIMIT }, { signal });
          if (requestIdRef.current !== requestId) return;
          const seen = new Set<string>();
          const all: TeamDirectoryRow[] = [];
          const addRows = (list: TeamDirectoryRow[]) => {
            for (const row of list) {
              if (seen.has(row.id)) continue;
              seen.add(row.id);
              all.push(row);
            }
          };
          addRows(first.data);
          const total = first.meta.total;
          let totalPages = first.meta.totalPages;
          let nextPage = 2;
          while (all.length < total && nextPage <= totalPages) {
            const response = await teamApi.directory(
              { page: nextPage, limit: MAX_FETCH_LIMIT },
              { signal },
            );
            if (requestIdRef.current !== requestId) return;
            addRows(response.data);
            totalPages = response.meta.totalPages;
            if (response.data.length === 0) break;
            nextPage += 1;
          }
          setRows(all);
          setMeta({ ...first.meta, page: 1 });
          setTotals(first.totals);
          setScope(first.scope);
          return;
        }

        const response = await teamApi.directory({ page: requestPage, limit }, { signal });
        if (requestIdRef.current !== requestId) return;
        const lastPage = response.meta.totalPages;
        if (lastPage === 0 && requestPage !== 1) {
          setPage(1);
          return;
        }
        if (lastPage > 0 && requestPage > lastPage) {
          setPage(lastPage);
          return;
        }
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
    [fetchAll, limit, requestPage],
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
