import { fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { ActivityDateTimeFilter } from "@/features/activities/components/ActivityFilters";
import { formatActivityLocalDateKey } from "@/features/activities/utils/activity-datetime";

const Harness = ({ initial = "" }: { initial?: string }) => {
  const [value, setValue] = useState(initial);
  return (
    <div>
      <ActivityDateTimeFilter label="From" value={value} onChange={setValue} />
      <output data-testid="value">{value}</output>
    </div>
  );
};

const valueOf = (): string => screen.getByTestId("value").textContent ?? "";

const chooseTime = (part: "hour" | "minute", optionValue: string) => {
  fireEvent.click(
    screen.getByRole("combobox", { name: `From ${part}${part === "hour" ? " (24-hour)" : ""}` }),
  );
  fireEvent.click(screen.getByRole("option", { name: optionValue }));
};

const chooseDay = (dateKey: string) => {
  fireEvent.click(screen.getByRole("button", { name: /^From date:/ }));
  const dialog = screen.getByRole("dialog", { name: "From date calendar" });
  const day = dialog.querySelector<HTMLButtonElement>(`button[data-day="${dateKey}"]`);
  expect(day).not.toBeNull();
  fireEvent.click(day as HTMLButtonElement);
};

describe("ActivityDateTimeFilter", () => {
  it("uses the shared SmoothCalendar popover instead of a native date-time input", () => {
    const { container } = render(<Harness />);

    expect(container.querySelector('input[type="datetime-local"]')).toBeNull();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    const trigger = screen.getByRole("button", { name: "From date: Any date" });
    expect(trigger).toHaveTextContent("Any date");
    expect(screen.getByRole("group", { name: "From time (24-hour)" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "From hour (24-hour)" })).toBeDisabled();
    expect(screen.getByRole("combobox", { name: "From minute" })).toBeDisabled();

    fireEvent.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "From date calendar" });
    expect(dialog.querySelector('[data-slot="calendar"]')).not.toBeNull();
    expect(within(dialog).getByText("No date selected")).toBeInTheDocument();

    // Focus moves into the shared calendar's active day so keyboard
    // navigation (arrows/PageUp/PageDown/Enter) works on open.
    const active = document.activeElement;
    expect(active).not.toBeNull();
    expect(dialog.contains(active)).toBe(true);
    expect(active?.getAttribute("data-day")).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("selects a day from SmoothCalendar and keeps minute precision editable", () => {
    render(<Harness initial="2026-12-16T09:45" />);

    expect(screen.getByRole("button", { name: /^From date: 16 Dec 2026$/ })).toBeInTheDocument();

    chooseDay("2026-12-20");
    expect(valueOf()).toBe("2026-12-20T09:45");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    chooseTime("hour", "14");
    expect(valueOf()).toBe("2026-12-20T14:45");

    chooseTime("minute", "37");
    expect(valueOf()).toBe("2026-12-20T14:37");
  });

  it("opens the minute menu with all sixty minute options", () => {
    render(<Harness initial="2026-12-16T09:45" />);

    fireEvent.click(screen.getByRole("combobox", { name: "From minute" }));
    const options = screen.getAllByRole("option");
    expect(options).toHaveLength(60);
    expect(screen.getByRole("option", { name: "01" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "59" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "45" })).toHaveAttribute("aria-selected", "true");
  });

  it("defaults a newly selected date to local 00:00 and enables time controls", () => {
    render(<Harness />);
    const todayKey = formatActivityLocalDateKey(new Date());

    chooseDay(todayKey);

    expect(valueOf()).toBe(`${todayKey}T00:00`);
    expect(screen.getByRole("combobox", { name: "From hour (24-hour)" })).toBeEnabled();
    expect(screen.getByRole("combobox", { name: "From minute" })).toBeEnabled();
  });

  it("clears the value explicitly and disables time controls again", () => {
    render(<Harness initial="2026-12-16T09:45" />);

    fireEvent.click(screen.getByRole("button", { name: "Clear From" }));

    expect(valueOf()).toBe("");
    expect(screen.getByRole("button", { name: "From date: Any date" })).toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "From hour (24-hour)" })).toBeDisabled();
  });

  it("also supports clearing from the calendar popover", () => {
    render(<Harness initial="2026-12-16T09:45" />);

    fireEvent.click(screen.getByRole("button", { name: /^From date:/ }));
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));

    expect(valueOf()).toBe("");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes the calendar on Escape and restores focus to its trigger", () => {
    render(<Harness initial="2026-12-16T09:45" />);
    const trigger = screen.getByRole("button", { name: /^From date:/ });
    trigger.focus();

    fireEvent.click(trigger);
    expect(screen.getByRole("dialog", { name: "From date calendar" })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });
});
