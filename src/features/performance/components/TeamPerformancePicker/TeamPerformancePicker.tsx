"use client";

import { useRouter } from "next/navigation";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Pagination } from "@/components/ui/Pagination";
import { formatDisplayDate } from "@/utils/date";
import { useTeams } from "@/features/teams/hooks/use-teams";
import { performancePanel } from "../PerformanceOverview/performance-surface";

const getTeamInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "TM";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export const TeamPerformancePicker = () => {
  const router = useRouter();
  const { teams, meta, loading, error, setPage, refresh } = useTeams();

  return (
    <section
      className={`${performancePanel} grid gap-2 px-3 py-2.5`}
      aria-label="Team Performance picker"
    >
      <div className="flex items-start gap-3">
        <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-brand-soft text-brand">
          <svg
            aria-hidden="true"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
        </div>
        <div className="grid gap-0.5">
          <h2 className="text-balance text-base font-semibold text-ink">Team Performance</h2>
          <p className="text-pretty text-xs text-ink-secondary">
            Choose one Team to view its backend calculated Performance and Workload.
          </p>
        </div>
      </div>
      {loading && <LoadingState message="Loading Teams..." />}
      {error && !loading && (
        <ErrorState message="Could not load Teams." onRetry={() => void refresh()} />
      )}
      {!loading && !error && teams.length === 0 && (
        <p className="text-sm text-ink-secondary">No Teams available on this page.</p>
      )}
      {!loading && !error && teams.length > 0 && (
        <>
          <div className="grid min-w-0 gap-2 @min-[34rem]:grid-cols-2 @min-[52rem]:grid-cols-3">
            {teams.map((team) => (
              <button
                key={team.id}
                type="button"
                className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-line bg-subtle p-2.5 text-start hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
                onClick={() => router.push(`/kpi/teams/${team.id}`)}
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div
                    className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-soft text-xs font-semibold text-ink"
                    aria-hidden="true"
                  >
                    {getTeamInitials(team.name)}
                  </div>
                  <div className="grid min-w-0 gap-1">
                    <strong className="text-sm font-semibold text-ink wrap-anywhere">
                      {team.name}
                    </strong>
                    <span className="flex items-center gap-1 text-xs text-ink-secondary tabular-nums">
                      <svg
                        aria-hidden="true"
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="12" r="10" />
                        <polyline points="12 6 12 12 16 14" />
                      </svg>
                      Updated {formatDisplayDate(team.updatedAt)}
                    </span>
                  </div>
                </div>
                <div className="shrink-0">
                  <div className="flex items-center gap-1 text-xs font-semibold text-ink-secondary">
                    <span>View</span>
                    <svg
                      aria-hidden="true"
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </div>
                </div>
              </button>
            ))}
          </div>
          {meta.totalPages > 1 && (
            <nav
              aria-label="Team Performance pagination"
              className="[&>div]:flex-wrap [&>div]:gap-2 [&>div]:pt-0"
            >
              <Pagination meta={meta} onPageChange={setPage} disabled={loading} />
            </nav>
          )}
        </>
      )}
    </section>
  );
};
