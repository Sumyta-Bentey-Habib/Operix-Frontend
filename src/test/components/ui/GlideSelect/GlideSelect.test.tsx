import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GlideSelect } from "@/components/ui/GlideSelect";

const makeRect = (x: number, y: number, width: number, height: number): DOMRect =>
  ({
    x,
    y,
    top: y,
    left: x,
    right: x + width,
    bottom: y + height,
    width,
    height,
    toJSON: () => ({}),
  }) as DOMRect;

const OPTIONS = [
  { value: "", label: "All Entity Types" },
  { value: "TASK", label: "TASK" },
  { value: "TEAM", label: "TEAM" },
  { value: "REPORT", label: "REPORT" },
];

describe("GlideSelect", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders a controlled selected option and opens a portalled listbox", () => {
    render(
      <GlideSelect
        options={OPTIONS}
        value="TASK"
        onChange={vi.fn()}
        ariaLabel="Entity type"
        placeholder="Select entity"
      />,
    );

    const trigger = screen.getByRole("combobox", { name: "Entity type" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveTextContent("TASK");

    fireEvent.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const listbox = screen.getByRole("listbox", { name: "Entity type" });
    expect(listbox).toBeInTheDocument();
    expect(within(listbox).getAllByRole("option")).toHaveLength(4);
    expect(within(listbox).getByRole("option", { name: "TASK" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(trigger.getAttribute("aria-controls")).toBe(listbox.id);
  });

  it("selects an option through the controlled callback and closes", () => {
    const onChange = vi.fn();
    render(
      <GlideSelect options={OPTIONS} value="TASK" onChange={onChange} ariaLabel="Entity type" />,
    );

    fireEvent.click(screen.getByRole("combobox", { name: "Entity type" }));
    fireEvent.click(screen.getByRole("option", { name: "REPORT" }));

    expect(onChange).toHaveBeenCalledWith("REPORT", expect.objectContaining({ value: "REPORT" }));
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Entity type" })).toHaveFocus();
  });

  it("supports the default empty option as a selectable All value", () => {
    const onChange = vi.fn();
    render(
      <GlideSelect options={OPTIONS} value="TASK" onChange={onChange} ariaLabel="Entity type" />,
    );

    fireEvent.click(screen.getByRole("combobox", { name: "Entity type" }));
    fireEvent.click(screen.getByRole("option", { name: "All Entity Types" }));

    expect(onChange).toHaveBeenCalledWith(
      "",
      expect.objectContaining({ value: "", label: "All Entity Types" }),
    );
  });

  it("updates its displayed label when controlled value changes", () => {
    const Harness = () => {
      const [value, setValue] = useState("");
      return (
        <GlideSelect options={OPTIONS} value={value} onChange={setValue} ariaLabel="Entity type" />
      );
    };

    render(<Harness />);
    const trigger = screen.getByRole("combobox", { name: "Entity type" });
    expect(trigger).toHaveTextContent("All Entity Types");

    fireEvent.click(trigger);
    fireEvent.click(screen.getByRole("option", { name: "TEAM" }));
    expect(trigger).toHaveTextContent("TEAM");
  });

  it("supports keyboard open, navigation, selection, Escape and typeahead", () => {
    const onChange = vi.fn();
    render(<GlideSelect options={OPTIONS} value="" onChange={onChange} ariaLabel="Entity type" />);

    const trigger = screen.getByRole("combobox", { name: "Entity type" });
    trigger.focus();
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-activedescendant");

    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    fireEvent.keyDown(trigger, { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("TASK", expect.objectContaining({ value: "TASK" }));
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();

    fireEvent.keyDown(trigger, { key: " " });
    expect(screen.getByRole("listbox")).toBeInTheDocument();
    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();

    fireEvent.keyDown(trigger, { key: "ArrowUp" });
    const options = screen.getAllByRole("option");
    fireEvent.keyDown(trigger, { key: "End" });
    expect(trigger.getAttribute("aria-activedescendant")).toBe(options[3].id);
    fireEvent.keyDown(trigger, { key: "t" });
    expect(trigger.getAttribute("aria-activedescendant")).toBe(options[1].id);
  });

  it("closes on outside pointer-down without moving focus", () => {
    render(
      <GlideSelect options={OPTIONS} value="TASK" onChange={vi.fn()} ariaLabel="Entity type" />,
    );

    fireEvent.click(screen.getByRole("combobox", { name: "Entity type" }));
    expect(screen.getByRole("listbox")).toBeInTheDocument();

    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("flips and constrains the portalled menu in a short viewport without covering the trigger", () => {
    Object.defineProperty(window, "innerWidth", { value: 800, configurable: true, writable: true });
    Object.defineProperty(window, "innerHeight", {
      value: 400,
      configurable: true,
      writable: true,
    });
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      if (this.getAttribute("role") === "combobox") return makeRect(100, 350, 176, 32);
      if (this.hasAttribute("data-glide-select-menu")) return makeRect(100, 0, 176, 400);
      return makeRect(0, 0, 0, 0);
    });

    render(
      <GlideSelect options={OPTIONS} value="TASK" onChange={vi.fn()} ariaLabel="Entity type" />,
    );
    fireEvent.click(screen.getByRole("combobox", { name: "Entity type" }));

    const menu = document.querySelector<HTMLElement>("[data-glide-select-menu]");
    const listbox = screen.getByRole("listbox", { name: "Entity type" });
    expect(menu).not.toBeNull();
    expect(menu?.parentElement).toBe(document.body);
    expect(menu?.className).toContain("z-[1300]");
    // Above has 336px free, below only 6px; the menu flips above and scrolls
    // inside 326px list / 336px panel, ending at 344px (6px above the trigger).
    expect(menu?.style.top).toBe("8px");
    expect(menu?.style.maxHeight).toBe("336px");
    expect(listbox.style.maxHeight).toBe("326px");
    expect(parseFloat(menu?.style.top ?? "0") + 336).toBeLessThanOrEqual(350);
  });

  it("does not open while disabled and marks the trigger disabled", () => {
    render(<GlideSelect options={OPTIONS} value="" onChange={vi.fn()} ariaLabel="Hour" disabled />);

    const trigger = screen.getByRole("combobox", { name: "Hour" });
    expect(trigger).toBeDisabled();
    fireEvent.click(trigger);
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
  });

  it("closes with a pop phase and unmounts after the close transition", () => {
    vi.useFakeTimers();
    try {
      render(
        <GlideSelect options={OPTIONS} value="TASK" onChange={vi.fn()} ariaLabel="Entity type" />,
      );
      fireEvent.click(screen.getByRole("combobox", { name: "Entity type" }));
      const menu = document.querySelector<HTMLElement>("[data-glide-select-menu]");
      expect(menu?.dataset.state).toBe("open");

      fireEvent.click(screen.getByRole("option", { name: "REPORT" }));
      expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
      expect(menu?.dataset.state).toBe("closed");
      expect(menu?.getAttribute("aria-hidden")).toBe("true");
      expect(menu?.className).toContain("data-[state=closed]:duration-[120ms]");
      expect(menu?.className).toContain("motion-reduce:");

      act(() => {
        vi.advanceTimersByTime(130);
      });
      expect(document.querySelector("[data-glide-select-menu]")).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it("skips disabled options for keyboard navigation and pointer selection", () => {
    const onChange = vi.fn();
    render(
      <GlideSelect
        options={[
          { value: "TASK", label: "TASK" },
          { value: "TEAM", label: "TEAM", disabled: true },
          { value: "REPORT", label: "REPORT" },
        ]}
        value="TASK"
        onChange={onChange}
        ariaLabel="Entity type"
      />,
    );

    const trigger = screen.getByRole("combobox", { name: "Entity type" });
    fireEvent.click(trigger);
    const disabledOption = screen.getByRole("option", { name: "TEAM" });
    expect(disabledOption).toHaveAttribute("aria-disabled", "true");
    fireEvent.click(disabledOption);
    expect(onChange).not.toHaveBeenCalled();

    trigger.focus();
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(trigger.getAttribute("aria-activedescendant")).toBe(
      screen.getByRole("option", { name: "REPORT" }).id,
    );
    fireEvent.keyDown(trigger, { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("REPORT", expect.objectContaining({ value: "REPORT" }));
  });

  it("synchronizes external value updates and forwards label/description/data hooks", () => {
    const { rerender } = render(
      <>
        <label htmlFor="entity-select">Entity group</label>
        <p id="entity-hint">Choose an entity</p>
        <GlideSelect
          id="entity-select"
          options={OPTIONS}
          value="TASK"
          onChange={vi.fn()}
          ariaLabel="Entity group"
          ariaDescribedBy="entity-hint"
          triggerDataAttributes={{ "data-testid": "entity-trigger" }}
        />
      </>,
    );

    const trigger = screen.getByRole("combobox", { name: "Entity group" });
    expect(trigger).toHaveAttribute("id", "entity-select");
    expect(trigger).toHaveAttribute("aria-describedby", "entity-hint");
    expect(trigger).toHaveAttribute("data-testid", "entity-trigger");
    expect(screen.getByLabelText("Entity group")).toBe(trigger);
    expect(trigger).toHaveTextContent("TASK");

    rerender(
      <>
        <label htmlFor="entity-select">Entity group</label>
        <p id="entity-hint">Choose an entity</p>
        <GlideSelect
          id="entity-select"
          options={OPTIONS}
          value="REPORT"
          onChange={vi.fn()}
          ariaLabel="Entity group"
          ariaDescribedBy="entity-hint"
          triggerDataAttributes={{ "data-testid": "entity-trigger" }}
        />
      </>,
    );
    expect(trigger).toHaveTextContent("REPORT");
  });
});
