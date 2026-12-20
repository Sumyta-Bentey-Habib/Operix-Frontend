"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Measured inline width of an element (UI-D05-C1a).
 *
 * The Completion Trends axis has to know how much room it actually has before it
 * decides how many date labels to print: a fixed count cannot be legible on both
 * a 533px desktop plot and a 266px phone plot. `ResizeObserver` is the only way
 * to know that width after the surrounding grid has resolved.
 *
 * Contract:
 * - returns `null` until a real measurement exists (server render, jsdom, an
 *   element that has not been laid out yet). Callers must treat `null` as
 *   "unknown", never as zero;
 * - a sub-pixel change does not trigger a render, so the observer cannot cause a
 *   measure/render loop;
 * - the cleanup disconnects the observer, so unmounting the chart cannot leak.
 */
export const useCompletionTrendLabelWidth = () => {
  const labelRowRef = useRef<HTMLDivElement | null>(null);
  const [width, setWidth] = useState<number | null>(null);

  useEffect(() => {
    const element = labelRowRef.current;
    if (!element) return;

    const apply = (next: number) => {
      if (!Number.isFinite(next) || next <= 0) return;

      setWidth((current) =>
        current !== null && Math.abs(current - next) < 1 ? current : Math.round(next),
      );
    };

    apply(element.getBoundingClientRect().width);

    // jsdom and older browsers have no ResizeObserver; the axis then keeps the
    // width-independent label budget instead of failing to render.
    if (typeof ResizeObserver === "undefined") return;

    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;

      apply(entry.contentRect.width || element.getBoundingClientRect().width);
    });

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  return { labelRowRef, labelRowWidth: width };
};
