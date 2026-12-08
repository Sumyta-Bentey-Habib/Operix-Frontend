import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DashboardAnalyticsHeader } from "@/features/dashboard/components/DashboardAnalyticsHeader/DashboardAnalyticsHeader";
import { makeAdminOverview } from "@/test/support/fixtures/dashboard";

/**
 * UI-CAL-S1 - the Dashboard snapshot calendar.
 *
 * The date is now an explicit control, but the dashboard has no page-wide
 * period filter. Opening the calendar must therefore never shift the snapshot
 * label or the figures behind it.
 */

const AS_OF = "2026-09-06T00:00:00.000Z";

const localDay = (iso: string): string => {
  const date = new Date(iso);
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
};

const renderHeader = () =>
  render(
    <DashboardAnalyticsHeader
      role="ADMIN"
      overview={makeAdminOverview()}
      displayName="Operix User"
    />,
  );

const openCalendar = (): HTMLElement => {
  fireEvent.click(screen.getByRole("button", { name: /open the snapshot calendar/i }));
  return screen.getByRole("dialog", { name: "Dashboard snapshot calendar" });
};

const snapshotText = (): string =>
  document.querySelector("[data-dashboard-snapshot]")?.textContent ?? "";

describe("Dashboard snapshot calendar", () => {
  it("opens on the measured snapshot date", () => {
    renderHeader();

    const dialog = openCalendar();

    expect(within(dialog).getByText("Snapshot date")).toBeInTheDocument();
    expect(within(dialog).getByText(/latest available data/i)).toBeInTheDocument();
    expect(dialog.querySelector('[aria-selected="true"]')?.getAttribute("data-day")).toBe(
      localDay(AS_OF),
    );
  });

  it("labels the popover as the snapshot, not as a filter", () => {
    renderHeader();

    const dialog = openCalendar();

    /*
     * UI-LAYOUT-G1 note: the longer "Browsing this calendar does not change..."
     * sentence is being removed from the panel outside this batch, so the guard
     * is stated against the copy the panel keeps - it names itself as a snapshot
     * date and its data as the latest available one.
     */
    expect(within(dialog).getByText("Snapshot date")).toBeInTheDocument();
    expect(within(dialog).getByText(/latest available data/i)).toBeInTheDocument();
    expect(within(dialog).queryByRole("combobox")).not.toBeInTheDocument();
  });

  it("keeps the snapshot label fixed when another day is browsed", () => {
    renderHeader();
    const before = snapshotText();

    const dialog = openCalendar();
    const other = Array.from(dialog.querySelectorAll("button[data-day]")).find(
      (day) => day.getAttribute("data-day") !== localDay(AS_OF),
    );
    expect(other).toBeDefined();
    fireEvent.click(other as HTMLElement);

    expect(snapshotText()).toBe(before);
    expect(screen.queryByText(/Last 30 Days/i)).not.toBeInTheDocument();
  });

  it("closes on Escape and returns focus to the trigger", () => {
    renderHeader();
    const trigger = screen.getByRole("button", { name: /open the snapshot calendar/i });

    openCalendar();
    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
  });

  it("does not render a calendar when the snapshot is unavailable", () => {
    render(<DashboardAnalyticsHeader role="MEMBER" overview={null} displayName="Operix User" />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByText("Snapshot date unavailable")).toBeInTheDocument();
  });
});
