import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TaskToggle } from "@/features/tasks/components/TaskForm/TaskToggle";

describe("TaskToggle", () => {
  it("keeps the native checkbox role and toggles from the visual track area", () => {
    const onChange = vi.fn();
    const { container } = render(
      <TaskToggle
        id="reminder-toggle"
        checked={false}
        onChange={onChange}
        label="Deadline Reminder"
      />,
    );

    const checkbox = screen.getByRole("checkbox", { name: "Deadline Reminder" });
    const label = checkbox.closest("label");
    const track = container.querySelector(
      'span.relative > span[aria-hidden="true"]:not(.pointer-events-none)',
    );

    expect(label).not.toBeNull();
    expect(track).not.toBeNull();
    expect(label?.contains(track)).toBe(true);

    fireEvent.click(track!);

    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("does not toggle when disabled", () => {
    const onChange = vi.fn();
    const { container } = render(
      <TaskToggle
        id="reminder-toggle"
        checked={false}
        onChange={onChange}
        label="Deadline Reminder"
        disabled
      />,
    );

    const track = container.querySelector(
      'span.relative > span[aria-hidden="true"]:not(.pointer-events-none)',
    );
    fireEvent.click(track!);

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByRole("checkbox", { name: "Deadline Reminder" })).toBeDisabled();
  });
});
