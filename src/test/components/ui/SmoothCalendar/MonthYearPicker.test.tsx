import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  formatPeriodLabel,
  MonthYearPicker,
  parsePeriod,
  toPeriod,
} from "@/components/ui/SmoothCalendar";

/**
 * UI-CAL-S1 - the KPI month/year selector.
 *
 * The backend contract is a `YYYY-MM` period, so the picker must never route a
 * chosen month through `Date`/UTC conversion. These tests pin the string
 * contract and the core popover interactions.
 */

describe("period contract", () => {
  it("maps YYYY-MM to integers and back without timezone conversion", () => {
    expect(parsePeriod("2026-11")).toEqual({ year: 2026, month: 10 });
    expect(toPeriod({ year: 2026, month: 10 })).toBe("2026-11");
    expect(toPeriod({ year: 2026, month: 0 })).toBe("2026-01");
    expect(formatPeriodLabel("2026-11")).toBe("Nov 2026");
  });

  it("rejects anything that is not a valid period", () => {
    expect(parsePeriod("")).toBeNull();
    expect(parsePeriod("2026-13")).toBeNull();
    expect(parsePeriod("2026-00")).toBeNull();
    expect(parsePeriod("26-11")).toBeNull();
  });
});

describe("MonthYearPicker", () => {
  it("labels the trigger with the current period", () => {
    render(<MonthYearPicker value="2026-11" onChange={vi.fn()} label="KPI month" />);

    const trigger = screen.getByRole("button", { name: "KPI month: Nov 2026" });
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveTextContent("Nov 2026");
  });

  it("opens a twelve-month panel with the current month selected", () => {
    render(<MonthYearPicker value="2026-11" onChange={vi.fn()} label="KPI month" />);

    fireEvent.click(screen.getByRole("button", { name: "KPI month: Nov 2026" }));

    const dialog = screen.getByRole("dialog", { name: "KPI month calendar" });
    expect(within(dialog).getByText("2026")).toBeInTheDocument();
    expect(within(dialog).getAllByRole("option")).toHaveLength(12);
    expect(within(dialog).getByRole("option", { name: /^November/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(within(dialog).getByRole("option", { name: /^January/ })).toHaveAttribute(
      "aria-selected",
      "false",
    );
  });

  it("emits the backend period and closes on selection", () => {
    const onChange = vi.fn();
    render(<MonthYearPicker value="2026-11" onChange={onChange} label="KPI month" />);

    fireEvent.click(screen.getByRole("button", { name: "KPI month: Nov 2026" }));
    fireEvent.click(screen.getByRole("option", { name: /^March/ }));

    expect(onChange).toHaveBeenCalledWith("2026-03");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("navigates years and keeps the period format", () => {
    const onChange = vi.fn();
    render(<MonthYearPicker value="2026-11" onChange={onChange} label="KPI month" />);

    fireEvent.click(screen.getByRole("button", { name: "KPI month: Nov 2026" }));
    fireEvent.click(screen.getByRole("button", { name: "Next year" }));
    expect(screen.getByText("2027")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("option", { name: /^January/ }));
    expect(onChange).toHaveBeenCalledWith("2027-01");
  });

  it("respects the minimum period", () => {
    render(
      <MonthYearPicker
        value="2026-12"
        onChange={vi.fn()}
        label="Target month"
        minPeriod="2026-12"
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Target month: Dec 2026" }));
    expect(screen.getByRole("option", { name: /^November/ })).toBeDisabled();
    expect(screen.getByRole("option", { name: /^December/ })).toBeEnabled();
  });

  it("closes on Escape and returns focus to the trigger", () => {
    render(<MonthYearPicker value="2026-11" onChange={vi.fn()} label="KPI month" />);

    const trigger = screen.getByRole("button", { name: "KPI month: Nov 2026" });
    fireEvent.click(trigger);
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
  });

  it("keeps a hidden input for native form submission", () => {
    const { container } = render(
      <MonthYearPicker value="2026-11" onChange={vi.fn()} label="Target month" name="period" />,
    );

    const hidden = container.querySelector('input[type="hidden"][name="period"]');
    expect(hidden).not.toBeNull();
    expect(hidden).toHaveValue("2026-11");
  });
});
