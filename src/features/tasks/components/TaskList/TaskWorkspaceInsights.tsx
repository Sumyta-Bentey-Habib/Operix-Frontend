"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { CalendarIcon, CheckCircleIcon, ClockIcon, ContactsIcon } from "@/components/icons";
import { dashboardApi } from "@/features/dashboard/api/dashboard.api";
import type {
  DashboardOverviewResponse,
  DashboardWorkloadResponse,
} from "@/features/dashboard/types/dashboard.types";
import { OperixDistributionRing } from "@/components/ui/OperixDistributionRing";
import type { OperixViewer } from "@/types/auth";
import { formatDisplayDate } from "@/utils/date";
import type { PendingReviewItem } from "@/features/submissions/types/review.types";
import { taskApi } from "../../api/task.api";
import type { Task } from "../../types/task.types";
import { TaskPriorityBadge } from "../TaskPriorityBadge";

const UPCOMING_DEADLINE_LIMIT = 100;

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
  const [deadlines, setDeadlines] = useState<Reading<Task[]>>();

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
    // Upcoming Deadlines is intentionally independent from the visible table
    // page: it asks the server for the next authorized active deadlines.
    void taskApi
      .list(
        {
          page: 1,
          limit: UPCOMING_DEADLINE_LIMIT,
          sort: "DUE_AT_ASC",
          upcoming: true,
        },
        options,
      )
      .then(
        (value) => {
          if (!controller.signal.aborted) setDeadlines({ key, value: value.data });
        },
        () => {
          if (!controller.signal.aborted) setDeadlines({ key, value: null });
        },
      );
    return () => controller.abort();
  }, [key, role]);

  return {
    overview: overview && overview.key === key ? overview.value : undefined,
    workload:
      role !== "SUPER_ADMIN" ? null : workload && workload.key === key ? workload.value : undefined,
    deadlines: deadlines && deadlines.key === key ? deadlines.value : undefined,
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
    <section
      aria-label="Task overview"
      className="grid grid-cols-2 gap-2 @5xl:grid-cols-[1.02fr_.97fr_1fr_1.4fr] @5xl:gap-3.5"
    >
      {data && <p className="sr-only">{scopeLabel(data)}</p>}
      {cards.map(({ label, value, icon }, index) => (
        <div
          key={label}
          className={`flex min-h-23 min-w-0 items-center gap-2 rounded-[11px] border bg-linear-to-br p-3 sm:gap-5 sm:px-4 ${index === 0 ? "border-brand from-brand-soft to-elevated dark:border-[#e63740] dark:from-[#331416] dark:to-[#1c1012] dark:shadow-[inset_0_0_17px_#7b2026]" : "border-line from-subtle to-elevated dark:border-[#303032] dark:from-[#1a1a1c] dark:to-[#121214]"}`}
        >
          <span
            aria-hidden="true"
            className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-soft text-brand sm:size-15 sm:[&_svg]:size-8 dark:bg-[#41191b] dark:text-[#ff4c53]"
          >
            {icon}
          </span>
          <dl className="min-w-0">
            <dt className="text-sm font-semibold text-ink">{label}</dt>
            <dd className="text-2xl leading-tight font-bold text-ink tabular-nums sm:text-3xl">
              {value?.toLocaleString() ?? "—"}
            </dd>
            {value == null && (
              <dd className="text-xs text-ink-secondary">
                {data === undefined ? "Loading overview" : "Overview unavailable"}
              </dd>
            )}
          </dl>
        </div>
      ))}
    </section>
  );
};

const chartColors = [
  "text-brand dark:text-[#ed2938]",
  "text-critical dark:text-[#fd7880]",
  "text-caution dark:text-[#f4abb0]",
  "text-ink-secondary dark:text-[#99999c]",
  "text-ink-muted dark:text-[#d8d8da]",
];

/**
 * The same five semantic slots as raw CSS colours, so the shared SVG ring can
 * paint `stroke` from the token instead of inheriting `currentColor`.
 */
const chartColorValue = [
  "var(--color-brand)",
  "var(--color-critical)",
  "var(--color-caution)",
  "var(--color-ink-secondary)",
  "var(--color-ink-muted)",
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

const panel =
  "min-w-0 rounded-[12px] border border-line bg-linear-to-br from-subtle to-elevated p-3 dark:border-[#3a393b] dark:from-[#19191b] dark:to-[#111113]";
const heading =
  "flex min-h-6 items-center gap-2 text-balance text-base font-semibold text-ink [&_svg]:size-5 [&_svg]:shrink-0";

const ActivityIcon = () => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M2 12h5l3-8 4 16 3-8h5" />
  </svg>
);

const deadlineDot: Record<Task["priority"], string> = {
  URGENT: "bg-critical",
  HIGH: "bg-critical",
  MEDIUM: "bg-caution",
  LOW: "bg-positive",
};

const PendingReviewsPanel = ({
  items,
  loading,
  failed,
  onRetry,
}: {
  items: PendingReviewItem[];
  loading: boolean;
  failed: boolean;
  onRetry?: () => void;
}) => (
  <section className={`${panel} flex flex-col`} data-pending-reviews="">
    <h2 className={heading}>
      <CheckCircleIcon size={18} /> Pending Reviews
    </h2>
    <p className="ms-7 text-xs text-ink-secondary">Submissions awaiting your decision</p>
    {loading ? (
      <p className="mt-2 text-xs text-ink-secondary" role="status">
        Loading review queue.
      </p>
    ) : failed ? (
      <div className="mt-2 flex flex-col gap-1 text-xs text-ink-secondary" role="status">
        <p className="m-0">Review queue unavailable.</p>
        {onRetry ? (
          <button
            type="button"
            className="w-fit font-semibold text-brand underline-offset-2 hover:underline"
            onClick={onRetry}
          >
            Retry
          </button>
        ) : null}
      </div>
    ) : items.length === 0 ? (
      <p className="mt-2 text-xs text-ink-secondary">No submissions are waiting for your review.</p>
    ) : (
      <ul className="m-0 mt-2 flex list-none flex-col gap-2 p-0">
        {items.slice(0, 5).map((item) => (
          <li
            key={item.submissionId}
            className="flex min-w-0 flex-col gap-1 border-b border-line-subtle pb-2 last:border-b-0 last:pb-0"
          >
            <Link
              href={`/submissions/${item.submissionId}`}
              className="text-[12.5px] leading-snug font-semibold text-ink wrap-anywhere hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              {item.taskTitle}
            </Link>
            <span className="text-[11px] text-ink-secondary">
              {item.submittedBy?.name ?? "Unknown member"}
              {item.team ? ` · ${item.team.name}` : ""} · Version {item.version}
            </span>
            <Link
              href={`/submissions/${item.submissionId}`}
              className="w-fit text-[11px] font-bold text-brand underline-offset-2 hover:underline"
            >
              Review Submission
            </Link>
          </li>
        ))}
      </ul>
    )}
  </section>
);

export const TaskOperationalInsights = ({
  tasks,
  overview,
  workload,
  loading,
  failed,
  pendingReviews,
  pendingReviewsLoading = false,
  pendingReviewsFailed = false,
  onRetryPendingReviews,
  showPendingReviews = false,
}: {
  tasks: Task[];
  overview: Overview | null | undefined;
  workload: DashboardWorkloadResponse | null | undefined;
  loading: boolean;
  failed: boolean;
  pendingReviews?: PendingReviewItem[];
  pendingReviewsLoading?: boolean;
  pendingReviewsFailed?: boolean;
  onRetryPendingReviews?: () => void;
  showPendingReviews?: boolean;
}) => {
  const [now] = useState(() => Date.now());
  const meterGradient = `task-health-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const deadlineTasks = tasks
    .filter(
      (task) =>
        task.dueAt &&
        Date.parse(task.dueAt) >= now &&
        task.status !== "COMPLETED" &&
        task.status !== "CANCELLED",
    )
    .sort((a, b) => String(a.dueAt).localeCompare(String(b.dueAt)));
  const deadlineGroups: Array<{
    key: string;
    title: string;
    dueAt: string;
    priority: Task["priority"];
    tasks: Task[];
  }> = [];
  const groupIndex = new Map<string, number>();
  for (const task of deadlineTasks) {
    const key = task.batchId ?? task.id;
    const existingIndex = groupIndex.get(key);
    if (existingIndex !== undefined) {
      deadlineGroups[existingIndex]!.tasks.push(task);
      continue;
    }
    groupIndex.set(key, deadlineGroups.length);
    deadlineGroups.push({
      key,
      title: task.title,
      dueAt: task.dueAt!,
      priority: task.priority,
      tasks: [task],
    });
  }
  const deadlines = deadlineGroups.slice(0, 3);
  const teams = getWorkloadRows(workload);
  const total = teams.reduce((sum, team) => sum + team.count, 0);
  const completionRate =
    overview?.kpis.scopedCompletionRate ?? overview?.kpis.completionRate ?? null;
  const overdue = overview?.kpis.overdueTasks ?? overview?.kpis.myOverdueTasks ?? null;
  const workloadKnown = workload?.role === "SUPER_ADMIN";
  const workloadMessage =
    workload === undefined
      ? "Loading workload…"
      : workloadKnown
        ? "No active Team workload."
        : "Team breakdown is not available in this view.";

  return (
    <aside
      aria-label="Task insights"
      className="@container/insights flex min-h-0 min-w-0 flex-col gap-3.5"
    >
      {/*
       * UI-LAYOUT-G1: the rail is a flex column so the three panels share the
       * height the table row leaves, in their documented order. Each panel keeps
       * its own content-derived minimum and grows from there, which is why a
       * short viewport still scrolls rather than compressing a panel.
       */}
      {showPendingReviews && (
        <PendingReviewsPanel
          items={pendingReviews ?? []}
          loading={pendingReviewsLoading}
          failed={pendingReviewsFailed}
          onRetry={onRetryPendingReviews}
        />
      )}
      <section className={`${panel} flex flex-1 flex-col @5xl/tasks:min-h-49`}>
        <h2 className={heading}>
          <CalendarIcon size={18} /> Upcoming Deadlines
        </h2>
        <p className="ms-7 text-xs text-ink-secondary">Upcoming tasks in Dashboard scope</p>
        {loading || failed || deadlines.length === 0 ? (
          <div className="mt-2 grid flex-1 content-center justify-items-center gap-2 border-t border-line-subtle px-2 py-4 text-center">
            <span className="grid size-9 place-items-center rounded-full border border-line-subtle bg-subtle text-ink-secondary">
              <CalendarIcon size={18} />
            </span>
            <p className="text-pretty text-sm text-ink-secondary">
              {loading
                ? "Loading deadlines…"
                : failed
                  ? "Deadlines unavailable."
                  : "No upcoming deadlines."}
            </p>
          </div>
        ) : (
          <ul className="mt-1 divide-y divide-line-subtle">
            {deadlines.map((group) => {
              const firstTask = group.tasks[0]!;
              return (
                <li key={group.key} className="flex min-h-[42px] items-start gap-2.5 py-1.5">
                  <span
                    aria-hidden="true"
                    className={`mt-1.5 size-2.5 shrink-0 rounded-full ${deadlineDot[group.priority]}`}
                  />
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/tasks/${firstTask.id}`}
                      className="block text-[13px] leading-tight font-semibold text-ink wrap-anywhere hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      {group.title}
                    </Link>
                    {group.tasks.length > 1 && (
                      <span className="mt-1 inline-flex items-center rounded-full border border-brand/30 bg-brand-soft px-2 py-0.5 text-[10px] font-bold text-brand">
                        Bulk · {group.tasks.length} recipient Tasks
                      </span>
                    )}
                    <time
                      dateTime={group.dueAt}
                      className="block text-xs text-ink-secondary tabular-nums"
                    >
                      {formatDisplayDate(group.dueAt)}
                    </time>
                    {group.tasks.length > 1 && (
                      <span className="mt-0.5 block text-[11px] leading-snug text-ink-secondary">
                        {group.tasks.slice(0, 3).map((task, index) => (
                          <span key={task.id}>
                            {index > 0 ? ", " : ""}
                            <Link
                              href={`/tasks/${task.id}`}
                              className="font-medium text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                            >
                              {task.responsible?.name ?? "Recipient"}
                            </Link>
                          </span>
                        ))}
                        {group.tasks.length > 3 ? ` and ${group.tasks.length - 3} more` : ""}
                      </span>
                    )}
                  </div>
                  <span
                    data-priority={group.priority}
                    className="shrink-0 dark:[&[data-priority=HIGH]>span]:border-[#6e252a]! dark:[&[data-priority=HIGH]>span]:bg-[#40191b]! dark:[&[data-priority=HIGH]>span]:text-[#ff999d]! dark:[&[data-priority=MEDIUM]>span]:border-[#624314]! dark:[&[data-priority=MEDIUM]>span]:bg-[#382910]! dark:[&[data-priority=MEDIUM]>span]:text-[#ffcb75]!"
                  >
                    <TaskPriorityBadge priority={group.priority} />
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </section>
      <section className={`${panel} flex flex-1 flex-col @5xl/tasks:min-h-54`}>
        <h2 className={heading}>
          <ContactsIcon size={20} /> Workload Distribution
        </h2>
        <p className="ms-7 text-xs text-ink-secondary">Active tasks by Team in Dashboard scope</p>
        <figure
          aria-label="Team workload distribution"
          className="mt-2 grid flex-1 grid-cols-[auto_minmax(0,1fr)] items-center gap-2.5"
        >
          {/*
           * UI-LAYOUT-G1: the shared gapped ring replaces the bespoke dash-array
           * circles. It reads the same `teams` array, prints the same total and
           * highlights a Team on hover; the list beside it stays the accessible
           * breakdown, so nothing here is colour-only or interaction-only.
           */}
          <OperixDistributionRing
            ariaLabel={`${workloadKnown ? total.toLocaleString() : "Unavailable"} active tasks across ${
              teams.length
            } ${teams.length === 1 ? "Team" : "Teams"}`}
            centerLabel="Active tasks"
            size={132}
            unavailable={!workloadKnown}
            segments={teams.map((team, index) => ({
              key: team.id ?? "other",
              label: team.name,
              count: team.count,
              color: chartColorValue[index],
            }))}
          />
          {total > 0 ? (
            <ul
              aria-label="Team counts and percentages"
              className="grid min-w-0 gap-1 text-xs text-ink-secondary"
            >
              {teams.map((team, i) => (
                <li
                  key={team.id ?? "other"}
                  className="grid grid-cols-[auto_minmax(0,1fr)_auto_5ch] items-baseline gap-1.5"
                >
                  <span
                    className={`size-2 self-center rounded-full bg-current ${chartColors[i]}`}
                    aria-hidden="true"
                  />
                  <span className="min-w-0 wrap-anywhere">{team.name}</span>
                  <span className="font-semibold text-ink tabular-nums">
                    {team.count.toLocaleString()}
                  </span>
                  <span className="text-end tabular-nums">
                    {((team.count / total) * 100).toFixed(1)}%
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-pretty text-sm text-ink-secondary">{workloadMessage}</p>
          )}
        </figure>
      </section>
      <section className={`${panel} flex flex-1 flex-col @5xl/tasks:min-h-43`}>
        <h2 className={heading}>
          <ActivityIcon /> Task Health
        </h2>
        <p className="ms-7 text-xs text-ink-secondary">Completion rate in Dashboard scope</p>
        <div className="my-2.5 flex min-h-8 flex-1 items-center gap-3">
          <svg
            viewBox="0 0 100 5"
            preserveAspectRatio="none"
            className="h-5 min-w-0 flex-1 rounded-[6px] bg-line-subtle text-positive dark:bg-[#303032]"
            aria-hidden="true"
          >
            {completionRate !== null && (
              <>
                <defs>
                  <linearGradient id={meterGradient}>
                    <stop offset="0%" stopColor="currentColor" className="text-green-600" />
                    <stop offset="100%" stopColor="currentColor" className="text-green-400" />
                  </linearGradient>
                </defs>
                <rect width={completionRate} height="5" rx="1.25" fill={`url(#${meterGradient})`} />
              </>
            )}
          </svg>
          {completionRate === null ? (
            <span className="text-xl font-bold text-ink-secondary">
              <span aria-hidden="true">—</span>
              <span className="sr-only">
                {overview === undefined
                  ? "Loading completion rate…"
                  : "Completion rate unavailable."}
              </span>
            </span>
          ) : (
            <span className="text-xl font-bold text-positive tabular-nums">{completionRate}%</span>
          )}
        </div>
        <dl className="mt-auto grid grid-cols-3 divide-x divide-line-subtle border-t border-line-subtle pt-2 text-center text-xs text-ink-secondary">
          <div className="grid content-start gap-1 px-1">
            <dt className="flex items-center justify-center gap-1.5">
              <CheckCircleIcon size={15} /> On Track
            </dt>
            <dd>Not measured</dd>
          </div>
          <div className="grid content-start gap-1 px-1">
            <dt className="flex items-center justify-center gap-1.5">
              <ClockIcon size={15} /> At Risk
            </dt>
            <dd>Not measured</dd>
          </div>
          <div className="grid content-start gap-1 px-1">
            <dt className="flex items-center justify-center gap-1.5">
              <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-critical" />{" "}
              Overdue
            </dt>
            <dd className="font-semibold text-critical tabular-nums">
              {overdue === null ? "Unavailable" : overdue.toLocaleString()}
            </dd>
          </div>
        </dl>
      </section>
    </aside>
  );
};
