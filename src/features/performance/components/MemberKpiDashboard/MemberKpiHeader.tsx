"use client";

import {
  DASHBOARD_TREND_DAYS,
  type DashboardTrendDays,
} from "@/features/dashboard/types/dashboard.types";
import { MemberKpiGlyph } from "./member-kpi-glyphs";
import { memberKpiMuted } from "./member-kpi-surface";

const periodLabel = (days: DashboardTrendDays): string => `Last ${days} Days`;

export const MemberKpiHeader = ({
  days,
  onDaysChange,
  onExport,
  exporting,
  exportError,
}: {
  days: DashboardTrendDays;
  onDaysChange: (days: DashboardTrendDays) => void;
  onExport: () => void;
  exporting: boolean;
  exportError: boolean;
}) => (
  <header className="flex min-w-0 flex-col gap-3" data-kpi-header="">
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px] text-ink-muted">
      <span>KPIs</span>
      <span aria-hidden="true">›</span>
      <span aria-current="page" className="font-semibold text-ink-secondary">
        My KPI &amp; Performance
      </span>
    </nav>

    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
      <div className="flex min-w-0 items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 grid size-12 shrink-0 place-items-center rounded-[12px] border border-brand/30 bg-brand-soft text-brand dark:bg-linear-to-br dark:from-brand/30 dark:to-elevated"
        >
          <MemberKpiGlyph kind="chart" size={23} strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <h1 className="text-[1.75rem] leading-tight font-bold text-balance text-ink">
            My KPI &amp; Performance
          </h1>
          <p className="mt-0.5 text-[13px] text-pretty text-ink-secondary">
            Track your individual performance, targets and task outcomes.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <label className="relative inline-flex items-center">
          <span className="sr-only">Trend window</span>
          <MemberKpiGlyph
            kind="calendar"
            size={15}
            className="pointer-events-none absolute left-2.5 text-ink-secondary"
          />
          <select
            value={days}
            onChange={(event) => onDaysChange(Number(event.target.value) as DashboardTrendDays)}
            className="h-10 min-w-0 appearance-none rounded-[9px] border border-line bg-field pr-8 pl-8 text-[13px] font-semibold text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
            data-kpi-period=""
          >
            {DASHBOARD_TREND_DAYS.map((option) => (
              <option key={option} value={option}>
                {periodLabel(option)}
              </option>
            ))}
          </select>
          <MemberKpiGlyph
            kind="chevron-down"
            size={15}
            className="pointer-events-none absolute right-2.5 text-ink-secondary"
          />
        </label>

        <button
          type="button"
          onClick={onExport}
          disabled={exporting}
          title={`Export the completion trend for the selected window (${periodLabel(days)})`}
          className="inline-flex h-10 items-center gap-1.5 rounded-[9px] border border-brand/40 bg-brand-soft px-3 text-[13px] font-semibold text-brand transition-colors hover:bg-brand/15 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60"
          data-kpi-export=""
        >
          <MemberKpiGlyph kind="download" size={15} />
          {exporting ? "Exporting…" : "Export Report"}
        </button>
      </div>
    </div>

    {exportError && (
      <p role="alert" className={memberKpiMuted}>
        Could not export the completion trend. Try again.
      </p>
    )}
  </header>
);
