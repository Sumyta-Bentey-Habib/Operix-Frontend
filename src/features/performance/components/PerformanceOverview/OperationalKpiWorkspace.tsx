import { useEffect, useState, type ReactNode } from "react";
import { GlideSelect } from "@/components/ui/GlideSelect";
import { Modal } from "@/components/ui/Modal/Modal";
import { MonthYearPicker } from "@/components/ui/SmoothCalendar";
import { taskApi } from "@/features/tasks/api/task.api";
import type { Task } from "@/features/tasks/types/task.types";
import type { PaginatedResponse } from "@/types/pagination";
import {
  kpiWorkspaceApi,
  type KpiCadence,
  type KpiMetric,
  type KpiObjectiveLinkedTask,
  type KpiUnavailableReason,
  type KpiWorkspace,
} from "../../api/kpi-workspace.api";
import { performanceButton } from "./PerformanceAnalytics";
import { performancePanel } from "./performance-surface";

const field =
  "min-h-9 min-w-0 rounded-lg border border-line bg-field px-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand";
const panelAction =
  "inline-flex min-h-7 items-center rounded-md border border-line bg-elevated px-2 text-xs font-semibold text-ink hover:bg-hover focus-visible:outline-2 focus-visible:outline-brand";

const completionMetric: KpiMetric = "COMPLETED_TASKS";
const names: Record<KpiMetric, string> = {
  COMPLETED_TASKS: "Completed tasks",
  ON_TIME_COMPLETION_RATE: "On-time completion",
};

const number = (value: number) => value.toLocaleString(undefined, { maximumFractionDigits: 2 });
const percent = (value: number | null) => (value === null ? "—" : number(value) + "%");
const unavailableReasonCopy = (reason: KpiUnavailableReason | null | undefined) =>
  reason === "FUTURE_PERIOD"
    ? "Future period; no result is available yet."
    : reason === "NO_COMPLETED_WITH_DEADLINE"
      ? "No completed Tasks with recorded deadlines in this period."
      : "No measurable result for this period yet.";

const panelIcons: Record<string, string> = {
  "Objective Progress": "M12 2a10 10 0 1 0 10 10M12 6a6 6 0 1 0 6 6m-6 0 9-9m-4 0h4v4",
  "Target vs Actual & Variance": "M4 20v-6h3v6m3 0V9h3v11m3 0V4h3v16",
  "Monthly Goal Attainment": "M4 6h16v15H4zM8 3v6m8-6v6M4 11h16",
  "Insights & Recommended Actions":
    "M9 18h6m-5 3h4m-5-6a5 5 0 1 1 6 0l-.5 1h-5zM12 1v2m8 2-1 1M4 5l1 1m-3 6h2m16 0h2",
};

function Panel({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      aria-label={title}
      className={performancePanel + " flex min-h-40 flex-col gap-1 px-3 py-2"}
    >
      <header className="flex min-h-7 flex-wrap items-start justify-between gap-1.5">
        <div className="flex min-w-0 items-start gap-2.5">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="size-5 shrink-0 fill-none stroke-current text-ink"
            strokeWidth="1.65"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d={panelIcons[title]} />
          </svg>
          <div className="min-w-0">
            <h2 className="text-[15px] leading-tight font-semibold text-balance text-ink">
              {title}
            </h2>
            <p className="text-[11px] leading-tight text-pretty text-ink-secondary">
              {description}
            </p>
          </div>
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-h-24 flex-1 place-content-center gap-2 rounded-lg border border-line-subtle bg-subtle p-3 text-center text-sm text-pretty text-ink-secondary">
      {children}
    </div>
  );
}

function Bar({ value }: { value: number }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 100 4" preserveAspectRatio="none" className="h-1.5 w-full">
      <rect width="100" height="4" className="fill-line" />
      <rect width={value} height="4" className="fill-brand" />
    </svg>
  );
}

function TaskPicker({
  teamId,
  selected,
  setSelected,
  knownTasks = [],
}: {
  teamId?: string;
  selected: string[];
  setSelected: (ids: string[]) => void;
  knownTasks?: KpiObjectiveLinkedTask[];
}) {
  const [query, setQuery] = useState({ q: "", page: 1 });
  const [result, setResult] = useState<{
    query: typeof query;
    data: PaginatedResponse<Task> | null;
  }>();
  useEffect(() => {
    const controller = new AbortController();
    void taskApi
      .list(
        {
          page: query.page,
          limit: 20,
          q: query.q || undefined,
          teamId,
          sort: "CREATED_AT_DESC",
        },
        { signal: controller.signal },
      )
      .then(
        (data) => {
          if (!controller.signal.aborted) setResult({ query, data });
        },
        () => {
          if (!controller.signal.aborted) setResult({ query, data: null });
        },
      );
    return () => controller.abort();
  }, [query, teamId]);
  const current = result?.query === query ? result : undefined;
  const tasks = current?.data?.data.filter((task) => task.status !== "CANCELLED") ?? [];
  return (
    <fieldset className="grid min-w-0 gap-2 rounded-lg border border-line p-2">
      <legend className="px-1 font-semibold">Tasks ({selected.length}/100 selected)</legend>
      {selected.length > 0 && (
        <div className="grid gap-1" aria-label="Selected tasks">
          <span className="text-xs font-semibold text-ink-secondary">Selected tasks</span>
          <ul className="m-0 flex max-h-24 list-none flex-wrap gap-1 overflow-y-auto p-0">
            {selected.map((id) => {
              const known =
                knownTasks.find((task) => task.id === id) ?? tasks.find((task) => task.id === id);
              return (
                <li
                  key={id}
                  className="inline-flex max-w-full items-center gap-1 rounded-full border border-line bg-elevated px-2 py-0.5 text-[11px] text-ink"
                >
                  <span className="max-w-[16rem] truncate">
                    {known ? `${known.title} · ${known.referenceCode}` : "Linked task"}
                  </span>
                  <button
                    type="button"
                    aria-label={`Remove ${known?.title ?? "linked task"}`}
                    onClick={() => setSelected(selected.filter((value) => value !== id))}
                    className="inline-flex size-4 items-center justify-center rounded-full text-ink-secondary hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
                  >
                    ×
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <label className="grid gap-1">
        Search by title or reference
        <input
          type="search"
          className={field}
          onChange={(event) => setQuery({ q: event.target.value, page: 1 })}
        />
      </label>
      {!current ? (
        <p role="status">Loading tasks…</p>
      ) : !current.data ? (
        <button type="button" className={performanceButton} onClick={() => setQuery({ ...query })}>
          Could not load tasks. Retry
        </button>
      ) : !tasks.length ? (
        <p>No eligible tasks on this page.</p>
      ) : (
        <div className="max-h-48 space-y-1 overflow-y-auto">
          {tasks.map((task) => (
            <label key={task.id} className="flex items-start gap-2 rounded bg-subtle p-2">
              <input
                type="checkbox"
                checked={selected.includes(task.id)}
                disabled={selected.length >= 100 && !selected.includes(task.id)}
                onChange={(event) =>
                  setSelected(
                    event.target.checked
                      ? [...selected, task.id]
                      : selected.filter((id) => id !== task.id),
                  )
                }
              />
              <span className="min-w-0 wrap-anywhere">
                {task.title} · {task.referenceCode}
              </span>
            </label>
          ))}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          className={performanceButton}
          disabled={query.page <= 1}
          onClick={() => setQuery({ ...query, page: query.page - 1 })}
        >
          Previous
        </button>
        <span className="tabular-nums">Page {query.page}</span>
        <button
          type="button"
          className={performanceButton}
          disabled={query.page >= (current?.data?.meta.totalPages ?? 0)}
          onClick={() => setQuery({ ...query, page: query.page + 1 })}
        >
          Next
        </button>
      </div>
    </fieldset>
  );
}

function ConfigDialog({
  kind,
  teamId,
  currentPeriod,
  currentWeek,
  period,
  objective,
  onClose,
  onSaved,
}: {
  kind: "objective" | "edit-objective" | "target";
  teamId?: string;
  currentPeriod: string;
  currentWeek: string;
  period: string;
  objective?: KpiWorkspace["objectives"][number];
  onClose: () => void;
  onSaved: (period?: string) => void;
}) {
  const [taskIds, setTaskIds] = useState<string[]>(
    () => objective?.linkedTasks?.map((task) => task.id) ?? [],
  );
  const [title, setTitle] = useState(objective?.title ?? "");
  const [description, setDescription] = useState(objective?.description ?? "");
  const [metric, setMetric] = useState<KpiMetric>(completionMetric);
  const [cadence, setCadence] = useState<KpiCadence>("MONTHLY");
  const [month, setMonth] = useState(period < currentPeriod ? currentPeriod : period);
  const [week, setWeek] = useState(currentWeek);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const isObjective = kind !== "target";
  const isEditing = kind === "edit-objective";
  return (
    <Modal
      open
      title={
        isEditing
          ? "Edit Objective"
          : isObjective
            ? "Create Objective"
            : cadence === "WEEKLY"
              ? "Set Weekly Target"
              : "Set Monthly Target"
      }
      description={
        isObjective
          ? isEditing
            ? "Update the title, description, or linked Tasks. Progress uses the approved non-cancelled Task denominator."
            : "Link existing eligible Tasks and describe the objective to measure progress."
          : "Saving replaces the target for this metric, scope, cadence, and period."
      }
      onClose={() => {
        if (!pending) onClose();
      }}
    >
      <form
        className="grid gap-3 text-sm text-ink"
        onSubmit={(event) => {
          event.preventDefault();
          const selectedPeriod = cadence === "WEEKLY" ? week : month;
          setPending(true);
          setError(undefined);
          const trimmedTitle = title.trim();
          const trimmedDescription = description.trim();
          const save = isObjective
            ? isEditing && objective
              ? kpiWorkspaceApi.updateObjective(objective.id, {
                  title: trimmedTitle,
                  description: trimmedDescription,
                  taskIds,
                })
              : kpiWorkspaceApi.createObjective({
                  teamId,
                  title: trimmedTitle,
                  ...(trimmedDescription ? { description: trimmedDescription } : {}),
                  taskIds,
                })
            : kpiWorkspaceApi.saveTarget({
                teamId,
                period: selectedPeriod,
                cadence,
                metric,
                target: Number(new FormData(event.currentTarget).get("target")),
              });
          void save.then(
            () => onSaved(isObjective ? undefined : selectedPeriod),
            (cause: unknown) => {
              setPending(false);
              setError(
                cause instanceof Error ? cause.message : "Could not save KPI configuration.",
              );
            },
          );
        }}
      >
        <fieldset disabled={pending} className="grid min-w-0 gap-3">
          <p className="text-xs text-pretty text-ink-secondary">
            Scope: {teamId ? "the selected Team" : "organization-wide"}.
          </p>
          {isObjective ? (
            <>
              <label className="grid gap-1">
                Objective title
                <input
                  name="title"
                  className={field}
                  required
                  maxLength={120}
                  value={title}
                  onChange={(event) => setTitle(event.target.value)}
                />
              </label>
              <label className="grid gap-1">
                Description
                <textarea
                  name="description"
                  className={field}
                  rows={3}
                  maxLength={2000}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Optional context for this objective."
                />
              </label>
              <TaskPicker
                teamId={teamId}
                selected={taskIds}
                setSelected={setTaskIds}
                knownTasks={objective?.linkedTasks}
              />
            </>
          ) : (
            <>
              <div className="grid gap-1">
                <span>Cadence</span>
                <GlideSelect
                  options={[
                    { value: "MONTHLY", label: "Monthly target" },
                    { value: "WEEKLY", label: "Weekly target" },
                  ]}
                  value={cadence}
                  onChange={(next) => setCadence(next as KpiCadence)}
                  ariaLabel="Target cadence"
                  variant="field"
                  size="auto"
                  className="w-full"
                  triggerClassName="min-h-9 w-full min-w-0 rounded-lg px-2 text-sm text-ink"
                />
              </div>
              {cadence === "WEEKLY" ? (
                <label className="grid gap-1">
                  <span>Week (ISO week, Monday–Sunday in Asia/Dhaka)</span>
                  <input
                    name="period"
                    type="week"
                    className={field}
                    required
                    min={currentWeek}
                    max="2099-W52"
                    value={week}
                    onChange={(event) => setWeek(event.target.value)}
                  />
                </label>
              ) : (
                <div className="grid gap-1">
                  <span>Month</span>
                  <MonthYearPicker
                    name="period"
                    value={month}
                    onChange={setMonth}
                    label="Target month"
                    minPeriod={currentPeriod}
                    maxPeriod="2099-12"
                    triggerClassName="min-h-9 w-full justify-between px-2 text-sm"
                  />
                </div>
              )}
              <div className="grid gap-1">
                <span>Metric</span>
                <GlideSelect
                  options={[
                    { value: "COMPLETED_TASKS", label: "Completed tasks" },
                    { value: "ON_TIME_COMPLETION_RATE", label: "On-time completion (%)" },
                  ]}
                  value={metric}
                  onChange={(next) => setMetric(next as KpiMetric)}
                  ariaLabel="Metric"
                  variant="field"
                  size="auto"
                  className="w-full"
                  triggerClassName="min-h-9 w-full min-w-0 rounded-lg px-2 text-sm text-ink"
                />
              </div>
              <label className="grid gap-1">
                Target{metric === completionMetric ? "" : " (%)"}
                <input
                  key={metric}
                  name="target"
                  type="number"
                  className={field}
                  required
                  min={metric === completionMetric ? 1 : 0.01}
                  max={metric === completionMetric ? 1000000 : 100}
                  step={metric === completionMetric ? 1 : 0.01}
                />
              </label>
              <p className="m-0 text-[11px] leading-snug text-ink-secondary">
                Periods run in the configured business timezone. Closed periods cannot be changed.
              </p>
            </>
          )}
          <button
            type="submit"
            className={performanceButton}
            disabled={isObjective && (taskIds.length === 0 || title.trim().length === 0)}
          >
            {pending
              ? "Saving…"
              : isEditing
                ? "Save Objective"
                : isObjective
                  ? "Create Objective"
                  : "Save Target"}
          </button>
        </fieldset>
        {error && (
          <p role="alert" className="text-critical">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}

export function OperationalKpiWorkspace({
  teamId,
  canConfigure,
  leaderboard,
}: {
  teamId: string;
  canConfigure: boolean;
  leaderboard: ReactNode;
}) {
  const [period, setPeriod] = useState("");
  const [revision, setRevision] = useState(0);
  const [dialog, setDialog] = useState<"objective" | "edit-objective" | "target">();
  const [editingObjectiveId, setEditingObjectiveId] = useState<string>();
  const [result, setResult] = useState<{ key: string; data: KpiWorkspace | null }>();
  const key = JSON.stringify([teamId, period, revision]);
  useEffect(() => {
    const controller = new AbortController();
    void kpiWorkspaceApi
      .get({ teamId: teamId || undefined, period: period || undefined }, controller.signal)
      .then(
        (data) => {
          if (!controller.signal.aborted) setResult({ key, data });
        },
        () => {
          if (!controller.signal.aborted) setResult({ key, data: null });
        },
      );
    return () => controller.abort();
  }, [key, teamId, period]);
  const response = result?.key === key ? result : undefined;
  const data = response?.data;
  const fallback = (message: string) => (
    <Notice>
      {!response ? (
        <p role="status">Loading KPI data…</p>
      ) : !data ? (
        <>
          <p role="alert">KPI data could not be loaded.</p>
          <button
            type="button"
            className={performanceButton}
            onClick={() => setRevision((value) => value + 1)}
          >
            Retry
          </button>
        </>
      ) : (
        message
      )}
    </Notice>
  );
  return (
    <>
      {/*
       * UI-KPI-F6: both workspace rows are direct flex children of the page column
       * (PerformanceOverview's `grow` root). `flex-1` at desktop container widths
       * makes them share the shell's surplus height equally; `min-height: auto`
       * (the flex default) keeps each row at its content height when the viewport
       * is too short, so the page scrolls instead of clipping. No wrapper and no
       * fixed height are involved.
       */}
      <div className="grid min-w-0 gap-2 @min-[68rem]:flex-1 @min-[68rem]:grid-cols-[minmax(0,1.06fr)_minmax(0,1.06fr)_minmax(0,1fr)]">
        <Panel
          title="Objective Progress"
          description="Completion of linked, non-cancelled tasks."
          action={
            canConfigure &&
            data && (
              <button type="button" className={panelAction} onClick={() => setDialog("objective")}>
                Create Objective
              </button>
            )
          }
        >
          {data?.objectives.length ? (
            <ul className="divide-y divide-line-subtle border-y border-line-subtle">
              {data.objectives.map((objective) => (
                <li
                  key={objective.id}
                  className="grid min-w-0 grid-cols-[minmax(0,1fr)_minmax(3rem,0.7fr)_3.25rem] items-start gap-2 px-1 py-1.5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-start gap-x-2 gap-y-0.5">
                      <strong className="block min-w-0 text-xs font-semibold wrap-anywhere text-ink">
                        {objective.title}
                      </strong>
                      {canConfigure && (
                        <button
                          type="button"
                          className={panelAction + " min-h-5 px-1.5 text-[10px]"}
                          onClick={() => {
                            setEditingObjectiveId(objective.id);
                            setDialog("edit-objective");
                          }}
                        >
                          Edit
                        </button>
                      )}
                    </div>
                    {objective.description ? (
                      <p className="mt-0.5 mb-0 text-[11px] leading-snug text-pretty wrap-anywhere text-ink-secondary">
                        {objective.description}
                      </p>
                    ) : null}
                    <p className="mt-0.5 mb-0 text-[11px] text-pretty tabular-nums text-ink-secondary">
                      {objective.team?.name ?? "Organization"} · {objective.completed}/
                      {objective.eligible} completed
                    </p>
                    {objective.linkedTasks && objective.linkedTasks.length > 0 ? (
                      <p className="mt-0.5 mb-0 line-clamp-2 text-[10.5px] leading-snug text-pretty text-ink-muted">
                        Tasks:{" "}
                        {objective.linkedTasks
                          .map(
                            (task) => `${task.referenceCode} (${task.status.replaceAll("_", " ")})`,
                          )
                          .join(", ")}
                      </p>
                    ) : null}
                  </div>
                  <div className="pt-1">
                    {objective.progress !== null && <Bar value={objective.progress} />}
                  </div>
                  <span className="pt-0.5 text-end text-xs font-semibold tabular-nums text-ink">
                    {percent(objective.progress)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            fallback("No objectives configured in this scope.")
          )}
          {data?.objectivesTruncated && (
            <p className="text-xs text-ink-secondary">Showing the latest 100 objectives.</p>
          )}
        </Panel>
        <Panel
          title="Target vs Actual & Variance"
          description="Monthly targets compared with recorded task results."
          action={
            canConfigure &&
            data && (
              <button type="button" className={panelAction} onClick={() => setDialog("target")}>
                Set Target
              </button>
            )
          }
        >
          <div className="flex items-center gap-2 text-xs text-ink-secondary">
            <span>KPI month</span>
            <MonthYearPicker
              value={period || data?.period || ""}
              onChange={setPeriod}
              label="KPI month"
              minPeriod="2000-01"
              maxPeriod="2099-12"
            />
          </div>
          {data?.targets.length ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs tabular-nums text-ink [&_td]:px-1.5 [&_th]:px-1.5">
                <thead className="bg-subtle text-[11px] text-ink-secondary [&_th]:py-1 [&_th]:font-semibold">
                  <tr>
                    <th scope="col" className="text-start">
                      Metric
                    </th>
                    <th scope="col">Target</th>
                    <th scope="col">Actual</th>
                    <th scope="col">Variance</th>
                    <th scope="col">Attainment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-subtle">
                  {data.targets.map((target) => {
                    const isRate = target.metric !== completionMetric;
                    return (
                      <tr key={target.id} className="text-center">
                        <th scope="row" className="py-1 text-start leading-tight font-medium">
                          {names[target.metric]}
                          <span className="block text-[11px] leading-tight text-ink-secondary">
                            {target.team?.name ?? "Organization"}
                          </span>
                        </th>
                        <td>
                          {number(target.target)}
                          {isRate ? "%" : ""}
                        </td>
                        <td className="whitespace-nowrap">
                          {target.actual === null ? (
                            <span
                              title={unavailableReasonCopy(target.unavailableReason)}
                              className="inline-flex flex-col items-center leading-tight"
                            >
                              <span aria-hidden="true">—</span>
                              <span className="sr-only">
                                Unavailable: {unavailableReasonCopy(target.unavailableReason)}
                              </span>
                            </span>
                          ) : (
                            number(target.actual) + (isRate ? "%" : "")
                          )}
                        </td>
                        <td
                          className={
                            target.variance === null
                              ? "text-ink-muted"
                              : target.variance < 0
                                ? "whitespace-nowrap text-critical"
                                : "whitespace-nowrap text-positive"
                          }
                        >
                          {target.variance === null
                            ? "—"
                            : (target.variance > 0 ? "+" : "") +
                              number(target.variance) +
                              (isRate ? " pp" : "")}
                        </td>
                        <td
                          className={
                            target.met === null
                              ? "text-ink-muted"
                              : target.met
                                ? "font-semibold text-positive"
                                : "font-semibold text-critical"
                          }
                        >
                          {percent(target.attainment)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            fallback("No targets configured for this month and scope.")
          )}
          {data?.targets
            .filter((target) => target.actual === null)
            .map((target) => (
              <p
                key={`reason-${target.id}`}
                className="m-0 text-[10.5px] leading-snug text-pretty text-ink-secondary"
              >
                {names[target.metric]} unavailable:{" "}
                {unavailableReasonCopy(target.unavailableReason)}
              </p>
            ))}
        </Panel>
        {leaderboard}
      </div>
      <div className="grid min-w-0 gap-2 @min-[68rem]:flex-1 @min-[68rem]:grid-cols-[minmax(0,3fr)_minmax(0,5fr)]">
        <Panel
          title="Monthly Goal Attainment"
          description="Share of measurable targets met across six months."
        >
          {data?.monthly.length ? (
            <div className="flex min-w-0 flex-1 items-center rounded-lg border border-line-subtle bg-subtle px-2 pb-1.5">
              <div className="flex w-full min-w-0 items-end gap-2">
                <div
                  aria-hidden="true"
                  className="relative mb-[36px] hidden h-16 w-8 shrink-0 text-end text-[11px] tabular-nums text-ink-secondary sm:block"
                >
                  <span className="absolute end-0 top-0 -translate-y-1/2">100%</span>
                  <span className="absolute end-0 top-1/4 -translate-y-1/2">75%</span>
                  <span className="absolute end-0 top-1/2 -translate-y-1/2">50%</span>
                  <span className="absolute end-0 top-3/4 -translate-y-1/2">25%</span>
                  <span className="absolute end-0 top-full -translate-y-1/2">0%</span>
                </div>
                <ul className="grid min-w-0 flex-1 grid-cols-3 gap-x-1.5 gap-y-2 sm:grid-cols-6">
                  {data.monthly.map((month) => (
                    <li
                      key={month.period}
                      className="grid min-w-0 justify-items-center gap-0.5 text-center text-xs tabular-nums text-ink-secondary"
                    >
                      <strong className="text-xs leading-tight text-ink">
                        {percent(month.percent)}
                      </strong>
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 40 100"
                        preserveAspectRatio="none"
                        className="h-16 w-full border-b border-line"
                      >
                        {[0, 25, 50, 75].map((y) => (
                          <line
                            key={y}
                            x1="0"
                            x2="40"
                            y1={y}
                            y2={y}
                            vectorEffect="non-scaling-stroke"
                            className="stroke-line-subtle"
                          />
                        ))}
                        {month.percent !== null && (
                          <rect
                            width="40"
                            rx="2"
                            y={100 - month.percent}
                            height={month.percent}
                            className="fill-brand/80"
                          />
                        )}
                      </svg>
                      <time dateTime={month.period} className="text-ink">
                        {new Date(month.period + "-01T00:00:00Z").toLocaleString("en", {
                          month: "short",
                          timeZone: "UTC",
                        })}
                      </time>
                      <span className="text-[11px] leading-tight">
                        {month.configured === 0
                          ? "No targets"
                          : month.measurable === 0
                            ? "Not measurable"
                            : month.met + "/" + month.measurable + " met"}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            fallback("No attainment history available.")
          )}
        </Panel>
        <Panel
          title="Insights & Recommended Actions"
          description="Advisory observations based on the selected KPI month and scope."
          action={
            data?.recommendations.length ? (
              <span className="rounded-md border border-brand/25 bg-brand/10 px-2 py-1 text-[11px] font-semibold text-ink">
                {data.recommendations.length}{" "}
                {data.recommendations.length === 1 ? "Action" : "Actions"} Recommended
              </span>
            ) : undefined
          }
        >
          {data && (data.insights.length > 0 || data.recommendations.length > 0) ? (
            <div className="grid flex-1 gap-1.5 sm:grid-cols-2">
              {(
                [
                  ["Key Insights", data.insights],
                  ["Recommended actions", data.recommendations],
                ] as const
              ).map(([label, items]) => (
                <div
                  key={label}
                  className="overflow-hidden rounded-lg border border-line-subtle bg-elevated"
                >
                  <h3 className="border-b border-line-subtle bg-subtle px-2.5 py-1 text-sm leading-tight font-semibold text-balance text-ink">
                    {label}
                  </h3>
                  {items.length ? (
                    <ul className="divide-y divide-line-subtle px-2.5 text-xs text-ink-secondary">
                      {items.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2 py-1.5 leading-tight text-pretty"
                        >
                          <span aria-hidden="true" className="shrink-0 text-brand">
                            {label === "Key Insights" ? "•" : "→"}
                          </span>
                          {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="px-2.5 py-1.5 text-xs leading-tight text-pretty text-ink-secondary">
                      None for this month.
                    </p>
                  )}
                </div>
              ))}
            </div>
          ) : (
            fallback("Configure monthly targets to see evidence-based insights here.")
          )}
        </Panel>
      </div>
      {dialog && data && canConfigure && (
        <ConfigDialog
          kind={dialog}
          teamId={teamId || undefined}
          currentPeriod={data.currentPeriod}
          currentWeek={data.currentWeek ?? data.currentPeriod}
          period={data.period}
          objective={
            dialog === "edit-objective"
              ? data.objectives.find((objective) => objective.id === editingObjectiveId)
              : undefined
          }
          onClose={() => {
            setDialog(undefined);
            setEditingObjectiveId(undefined);
          }}
          onSaved={(month) => {
            setDialog(undefined);
            setEditingObjectiveId(undefined);
            if (month) setPeriod(month);
            setRevision((value) => value + 1);
          }}
        />
      )}
    </>
  );
}
