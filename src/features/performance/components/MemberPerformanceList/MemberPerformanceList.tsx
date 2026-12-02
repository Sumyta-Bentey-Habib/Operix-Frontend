"use client";

import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Pagination } from "@/components/ui/Pagination";
import type { OperixViewer } from "@/types/auth";
import { getPerformanceErrorMessage } from "../../utils/performance-errors";
import { useMemberPerformanceList } from "../../hooks/use-member-performance-list";
import { formatMetricAsOf, formatPerformanceWindow } from "../../utils/performance-format";
import { MemberPerformanceTable } from "../MemberPerformanceTable";
import { PerformanceTeamFilter } from "../PerformanceTeamFilter";

export const MemberPerformanceList = ({ viewer }: { viewer: OperixViewer }) => {
  const { members, meta, metricContext, filters, loading, error, setPage, setTeamFilter, refresh } =
    useMemberPerformanceList(viewer);

  return (
    <section className="grid min-w-0 gap-4" aria-label="Member Performance list">
      {viewer.role === "SUPER_ADMIN" && (
        <PerformanceTeamFilter selectedTeamId={filters.teamId} onChange={setTeamFilter} />
      )}
      <div className="min-w-0 rounded-xl border border-line bg-elevated">
        <header className="grid gap-3 px-3 py-3 sm:px-4">
          <div className="grid gap-1">
            <h2 className="text-balance text-base font-semibold text-ink">Member Performance</h2>
            <p className="text-pretty text-sm text-ink-secondary">
              {viewer.role === "SUPER_ADMIN"
                ? "Member metrics across the organization."
                : "Member metrics within your authorized scope."}
            </p>
          </div>
          {metricContext && (
            <div
              className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-secondary tabular-nums"
              aria-label="Performance metric context"
            >
              <span>
                Performance window:{" "}
                <strong className="text-ink">
                  {formatPerformanceWindow(metricContext.performanceWindow)}
                </strong>
              </span>
              <span>
                As of: <strong className="text-ink">{formatMetricAsOf(metricContext.asOf)}</strong>
              </span>
            </div>
          )}
        </header>
        {loading && (
          <div className="px-3 pb-3 sm:px-4">
            <LoadingState message="Loading Member Performance..." />
          </div>
        )}
        {error && !loading && (
          <div className="px-3 pb-3 sm:px-4">
            <ErrorState
              message={getPerformanceErrorMessage(error)}
              onRetry={() => void refresh()}
            />
          </div>
        )}
        {!loading && !error && members.length === 0 && (
          <div
            className="mx-3 mb-3 grid gap-1 rounded-lg border border-dashed border-line bg-subtle px-4 py-5 text-center sm:mx-4"
            role="status"
          >
            <p className="text-sm font-semibold text-ink">No Members found</p>
            <p className="text-pretty text-sm text-ink-secondary">
              No Members are available in this performance scope.
            </p>
          </div>
        )}
        {!loading && !error && members.length > 0 && (
          <>
            <MemberPerformanceTable members={members} />
            <div className="px-3 pb-3 sm:px-4">
              <Pagination meta={meta} onPageChange={setPage} disabled={loading} />
            </div>
          </>
        )}
      </div>
    </section>
  );
};
