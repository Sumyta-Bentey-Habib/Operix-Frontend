import type { ReactNode } from "react";
import Link from "next/link";

/**
 * Shared shell for the two operational breakdown panels (UI-D05-VP5-D2):
 * Management Reports Breakdown and Active Tasks by Priority.
 *
 * They differ only in their title, subtitle, glyph and the rows they are given, so
 * the card surface, header composition and list semantics live here once instead of
 * twice. Calculation stays in the callers: this component renders what it is given
 * and never derives, rounds or invents a value.
 *
 * The surface is the same one every modernized Dashboard panel uses (VP5-A, VP5-B,
 * VP5-D1) - radius, border, gradient, padding, hover depth, mobile padding - so the
 * lower row reads as part of the same system as the KPI band and the analytics row.
 *
 * Layout note: the card is a flex column with no fixed height, so it grows to the
 * row height the grid hands it (`align-items: stretch`) without clipping. A shorter
 * panel keeps its rows at the top and leaves the remaining height empty rather than
 * inserting filler rows.
 */
export const BreakdownPanel = ({
  id,
  title,
  subtitle,
  icon,
  viewHref,
  children,
}: {
  /** Stable hook for tests and browser measurement ("reports" / "priority"). */
  id: string;
  title: string;
  subtitle?: string;
  icon: ReactNode;
  viewHref?: string;
  children: ReactNode;
}) => (
  <div
    data-breakdown-panel={id}
    className={[
      "flex min-w-0 flex-col gap-2 overflow-hidden rounded-[16px] border border-line",
      "bg-linear-to-br from-elevated to-subtle px-[18px] py-3.5 shadow-[var(--card-shadow)] dark:border-[#39383b] dark:from-[#1b1b1d] dark:to-[#111113]",
      "transition-[border-color,box-shadow] duration-200",
      "hover:border-line-strong hover:shadow-[0_10px_24px_rgba(0,0,0,0.25)] motion-reduce:transition-none",
      "max-[768px]:p-4",
    ].join(" ")}
  >
    <div className="flex min-w-0 flex-wrap items-start gap-x-3 gap-y-1">
      {/*
       * Decorative: the panel heading beside it already names the breakdown, so the
       * glyph adds no information a screen reader would lose.
       *
       * UI-D05-VP5-E1-R1: the owner's reference (`main_dashboard_page.png`) draws a
       * bare ~24px line glyph beside the heading - no icon well, no tinted plate,
       * no glow, no rounded container. Measured on the reference, the glyph ink is
       * 21-26px at ~2px stroke and is pure white, so it inherits the heading's own
       * `text-ink` token (white in dark, ink in light) rather than a brand colour.
       * `items-start` aligns the glyph to the title line exactly as the reference
       * does, instead of centring it against the two-line title+subtitle block.
       * The semantic status greens live in `DASHBOARD_STATUS_COLORS` and still
       * drive the rows; only the decorative header glyph changed.
       */}
      <span
        aria-hidden="true"
        className="flex size-6 shrink-0 items-center justify-center text-ink"
      >
        {icon}
      </span>
      <div className="min-w-0">
        <h3 className="m-0 text-[1.05rem] font-extrabold tracking-[-0.01em] text-ink">{title}</h3>
        {subtitle ? (
          <p className="mt-0.5 mb-0 text-[0.8rem] leading-[1.4] text-ink-secondary">{subtitle}</p>
        ) : null}
      </div>
      {viewHref && (
        <Link
          href={viewHref}
          className="ms-auto inline-flex min-h-8 shrink-0 items-center gap-2 rounded-lg border border-line px-3 text-xs font-semibold text-ink hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          View Reports <span aria-hidden="true">→</span>
        </Link>
      )}
    </div>

    {/*
     * One divider between rows, never a bordered card around each row: that nesting
     * was the defect VP5-D1 removed from the activity feed and it does not belong
     * here either.
     *
     * `flex-1 justify-between` lets the list absorb the height the grid stretches the
     * card to. A panel with four rows beside a taller five-event feed would otherwise
     * stop early and leave ~99px of dead space at its bottom - the same defect VP5-B
     * removed from the analytics row. Each row grows by the same amount and centres
     * its own line, so the separators stay on the row boundaries instead of floating
     * in the middle of a gap; nothing is stretched, clipped or invented.
     */}
    <ul
      role="list"
      className="m-0 flex min-h-0 flex-1 list-none flex-col divide-y divide-line border-t border-line p-0"
    >
      {children}
    </ul>
  </div>
);
