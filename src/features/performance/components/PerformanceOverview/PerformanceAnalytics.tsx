"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { BarChartIcon } from "@/components/icons/BarChartIcon";
import { ClockIcon } from "@/components/icons/ClockIcon";
import { ReportsIcon } from "@/components/icons/ReportsIcon";
import { useDashboardOverview } from "@/features/dashboard/hooks/use-dashboard-overview";
import { useDashboardTopContributors } from "@/features/dashboard/hooks/use-dashboard-top-contributors";
import { useDashboardWorkload } from "@/features/dashboard/hooks/use-dashboard-workload";
import type { CompletionTrendPoint } from "@/features/dashboard/types/dashboard.types";
import type { OperixViewer } from "@/types/auth";
import type { StatusCounts } from "../../types/performance.types";
import { formatNumber, formatRate } from "../../utils/performance-format";

export const performancePanel =
  "min-w-0 rounded-[11px] border border-line bg-elevated dark:bg-linear-to-b dark:from-subtle dark:to-elevated";
export const performanceButton =
  "inline-flex min-h-9 items-center justify-center gap-2 rounded-[9px] border border-line bg-elevated px-3 text-sm font-semibold text-ink hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:opacity-50";

function Glyph({ path, size = 20 }: { path: string; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}

const check = "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM7.5 12l3 3 6-6";
const target =
  "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Zm-4 0a6 6 0 1 1-12 0 6 6 0 0 1 12 0Zm-5 0a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z";
const trendIcon = "m3 18 5-6 5 3 8-9m-6 0h6v6";
const chartColors = [
  "var(--color-brand)",
  "var(--color-red-400)",
  "var(--color-orange-400)",
  "var(--color-amber-400)",
  "var(--color-stone-400)",
  "var(--color-red-700)",
  "var(--color-orange-700)",
  "var(--color-stone-500)",
  "var(--color-stone-600)",
];

function MetricCard({
  label,
  value,
  detail,
  icon,
  primary,
}: {
  label: string;
  value: string;
  detail: string;
  icon: ReactNode;
  primary?: boolean;
}) {
  return (
    <div
      className={`flex min-h-[76px] min-w-0 items-center gap-2 rounded-[11px] border px-2.5 py-2 @min-[65rem]:gap-3 @min-[65rem]:px-3 ${primary ? "border-brand/75 bg-brand-soft dark:bg-linear-to-br dark:from-brand/25 dark:to-elevated" : "border-line bg-elevated dark:bg-linear-to-b dark:from-subtle dark:to-elevated"}`}
    >
      <div
        aria-hidden="true"
        className="grid size-9 shrink-0 place-items-center rounded-full bg-brand/10 text-brand @min-[65rem]:size-[50px]"
      >
        {icon}
      </div>
      <div className="min-w-0">
        <dt className="text-xs leading-tight font-semibold text-ink">{label}</dt>
        <dd className="mt-0.5 text-xl leading-tight font-bold tabular-nums text-ink sm:text-2xl">
          {value}
        </dd>
        <dd className="text-[11px] leading-tight text-ink-secondary">{detail}</dd>
      </div>
    </div>
  );
}

function AnalyticsPanel({
  title,
  description,
  icon,
  children,
}: {
  title: string;
  description: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className={`${performancePanel} flex flex-col gap-2.5 p-3`} aria-label={title}>
      <header className="flex min-w-0 items-start gap-2.5">
        <div aria-hidden="true" className="mt-0.5 shrink-0 text-ink">
          {icon}
        </div>
        <div className="min-w-0">
          <h2 className="text-base leading-tight font-semibold text-balance text-ink">{title}</h2>
          <p className="mt-0.5 text-xs text-pretty text-ink-secondary">{description}</p>
        </div>
      </header>
      {children}
    </section>
  );
}

function ChartMessage({ children }: { children: ReactNode }) {
  return (
    <div
      className="grid min-h-28 flex-1 place-content-center rounded-lg border border-line-subtle bg-subtle p-3 text-center text-sm text-pretty text-ink-secondary"
      role="status"
    >
      {children}
    </div>
  );
}

const dayLabel = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", timeZone: "UTC" });
const percentLabel = new Intl.NumberFormat("en", { style: "percent", maximumFractionDigits: 1 });

function CompletionPlot({ points }: { points: CompletionTrendPoint[] }) {
  const max = Math.max(1, ...points.map((point) => point.completedTasks));
  const left = 34,
    right = 492,
    top = 11,
    baseline = 125;
  const x = (index: number) => left + ((right - left) * index) / Math.max(1, points.length - 1);
  const y = (count: number) => baseline - ((baseline - top) * count) / max;
  const line = points.map((point, index) => `${x(index)},${y(point.completedTasks)}`).join(" ");
  const ticks = [...new Set([0, Math.floor(points.length / 2), points.length - 1])];
  return (
    <figure className="min-w-0">
      <svg viewBox="0 0 508 150" className="h-auto max-h-44 w-full" aria-hidden="true">
        <defs>
          <linearGradient id="kpi-completion-fill" x2="0%" y2="100%">
            <stop offset="0%" stopColor="var(--color-brand)" stopOpacity=".37" />
            <stop offset="100%" stopColor="var(--color-brand)" stopOpacity=".015" />
          </linearGradient>
        </defs>
        {[0, Math.floor(max / 2), max]
          .filter((tick, index, arr) => arr.indexOf(tick) === index)
          .map((tick) => (
            <g key={tick}>
              <line x1={left} x2={right} y1={y(tick)} y2={y(tick)} stroke="var(--color-line)" />
              <text x="28" y={y(tick) + 4} textAnchor="end" className="fill-ink-secondary text-xs">
                {tick}
              </text>
            </g>
          ))}
        {ticks.map((index) => (
          <g key={index}>
            <line x1={x(index)} x2={x(index)} y1={top} y2={baseline} stroke="var(--color-line)" />
            <text
              x={x(index)}
              y="145"
              textAnchor={index === 0 ? "start" : index === points.length - 1 ? "end" : "middle"}
              className="fill-ink-secondary text-xs"
            >
              {dayLabel.format(new Date(points[index].date))}
            </text>
          </g>
        ))}
        <polygon
          points={`${left},${baseline} ${line} ${x(points.length - 1)},${baseline}`}
          fill="url(#kpi-completion-fill)"
        />
        <polyline
          points={line}
          fill="none"
          stroke="var(--color-brand)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
        <circle
          cx={x(points.length - 1)}
          cy={y(points[points.length - 1].completedTasks)}
          r="3.5"
          fill="var(--color-brand)"
        />
      </svg>
      <figcaption className="sr-only">Completed tasks by day</figcaption>
      <ul className="sr-only">
        {points.map(({ date, completedTasks }) => (
          <li key={date}>
            {date}: {completedTasks} completed
          </li>
        ))}
      </ul>
    </figure>
  );
}

const STATUS_LABELS: Record<keyof StatusCounts, string> = {
  COMPLETED: "Completed",
  IN_PROGRESS: "In progress",
  ASSIGNED: "Assigned",
  PENDING: "Pending",
  SUBMITTED: "Submitted",
  UNDER_REVIEW: "Under review",
  REVISION_REQUIRED: "Revision required",
  RESUBMITTED: "Resubmitted",
  CANCELLED: "Cancelled",
};

function StatusSplit({ counts }: { counts: StatusCounts }) {
  let offset = 0;
  const rows = (Object.keys(STATUS_LABELS) as (keyof StatusCounts)[])
    .map((status, index) => ({
      status,
      count: counts[status] ?? 0,
      color: chartColors[index],
    }))
    .filter(({ count }) => count > 0);
  const total = rows.reduce((sum, row) => sum + row.count, 0);
  if (!total) return <ChartMessage>No tasks in this status snapshot.</ChartMessage>;

  return (
    <div className="grid items-center gap-3 min-[360px]:grid-cols-[minmax(80px,0.9fr)_minmax(0,1.1fr)]">
      <div className="relative mx-auto grid w-full max-w-36 place-items-center">
        <svg viewBox="0 0 120 120" className="w-full" aria-hidden="true">
          {rows.map(({ status, count, color }) => {
            const segment = (100 * count) / total;
            const start = offset;
            offset += segment;
            return (
              <circle
                key={status}
                cx="60"
                cy="60"
                r="47"
                pathLength="100"
                fill="none"
                stroke={color}
                strokeWidth="17"
                strokeDasharray={`${segment} ${100 - segment}`}
                strokeDashoffset={-start}
                transform="rotate(-90 60 60)"
              />
            );
          })}
        </svg>
        <div className="absolute grid place-items-center text-center">
          <strong className="text-xl tabular-nums text-ink">{formatNumber(total)}</strong>
          <span className="text-[11px] text-ink-secondary">Tasks</span>
        </div>
      </div>
      <ul className="grid min-w-0 gap-0.5 text-[11px] leading-tight">
        {rows.map(({ status, color, count }) => (
          <li key={status} className="flex items-center justify-between gap-1.5">
            <span className="flex min-w-0 items-center gap-1.5 text-ink-secondary">
              <svg aria-hidden="true" className="size-2 shrink-0" viewBox="0 0 8 8">
                <circle cx="4" cy="4" r="4" fill={color} />
              </svg>
              {STATUS_LABELS[status]}
            </span>
            <span className="shrink-0 tabular-nums">
              <strong className="text-ink">{formatNumber(count)}</strong>
              <span className="ml-1.5 hidden text-ink-secondary @min-[70rem]:inline">
                {percentLabel.format(count / total)}
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function PerformanceAnalytics({
  viewer,
  points,
  trendLoading,
  trendError,
}: {
  viewer: OperixViewer;
  points: CompletionTrendPoint[];
  trendLoading: boolean;
  trendError: unknown;
}) {
  const overview = useDashboardOverview();
  const workload = useDashboardWorkload(viewer.role);
  const leaders = useDashboardTopContributors(true, viewer.userId);
  const snapshot =
    !overview.loading && !overview.error && overview.overview?.role === viewer.role
      ? overview.overview
      : null;
  const kpis = snapshot && snapshot.role !== "MEMBER" ? snapshot.kpis : null;
  const status = snapshot?.taskStatusCounts;
  const scopedWorkload =
    !workload.loading && !workload.error && workload.workload?.role === viewer.role
      ? workload.workload
      : null;
  const teams = scopedWorkload?.role === "SUPER_ADMIN" ? scopedWorkload.byTeam : [];
  const adminWorkload =
    scopedWorkload?.role === "ADMIN" ? scopedWorkload.teamSummary?.workload : undefined;
  const maxActive = Math.max(1, ...teams.map((team) => team.activeTasks));
  const count = (value: number | undefined) => (value === undefined ? "—" : formatNumber(value));
  const entries =
    !leaders.error && !leaders.loading && leaders.contributors?.role === viewer.role
      ? leaders.contributors.entries
      : [];

  return (
    <>
      <dl
        aria-label="Executive KPIs"
        className="grid grid-cols-2 gap-3 @min-[44rem]:grid-cols-3 @min-[65rem]:grid-cols-5"
      >
        <MetricCard
          label="Total Tasks"
          value={count(kpis?.totalTasks)}
          detail={kpis ? "All Time" : "Scope totals unavailable"}
          icon={<ReportsIcon size={26} />}
          primary
        />
        <MetricCard
          label="Task Completion Rate"
          value={formatRate(kpis?.completionRate ?? null)}
          detail="Eligible tasks · All Time"
          icon={<Glyph path={check} size={26} />}
        />
        <MetricCard
          label="Active Tasks"
          value={count(kpis?.activeTasks)}
          detail="Current workload"
          icon={<BarChartIcon size={26} />}
        />
        <MetricCard
          label="On-Time Completion"
          value={formatRate(kpis?.onTimeRate ?? null)}
          detail="Completed with deadline"
          icon={<ClockIcon size={26} />}
        />
        <MetricCard
          label="Overdue Tasks"
          value={count(kpis?.overdueTasks)}
          detail="Current workload"
          icon={<Glyph path={target} size={26} />}
        />
      </dl>
      <div className="grid gap-3 @min-[45rem]:grid-cols-2 @min-[66rem]:min-h-[212px] @min-[66rem]:grid-cols-[minmax(0,1.48fr)_minmax(0,1.2fr)_minmax(0,1fr)]">
        <AnalyticsPanel
          title="KPI Trend Over Time"
          description="Completed tasks per day in the selected trend window."
          icon={<Glyph path={trendIcon} />}
        >
          {trendLoading ? (
            <ChartMessage>Loading task completions…</ChartMessage>
          ) : trendError ? (
            <ChartMessage>Task completion history is unavailable.</ChartMessage>
          ) : points.some((point) => point.completedTasks > 0) ? (
            <CompletionPlot points={points} />
          ) : (
            <ChartMessage>No task completions in the selected window.</ChartMessage>
          )}
        </AnalyticsPanel>
        <AnalyticsPanel
          title="Team Performance Comparison"
          description={
            viewer.role === "ADMIN"
              ? "Combined workload for Teams in your authorized scope."
              : "Current active workload by Team, not a performance score."
          }
          icon={<BarChartIcon />}
        >
          {workload.loading ? (
            <ChartMessage>Loading Team workload…</ChartMessage>
          ) : !scopedWorkload ? (
            <ChartMessage>Team workload is unavailable.</ChartMessage>
          ) : adminWorkload ? (
            <dl className="grid grid-cols-2 gap-2">
              <div className="rounded-lg border border-line bg-subtle p-3">
                <dt className="text-xs text-ink-secondary">Active tasks</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums text-ink">
                  {formatNumber(adminWorkload.activeTasks)}
                </dd>
              </div>
              <div className="rounded-lg border border-line bg-subtle p-3">
                <dt className="text-xs text-ink-secondary">Overdue tasks</dt>
                <dd className="mt-1 text-xl font-semibold tabular-nums text-ink">
                  {formatNumber(adminWorkload.overdueTasks)}
                </dd>
              </div>
            </dl>
          ) : teams.length === 0 ? (
            <ChartMessage>No Team workload in this scope.</ChartMessage>
          ) : (
            <ul
              className="grid max-h-40 min-w-0 gap-1 overflow-y-auto px-0.5"
              aria-label="Active tasks by Team"
              tabIndex={teams.length > 6 ? 0 : undefined}
            >
              {teams.map((team) => (
                <li
                  key={team.teamId}
                  className="grid min-h-5 min-w-0 grid-cols-[minmax(4.5rem,1fr)_minmax(2rem,2.1fr)_2rem] items-center gap-2 text-xs"
                >
                  <Link
                    href={`/kpi/teams/${team.teamId}`}
                    className="truncate rounded text-ink hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
                    title={team.teamName}
                  >
                    {team.teamName}
                  </Link>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 100 8"
                    preserveAspectRatio="none"
                    className="h-2 w-full overflow-hidden rounded-full"
                  >
                    <rect width="100" height="8" fill="var(--color-line)" />
                    <rect
                      width={(100 * team.activeTasks) / maxActive}
                      height="8"
                      fill="var(--color-brand)"
                    />
                  </svg>
                  <span className="text-end tabular-nums text-ink">
                    {formatNumber(team.activeTasks)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </AnalyticsPanel>
        <div className="grid min-w-0 @min-[45rem]:col-span-2 @min-[66rem]:col-span-1">
          <AnalyticsPanel
            title="KPI Status Split"
            description="Current task statuses in your authorized scope."
            icon={<Glyph path={target} />}
          >
            {status ? (
              <StatusSplit counts={status} />
            ) : (
              <ChartMessage>
                {overview.loading ? "Loading task statuses…" : "Task statuses are unavailable."}
              </ChartMessage>
            )}
          </AnalyticsPanel>
        </div>
      </div>
      <AnalyticsPanel
        title="Top Contributors"
        description={
          leaders.contributors?.window?.days
            ? `Backend ranking by eligible completed tasks over the last ${leaders.contributors.window.days} days. Not a KPI score.`
            : "Backend ranking by eligible completed tasks, not a KPI score."
        }
        icon={<Glyph path={check} />}
      >
        {leaders.loading ? (
          <ChartMessage>Loading contributors…</ChartMessage>
        ) : leaders.error ? (
          <ChartMessage>Contributor rankings are unavailable.</ChartMessage>
        ) : !entries?.length ? (
          <ChartMessage>No eligible contributors in this reporting window.</ChartMessage>
        ) : (
          <ol className="grid gap-2 @min-[43rem]:grid-cols-3">
            {entries.map((entry) => (
              <li
                key={entry.memberId}
                className="flex min-w-0 items-center gap-2.5 rounded-lg border border-line bg-subtle p-2.5"
              >
                <span
                  aria-label={`Rank ${entry.rank}`}
                  className="grid size-7 shrink-0 place-items-center rounded-full bg-brand/10 text-xs font-semibold text-brand"
                >
                  {entry.rank}
                </span>
                <div className="min-w-0 grow">
                  <span
                    className="block truncate text-sm font-semibold text-ink"
                    title={entry.name}
                  >
                    {entry.name}
                  </span>
                  <span className="block truncate text-xs text-ink-secondary">
                    {entry.teamName ?? "No Team"}
                  </span>
                </div>
                <span className="shrink-0 text-end text-xs tabular-nums text-ink">
                  <strong>{formatNumber(entry.completedTasks)}</strong>
                  <br />
                  completed
                </span>
              </li>
            ))}
          </ol>
        )}
      </AnalyticsPanel>
    </>
  );
}
