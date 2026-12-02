"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CalendarIcon, CheckCircleIcon, ClockIcon } from "@/components/icons";
import { dashboardApi } from "@/features/dashboard/api/dashboard.api";
import type {
  DashboardOverviewResponse,
  DashboardWorkloadResponse,
} from "@/features/dashboard/types/dashboard.types";
import type { OperixViewer } from "@/types/auth";
import { formatDisplayDate } from "@/utils/date";
import type { Task } from "../../types/task.types";
import { TaskPriorityBadge } from "../TaskPriorityBadge";

type Reading<T> = { key: string; value: T | null };
type Overview = Omit<DashboardOverviewResponse, "kpis"> & {
  kpis: Partial<
    Record<
      | "totalTasks"
      | "totalTeamTasks"
      | "myTotalTasks"
      | "completedTasks"
      | "myCompletedTasks"
      | "overdueTasks"
      | "myOverdueTasks"
      | "completionRate"
      | "scopedCompletionRate",
      number | null
    >
  >;
};

export const useTaskWorkspaceInsights = (viewer: OperixViewer | null) => {
  const key = viewer ? JSON.stringify([viewer.userId, viewer.role, viewer.scope]) : null;
  const role = viewer?.role;
  const [overview, setOverview] = useState<Reading<Overview>>();
  const [workload, setWorkload] = useState<Reading<DashboardWorkloadResponse>>();

  useEffect(() => {
    if (!key || !role) return;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    void dashboardApi.getOverview(options).then(
      (value) => {
        if (!controller.signal.aborted)
          setOverview({ key, value: value.role === role ? value : null });
      },
      () => {
        if (!controller.signal.aborted) setOverview({ key, value: null });
      },
    );
    if (role === "SUPER_ADMIN") {
      void dashboardApi.getWorkload({ page: 1, limit: 1 }, options).then(
        (value) => {
          if (!controller.signal.aborted)
            setWorkload({ key, value: value.role === role ? value : null });
        },
        () => {
          if (!controller.signal.aborted) setWorkload({ key, value: null });
        },
      );
    }
    return () => controller.abort();
  }, [key, role]);

  return {
    overview: overview && overview.key === key ? overview.value : undefined,
    workload:
      role !== "SUPER_ADMIN" ? null : workload && workload.key === key ? workload.value : undefined,
  };
};

export const TaskLayersIcon = ({ size = 24 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="m12 2 10 5-10 5L2 7l10-5ZM2 12l10 5 10-5M2 17l10 5 10-5" />
  </svg>
);

const WarningIcon = () => (
  <svg
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 3 2 21h20L12 3Zm0 6v5m0 3h.01" />
  </svg>
);

const scopeLabel = (data: Overview) =>
  data.role === "MEMBER"
    ? "My assigned tasks"
    : data.role === "ADMIN"
      ? "Dashboard Team scope"
      : "Organization overview";

export const TaskExecutiveBand = ({ data }: { data: Overview | null | undefined }) => {
  const kpis = data?.kpis;
  const total =
    kpis?.totalTasks ??
    kpis?.totalTeamTasks ??
    kpis?.myTotalTasks ??
    (data?.role === "MEMBER" && data.taskStatusCounts
      ? Object.values(data.taskStatusCounts).reduce((sum, count) => sum + count, 0)
      : undefined);
  const completed = kpis?.completedTasks ?? kpis?.myCompletedTasks;
  const overdue = kpis?.overdueTasks ?? kpis?.myOverdueTasks;
  const cards = [
    { label: "Total Tasks", value: total, icon: <TaskLayersIcon /> },
    { label: "Completed", value: completed, icon: <CheckCircleIcon size={24} /> },
    {
      label: "In Progress",
      value: data?.taskStatusCounts?.IN_PROGRESS,
      icon: <ClockIcon size={24} />,
    },
    { label: "Overdue", value: overdue, icon: <WarningIcon /> },
  ];

  return (
    <section aria-label="Task overview" className="grid grid-cols-2 gap-2 xl:grid-cols-4 xl:gap-3">
      {cards.map(({ label, value, icon }, index) => (
        <div
          key={label}
          className={`flex min-h-23 min-w-0 items-center gap-3 rounded-xl border px-3 py-3 ${index === 0 ? "border-brand bg-linear-to-br from-brand-soft to-elevated" : "border-line bg-linear-to-br from-subtle to-elevated"}`}
        >
          <span
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-brand sm:size-12"
          >
            {icon}
          </span>
          <dl className="min-w-0">
            <dt className="text-sm font-semibold text-ink">{label}</dt>
            <dd className="text-2xl leading-tight font-bold text-ink tabular-nums">
              {value?.toLocaleString() ?? "—"}
            </dd>
            <dd className="text-xs text-ink-secondary">
              {data
                ? scopeLabel(data)
                : data === null
                  ? "Overview unavailable"
                  : "Loading overview"}
            </dd>
          </dl>
        </div>
      ))}
    </section>
  );
};

const chartColors = [
  "text-brand",
  "text-ink-secondary",
  "text-critical",
  "text-caution",
  "text-ink-muted",
];

const getWorkloadRows = (data: DashboardWorkloadResponse | null | undefined) => {
  if (data?.role === "SUPER_ADMIN") {
    const ordered = data.byTeam
      .map((team) => ({ id: team.teamId, name: team.teamName, count: team.activeTasks }))
      .filter((team) => team.count > 0)
      .sort((a, b) => b.count - a.count);
    return ordered.length > 5
      ? [
          ...ordered.slice(0, 4),
          {
            id: undefined,
            name: "Other Teams",
            count: ordered.slice(4).reduce((total, team) => total + team.count, 0),
          },
        ]
      : ordered;
  }
  return [];
};

const panel = "min-w-0 rounded-xl border border-line bg-linear-to-br from-subtle to-elevated p-3";
const heading = "flex items-center gap-2 text-balance text-sm font-semibold text-ink";

export const TaskOperationalInsights = ({
  tasks,
  overview,
  workload,
  loading,
  failed,
}: {
  tasks: Task[];
  overview: Overview | null | undefined;
  workload: DashboardWorkloadResponse | null | undefined;
  loading: boolean;
  failed: boolean;
}) => {
  const [now] = useState(() => Date.now());
  const deadlines = tasks
    .filter(
      (task) =>
        task.dueAt &&
        Date.parse(task.dueAt) >= now &&
        task.status !== "COMPLETED" &&
        task.status !== "CANCELLED",
    )
    .sort((a, b) => String(a.dueAt).localeCompare(String(b.dueAt)))
    .slice(0, 3);
  const teams = getWorkloadRows(workload);
  const total = teams.reduce((sum, team) => sum + team.count, 0);
  const completionRate =
    overview?.kpis.scopedCompletionRate ?? overview?.kpis.completionRate ?? null;

  return (
    <aside aria-label="Task insights" className="grid min-w-0 content-start gap-3">
      <section className={panel}>
        <h2 className={heading}>
          <CalendarIcon size={18} /> Upcoming Deadlines
        </h2>
        <p className="mt-1 text-xs text-ink-secondary">Tasks on this page</p>
        {loading || failed || deadlines.length === 0 ? (
          <p className="mt-3 text-sm text-ink-secondary">
            {loading
              ? "Loading deadlines…"
              : failed
                ? "Deadlines unavailable."
                : "No upcoming deadlines on this page."}
          </p>
        ) : (
          <ul className="mt-2 divide-y divide-line-subtle">
            {deadlines.map((task) => (
              <li key={task.id} className="flex items-start justify-between gap-2 py-2">
                <div className="min-w-0">
                  <Link
                    href={`/tasks/${task.id}`}
                    className="block text-sm font-semibold text-ink wrap-anywhere hover:underline"
                  >
                    {task.title}
                  </Link>
                  <p className="text-xs text-ink-secondary tabular-nums">
                    {formatDisplayDate(task.dueAt!)}
                  </p>
                </div>
                <TaskPriorityBadge priority={task.priority} />
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className={panel}>
        <h2 className={heading}>
          <TaskLayersIcon size={18} /> Workload Distribution
        </h2>
        <p className="mt-1 text-xs text-ink-secondary">Active tasks by Team in Dashboard scope</p>
        {total > 0 ? (
          <div className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
            <div className="relative grid size-24 place-items-center">
              <svg
                viewBox="0 0 100 100"
                className="absolute inset-0 size-full -rotate-90"
                aria-hidden="true"
              >
                {teams.map((team, i) => {
                  const offset = teams
                    .slice(0, i)
                    .reduce((sum, previous) => sum + previous.count, 0);
                  return (
                    <circle
                      key={i}
                      cx="50"
                      cy="50"
                      r="40"
                      pathLength={100}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="12"
                      className={chartColors[i]}
                      strokeDasharray={`${(team.count / total) * 100} 100`}
                      strokeDashoffset={-(offset / total) * 100}
                    />
                  );
                })}
              </svg>
              <span className="text-sm font-bold text-ink tabular-nums">
                {total.toLocaleString()}
              </span>
            </div>
            <ul className="grid gap-1.5 text-xs text-ink-secondary">
              {teams.map((team, i) => (
                <li key={i} className="flex items-baseline gap-1.5">
                  <span className={chartColors[i]} aria-hidden="true">
                    ●
                  </span>
                  <span className="min-w-0 flex-1 wrap-anywhere">{team.name}</span>
                  <span className="font-semibold text-ink tabular-nums">
                    {team.count.toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <p className="mt-3 text-sm text-ink-secondary">
            {workload === undefined
              ? "Loading workload…"
              : workload === null
                ? "Team breakdown is not available in this view."
                : "No active Team workload is available."}
          </p>
        )}
      </section>
      <section className={panel}>
        <h2 className={heading}>
          <CheckCircleIcon size={18} /> Task Health
        </h2>
        <p className="mt-1 text-xs text-ink-secondary">Completion rate in Dashboard scope</p>
        {completionRate !== null ? (
          <div className="mt-3 flex items-center gap-3">
            <svg
              viewBox="0 0 100 5"
              preserveAspectRatio="none"
              className="h-2 min-w-0 flex-1 rounded-full bg-hover text-positive"
              aria-hidden="true"
            >
              <rect width={completionRate} height="5" fill="currentColor" />
            </svg>
            <span className="text-xl font-bold text-positive tabular-nums">{completionRate}%</span>
          </div>
        ) : (
          <p className="mt-3 text-sm text-ink-secondary">
            {overview === undefined ? "Loading completion rate…" : "Completion rate unavailable."}
          </p>
        )}
      </section>
    </aside>
  );
};
