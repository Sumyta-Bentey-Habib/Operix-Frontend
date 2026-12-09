import type { ReactNode } from "react";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import type { ExecutiveTaskKpi, ExecutiveTaskKpiKey } from "./executive-task-kpis";

/**
 * One compact executive task-health card (UI-D05-VP5-A).
 *
 * This is the reference's primary KPI composition: a prominent circular icon well
 * on the left, the metric label above a large tabular value, both in one column to
 * the right of the icon, and nothing else. It is deliberately NOT the operational
 * card (`ModernKpiCard`): that card carries 2-4 supporting rows and is roughly
 * twice as tall. The two structures are kept apart so neither has to compromise
 * its layout for the other.
 *
 * Reference geometry (measured from `main_dashboard_page.png`): card 341x124, icon
 * well 52x56 inset ~25/18, label ~14px, value ~36px, ~16px label-to-value gap. This
 * card targets the same 120-150px band. It does not reserve a slot for the
 * reference's "+12% / vs last 7 days" block, because Operix has no previous-period
 * contract and inventing one would violate the KPI truthfulness rule (28.2b).
 *
 * The card is its own query container, so the value can step with the width the
 * card actually receives rather than with the viewport (the sidebar decides that
 * width). A genuine zero renders `0`; an unavailable metric renders the shared `—`
 * with a `title` and an `sr-only` explanation, never a fabricated zero.
 */
const ICONS: Record<ExecutiveTaskKpiKey, ReactNode> = {
  total: (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m12 3 9 5-9 5-9-5 9-5Z" />
      <path d="m3 12 9 5 9-5" />
      <path d="m3 16 9 5 9-5" />
    </svg>
  ),
  completed: (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </svg>
  ),
  inProgress: (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  ),
  overdue: (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10.3 4.3 2.6 17.7a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0Z" />
      <path d="M12 9v4" />
      <path d="M12 16.5h.01" />
    </svg>
  ),
};

const TrendArrow = ({ direction }: { direction: "up" | "down" | "flat" }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 12 12"
    width="12"
    height="12"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {direction === "up" ? (
      <path d="M6 10V2M2.5 5.5 6 2l3.5 3.5" />
    ) : direction === "down" ? (
      <path d="M6 2v8M2.5 6.5 6 10l3.5-3.5" />
    ) : (
      <path d="M2 6h8" />
    )}
  </svg>
);

export interface ExecutiveTaskKpiCardProps {
  kpi: ExecutiveTaskKpi;
  emphasis?: boolean;
}

/**
 * Period-over-period chip (UI-FIDELITY-P2-C).
 *
 * Rendered only when a comparison was returned. The direction colour follows the
 * metric, not the arrow: a rising overdue count is critical, a falling one is
 * positive, while total/completed/in-progress read the other way. When the
 * previous denominator is zero there is no honest percentage, so it shows `—`
 * and says "No prior baseline" instead of `0%`.
 */
const ExecutiveKpiDelta = ({ kpi }: { kpi: ExecutiveTaskKpi }) => {
  const comparison = kpi.comparison;
  if (!comparison) return null;

  const delta = comparison.deltaPercent;
  const hasDelta = comparison.baselineAvailable && delta !== null;
  const direction = !hasDelta ? "flat" : delta > 0 ? "up" : delta < 0 ? "down" : "flat";
  const goodWhenUp = kpi.key !== "overdue";
  const tone = !hasDelta
    ? "text-ink-muted"
    : delta === 0
      ? "text-ink-secondary"
      : delta > 0 === goodWhenUp
        ? "text-positive"
        : "text-critical";

  return (
    <div
      data-exec-kpi-delta=""
      data-exec-kpi-tone={tone}
      className="ml-auto hidden shrink-0 flex-col items-end gap-0.5 text-right @min-[190px]/exec:flex"
    >
      {hasDelta ? (
        <span className={`inline-flex items-center gap-1 text-sm font-bold tabular-nums ${tone}`}>
          <TrendArrow direction={direction} />
          {Math.abs(delta).toFixed(0)}%
        </span>
      ) : (
        <span
          data-exec-kpi-delta-absent=""
          className="text-sm font-bold text-ink-muted"
          title="No prior snapshot to compare against yet"
        >
          —
        </span>
      )}
      <span className="text-[10px] leading-none text-ink-muted">
        {comparison.baselineAvailable
          ? `vs last ${comparison.windowDays} days`
          : "No prior baseline"}
      </span>
      <span className="sr-only">
        {hasDelta
          ? `${delta > 0 ? "Up" : delta < 0 ? "Down" : "Unchanged"} ${Math.abs(delta).toFixed(0)} percent versus ${comparison.windowDays} days ago.`
          : `No baseline from ${comparison.windowDays} days ago is available for this metric.`}
      </span>
    </div>
  );
};

export const ExecutiveTaskKpiCard = ({ kpi, emphasis = false }: ExecutiveTaskKpiCardProps) => {
  const { unavailable } = kpi;
  return (
    <div
      data-exec-kpi-card={kpi.key}
      data-exec-kpi-emphasis={emphasis ? "true" : undefined}
      className={[
        "relative flex min-h-[103px] min-w-0 items-center gap-[23px] overflow-hidden rounded-[12px] border px-[19px] py-3",
        "bg-linear-to-br from-elevated to-subtle shadow-[var(--card-shadow)]",
        "transition-[border-color,box-shadow] duration-200 motion-reduce:transition-none",
        "hover:border-line-strong",
        // The card is its own query container so the value steps with the width
        // this card actually received, not with the window.
        "@container/exec",
        emphasis
          ? "border-brand from-brand-soft to-elevated dark:from-[#321719] dark:to-[#221114] dark:shadow-[inset_0_0_16px_#7a1c25,0_0_10px_rgba(232,50,62,0.18)]"
          : "border-line dark:border-[#39383b] dark:from-[#1b1b1d] dark:to-[#111113]",
      ].join(" ")}
    >
      {/* Top edge: brand red on the emphasised card, a fine neutral highlight on
          the rest. Decorative, so it stays out of the accessibility tree. */}
      <span
        aria-hidden="true"
        data-exec-kpi-edge=""
        className={[
          "pointer-events-none absolute inset-x-0 top-0 bg-linear-to-r",
          emphasis
            ? "h-px from-brand via-brand/45 to-transparent"
            : "h-px from-line-strong/40 via-line to-transparent",
        ].join(" ")}
      />

      {/* Circular icon well: the reference's ~56px disc, brand-tinted with a fine
          inset ring. Decorative - the label already names the metric. */}
      <span
        data-exec-kpi-plate=""
        aria-hidden="true"
        className={[
          "flex size-[66px] shrink-0 items-center justify-center rounded-full bg-brand-soft [&_svg]:size-10",
          "text-[var(--primary-emerald-dark)] dark:text-[#ff4d55]",
          // The emphasised card is itself red, so its disc sits one step brighter.
          emphasis ? "dark:bg-[#521a1f]" : "dark:bg-[#3c191b]",
        ].join(" ")}
      >
        {ICONS[kpi.key]}
      </span>

      <div className="flex min-w-0 flex-col">
        <span data-exec-kpi-title="" className="text-[0.9rem] leading-tight font-semibold text-ink">
          {kpi.title}
        </span>

        {unavailable ? (
          <strong
            data-exec-kpi-value=""
            className="mt-[7px] block text-[2rem] leading-[1.05] font-bold tracking-[-0.03em] break-words text-ink-secondary tabular-nums @min-[260px]/exec:text-[2.25rem]"
            title={DASHBOARD_STRINGS.unavailable.explanation}
          >
            <span aria-hidden="true">{kpi.value}</span>
            <span className="sr-only">{DASHBOARD_STRINGS.unavailable.explanation}</span>
          </strong>
        ) : (
          <strong
            data-exec-kpi-value=""
            className="mt-[7px] block text-[2rem] leading-[1.05] font-bold tracking-[-0.03em] break-words text-ink tabular-nums @min-[260px]/exec:text-[2.25rem]"
          >
            {kpi.value}
          </strong>
        )}

        {/* Scope qualifier for assistive tech: "Across the organization" / "your
            teams" / "your tasks". It keeps the four labels identical to the
            reference without letting a Member's card imply organization-wide
            access. Visually hidden so the card stays as compact as the design. */}
        <span className="sr-only">. {kpi.scopeNote}</span>
      </div>

      {kpi.comparison ? <ExecutiveKpiDelta kpi={kpi} /> : null}
    </div>
  );
};
