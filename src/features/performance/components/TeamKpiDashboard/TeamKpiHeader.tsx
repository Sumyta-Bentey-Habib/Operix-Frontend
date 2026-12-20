"use client";

import Link from "next/link";
import { KpiGlyph, memberKpiMuted } from "../KpiShared";

/**
 * Team KPI header (UI-KPI-T1).
 *
 * The window control lives on the trend panel because that is the only series a
 * window changes here; targets are monthly and scoped by the KPI workspace.
 */
export const TeamKpiHeader = ({
  teamId,
  teamName,
  onExport,
  exporting,
  exportError,
}: {
  teamId: string;
  teamName: string | null;
  onExport: () => void;
  exporting: boolean;
  exportError: boolean;
}) => (
  <header className="flex min-w-0 flex-col gap-3" data-kpi-header="">
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[11px] text-ink-muted">
      <Link href="/kpi" className="font-medium hover:text-ink">
        KPIs
      </Link>
      <span aria-hidden="true">›</span>
      <span aria-current="page" className="font-semibold text-ink-secondary">
        {teamName ? `${teamName} KPI & Performance` : "Team KPI & Performance"}
      </span>
    </nav>

    <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
      <div className="flex min-w-0 items-start gap-3">
        <span
          aria-hidden="true"
          className="mt-0.5 grid size-12 shrink-0 place-items-center rounded-[12px] border border-brand/30 bg-brand-soft text-brand dark:bg-linear-to-br dark:from-brand/30 dark:to-elevated"
        >
          <KpiGlyph kind="chart" size={23} strokeWidth={2} />
        </span>
        <div className="min-w-0">
          <h1 className="text-[1.75rem] leading-tight font-bold text-balance text-ink">
            Team KPI &amp; Performance
          </h1>
          <p className="mt-0.5 text-[13px] text-pretty text-ink-secondary">
            {teamName
              ? `Team-wide outcomes, monthly targets and member contribution for ${teamName}.`
              : "Team-wide outcomes, monthly targets and member contribution."}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={`/teams/${teamId}`}
          className="inline-flex h-10 items-center gap-1.5 rounded-[9px] border border-line bg-field px-3 text-[13px] font-semibold text-ink transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
          data-team-open=""
        >
          <KpiGlyph kind="people" size={15} />
          Open Team
        </Link>

        <button
          type="button"
          onClick={onExport}
          disabled={exporting}
          title="Export this Team's performance workbook"
          className="inline-flex h-10 items-center gap-1.5 rounded-[9px] border border-brand/40 bg-brand-soft px-3 text-[13px] font-semibold text-brand transition-colors hover:bg-brand/15 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60"
          data-team-export=""
        >
          <KpiGlyph kind="download" size={15} />
          {exporting ? "Exporting…" : "Export Report"}
        </button>
      </div>
    </div>

    {exportError && (
      <p role="alert" className={memberKpiMuted}>
        Could not export this Team&apos;s performance. Try again.
      </p>
    )}
  </header>
);
