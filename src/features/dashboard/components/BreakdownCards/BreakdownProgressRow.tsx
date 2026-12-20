import { DASHBOARD_UNAVAILABLE, formatDashboardNumber } from "../../utils/dashboard-format";

export interface BreakdownProgressRowProps {
  label: string;
  /** `null` means no measurement exists. It is never drawn or printed as zero. */
  count: number | null;
  pct: number;
  /** Category colour from the shared dashboard colour maps; data, not a style choice. */
  color: string;
}

/**
 * Clamp a percentage into the only range a track can represent.
 *
 * The value printed beside the bar is `pct` untouched, so the label and the fill
 * always describe the same number. What this guards is the geometry: a payload that
 * reported a non-finite or out-of-range percentage must not paint a negative width
 * or spill past the track.
 *
 * A measured zero stays zero. The previous implementation forced a 3% minimum fill,
 * which drew a visible bar for a category the payload says is empty - a fabricated
 * value in a chart that is read as a measurement.
 */
const toTrackWidth = (pct: number): number => {
  if (!Number.isFinite(pct)) return 0;
  return Math.min(100, Math.max(0, pct));
};

export const BreakdownProgressRow = ({ label, count, pct, color }: BreakdownProgressRowProps) => (
  <li
    data-breakdown-row=""
    className={[
      "grid flex-auto list-none grid-cols-[0.5rem_minmax(0,1fr)_4.75rem_minmax(4rem,34%)] max-[480px]:grid-cols-[0.5rem_minmax(0,1fr)_4rem_minmax(2.5rem,18%)] items-center",
      "gap-x-3 py-[2px]",
    ].join(" ")}
  >
    {/*
     * The category colour is carried by the dot and the bar. It is never the only
     * signal: the category name is spelled out next to it and the count and
     * percentage are printed on the same line.
     */}
    <span
      aria-hidden="true"
      data-breakdown-dot=""
      className="size-2 shrink-0 rounded-full"
      style={{ backgroundColor: color, boxShadow: `0 0 8px ${color}80` }}
    />
    <span
      data-breakdown-label=""
      className="min-w-0 text-[0.84rem] font-medium wrap-anywhere text-ink"
    >
      {label}
    </span>
    <span
      data-breakdown-value=""
      className="text-right text-[0.82rem] font-bold whitespace-nowrap text-ink tabular-nums"
    >
      {count === null ? (
        <>
          <span aria-hidden="true">{DASHBOARD_UNAVAILABLE}</span>
          <span className="sr-only">Unavailable</span>
        </>
      ) : (
        <>
          {formatDashboardNumber(count)}{" "}
          <span className="text-[0.72rem] font-medium text-ink-secondary">({pct}%)</span>
        </>
      )}
    </span>

    {/*
     * The track sits beside the number it restates, like the reference's progress
     * column, and it is hidden from assistive technology for the same reason the Task
     * Status donut's ring is: nothing here is communicated by colour or length alone.
     */}
    <div
      data-breakdown-track=""
      aria-hidden="true"
      className="h-1.5 w-full overflow-hidden rounded-full bg-line"
    >
      <div
        data-breakdown-fill=""
        className="h-full rounded-full transition-[width] duration-500 ease-out motion-reduce:transition-none"
        style={{
          width: `${count === null ? 0 : toTrackWidth(pct)}%`,
          background: `linear-gradient(90deg, ${color} 0%, ${color}dd 100%)`,
        }}
      />
    </div>
  </li>
);
