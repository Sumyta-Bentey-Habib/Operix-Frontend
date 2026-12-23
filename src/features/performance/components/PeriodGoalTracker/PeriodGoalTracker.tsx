"use client";

import { useState } from "react";
import { OperixLoading } from "@/components/ui/OperixLoading";
import type { KpiCadence, KpiMetric, KpiPeriodTarget } from "../../api/kpi-workspace.api";
import { useKpiPeriods } from "../../hooks/use-kpi-periods";
import { formatKpiPeriodLabel, shiftKpiPeriod } from "../../utils/kpi-period";
import { KpiPanelShell, formatPercent, memberKpiMuted } from "../KpiShared";

const METRIC_LABEL: Record<KpiMetric, string> = {
  COMPLETED_TASKS: "Completed Tasks",
  ON_TIME_COMPLETION_RATE: "On-Time Completion",
};

const isRate = (metric: KpiMetric) => metric === "ON_TIME_COMPLETION_RATE";

const formatMetric = (metric: KpiMetric, value: number): string => {
  const rounded = Number(value.toFixed(2));
  return isRate(metric)
    ? `${rounded.toLocaleString()}%`
    : `${rounded.toLocaleString()} ${rounded === 1 ? "Task" : "Tasks"}`;
};

const unavailableCopy = (reason: KpiPeriodTarget["unavailableReason"]): string => {
  if (reason === "FUTURE_PERIOD") return "Future period: no result is available yet.";
  if (reason === "NO_COMPLETED_WITH_DEADLINE") {
    return "No completed Tasks with recorded deadlines in this period.";
  }
  return "No measurable result for this period yet.";
};

/**
 * Weekly and monthly Team/organization goal tracker.
 *
 * The backend owns period windows in `Asia/Dhaka`, history and automatic
 * rollover; this surface only selects cadence/current-or-previous period and
 * renders the returned measurements. It is intentionally separate from the
 * overdue-risk bar on the Teams directory.
 */
export const PeriodGoalTracker = ({
  teamId,
  className = "",
}: {
  teamId?: string;
  className?: string;
}) => {
  const [cadence, setCadence] = useState<KpiCadence>("MONTHLY");
  const [offset, setOffset] = useState<0 | 1>(0);
  const [anchor, setAnchor] = useState<{
    cadence: KpiCadence;
    currentPeriod: string;
  } | null>(null);

  const requestPeriod =
    offset === 1 && anchor?.cadence === cadence
      ? shiftKpiPeriod(anchor.currentPeriod, cadence, -1)
      : undefined;
  const periods = useKpiPeriods(teamId, cadence, requestPeriod);
  const data = periods.data;
  const targets = Array.isArray(data?.targets) ? data.targets : [];
  const history = Array.isArray(data?.history) ? data.history : [];
  const insights = Array.isArray(data?.insights) ? data.insights : [];
  const activeCadence: KpiCadence = data?.cadence === "WEEKLY" ? "WEEKLY" : cadence;

  const periodLabel =
    activeCadence === "WEEKLY"
      ? offset === 0
        ? "This Week"
        : "Previous Week"
      : offset === 0
        ? "This Month"
        : "Previous Month";
  const selectedPeriod = data?.period ?? requestPeriod ?? "";
  const achievedCount = targets.filter((target) => target.goalAchieved).length;

  return (
    <KpiPanelShell
      glyph="target"
      title="Weekly & Monthly Goals"
      note="Business-timezone periods roll over automatically; historical results stay readable."
      className={`min-h-[240px] ${className}`}
      action={
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Goal period controls"
        >
          <div
            className="inline-flex overflow-hidden rounded-full border border-line bg-field"
            role="group"
            aria-label="Goal cadence"
          >
            {(["WEEKLY", "MONTHLY"] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={cadence === option}
                onClick={() => {
                  setCadence(option);
                  setOffset(0);
                  setAnchor(null);
                }}
                className={`min-h-7 px-2.5 text-[11px] font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand ${
                  cadence === option
                    ? "bg-brand text-ink-onbrand"
                    : "text-ink-secondary hover:bg-hover hover:text-ink"
                }`}
              >
                {option === "WEEKLY" ? "Weekly" : "Monthly"}
              </button>
            ))}
          </div>
          <div
            className="inline-flex overflow-hidden rounded-full border border-line bg-field"
            role="group"
            aria-label="Goal period"
          >
            {([0, 1] as const).map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={offset === value}
                disabled={value === 1 && !anchor && !(offset === 0 && data)}
                onClick={() => {
                  if (value === 1 && data) {
                    setAnchor({ cadence: data.cadence, currentPeriod: data.currentPeriod });
                  }
                  setOffset(value);
                }}
                className={`min-h-7 px-2.5 text-[11px] font-semibold focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:opacity-50 ${
                  offset === value
                    ? "bg-brand text-ink-onbrand"
                    : "text-ink-secondary hover:bg-hover hover:text-ink"
                }`}
              >
                {value === 0
                  ? cadence === "WEEKLY"
                    ? "This Week"
                    : "This Month"
                  : cadence === "WEEKLY"
                    ? "Previous Week"
                    : "Previous Month"}
              </button>
            ))}
          </div>
        </div>
      }
    >
      {periods.loading && !data ? (
        <div className="flex flex-1 items-center justify-center py-6">
          <OperixLoading variant="inline" message="Loading period goals." />
        </div>
      ) : periods.error && !data ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6">
          <p className={`text-center ${memberKpiMuted}`}>Period goals are unavailable right now.</p>
          <button
            type="button"
            onClick={() => void periods.refresh()}
            className="inline-flex h-7 items-center rounded-full border border-line bg-field px-2.5 text-[11px] font-semibold text-ink hover:bg-hover"
          >
            Retry
          </button>
        </div>
      ) : data ? (
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="m-0 text-[11px] font-semibold text-ink-secondary">
              {periodLabel}:{" "}
              <time dateTime={data.period} className="text-ink">
                {formatKpiPeriodLabel(data.period ?? "", activeCadence)}
              </time>{" "}
              <span className="font-normal text-ink-muted">({data.timezone ?? "Asia/Dhaka"})</span>
            </p>
            {achievedCount > 0 ? (
              <span
                data-goal-achieved=""
                className="rounded-full border border-positive/40 bg-positive/10 px-2 py-0.5 text-[10.5px] font-semibold text-positive"
              >
                Goal achieved — great work!
              </span>
            ) : null}
          </div>

          {targets.length === 0 ? (
            <p
              className={`m-0 rounded-lg border border-line-subtle bg-subtle px-3 py-3 text-[12px] ${memberKpiMuted}`}
            >
              No {activeCadence === "WEEKLY" ? "weekly" : "monthly"} targets configured for this
              period and scope. Completed Task counts remain available in the reports above.
            </p>
          ) : (
            <ul className="m-0 grid list-none gap-1.5 p-0">
              {targets.map((target) => {
                const metric =
                  target.metric === "ON_TIME_COMPLETION_RATE" || target.metric === "COMPLETED_TASKS"
                    ? target.metric
                    : "COMPLETED_TASKS";
                const targetValue =
                  typeof target.target === "number" && Number.isFinite(target.target)
                    ? target.target
                    : 0;
                const actualValue =
                  typeof target.actual === "number" && Number.isFinite(target.actual)
                    ? target.actual
                    : null;
                const attainmentValue =
                  typeof target.attainment === "number" && Number.isFinite(target.attainment)
                    ? target.attainment
                    : null;
                const goalAchieved = target.goalAchieved === true;
                const share =
                  attainmentValue === null ? null : Math.max(0, Math.min(100, attainmentValue));
                const tone = goalAchieved
                  ? "positive"
                  : target.met === false
                    ? "critical"
                    : "neutral";
                return (
                  <li
                    key={target.id}
                    data-period-target={target.id}
                    data-goal-achieved={goalAchieved ? "true" : "false"}
                    className="rounded-lg border border-line-subtle bg-subtle px-2.5 py-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                      <span className="text-[11.5px] font-semibold text-ink">
                        {METRIC_LABEL[metric]}
                        {target.team ? ` · ${target.team.name}` : " · Organization"}
                      </span>
                      <span
                        className={`rounded-full border px-1.5 py-px text-[10px] font-semibold ${
                          tone === "positive"
                            ? "border-positive/35 bg-positive/10 text-positive"
                            : tone === "critical"
                              ? "border-critical/35 bg-critical/10 text-critical"
                              : "border-line bg-field text-ink-secondary"
                        }`}
                      >
                        {goalAchieved
                          ? "Goal achieved"
                          : target.met === false
                            ? "Below target"
                            : "Awaiting data"}
                      </span>
                    </div>
                    <div className="mt-1 flex min-w-0 items-center gap-2">
                      <div
                        className="h-[6px] min-w-0 flex-1 overflow-hidden rounded-full bg-line"
                        {...(share === null
                          ? { "aria-hidden": true as const }
                          : {
                              role: "progressbar" as const,
                              "aria-label": `${METRIC_LABEL[metric]} attainment`,
                              "aria-valuemin": 0,
                              "aria-valuemax": 100,
                              "aria-valuenow": Math.round(share),
                              "aria-valuetext": formatPercent(attainmentValue),
                            })}
                      >
                        <span
                          className={`block h-full rounded-full ${
                            tone === "positive"
                              ? "bg-positive"
                              : tone === "critical"
                                ? "bg-critical"
                                : "bg-brand"
                          }`}
                          style={{ width: `${share ?? 0}%` }}
                        />
                      </div>
                      <span className="shrink-0 text-[10.5px] tabular-nums text-ink-secondary">
                        <span className="font-semibold text-ink">
                          {actualValue === null ? "—" : formatMetric(metric, actualValue)}
                        </span>{" "}
                        / {formatMetric(metric, targetValue)}
                      </span>
                      <span className="w-12 shrink-0 text-right text-[10.5px] font-semibold tabular-nums text-ink">
                        {formatPercent(attainmentValue)}
                      </span>
                    </div>
                    <p className="mt-0.5 mb-0 text-[10.5px] leading-snug text-ink-secondary">
                      {actualValue === null
                        ? unavailableCopy(target.unavailableReason)
                        : typeof target.remaining === "number" && target.remaining > 0
                          ? `${formatMetric(metric, target.remaining)} remaining to reach the configured target.`
                          : "Target met; completions continue to be counted for this period."}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}

          {history.length > 0 ? (
            <section aria-label="Period goal history" className="min-w-0">
              <h3 className="m-0 text-[11px] font-bold tracking-wide text-ink-secondary uppercase">
                Last 6 {activeCadence === "WEEKLY" ? "weeks" : "months"}
              </h3>
              <ul className="m-0 mt-1 grid list-none grid-cols-3 gap-1.5 p-0 @min-[40rem]:grid-cols-6">
                {history.map((row) => (
                  <li
                    key={row.period}
                    title={`${formatKpiPeriodLabel(row.period, activeCadence)}: ${row.met} of ${row.measurable} measurable targets met`}
                    className={`rounded-md border px-1.5 py-1 text-center ${
                      row.period === data.period
                        ? "border-brand/45 bg-brand/10"
                        : "border-line-subtle bg-elevated"
                    }`}
                  >
                    <span className="block truncate text-[9.5px] text-ink-secondary">
                      {activeCadence === "WEEKLY"
                        ? row.period.split("-W")[1]
                          ? `W${row.period.split("-W")[1]}`
                          : row.period
                        : formatKpiPeriodLabel(row.period, activeCadence).split(" ")[0]}
                    </span>
                    <strong className="block text-[11px] tabular-nums text-ink">
                      {row.percent === null ? "—" : `${Math.round(row.percent)}%`}
                    </strong>
                    <span className="block text-[9px] text-ink-muted">
                      {row.configured === 0 ? "No target" : `${row.met}/${row.measurable} met`}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {insights.length > 0 ? (
            <p className="m-0 text-[10.5px] leading-snug text-pretty text-ink-secondary">
              {insights.join(" ")}
            </p>
          ) : null}
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center py-6">
          <p className={memberKpiMuted}>
            {selectedPeriod
              ? `No goal data available for ${formatKpiPeriodLabel(selectedPeriod, cadence)}.`
              : "No goal data available."}
          </p>
        </div>
      )}
    </KpiPanelShell>
  );
};
