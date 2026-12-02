"use client";

import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Pagination } from "@/components/ui/Pagination";
import { useTeams } from "@/features/teams/hooks/use-teams";

export interface PerformanceTeamFilterProps {
  selectedTeamId: string;
  onChange: (teamId: string) => void;
}

export const PerformanceTeamFilter = ({ selectedTeamId, onChange }: PerformanceTeamFilterProps) => {
  const { teams, meta, loading, error, setPage, refresh } = useTeams();

  return (
    <section
      className="min-w-0 rounded-xl border border-line bg-elevated flex flex-wrap items-center gap-x-4 gap-y-2 px-3 py-3 sm:px-4"
      aria-label="Member performance Team filter"
    >
      <h2 className="text-balance text-sm font-semibold text-ink">Filter Members by Team</h2>
      {loading && <LoadingState message="Loading Teams..." />}
      {error && !loading && (
        <ErrorState message="Could not load Teams." onRetry={() => void refresh()} />
      )}
      {!loading && !error && (
        <>
          <div className="flex w-full min-w-0 items-center gap-3 sm:w-auto">
            <label className="sr-only" htmlFor="performance-team-filter">
              Team
            </label>
            <select
              id="performance-team-filter"
              className="min-h-11 w-full min-w-0 rounded-lg border border-line bg-field px-3 text-sm text-ink sm:w-64 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
              value={selectedTeamId}
              onChange={(event) => onChange(event.target.value)}
            >
              <option value="">All Teams</option>
              {teams.map((team) => (
                <option key={team.id} value={team.id}>
                  {team.name}
                </option>
              ))}
            </select>
          </div>
          {teams.length === 0 && (
            <p className="text-pretty text-sm text-ink-secondary">
              No Teams available on this page.
            </p>
          )}
          <div className="min-w-0 flex-1 basis-64 [&>div]:mt-0">
            <Pagination meta={meta} onPageChange={setPage} disabled={loading} />
          </div>
        </>
      )}
    </section>
  );
};
