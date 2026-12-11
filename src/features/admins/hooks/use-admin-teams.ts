"use client";

import { useEffect, useState } from "react";
import { teamApi } from "@/features/teams/api/team.api";
import type { Team } from "@/features/teams/types/team.types";
import type { OperixApiError } from "@/lib/api";

export interface AdminTeam {
  id: string;
  name: string;
}

interface AdminTeamsState {
  teams: AdminTeam[];
  loading: boolean;
  error: OperixApiError | Error | null;
}

const PAGE_LIMIT = 100;

/**
 * Teams administered by one Admin.
 *
 * The Admin record has no single Team field: the relationship is
 * `Team.adminId` (an Admin administers zero or more Teams). The Teams list is
 * paginated and has no admin filter, so this reads every page and filters by
 * the Admin's public id. Nothing is estimated - a failed read reports an error
 * instead of claiming the Admin owns no Teams.
 */
export const useAdminTeams = (adminId: string | null): AdminTeamsState => {
  const [state, setState] = useState<AdminTeamsState>({
    teams: [],
    loading: Boolean(adminId),
    error: null,
  });

  useEffect(() => {
    if (!adminId) return;

    const controller = new AbortController();
    let cancelled = false;

    const load = async () => {
      await Promise.resolve();
      if (cancelled || controller.signal.aborted) return;
      setState({ teams: [], loading: true, error: null });

      try {
        const collected: Team[] = [];
        let page = 1;
        let totalPages = 1;

        do {
          const response = await teamApi.list(
            { page, limit: PAGE_LIMIT },
            { signal: controller.signal },
          );
          collected.push(...response.data);
          totalPages = Math.max(1, response.meta.totalPages);
          page += 1;
        } while (page <= totalPages);

        if (cancelled || controller.signal.aborted) return;

        setState({
          teams: collected
            .filter((team) => team.adminId === adminId)
            .map((team) => ({ id: team.id, name: team.name })),
          loading: false,
          error: null,
        });
      } catch (error) {
        if (cancelled || controller.signal.aborted) return;
        setState({ teams: [], loading: false, error: error as OperixApiError | Error });
      }
    };

    void load();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [adminId]);

  return state;
};
