import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CalendarPopover } from "@/components/ui/SmoothCalendar";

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

const setViewport = (width: number, height: number) => {
  Object.defineProperty(window, "innerWidth", { value: width, configurable: true, writable: true });
  Object.defineProperty(window, "innerHeight", {
    value: height,
    configurable: true,
    writable: true,
  });
};

describe("CalendarPopover", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    setViewport(1024, 768);
  });

  it("constrains a short viewport without covering its trigger when keepTriggerVisible is enabled", () => {
    setViewport(800, 500);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      if (this.getAttribute("aria-haspopup") === "dialog") return makeRect(100, 300, 200, 40);
      if (this.hasAttribute("data-smooth-calendar-popover")) return makeRect(100, 0, 300, 350);
      return makeRect(0, 0, 0, 0);
    });

    render(
      <CalendarPopover
        label="Edge calendar"
        triggerContent="Open"
        triggerClassName="trigger"
        keepTriggerVisible
      >
        {() => <div className="panel-body">Calendar body</div>}
      </CalendarPopover>,
    );

    const trigger = screen.getByRole("button", { name: "Edge calendar" });
    fireEvent.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Edge calendar" });

    // Above has more room (286px) than below (146px), so the panel flips above
    // the trigger and scrolls inside the 286px cap instead of covering it.
    expect(dialog.style.maxHeight).toBe("286px");
    expect(dialog.style.top).toBe("8px");
    expect(dialog).toHaveClass("overflow-y-auto");
    const dialogRect = makeRect(
      parseFloat(dialog.style.left || "0"),
      parseFloat(dialog.style.top),
      300,
      286,
    );
    expect(dialogRect.bottom).toBeLessThanOrEqual(300);
  });

  it("preserves the default clamp/placement path for existing calendars", () => {
    setViewport(800, 500);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      if (this.getAttribute("aria-haspopup") === "dialog") return makeRect(100, 300, 200, 40);
      if (this.hasAttribute("data-smooth-calendar-popover")) return makeRect(100, 0, 300, 350);
      return makeRect(0, 0, 0, 0);
    });

    render(
      <CalendarPopover label="Default calendar" triggerContent="Open" triggerClassName="trigger">
        {() => <div>Calendar body</div>}
      </CalendarPopover>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Default calendar" }));
    const dialog = screen.getByRole("dialog", { name: "Default calendar" });
    expect(dialog.style.maxHeight).toBe("");
    expect(dialog.style.top).toBe("142px");
  });

  it("flips above the trigger when there is not enough room below", () => {
    setViewport(800, 700);
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
      this: HTMLElement,
    ) {
      if (this.getAttribute("aria-haspopup") === "dialog") return makeRect(100, 500, 200, 40);
      if (this.hasAttribute("data-smooth-calendar-popover")) return makeRect(100, 0, 300, 350);
      return makeRect(0, 0, 0, 0);
    });

    render(
      <CalendarPopover
        label="Flip calendar"
        triggerContent="Open"
        triggerClassName="trigger"
        keepTriggerVisible
      >
        {() => <div>Calendar body</div>}
      </CalendarPopover>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Flip calendar" }));
    const dialog = screen.getByRole("dialog", { name: "Flip calendar" });
    expect(dialog.style.top).toBe("144px");
    expect(dialog.style.maxHeight).toBe("");
  });
});
