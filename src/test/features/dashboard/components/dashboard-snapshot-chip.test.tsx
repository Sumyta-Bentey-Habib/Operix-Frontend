import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  DashboardAnalyticsHeader,
  resolveDashboardGreetingPeriod,
} from "@/features/dashboard/components/DashboardAnalyticsHeader/DashboardAnalyticsHeader";
import { makeAdminOverview, makeSuperAdminOverview } from "@/test/support/fixtures/dashboard";

/**
 * Dashboard snapshot-date chip (UI-D05-VP3-A, updated by UI-CAL-S1).
 *
 * The owner marked the bare "As of" line as visually incomplete. It is now a
 * calendar chip that opens the shared SmoothUI calendar - but still
 * **metadata**: it must keep showing the measured snapshot the Overview was
 * taken at, never today's clock. Browsing the calendar must not relabel the
 * snapshot metrics, so this stays a read-only snapshot view rather than a
 * dashboard-wide period filter.
 */

const chip = () => document.querySelector("[data-dashboard-snapshot]") as HTMLElement;

afterEach(() => {
  vi.useRealTimers();
});

describe("Snapshot date presentation", () => {
  it("shows a calendar chip with the label and the measured date", () => {
    render(
      <DashboardAnalyticsHeader
        role="ADMIN"
        overview={makeAdminOverview()}
        displayName="Operix User"
      />,
    );

    expect(chip()).not.toBeNull();
    expect(chip()).toHaveTextContent("As of");
    expect(chip()).toHaveTextContent("06 Sept 2026");
    // The date stays its own element so the label and value can be styled apart.
    expect(screen.getByText("06 Sept 2026").tagName).toBe("STRONG");
    expect(chip().querySelector("svg")).not.toBeNull();
  });

  it("keeps the calendar icon decorative", () => {
    render(
      <DashboardAnalyticsHeader
        role="ADMIN"
        overview={makeAdminOverview()}
        displayName="Operix User"
      />,
    );

    const svg = chip().querySelector("svg") as SVGElement;
    expect(svg.closest("[aria-hidden='true']")).not.toBeNull();
  });

  it("shows the response's snapshot date, not the machine clock", () => {
    // A completely different wall clock must not change the chip: `asOf` is when
    // the Overview was measured, and re-labelling it as "today" would be a lie.
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2027, 5, 15, 9, 0, 0));

    render(
      <DashboardAnalyticsHeader
        role="SUPER_ADMIN"
        overview={makeSuperAdminOverview()}
        displayName="Operix User"
      />,
    );

    // The Super Admin fixture snapshots 2026-08-23; the clock says 2027-06-15.
    expect(chip()).toHaveTextContent("23 Aug 2026");
    expect(chip()).not.toHaveTextContent("2027");
    expect(chip()).not.toHaveTextContent("Jun");
    // The greeting itself does use the local hour; only the date is fixed.
    expect(resolveDashboardGreetingPeriod(new Date(2027, 5, 15, 9, 0, 0))).toBe("morning");
  });

  it("states an unavailable snapshot instead of inventing a date", () => {
    render(<DashboardAnalyticsHeader role="MEMBER" overview={null} displayName="Operix User" />);

    expect(chip()).toHaveTextContent("Snapshot date unavailable");
    expect(chip()).not.toHaveTextContent("As of 06");
    // No "Loading…" placeholder presented as a date.
    expect(chip()).not.toHaveTextContent(/Loading/);
  });

  it("opens the shared snapshot calendar without becoming a period filter", () => {
    render(
      <DashboardAnalyticsHeader
        role="ADMIN"
        overview={makeAdminOverview()}
        displayName="Operix User"
      />,
    );

    // UI-CAL-S1: the chip is now a real control that opens the calendar...
    const trigger = screen.getByRole("button", { name: /open the snapshot calendar/i });
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(chip().contains(trigger)).toBe(true);

    // ...but still not a dashboard-wide period filter.
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(document.querySelector('input[type="month"], input[type="date"]')).toBeNull();
  });

  it("adds no dashboard-wide period selector", () => {
    render(
      <DashboardAnalyticsHeader
        role="SUPER_ADMIN"
        overview={makeSuperAdminOverview()}
        displayName="Operix User"
      />,
    );

    expect(screen.queryByText(/Last 30 Days/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Last 7 Days/i)).not.toBeInTheDocument();
    // The trend window selector lives in the chart and is a separate control.
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
  });
});

describe("Greeting row", () => {
  it("puts the control affordance on the trigger, not on the metadata wrapper", () => {
    render(
      <DashboardAnalyticsHeader
        role="SUPER_ADMIN"
        overview={makeSuperAdminOverview()}
        displayName="Avijit Dey"
      />,
    );

    // UI-CAL-S1: the date is clickable now, so the affordance belongs to the
    // button. The surrounding metadata wrapper still has no picker surface.
    const trigger = screen.getByRole("button", { name: /open the snapshot calendar/i });
    expect(trigger.className).toMatch(/cursor-pointer/);
    expect(trigger.className).toMatch(/hover:bg-hover/);
    expect(chip().className).not.toMatch(/(^|\s)(border|bg-|shadow)/);
  });

  it("keeps one h1 and places the chip in the introduction row", () => {
    const { container } = render(
      <DashboardAnalyticsHeader
        role="SUPER_ADMIN"
        overview={makeSuperAdminOverview()}
        displayName="Avijit Dey"
      />,
    );

    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toContain("Avijit Dey");

    const intro = container.querySelector("[data-dashboard-intro]");
    expect(intro).not.toBeNull();
    expect(intro?.querySelector("[data-dashboard-greeting]")).not.toBeNull();
    expect(intro?.querySelector("[data-dashboard-snapshot]")).not.toBeNull();
    // Chip and greeting are siblings of the same row, not nested inside the h1.
    expect(screen.getByRole("heading", { level: 1 }).contains(chip())).toBe(false);
  });

  it("wraps rather than overflowing when the row is narrow", () => {
    render(
      <DashboardAnalyticsHeader
        role="SUPER_ADMIN"
        overview={makeSuperAdminOverview()}
        displayName="Avijit Dey"
      />,
    );

    // The section is a wrapping flex row and the chip is allowed to shrink, so a
    // narrow card pushes it under the greeting instead of clipping the date.
    const section = document.querySelector("[data-dashboard-intro]") as HTMLElement;
    expect(section.className).toContain("flex-wrap");
    expect(chip().className).toContain("max-w-full");
    expect(chip().className).toContain("min-w-0");
  });

  it("is styled with Tailwind utilities and no stylesheet", () => {
    const source = readFileSync(
      path.resolve(
        import.meta.dirname,
        "../../../../features/dashboard/components/DashboardAnalyticsHeader/DashboardAnalyticsHeader.tsx",
      ),
      "utf8",
    );

    expect(source).not.toMatch(/\.module\.css/);
    expect(source).not.toMatch(/@apply/);
    expect(source).not.toMatch(/style=\{\{/);
    // Semantic ink tokens for the date.
    expect(source).toContain("text-ink-secondary");
  });
});
