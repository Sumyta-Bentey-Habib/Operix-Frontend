"use client";

import { BarChartIcon } from "@/components/icons/BarChartIcon";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Pagination } from "@/components/ui/Pagination";
import type { OperixViewer } from "@/types/auth";
import { getPerformanceErrorMessage } from "../../utils/performance-errors";
import type { useMemberPerformanceList } from "../../hooks/use-member-performance-list";
import { formatMetricAsOf, formatPerformanceWindow } from "../../utils/performance-format";
import { MemberPerformanceTable } from "../MemberPerformanceTable";
import { performancePanel } from "../PerformanceOverview/performance-surface";

export const MemberPerformanceList = ({
  viewer,
  list,
}: {
  viewer: OperixViewer;
  list: ReturnType<typeof useMemberPerformanceList>;
}) => {
  const { members, meta, metricContext, loading, error, setPage, refresh } = list;

  return (
    <section
      className={`${performancePanel} flex flex-col overflow-hidden @min-[68rem]:min-h-[208px]`}
      aria-label="Member Performance list"
    >
      <header className="flex min-h-[58px] flex-wrap items-start justify-between gap-x-4 gap-y-1.5 px-3 py-2.5">
        <div className="flex min-w-0 items-start gap-2.5">
          <span aria-hidden="true" className="mt-0.5 shrink-0 text-ink">
            <BarChartIcon size={20} />
          </span>
          <div className="min-w-0">
            <h2 className="text-base leading-tight font-semibold text-balance text-ink">
              Member Performance
            </h2>
            <p className="mt-0.5 text-xs text-pretty text-ink-secondary">
              {viewer.role === "SUPER_ADMIN"
                ? "Member metrics across the organization."
                : "Member metrics within your authorized scope."}
            </p>
          </div>
        </div>
        {metricContext && (
          <div
            className="flex flex-wrap gap-1.5 text-xs text-ink-secondary tabular-nums"
            aria-label="Performance metric context"
          >
            <span className="rounded-[7px] border border-line bg-subtle px-2 py-1">
              Performance window:{" "}
              <strong className="text-ink">
                {formatPerformanceWindow(metricContext.performanceWindow)}
              </strong>
            </span>
            <span className="rounded-[7px] border border-line bg-subtle px-2 py-1">
              As of: <strong className="text-ink">{formatMetricAsOf(metricContext.asOf)}</strong>
            </span>
          </div>
        )}
      </header>
      {loading && (
        <div className="grid flex-1 content-center px-3 pb-3">
          <LoadingState message="Loading Member Performance..." />
        </div>
      )}
      {error && !loading && (
        <div className="grid flex-1 content-center px-3 pb-3">
          <ErrorState message={getPerformanceErrorMessage(error)} onRetry={() => void refresh()} />
        </div>
      )}
      {!loading && !error && members.length === 0 && (
        <div
          className="mx-3 mb-3 grid flex-1 content-center gap-1 rounded-lg border border-line-subtle bg-subtle px-4 py-5 text-center"
          role="status"
        >
          <p className="text-sm font-semibold text-ink">No Members found</p>
          <p className="text-sm text-pretty text-ink-secondary">
            No Members are available in this performance scope.
          </p>
        </div>
      )}
      {!loading && !error && members.length > 0 && (
        <>
          <MemberPerformanceTable members={members} />
          <nav
            aria-label="Member Performance pagination"
            className="mt-auto px-3 py-2 [&_button]:min-h-8! [&_button]:rounded-[8px]! [&_button]:px-3! [&_button]:py-1! [&_button]:text-xs! [&_p]:text-xs! [&_span]:text-xs! [&>div]:flex-wrap [&>div]:gap-2 [&>div]:pt-0!"
          >
            <Pagination meta={meta} onPageChange={setPage} disabled={loading} />
          </nav>
        </>
      )}
    </section>
  );
};
