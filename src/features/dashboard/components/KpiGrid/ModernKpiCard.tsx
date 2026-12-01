import type { ModernKpiBadgeType, ModernKpiCardProps } from "./KpiGrid.types";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import { isDashboardUnavailable } from "../../utils/dashboard-format";
import { ModernKpiMetricRow } from "./ModernKpiMetricRow";

const ActiveTasksCardIcon = () => (
  <svg
    width="20"
    height="20"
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
    width="20"
    height="20"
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
    width="20"
    height="20"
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
    width="20"
    height="20"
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
 * Premium KPI card (UI-D05-C3-B4, hero composition in UI-D05-C3-VP3-B).
 *
 * Visual refinement only. The data contract is untouched: badge text, headline
 * value, supporting rows and their inline semantic dots still come straight from
 * the role dashboard's card array, and an unavailable value still carries both a
 * `title` and an `sr-only` explanation.
 *
 * B4 gave the card its surface: layered gradient, fine top edge, red icon plate,
 * tabular value, red border/wash on the first card only.
 *
 * VP3-B changes the *arrangement*, which is the part that still read differently
 * from the approved reference. The reference's hero is one block, not three
 * stacked rows:
 *
 *     [ icon ]  Title                      [ badge ]
 *               VALUE
 *
 * The icon spans both lines and is centred against them; the title and the value
 * share one column and one left edge; the badge sits in the top-right corner
 * without touching either. Previously the value started at the card's padding
 * edge - under the icon - so it read as a separate block rather than the number
 * the title belongs to.
 *
 * The grid is `auto / minmax(0,1fr) / auto`: the middle track may collapse to
 * zero, so a long title wraps and a wide badge can never push the card into
 * horizontal overflow. Nothing is truncated - the full title stays in the DOM.
 *
 * The value steps by the card's own content width (container queries on the card,
 * never the viewport), because a text headline such as "120 Members" cannot be
 * scaled like the reference's bare "142":
 *
 * | card content | value cell | value type | widest supplied value |
 * | ------------ | ---------- | ---------- | --------------------- |
 * | <= 279px     | 178-219px  | 1.75rem    | 173px ("120 Members")  |
 * | >= 280px     | >= 220px   | 2rem       | 198px ("120 Members")  |
 * | >= 340px     | >= 280px   | 2.3rem     | 228px ("120 Members")  |
 *
 * The cell is the card content minus the 48px plate and its 12px gap, so the
 * ladder is what keeps every supplied value on one line instead of wrapping a
 * card's headline into a second line and pushing its divider off the row.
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
        "relative flex min-w-0 flex-col overflow-hidden rounded-[18px] border px-4 py-4",
        "bg-linear-to-br from-elevated to-subtle shadow-[var(--card-shadow)]",
        "transition-[border-color,box-shadow] duration-200 motion-reduce:transition-none",
        "hover:border-line-strong",
        "max-[768px]:rounded-2xl",
        // The card is its own query container, so the value's type step follows
        // the width this card actually got, not the window.
        "@container/kpicard",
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

      {/*
       * The hero. DOM order is icon, title, value, badge - the order a reader
       * needs - while the grid places the badge in the top-right corner.
       *
       * Row 1 is reserved at two title lines. That is the D04-A alignment rule:
       * a wrapped title ("Operational Scope" at 272px) must not push this card's
       * divider below its neighbours', or a four-card row stops reading as a row.
       */}
      <div
        data-kpi-hero=""
        className="grid min-w-0 grid-cols-[auto_minmax(0,1fr)_auto] grid-rows-[minmax(2.125rem,auto)_auto] items-center gap-x-3"
      >
        {/* Raised icon plate: gradient bed, hairline brand ring, inset top
            highlight and a short drop, sized so it anchors the hero the way the
            reference's 56px well does without crowding a 272px card. */}
        <span
          data-kpi-plate=""
          className={[
            "col-start-1 row-span-2 row-start-1 flex size-12 shrink-0 items-center justify-center self-center rounded-[14px]",
            "bg-linear-to-br from-brand-soft to-transparent ring-1 ring-brand/25 ring-inset",
            "shadow-[inset_0_1px_0_0_rgba(255,255,255,0.14),0_1px_2px_0_rgba(0,0,0,0.16)]",
            "text-[var(--primary-emerald-dark)] dark:text-brand",
          ].join(" ")}
          aria-hidden="true"
        >
          {getCardIcon(card.badgeType, card.title)}
        </span>

        <span
          data-kpi-title=""
          className="col-start-2 row-start-1 min-w-0 text-[0.85rem] leading-[1.25] font-bold tracking-[-0.01em] text-ink"
        >
          {card.title}
        </span>

        {valueUnavailable ? (
          <strong
            data-kpi-value=""
            className="col-span-2 col-start-2 row-start-2 min-w-0 text-[1.75rem] leading-[1.05] font-extrabold tracking-[-0.035em] break-words text-ink-secondary tabular-nums @min-[280px]/kpicard:text-[2rem] @min-[340px]/kpicard:text-[2.3rem]"
            title={DASHBOARD_STRINGS.unavailable.explanation}
          >
            <span aria-hidden="true">{DASHBOARD_STRINGS.unavailable.value}</span>
            <span className="sr-only">{DASHBOARD_STRINGS.unavailable.explanation}</span>
          </strong>
        ) : (
          <strong
            data-kpi-value=""
            className="col-span-2 col-start-2 row-start-2 min-w-0 text-[1.75rem] leading-[1.05] font-extrabold tracking-[-0.035em] break-words text-ink tabular-nums @min-[280px]/kpicard:text-[2rem] @min-[340px]/kpicard:text-[2.3rem]"
          >
            {card.value}
          </strong>
        )}

        {/* The badge never sits over the value: it owns the top-right cell only,
            and it stays one line so its text is never clipped mid-word. */}
        {card.badge ? (
          <span
            data-kpi-badge=""
            className={`col-start-3 row-start-1 inline-flex shrink-0 items-center justify-self-end rounded-lg border px-2 py-[3px] text-[0.66rem] leading-[1.5] font-bold tracking-[0.02em] whitespace-nowrap text-ink-secondary ${BADGE_TINT[badgeType]}`}
            title={badgeUnavailable ? DASHBOARD_STRINGS.unavailable.explanation : undefined}
          >
            {card.badge}
            {badgeUnavailable ? (
              <span className="sr-only">. {DASHBOARD_STRINGS.unavailable.explanation}</span>
            ) : null}
          </span>
        ) : null}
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
