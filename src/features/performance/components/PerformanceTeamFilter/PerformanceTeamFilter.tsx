"use client";

import { ErrorState } from "@/components/ui/ErrorState";
import { GlideSelect } from "@/components/ui/GlideSelect";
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
      className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1"
      aria-label="Member performance Team filter"
    >
      {loading && (
        <div className="flex min-h-9 min-w-0 items-center gap-2 rounded-[9px] border border-line bg-field px-2.5">
          <span className="text-xs font-semibold text-ink-secondary">Team</span>
          <LoadingState message="Loading Teams..." variant="inline" />
        </div>
      )}
      {error && !loading && (
        <ErrorState message="Could not load Teams." onRetry={() => void refresh()} />
      )}
      {!loading && !error && (
        <>
          <div className="flex min-w-0 items-center gap-2 rounded-[9px] border border-line bg-field px-2.5">
            <label
              className="text-xs font-semibold text-ink-secondary"
              htmlFor="performance-team-filter"
              title="Filter Members by Team"
            >
              Team
            </label>
            <GlideSelect
              id="performance-team-filter"
              options={[
                { value: "", label: "All Teams" },
                ...teams.map((team) => ({ value: team.id, label: team.name })),
              ]}
              value={selectedTeamId}
              onChange={(next) => onChange(next)}
              ariaLabel="Team"
              variant="plain"
              size="auto"
              className="min-w-0"
              triggerClassName="min-h-[34px] w-full min-w-0 rounded px-1 text-sm text-ink sm:w-40"
            />
          </div>
          {teams.length === 0 && (
            <p className="text-pretty text-sm text-ink-secondary">
              No Teams available on this page.
            </p>
          )}
          {meta.totalPages > 1 && (
            <div className="min-w-0 [&>div]:flex-wrap [&>div]:gap-2 [&>div]:pt-0">
              <Pagination meta={meta} onPageChange={setPage} disabled={loading} />
            </div>
          )}
        </>
      )}
    </section>
  );
};
