"use client";

import Link from "next/link";
import { OperixLoading } from "@/components/ui/OperixLoading";
import type { KpiOverviewRow, MemberKpiTone } from "./member-kpi-metrics";
import { MemberKpiGlyph } from "./member-kpi-glyphs";
import { MemberKpiPanelShell } from "./MemberKpiPanelShell";
import { memberKpiMuted, memberKpiRowWell } from "./member-kpi-surface";

const chipToneClass: Record<MemberKpiTone, string> = {
  positive: "border-positive/30 bg-positive/10 text-positive",
  critical: "border-critical/30 bg-critical/10 text-critical",
  caution: "border-caution/30 bg-caution/10 text-caution",
  brand: "border-brand/30 bg-brand/10 text-brand",
  "brand-soft": "border-line bg-field text-ink-secondary",
  neutral: "border-line bg-field text-ink-secondary",
};

const fillToneClass: Record<MemberKpiTone, string> = {
  positive: "bg-positive",
  critical: "bg-critical",
  caution: "bg-caution",
  brand: "bg-brand",
  "brand-soft": "bg-brand/45",
  neutral: "bg-line-strong",
};

const MetricRow = ({ row }: { row: KpiOverviewRow }) => {
  // A metric with no denominator has no value to colour, so its chip and bar
  // fall back to the neutral surface instead of carrying a green/red state.
  const tone: MemberKpiTone = row.share === null ? "neutral" : row.tone;

  return (
    <li
      className="flex min-w-0 items-center gap-2.5 py-2 @min-[34rem]:gap-3"
      data-kpi-metric={row.key}
    >
      <span aria-hidden="true" className={memberKpiRowWell}>
        <MemberKpiGlyph kind={row.glyph} size={16} />
      </span>
      <div className="min-w-0 flex-1 @min-[34rem]:w-[42%] @min-[34rem]:flex-none">
        <p className="truncate text-[12.5px] leading-tight font-bold text-ink">{row.label}</p>
        <p className="mt-0.5 truncate text-[10.5px] leading-tight text-ink-secondary">
          {row.detail}
        </p>
      </div>
      <div
        className="hidden h-[7px] min-w-0 flex-1 overflow-hidden rounded-full bg-line @min-[34rem]:block"
        {...(row.share === null
          ? { "aria-hidden": true as const }
          : {
              role: "progressbar" as const,
              "aria-label": row.label,
              "aria-valuemin": 0,
              "aria-valuemax": 100,
              "aria-valuenow": Math.round(row.share),
              "aria-valuetext": `${Math.round(row.share)} percent`,
            })}
      >
        <span
          className={`block h-full rounded-full ${fillToneClass[tone]}`}
          style={{ width: `${row.share ?? 0}%` }}
        />
      </div>
      <span
        className={`inline-flex h-6 min-w-[46px] shrink-0 items-center justify-center rounded-full border px-2 text-[11px] font-semibold tabular-nums ${chipToneClass[tone]}`}
      >
        {row.chip}
      </span>
      <span className="sr-only">{row.description}</span>
    </li>
  );
};

export const KpiOverviewPanel = ({
  rows,
  loading,
  error,
  onRetry,
  title = "KPI Overview",
  note = "Your key performance indicators at a glance.",
}: {
  rows: KpiOverviewRow[];
  loading: boolean;
  error: boolean;
  onRetry: () => void;
  /** Scope-neutral copy override (UI-KPI-T1 reuses this panel for a Team). */
  title?: string;
  note?: string;
}) => (
  <MemberKpiPanelShell
    glyph="chart"
    title={title}
    note={note}
    action={
      <Link
        href="/tasks"
        className="inline-flex h-7 shrink-0 items-center gap-1 rounded-full border border-line bg-field px-2.5 text-[11px] font-semibold text-ink transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
      >
        View tasks
        <MemberKpiGlyph kind="arrow-right" size={13} />
      </Link>
    }
    className="@min-[62rem]:min-h-[312px]"
  >
    {loading ? (
      <div className="flex flex-1 items-center justify-center py-6">
        <OperixLoading variant="inline" message="Loading indicators…" />
      </div>
    ) : error ? (
      <div className="flex flex-1 flex-col items-start justify-center gap-2 py-6">
        <p className={memberKpiMuted}>Indicators are unavailable right now.</p>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex h-7 items-center rounded-full border border-line bg-field px-2.5 text-[11px] font-semibold text-ink hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
        >
          Retry
        </button>
      </div>
    ) : (
      <ul className="flex flex-1 flex-col justify-center divide-y divide-line-subtle">
        {rows.map((row) => (
          <MetricRow key={row.key} row={row} />
        ))}
      </ul>
    )}
  </MemberKpiPanelShell>
);
