import { useState } from "react";
import type { StatusPieChartProps } from "./KpiGrid.types";
import { calculatePieTotal, computePieSlices, computeSharePercentages } from "./KpiGrid.helpers";
import { StatusPieSvg } from "./StatusPieSvg";
import { StatusPieLegendItem } from "./StatusPieLegendItem";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";

/**
 * Donut geometry, in the SVG's own 170 x 170 user space.
 *
 * UI-D05-C3-B6 widened the band from 72/46 to 84/59 and grew the rendered box from
 * 136px to 148px (168px once the panel is wide enough). The band is now 14.9% of
 * the diameter, which is the approved reference's proportion, and every coordinate
 * is still scaled by the viewBox rather than re-derived - the ring stays a ring at
 * any size.
 */
const CX = 85;
const CY = 85;
const OUTER_R = 84;
const INNER_R = 59;

const DonutHeaderIcon = () => (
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
    <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
    <path d="M22 12A10 10 0 0 0 12 2v10z" />
  </svg>
);

/**
 * Status distribution donut (UI-D05-C1c).
 *
 * The panel used to stack a 170px donut above nine 55px legend rows, which made
 * it 850px tall and, because the analytical row is a grid, forced the 300px
 * Completion Trends panel to sit beside a 550px void. The donut and the legend
 * are now one wrapped row: the ring sits beside the legend when the card is wide
 * enough for it, and above it when it is not.
 *
 * Styling is Tailwind CSS v4 utilities (UI-D05-C1c-R2), resolving through the
 * semantic `@theme inline` tokens so both themes stay single-sourced. This
 * component no longer reads `KpiGrid.module.css`; the legacy module is kept
 * untouched for the KPI cards that still consume it.
 *
 * The data contract is untouched: `items` still carries every status key, the
 * total is still the sum of the rendered counts, and each percentage is still
 * that item's share of the displayed total.
 *
 * UI-D05-B: the printed shares now come from one partition-wide allocation, so
 * they add up to exactly 100% instead of 101%. `unavailable` renders the same
 * panel shell with an explicit notice instead - used when no complete
 * distribution exists, rather than showing a sample as if it were the whole.
 */
export const StatusPieChart = ({
  items,
  title,
  subtitle,
  unavailable = false,
}: StatusPieChartProps & { unavailable?: boolean }) => {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const total = calculatePieTotal(items);
  const heading = title ?? DASHBOARD_STRINGS.charts.taskStatusDistribution;

  const slices = computePieSlices(items, total, CX, CY, OUTER_R, INNER_R);
  const percentages = computeSharePercentages(items);

  return (
    <div
      className="@container/status flex min-w-0 flex-col gap-3 overflow-hidden rounded-[16px] border border-line bg-linear-to-br from-elevated to-subtle p-3.5 shadow-[var(--card-shadow)] transition-colors hover:border-line-strong motion-reduce:transition-none dark:border-[#39383b] dark:from-[#1b1b1d] dark:to-[#111113]"
      data-status-distribution=""
      {...(unavailable ? { "data-status-unavailable": "" } : {})}
    >
      <div>
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-start gap-3 ps-1 pt-0.5 @min-[340px]/status:gap-[18px]">
            {/* UI-D05-VP5-E1-R1: bare glyph, as in the owner reference. The former
                36px tinted plate is gone; the glyph inherits `text-ink` (white in
                dark, ink in light) and sits on the title line. The ring's semantic
                status colours come from DASHBOARD_STATUS_COLORS and are unchanged. */}
            <span
              className="flex size-6 shrink-0 items-center justify-center text-ink"
              aria-hidden="true"
            >
              <DonutHeaderIcon />
            </span>
            <div>
              <h3 className="m-0 text-[1.08rem] leading-snug font-bold tracking-[-0.01em] text-ink">
                {heading}
              </h3>
              {subtitle ? (
                <p className="mt-0.5 text-[0.8rem] leading-[1.4] text-ink-secondary">{subtitle}</p>
              ) : null}
            </div>
          </div>
          {!unavailable && total === 0 ? (
            <span className="shrink-0 rounded-full border border-line bg-subtle px-2.5 py-[3px] text-[0.68rem] font-bold text-ink-muted">
              {DASHBOARD_STRINGS.badges.awaitingData}
            </span>
          ) : null}
        </div>
      </div>

      {unavailable ? (
        /*
         * No complete distribution exists for this viewer's scope. A sampled or
         * partial list is not a substitute: printing it here would misstate the
         * population total. Say so instead of drawing an empty ring, which would
         * read as "zero tasks".
         */
        <p
          data-status-unavailable-message=""
          className="m-0 rounded-xl border border-line bg-subtle px-3 py-3 text-[0.8rem] leading-[1.45] font-semibold text-ink-secondary"
        >
          {DASHBOARD_STRINGS.charts.taskStatusUnavailable}
        </p>
      ) : (
        <div className="grid min-w-0 flex-1 grid-cols-1 items-center justify-items-center gap-x-2.5 gap-y-3 @min-[340px]/status:grid-cols-[auto_minmax(0,1fr)]">
          <StatusPieSvg
            items={items}
            slices={slices}
            total={total}
            hoveredKey={hoveredKey}
            onHover={setHoveredKey}
            cx={CX}
            cy={CY}
            outerR={OUTER_R}
            innerR={INNER_R}
          />

          {/*
           * The ring is a visual restatement of the list beside it, so it is hidden
           * from assistive technology; the total it prints in its centre is the one
           * value the list does not otherwise carry, so it is repeated here.
           */}
          <p className="sr-only">
            {`${heading}: ${total} ${
              total === 1 ? DASHBOARD_STRINGS.units.task : DASHBOARD_STRINGS.units.tasks
            }`}
          </p>

          <ul
            role="list"
            className="m-0 flex w-full min-w-0 list-none flex-col p-0 @min-[720px]/status:max-w-[520px]"
          >
            {items.map((item, index) => (
              <StatusPieLegendItem
                key={item.key}
                item={item}
                percentage={percentages[index] ?? 0}
                isHovered={hoveredKey === item.key}
                onHover={setHoveredKey}
              />
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
