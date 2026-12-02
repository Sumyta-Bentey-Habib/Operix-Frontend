/**
 * Neutral reference lines for the plot: window maximum, three quarter points
 * and the baseline (UI-D05-C3-B5).
 *
 * The lines are decorative only - the y-axis carries the two labelled values,
 * the maximum and zero - so they are hidden from assistive technology together
 * with the rest of the visual chart. They are unlabelled by design: a printed
 * intermediate value would claim a tick the linear count scale does not have.
 */
export const CompletionTrendGridLines = () => (
  <div
    className="pointer-events-none absolute inset-0 flex flex-col justify-between border-l border-line"
    aria-hidden="true"
  >
    {[0, 1, 2, 3, 4].map((line) => (
      <div
        key={line}
        data-trend-gridline={line === 4 ? "baseline" : "guide"}
        /* The baseline carries the axis, so it is one step stronger than the guides. */
        className={`w-full border-t ${line === 4 ? "border-line-strong" : "border-line"}`}
      />
    ))}
  </div>
);

export { CompletionTrendGridLines as TrendGridLines };
