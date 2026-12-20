"use client";

import { OperixLoading } from "@/components/ui/OperixLoading";
import type { KpiWorkspace } from "@/features/performance/api/kpi-workspace.api";
import {
  KpiPanelShell,
  formatCount,
  formatPercent,
  memberKpiMuted,
  type KpiTone,
} from "../KpiShared";
import {
  buildMonthlyAttainment,
  buildTeamObjectiveRows,
  buildTeamTargetRows,
  formatPeriodLabel,
  summariseTargets,
} from "./team-kpi-metrics";

const chipToneClass: Record<KpiTone, string> = {
  positive: "border-positive/30 bg-positive/10 text-positive",
  critical: "border-critical/30 bg-critical/10 text-critical",
  caution: "border-caution/30 bg-caution/10 text-caution",
  brand: "border-brand/30 bg-brand/10 text-brand",
  "brand-soft": "border-line bg-field text-ink-secondary",
  neutral: "border-line bg-field text-ink-secondary",
};

const fillToneClass: Record<KpiTone, string> = {
  positive: "bg-positive",
  critical: "bg-critical",
  caution: "bg-caution",
  brand: "bg-brand",
  "brand-soft": "bg-brand/45",
  neutral: "bg-line-strong",
};

/**
 * Objectives and monthly targets, read from `/kpi/workspace?teamId=`.
 *
 * Read only: configuration stays on the management KPI workspace. Every figure
 * is the server's own target, actual, variance and attainment; nothing is
 * recomputed into a score, and an unconfigured or unmeasurable month prints an
 * absence marker instead of a zero.
 */
export const TeamObjectivesPanel = ({
  workspace,
  loading,
  error,
  onRetry,
}: {
  workspace: KpiWorkspace | null;
  loading: boolean;
  error: boolean;
  onRetry: () => void;
}) => {
  const targets = workspace ? buildTeamTargetRows(workspace.targets) : [];
  const objectives = workspace ? buildTeamObjectiveRows(workspace.objectives) : [];
  const monthly = workspace ? buildMonthlyAttainment(workspace.monthly) : [];
  const summary = summariseTargets(workspace);
  const nothingConfigured = Boolean(workspace) && targets.length === 0 && objectives.length === 0;

  return (
    <KpiPanelShell
      glyph="target"
      title="Objectives & Targets"
      note="Monthly targets and linked objectives for this Team."
      className="@min-[68rem]:max-h-[275px] @min-[68rem]:min-h-[275px] min-[1700px]:max-h-none! min-[1700px]:min-h-0!"
      action={
        workspace ? (
          <span className="shrink-0 rounded-full border border-line bg-field px-2 py-0.5 text-[10px] font-semibold text-ink-secondary">
            {formatPeriodLabel(workspace.period)}
          </span>
        ) : undefined
      }
    >
      {loading ? (
        <div className="flex flex-1 items-center justify-center py-6">
          <OperixLoading variant="inline" message="Loading targets…" />
        </div>
      ) : error || !workspace ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 py-6">
          <p className={`text-center ${memberKpiMuted}`}>Targets are unavailable right now.</p>
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex h-7 items-center rounded-full border border-line bg-field px-2.5 text-[11px] font-semibold text-ink hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
          >
            Retry
          </button>
        </div>
      ) : nothingConfigured ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-1 py-6 text-center">
          <p className="text-[12.5px] font-semibold text-ink">No targets or objectives yet</p>
          <p className={memberKpiMuted}>
            This Team has no configured monthly targets or linked objectives.
          </p>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col gap-2">
          <section aria-label="Monthly targets" className="min-w-0 shrink-0">
            <div className="flex items-baseline justify-between gap-2">
              <h3 className="text-[11px] font-bold tracking-wide text-ink-secondary uppercase">
                Targets
              </h3>
              {summary && (
                <span className="text-[10.5px] font-semibold tabular-nums text-ink-secondary">
                  {summary.met} of {summary.measurable} met
                  {summary.configured > summary.measurable
                    ? ` · ${summary.configured - summary.measurable} unmeasured`
                    : ""}
                </span>
              )}
            </div>
            {targets.length === 0 ? (
              <p className={`mt-1 ${memberKpiMuted}`}>No monthly targets configured.</p>
            ) : (
              <ul className="mt-1 space-y-1">
                {targets.map((target) => {
                  const tone: KpiTone = target.share === null ? "neutral" : target.tone;
                  return (
                    <li
                      key={target.id}
                      className="flex min-w-0 items-center gap-2"
                      data-team-target={target.id}
                    >
                      <span className="w-[124px] shrink-0 truncate text-[11px] font-semibold text-ink">
                        {target.label}
                      </span>
                      <div
                        className="hidden h-[6px] min-w-0 flex-1 overflow-hidden rounded-full bg-line @min-[52rem]:block"
                        {...(target.share === null
                          ? { "aria-hidden": true as const }
                          : {
                              role: "progressbar" as const,
                              "aria-label": `${target.label} attainment`,
                              "aria-valuemin": 0,
                              "aria-valuemax": 100,
                              "aria-valuenow": Math.round(target.share),
                              "aria-valuetext": target.attainment,
                            })}
                      >
                        <span
                          className={`block h-full rounded-full ${fillToneClass[tone]}`}
                          style={{ width: `${target.share ?? 0}%` }}
                        />
                      </div>
                      <span className="shrink-0 text-[10.5px] tabular-nums text-ink-secondary">
                        <span className="font-semibold text-ink">{target.actual}</span>
                        <span className="text-ink-muted"> / {target.target}</span>
                      </span>
                      <span
                        className={`inline-flex h-5 min-w-[42px] shrink-0 items-center justify-center rounded-full border px-1.5 text-[10px] font-semibold tabular-nums ${chipToneClass[tone]}`}
                        title={target.variance === "—" ? undefined : `${target.variance} variance`}
                      >
                        {target.attainment}
                      </span>
                      <span className="sr-only">{target.description}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {monthly.length > 0 && (
            <section aria-label="Monthly goal attainment" className="min-w-0 shrink-0">
              <h3 className="text-[11px] font-bold tracking-wide text-ink-secondary uppercase">
                Monthly attainment
              </h3>
              <ul className="mt-1 flex items-end gap-1.5">
                {monthly.map((month) => (
                  <li
                    key={month.period}
                    className="flex min-w-0 flex-1 flex-col items-center"
                    title={month.description}
                  >
                    <span
                      aria-hidden="true"
                      className="flex h-5 w-full items-end overflow-hidden rounded-t-[3px] bg-line"
                    >
                      <span
                        className={`block w-full rounded-t-[3px] ${
                          month.percent === null ? "bg-transparent" : "bg-brand/70"
                        }`}
                        style={{
                          height: `${Math.max(month.height, month.percent === null ? 0 : 5)}%`,
                        }}
                      />
                    </span>
                    <span className="mt-0.5 w-full truncate text-center text-[8.5px] tabular-nums text-ink-muted">
                      {month.label} {month.percent === null ? "—" : `${Math.round(month.percent)}%`}
                    </span>
                    <span className="sr-only">{month.description}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-label="Linked objectives" className="flex min-h-0 min-w-0 flex-1 flex-col">
            <h3 className="text-[11px] font-bold tracking-wide text-ink-secondary uppercase">
              Objectives
            </h3>
            {objectives.length === 0 ? (
              <p className={`mt-1 ${memberKpiMuted}`}>No objectives linked to this Team.</p>
            ) : (
              <ul className="relative mt-1 min-h-0 flex-1 space-y-1 overflow-y-auto pr-1">
                {objectives.map((objective) => (
                  <li
                    key={objective.id}
                    className="flex min-w-0 items-center gap-2"
                    data-team-objective={objective.id}
                  >
                    <span className="min-w-0 flex-1 truncate text-[11px] text-ink">
                      {objective.title}
                    </span>
                    <span className="shrink-0 text-[10px] tabular-nums text-ink-secondary">
                      {formatCount(objective.completed)}/{formatCount(objective.eligible)}
                    </span>
                    <span className="w-9 shrink-0 text-right text-[10px] font-semibold tabular-nums text-ink">
                      {formatPercent(objective.progress)}
                    </span>
                    <span className="sr-only">{objective.description}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </KpiPanelShell>
  );
};
