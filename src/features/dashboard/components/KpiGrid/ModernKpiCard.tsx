import type { ModernKpiBadgeType, ModernKpiCardProps } from "./KpiGrid.types";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { isDashboardUnavailable } from "../../utils/dashboard-format";
import { ModernKpiMetricRow } from "./ModernKpiMetricRow";

const ActiveTasksCardIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <rect x="3" y="4" width="18" height="16" rx="2" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const QualityCardIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

const PerformanceCardIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
  </svg>
);

const AlertsCardIcon = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
    <path d="M13.73 21a2 2 0 0 1-3.46 0" />
  </svg>
);

const getCardIcon = (badgeType?: string, title?: string) => {
  const lowerTitle = title?.toLowerCase() ?? "";
  if (badgeType === "blue" || lowerTitle.includes("active")) return <ActiveTasksCardIcon />;
  if (badgeType === "amber" || lowerTitle.includes("quality")) return <QualityCardIcon />;
  if (badgeType === "emerald" || lowerTitle.includes("performance")) return <PerformanceCardIcon />;
  if (badgeType === "purple" || lowerTitle.includes("alert")) return <AlertsCardIcon />;
  return <ActiveTasksCardIcon />;
};

/**
 * Category tints (UI-D05-C2).
 *
 * These are the same rgba values the retired `KpiGrid.module.css` rules used, so
 * the four card categories keep their identity. They are written out statically
 * (never composed at runtime) because Tailwind scans source text to emit the
 * utilities.
 */
const CARD_ACCENT: Record<ModernKpiBadgeType, string> = {
  blue: "from-[#3b82f6]",
  amber: "from-[#f59e0b]",
  emerald: "from-[#10b981]",
  purple: "from-[#a855f7]",
};

const ICON_TINT: Record<ModernKpiBadgeType, string> = {
  blue: "bg-[rgba(59,130,246,0.12)]",
  amber: "bg-[rgba(245,158,11,0.12)]",
  emerald: "bg-[rgba(16,185,129,0.12)]",
  purple: "bg-[rgba(168,85,247,0.12)]",
};

const BADGE_TINT: Record<ModernKpiBadgeType, string> = {
  blue: "border-[rgba(59,130,246,0.25)] bg-[rgba(59,130,246,0.14)]",
  amber: "border-[rgba(245,158,11,0.25)] bg-[rgba(245,158,11,0.14)]",
  emerald: "border-[rgba(16,185,129,0.25)] bg-[rgba(16,185,129,0.14)]",
  purple: "border-[rgba(168,85,247,0.25)] bg-[rgba(168,85,247,0.14)]",
};

/**
 * Compact KPI card (UI-D05-C2).
 *
 * Styling moved from `KpiGrid.module.css` to Tailwind CSS v4 utilities, per the
 * permanent styling rule in `contexts/ui-rules.md` section 31. The component API,
 * the truthfulness contract and the rendered data are unchanged: the badge and
 * the headline still come straight from the role dashboard's card array, and an
 * unavailable value still carries both a `title` and an `sr-only` explanation.
 *
 * The supporting list is now rendered only when the card actually has metrics.
 * The MEMBER "Unread Alerts" card has none, and the old markup still emitted the
 * list container, which drew a divider above nothing.
 */
export const ModernKpiCard = ({ card }: ModernKpiCardProps) => {
  const badgeType = card.badgeType ?? "emerald";
  const badgeUnavailable = isDashboardUnavailable(card.badge);
  /*
   * UI-D04-B1: a nullable rate (e.g. completionRate) can make the card's primary
   * value unavailable. It gets the same accessible treatment as a metric row so
   * the `—` is never an unexplained glyph.
   */
  const valueUnavailable = isDashboardUnavailable(card.value);
  const hasMetrics = card.metrics.length > 0;

  return (
    <article
      data-kpi-card=""
      className="relative flex min-w-0 flex-col overflow-hidden rounded-[20px] border border-line bg-linear-to-br from-elevated to-subtle px-4 py-3.5 shadow-[var(--card-shadow)] transition-[border-color] duration-200 hover:border-line-strong motion-reduce:transition-none max-[768px]:rounded-2xl"
    >
      {/* Category accent: the same 2px gradient line the module drew, kept as an
          element so no pseudo-element content hacks are needed. */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-linear-to-r to-transparent ${CARD_ACCENT[badgeType]}`}
      />

      {/* Two lines are reserved so a wrapped title cannot push this card's
          headline off the row's shared baseline (the D04-A alignment rule). */}
      <div className="flex min-h-[2.1rem] items-start justify-between gap-2.5">
        <div className="flex min-w-0 items-start gap-2.5">
          <span
            className={`flex size-8 shrink-0 items-center justify-center rounded-[9px] text-ink-secondary ${ICON_TINT[badgeType]}`}
            aria-hidden="true"
          >
            {getCardIcon(card.badgeType, card.title)}
          </span>
          <span
            data-kpi-title=""
            className="min-w-0 text-[0.84rem] leading-[1.25] font-extrabold tracking-[-0.01em] text-ink"
          >
            {card.title}
          </span>
        </div>
        {card.badge ? (
          <span
            data-kpi-badge=""
            className={`inline-flex shrink-0 items-center rounded-lg border px-2 py-[3px] text-[0.66rem] leading-[1.5] font-bold tracking-[0.02em] whitespace-nowrap text-ink-secondary ${BADGE_TINT[badgeType]}`}
            title={badgeUnavailable ? DASHBOARD_STRINGS.unavailable.explanation : undefined}
          >
            {card.badge}
            {badgeUnavailable ? (
              <span className="sr-only">. {DASHBOARD_STRINGS.unavailable.explanation}</span>
            ) : null}
          </span>
        ) : null}
      </div>

      <div className="mt-2">
        {valueUnavailable ? (
          <strong
            data-kpi-value=""
            className="block text-[1.7rem] leading-[1.1] font-extrabold tracking-[-0.03em] break-words text-ink-secondary tabular-nums"
            title={DASHBOARD_STRINGS.unavailable.explanation}
          >
            <span aria-hidden="true">{DASHBOARD_STRINGS.unavailable.value}</span>
            <span className="sr-only">{DASHBOARD_STRINGS.unavailable.explanation}</span>
          </strong>
        ) : (
          <strong
            data-kpi-value=""
            className="block text-[1.7rem] leading-[1.1] font-extrabold tracking-[-0.03em] break-words text-ink tabular-nums"
          >
            {card.value}
          </strong>
        )}
      </div>

      {hasMetrics ? (
        <ul
          role="list"
          data-kpi-metrics=""
          className="mt-2.5 flex list-none flex-col gap-0.5 border-t border-line pt-2"
        >
          {card.metrics.map((metric) => (
            <ModernKpiMetricRow key={metric.label} metric={metric} />
          ))}
        </ul>
      ) : null}
    </article>
  );
};
