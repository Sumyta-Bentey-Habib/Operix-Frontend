import { useEffect, useState, type ReactNode } from "react";
import { Modal } from "@/components/ui/Modal/Modal";
import { taskApi } from "@/features/tasks/api/task.api";
import type { Task } from "@/features/tasks/types/task.types";
import type { PaginatedResponse } from "@/types/pagination";
import { kpiWorkspaceApi, type KpiMetric, type KpiWorkspace } from "../../api/kpi-workspace.api";
import { performanceButton } from "./PerformanceAnalytics";
import { performancePanel } from "./performance-surface";

const field =
  "min-h-9 min-w-0 rounded-lg border border-line bg-field px-2 text-sm text-ink focus-visible:outline-2 focus-visible:outline-brand";

const completionMetric: KpiMetric = "COMPLETED_TASKS";
const names: Record<KpiMetric, string> = {
  COMPLETED_TASKS: "Completed tasks",
  ON_TIME_COMPLETION_RATE: "On-time completion",
};

const number = (value: number) => value.toLocaleString(undefined, { maximumFractionDigits: 2 });
const percent = (value: number | null) => (value === null ? "—" : number(value) + "%");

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
    <section aria-label={title} className={performancePanel + " flex min-h-48 flex-col gap-3 p-3"}>
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base leading-tight font-semibold text-balance text-ink">{title}</h2>
          <p className="mt-0.5 text-xs text-pretty text-ink-secondary">{description}</p>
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
}: {
  teamId?: string;
  selected: string[];
  setSelected: (ids: string[]) => void;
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
  period,
  onClose,
  onSaved,
}: {
  kind: "objective" | "target";
  teamId?: string;
  currentPeriod: string;
  period: string;
  onClose: () => void;
  onSaved: (period?: string) => void;
}) {
  const [taskIds, setTaskIds] = useState<string[]>([]);
  const [metric, setMetric] = useState<KpiMetric>(completionMetric);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();
  const isObjective = kind === "objective";
  return (
    <Modal
      open
      title={isObjective ? "Create Objective" : "Set Monthly Target"}
      description={
        isObjective
          ? "Link tasks to measure objective progress."
          : "Saving replaces the target for this metric, scope, and month."
      }
      onClose={() => {
        if (!pending) onClose();
      }}
    >
      <form
        className="grid gap-3 text-sm text-ink"
        onSubmit={(event) => {
          event.preventDefault();
          const data = new FormData(event.currentTarget);
          const month = String(data.get("period") ?? "");
          setPending(true);
          setError(undefined);
          const save = isObjective
            ? kpiWorkspaceApi.createObjective({
                teamId,
                title: String(data.get("title") ?? "").trim(),
                taskIds,
              })
            : kpiWorkspaceApi.saveTarget({
                teamId,
                period: month,
                metric,
                target: Number(data.get("target")),
              });
          void save.then(
            () => onSaved(isObjective ? undefined : month),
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
                Objective title <input name="title" className={field} required maxLength={120} />
              </label>
              <TaskPicker teamId={teamId} selected={taskIds} setSelected={setTaskIds} />
            </>
          ) : (
            <>
              <label className="grid gap-1">
                Month{" "}
                <input
                  name="period"
                  type="month"
                  required
                  className={field}
                  min={currentPeriod}
                  max="2099-12"
                  defaultValue={period < currentPeriod ? currentPeriod : period}
                />
              </label>
              <label className="grid gap-1">
                Metric
                <select
                  className={field}
                  value={metric}
                  onChange={(event) => setMetric(event.target.value as KpiMetric)}
                >
                  <option value="COMPLETED_TASKS">Completed tasks</option>
                  <option value="ON_TIME_COMPLETION_RATE">On-time completion (%)</option>
                </select>
              </label>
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
            </>
          )}
          <button
            type="submit"
            className={performanceButton}
            disabled={isObjective && !taskIds.length}
          >
            {pending ? "Saving…" : isObjective ? "Create Objective" : "Save Target"}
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
  const [dialog, setDialog] = useState<"objective" | "target">();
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
      <div className="grid min-w-0 gap-3 @min-[68rem]:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,1fr)]">
        <Panel
          title="Objective Progress"
          description="Completion of linked, non-cancelled tasks."
          action={
            canConfigure &&
            data && (
              <button
                type="button"
                className={performanceButton}
                onClick={() => setDialog("objective")}
              >
                Create Objective
              </button>
            )
          }
        >
          {data?.objectives.length ? (
            <ul className="space-y-2">
              {data.objectives.map((objective) => (
                <li
                  key={objective.id}
                  className="grid gap-1 rounded-lg border border-line-subtle bg-subtle p-2.5"
                >
                  <div className="flex min-w-0 justify-between gap-2 text-sm text-ink">
                    <strong className="wrap-anywhere">{objective.title}</strong>
                    <span className="shrink-0 tabular-nums">{percent(objective.progress)}</span>
                  </div>
                  {objective.progress !== null && <Bar value={objective.progress} />}
                  <p className="text-xs text-pretty text-ink-secondary">
                    {objective.team?.name ?? "Organization"} · {objective.completed}/
                    {objective.eligible} completed
                  </p>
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
              <button
                type="button"
                className={performanceButton}
                onClick={() => setDialog("target")}
              >
                Set Target
              </button>
            )
          }
        >
          <label className="flex items-center gap-2 text-xs text-ink-secondary">
            KPI month
            <input
              type="month"
              className={field}
              min="2000-01"
              max="2099-12"
              value={period || data?.period || ""}
              onChange={(event) => {
                const next = event.target.value;
                if (!next || /^20\d{2}-(0[1-9]|1[0-2])$/.test(next)) setPeriod(next);
              }}
            />
          </label>
          {data?.targets.length ? (
            <div className="overflow-x-auto">
              <table className="w-full text-sm tabular-nums text-ink [&_td]:px-1 [&_th]:px-1">
                <thead className="text-xs text-ink-secondary">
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
                        <th scope="row" className="py-2 text-start font-medium">
                          {names[target.metric]}
                          <span className="block text-xs text-ink-secondary">
                            {target.team?.name ?? "Organization"}
                          </span>
                        </th>
                        <td>
                          {number(target.target)}
                          {isRate ? "%" : ""}
                        </td>
                        <td>
                          {target.actual === null
                            ? "—"
                            : number(target.actual) + (isRate ? "%" : "")}
                        </td>
                        <td>
                          {target.variance === null
                            ? "—"
                            : (target.variance > 0 ? "+" : "") +
                              number(target.variance) +
                              (isRate ? " pp" : "")}
                        </td>
                        <td>{percent(target.attainment)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            fallback("No targets configured for this month and scope.")
          )}
        </Panel>
        {leaderboard}
      </div>
      <div className="grid min-w-0 gap-3 @min-[68rem]:grid-cols-[minmax(0,3fr)_minmax(0,5fr)]">
        <Panel
          title="Monthly Goal Attainment"
          description="Share of measurable targets met across six months."
        >
          {data?.monthly.length ? (
            <ul className="grid grid-cols-3 gap-2 rounded-lg border border-line-subtle bg-subtle p-2 sm:grid-cols-6">
              {data.monthly.map((month) => (
                <li
                  key={month.period}
                  className="grid min-w-0 justify-items-center gap-1 text-center text-xs tabular-nums text-ink-secondary"
                >
                  <span>{month.period}</span>
                  <strong className="text-base text-ink">{percent(month.percent)}</strong>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 40 100"
                    preserveAspectRatio="none"
                    className="h-24 w-full max-w-14 border-b border-line"
                  >
                    {month.percent !== null && (
                      <rect
                        width="40"
                        y={100 - month.percent}
                        height={month.percent}
                        className="fill-brand/80"
                      />
                    )}
                  </svg>
                  <span>
                    {month.configured === 0
                      ? "No targets"
                      : month.measurable === 0
                        ? "Not measurable"
                        : month.met + "/" + month.measurable + " met"}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            fallback("No attainment history available.")
          )}
        </Panel>
        <Panel
          title="Insights & Recommended Actions"
          description="Advisory observations based on the selected KPI month and scope."
        >
          {data && (data.insights.length > 0 || data.recommendations.length > 0) ? (
            <div className="grid gap-2 sm:grid-cols-2">
              {(
                [
                  ["Insights", data.insights],
                  ["Recommended actions", data.recommendations],
                ] as const
              ).map(([label, items]) => (
                <div key={label} className="rounded-lg border border-line-subtle bg-subtle p-2.5">
                  <h3 className="text-sm font-semibold text-balance text-ink">{label}</h3>
                  {items.length ? (
                    <ul className="list-disc space-y-1 ps-4 text-sm text-ink-secondary">
                      {items.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-pretty text-ink-secondary">None for this month.</p>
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
          period={data.period}
          onClose={() => setDialog(undefined)}
          onSaved={(month) => {
            setDialog(undefined);
            if (month) setPeriod(month);
            setRevision((value) => value + 1);
          }}
        />
      )}
    </>
  );
}
