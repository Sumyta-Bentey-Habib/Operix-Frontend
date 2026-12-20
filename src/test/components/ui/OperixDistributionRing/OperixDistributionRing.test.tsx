import { fireEvent, render, within } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it } from "vitest";
import { OperixDistributionRing } from "@/components/ui/OperixDistributionRing";

/**
 * UI-LAYOUT-G1 - the shared distribution ring.
 *
 * The component is domain-neutral, so these tests use plain task-like segments
 * and pin the contract every caller relies on: one arc per measured segment in
 * the data's order and colour, a truthful centre readout, and distinct zero and
 * unavailable states.
 */

const SEGMENTS = [
  { key: "COMPLETED", label: "Completed", count: 10, color: "#22c55e" },
  { key: "PENDING", label: "Pending", count: 6, color: "#94a3b8" },
  { key: "CANCELLED", label: "Cancelled", count: 4, color: "#ef4444" },
];

const ring = (): HTMLElement => document.querySelector("[data-distribution-ring]") as HTMLElement;
const arcs = (): SVGPathElement[] =>
  Array.from(document.querySelectorAll("[data-distribution-ring] path"));

const renderRing = (props: Partial<ComponentProps<typeof OperixDistributionRing>> = {}) =>
  render(
    <OperixDistributionRing
      ariaLabel="Task distribution"
      centerLabel="Total tasks"
      segments={SEGMENTS}
      {...props}
    />,
  );

describe("OperixDistributionRing", () => {
  it("draws one rounded arc per measured segment, in data order", () => {
    renderRing();

    const drawn = arcs();
    expect(drawn).toHaveLength(3);
    expect(drawn.map((arc) => arc.getAttribute("stroke"))).toEqual([
      "#22c55e",
      "#94a3b8",
      "#ef4444",
    ]);
    for (const arc of drawn) expect(arc.getAttribute("stroke-linecap")).toBe("round");
  });

  it("starts the first arc after the gap, not at twelve o'clock", () => {
    renderRing();

    const [first] = arcs();
    const startX = Number(first.getAttribute("d")!.match(/^M([-\d.]+)/)![1]);
    // size 132 -> centre 66; the inset pushes the start point to the right of it.
    expect(startX).toBeGreaterThan(66);
    expect(startX).toBeLessThan(72);
  });

  it("prints the measured total and the caller's caption", () => {
    renderRing();
    const card = within(ring());

    expect(card.getByText("20")).toBeInTheDocument();
    expect(card.getByText("Total tasks")).toBeInTheDocument();
  });

  it("keeps a genuine zero as zero, on a neutral track", () => {
    renderRing({ segments: SEGMENTS.map((segment) => ({ ...segment, count: 0 })) });
    const card = within(ring());

    expect(card.getByText("0")).toBeInTheDocument();
    expect(card.getByText("Nothing measured")).toBeInTheDocument();
    expect(arcs()).toHaveLength(0);
    // The track is still drawn, so the panel keeps its silhouette.
    expect(ring().querySelectorAll("circle")).toHaveLength(1);
  });

  it("reports an unavailable measurement as a dash, never as zero", () => {
    renderRing({ segments: [], unavailable: true });
    const card = within(ring());

    expect(card.getByText("—")).toBeInTheDocument();
    expect(card.getByText("Total tasks")).toBeInTheDocument();
    expect(card.queryByText("0")).not.toBeInTheDocument();
  });

  it("shows the highlighted segment's own count and share", () => {
    renderRing();
    const card = within(ring());

    fireEvent.mouseEnter(arcs()[0]);
    expect(card.getByText("Completed")).toBeInTheDocument();
    expect(card.getByText("10")).toBeInTheDocument();
    expect(card.getByText("50%")).toBeInTheDocument();

    fireEvent.mouseLeave(arcs()[0]);
    expect(card.getByText("20")).toBeInTheDocument();
  });

  it("draws a single segment as a full circle, not a degenerate arc", () => {
    renderRing({ segments: [SEGMENTS[0]] });

    expect(arcs()).toHaveLength(0);
    expect(
      document.querySelector("[data-distribution-ring] circle[stroke='#22c55e']"),
    ).not.toBeNull();
  });

  it("ignores a zero-count segment when drawing", () => {
    renderRing({
      segments: [...SEGMENTS, { key: "EMPTY", label: "Zero", count: 0, color: "#ffffff" }],
    });

    expect(arcs()).toHaveLength(3);
    expect(within(ring()).getByText("20")).toBeInTheDocument();
  });

  it("describes every segment as text when asked, including zeros", () => {
    renderRing({
      segments: [...SEGMENTS, { key: "EMPTY", label: "Zero", count: 0, color: "#ffffff" }],
      describeSegments: true,
    });

    const list = ring().querySelector("ul.sr-only") as HTMLElement;
    expect(list).not.toBeNull();
    expect(within(list).getAllByRole("listitem")).toHaveLength(4);
    expect(list.textContent).toContain("Zero: 0 (0%)");
  });

  it("exposes the dial as a slider and selects the first category with ArrowRight", () => {
    renderRing({ interactive: true });
    const root = ring();

    expect(root).toHaveAttribute("role", "slider");
    expect(root).toHaveAttribute("tabindex", "0");
    expect(within(root).getByText("20")).toBeInTheDocument();

    fireEvent.keyDown(root, { key: "ArrowRight" });
    expect(within(root).getByText("Completed")).toBeInTheDocument();
    expect(within(root).getByText("10")).toBeInTheDocument();
    expect(within(root).getByText("50%")).toBeInTheDocument();
  });

  it("clears the dial selection back to the measured total on Escape", () => {
    renderRing({ interactive: true });
    const root = ring();

    fireEvent.keyDown(root, { key: "ArrowRight" });
    expect(within(root).getByText("10")).toBeInTheDocument();

    fireEvent.keyDown(root, { key: "Escape" });
    expect(within(root).getByText("20")).toBeInTheDocument();
  });

  it("keeps the dashboard's layered ring for the raised variant", () => {
    render(
      <OperixDistributionRing
        variant="raised"
        segments={[]}
        ariaLabel="18 tasks"
        centerLabel="Total Tasks"
        total={18}
        raisedSlices={[
          { key: "COMPLETED", color: "#22c55e", pathD: "M85 1 A84 84 0 0 1 169 85 L144 85 Z" },
        ]}
        className="size-[148px]"
      />,
    );

    const card = within(ring());
    expect(card.getByText("18")).toBeInTheDocument();
    expect(card.getByText("Total Tasks")).toBeInTheDocument();
    // A slice plus the groove, sheen, lip and plate.
    expect(ring().querySelectorAll("path")).toHaveLength(1);
    expect(ring().querySelectorAll("circle").length).toBeGreaterThanOrEqual(5);
    expect(ring().querySelector("linearGradient")).not.toBeNull();
    expect(ring().querySelector("radialGradient")).not.toBeNull();
  });
});
