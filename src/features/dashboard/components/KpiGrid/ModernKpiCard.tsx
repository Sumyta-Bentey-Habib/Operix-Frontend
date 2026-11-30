import type { ModernKpiBadgeType, ModernKpiCardProps } from "./KpiGrid.types";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { isDashboardUnavailable } from "../../utils/dashboard-format";
import { ModernKpiMetricRow } from "./ModernKpiMetricRow";

const ActiveTasksCardIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.1"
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
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.1"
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
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.1"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
  </svg>
);

const AlertsCardIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.1"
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
 * Badge category tints (UI-D05-C2, kept in B4).
 *
 * These chips carry text the role dashboards author ("Pending: 6", "2 Teams",
 * "Quality"), so their colour is identity, not decoration: B4 deliberately leaves
 * them alone rather than repainting every state red. The premium treatment is
 * carried by the surface, the icon bed, the value and the top edge instead.
 */
const BADGE_TINT: Record<ModernKpiBadgeType, string> = {
  blue: "border-[rgba(59,130,246,0.25)] bg-[rgba(59,130,246,0.14)]",
  amber: "border-[rgba(245,158,11,0.25)] bg-[rgba(245,158,11,0.14)]",
  emerald: "border-[rgba(16,185,129,0.25)] bg-[rgba(16,185,129,0.14)]",
  purple: "border-[rgba(168,85,247,0.25)] bg-[rgba(168,85,247,0.14)]",
};

/**
 * Premium KPI card (UI-D05-C3-B4).
 *
 * Visual refinement only. The data contract is untouched: badge text, headline
 * value, supporting rows and their inline semantic dots still come straight from
 * the role dashboard's card array, and an unavailable value still carries both a
 * `title` and an `sr-only` explanation.
 *
 * The approved reference shows four charcoal cards with a raised, red-ringed icon
 * bed, an oversized value, and exactly **one** card (the first) carrying a red
 * border and a red surface wash. That is the treatment implemented here:
 *
 * - every card: layered gradient surface, fine inset top highlight, red-tinted
 *   icon plate, larger tabular value;
 * - the first card only: `border-brand/35` plus a short red gradient wash. It is
 *   a positional emphasis, not an alert: the badge, the value and the rows carry
 *   no new meaning, and the emphasis follows `emphasis`, which the grid sets from
 *   the card's index rather than from its status.
 *
 * The category accent line that used to run across every card (blue/amber/
 * emerald/purple) is replaced by brand red on the emphasised card and a neutral
 * hairline elsewhere, matching the reference. Category identity is preserved in
 * the badge chips, and the supporting-row dots keep their data-driven semantic
 * colours - those encode status and are never repainted for branding.
 */
export const ModernKpiCard = ({
  card,
  emphasis = false,
}: ModernKpiCardProps & { emphasis?: boolean }) => {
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
      data-kpi-emphasis={emphasis ? "true" : undefined}
      className={[
        "relative flex min-w-0 flex-col overflow-hidden rounded-[18px] border px-4 py-3.5",
        "bg-linear-to-br from-elevated to-subtle shadow-[var(--card-shadow)]",
        "transition-[border-color,box-shadow] duration-200 motion-reduce:transition-none",
        "hover:border-line-strong",
        "max-[768px]:rounded-2xl",
        emphasis ? "border-brand/35 from-brand-soft/60 via-elevated to-elevated" : "border-line",
      ].join(" ")}
    >
      {/* Top edge: brand red on the emphasised card, a fine neutral highlight on
          the rest. It is decoration, so it stays out of the accessibility tree. */}
      <span
        aria-hidden="true"
        data-kpi-edge=""
        className={[
          "pointer-events-none absolute inset-x-0 top-0 bg-linear-to-r",
          emphasis
            ? "h-0.5 from-brand via-brand/45 to-transparent"
            : "h-px from-line-strong via-line to-transparent",
        ].join(" ")}
      />

      {/* Two lines are reserved so a wrapped title cannot push this card's
          headline off the row's shared baseline (the D04-A alignment rule). */}
      <div className="flex min-h-10 items-start justify-between gap-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          {/* Raised icon plate: gradient bed, hairline brand ring and an inset
              top highlight, inside the reference's darker/lighter palette. */}
          <span
            className={[
              "flex size-10 shrink-0 items-center justify-center rounded-[12px]",
              "bg-linear-to-br from-brand-soft to-transparent ring-1 ring-brand/25 ring-inset",
              "shadow-[inset_0_1px_0_0_rgba(255,255,255,0.10)]",
              "text-[var(--primary-emerald-dark)] dark:text-brand",
            ].join(" ")}
            aria-hidden="true"
          >
            {getCardIcon(card.badgeType, card.title)}
          </span>
          <span
            data-kpi-title=""
            className="min-w-0 text-[0.85rem] leading-[1.3] font-bold tracking-[-0.01em] text-ink"
          >
            {card.title}
          </span>
        </div>
        {card.badge ? (
          <span
            data-kpi-badge=""
            className={`mt-0.5 inline-flex shrink-0 items-center rounded-lg border px-2 py-[3px] text-[0.66rem] leading-[1.5] font-bold tracking-[0.02em] whitespace-nowrap text-ink-secondary ${BADGE_TINT[badgeType]}`}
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
            className="block text-[2rem] leading-[1.05] font-extrabold tracking-[-0.035em] break-words text-ink-secondary tabular-nums"
            title={DASHBOARD_STRINGS.unavailable.explanation}
          >
            <span aria-hidden="true">{DASHBOARD_STRINGS.unavailable.value}</span>
            <span className="sr-only">{DASHBOARD_STRINGS.unavailable.explanation}</span>
          </strong>
        ) : (
          <strong
            data-kpi-value=""
            className="block text-[2rem] leading-[1.05] font-extrabold tracking-[-0.035em] break-words text-ink tabular-nums"
          >
            {card.value}
          </strong>
        )}
      </div>

      {hasMetrics ? (
        <ul
          role="list"
          data-kpi-metrics=""
          className="mt-3 flex list-none flex-col gap-px border-t border-line/80 pt-2"
        >
          {card.metrics.map((metric) => (
            <ModernKpiMetricRow key={metric.label} metric={metric} />
          ))}
        </ul>
      ) : null}
    </article>
  );
};
