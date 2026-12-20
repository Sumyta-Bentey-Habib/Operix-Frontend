import Link from "next/link";
import type { DashboardOverviewResponse } from "../types/dashboard.types";

export const DashboardAttention = ({
  overview,
  loading,
  canViewTasks,
}: {
  overview: DashboardOverviewResponse | null;
  loading: boolean;
  canViewTasks: boolean;
}) => {
  const overdue =
    overview?.role === "MEMBER" ? overview.kpis.myOverdueTasks : overview?.kpis.overdueTasks;
  const known = typeof overdue === "number" && Number.isFinite(overdue) && overdue >= 0;
  const attention = known && overdue > 0;

  return (
    <div
      data-dashboard-attention=""
      className={[
        "flex min-h-14 min-w-0 flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-[11px] border px-4 py-2.5 sm:px-5",
        attention
          ? "border-brand/70 bg-brand-soft dark:border-[#c33a41] dark:bg-linear-to-r dark:from-[#3f1b1d] dark:to-[#261416]"
          : "border-line bg-subtle",
      ].join(" ")}
    >
      <p
        role="status"
        className="flex min-w-0 items-center gap-3 text-pretty text-sm text-ink sm:gap-5 sm:text-base"
      >
        {attention ? (
          <>
            <svg
              viewBox="0 0 24 24"
              className="size-6 shrink-0 text-caution"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M10.3 4.3 2.6 17.7a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0ZM12 9v4m0 3.5h.01" />
            </svg>
            <span>
              <strong>Attention:</strong> {overdue.toLocaleString()}{" "}
              {overdue === 1 ? "task is" : "tasks are"} overdue in your scope.
            </span>
          </>
        ) : (
          <>
            {known && (
              <svg
                viewBox="0 0 24 24"
                className="size-6 shrink-0 text-emerald-500"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="9" />
                <path d="m8.5 12.2 2.4 2.4 4.8-5" />
              </svg>
            )}
            <span className="text-ink-secondary">
              {known ? (
                <>
                  <strong className="text-ink">All clear:</strong> No overdue tasks in your scope.
                </>
              ) : loading ? (
                "Checking for overdue tasks…"
              ) : (
                "Overdue task information is unavailable."
              )}
            </span>
          </>
        )}
      </p>
      {attention && canViewTasks && (
        <Link
          href="/tasks"
          className="ms-auto inline-flex min-h-8 shrink-0 items-center gap-3 rounded-md px-2 text-[0.94rem] font-semibold sm:-me-2 text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          View Tasks <span aria-hidden="true">→</span>
        </Link>
      )}
    </div>
  );
};
