import { fireEvent, render, screen } from "@testing-library/react";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Modal } from "@/components/ui/Modal";

interface HarnessProps {
  initialOpen?: boolean;
  pending?: boolean;
  onConfirm?: () => void;
}

const Harness = ({ initialOpen = false, pending = false, onConfirm = vi.fn() }: HarnessProps) => {
  const [open, setOpen] = useState(initialOpen);

  return (
    <div>
      <button type="button" onClick={() => setOpen(true)}>
        Open dialog
      </button>
      <ConfirmDialog
        open={open}
        title="Release this Task"
        message="Release this Task back to the available pool?"
        confirmLabel="Release"
        pending={pending}
        onConfirm={onConfirm}
        onCancel={() => setOpen(false)}
      />
    </div>
  );
};

describe("Modal accessibility", () => {
  it("moves initial focus inside the dialog", () => {
    render(<Harness initialOpen />);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toContainElement(document.activeElement as HTMLElement);
    // The safe action wins over the destructive one.
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Cancel" }));
  });

  it("contains Tab and Shift+Tab inside the dialog", () => {
    render(<Harness initialOpen />);

    const close = screen.getByRole("button", { name: "Close dialog" });
    const cancel = screen.getByRole("button", { name: "Cancel" });
    const confirm = screen.getByRole("button", { name: "Release" });

    confirm.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(document.activeElement).toBe(close);

    close.focus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(confirm);

    cancel.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    // A Tab in the middle of the dialog is left to the browser; the trap only
    // wraps at the edges, so focus must not be moved by the handler.
    expect(document.activeElement).toBe(cancel);
  });

  it("closes on Escape and restores focus to the trigger", () => {
    render(<Harness />);

    const trigger = screen.getByRole("button", { name: "Open dialog" });
    trigger.focus();
    fireEvent.click(trigger);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(document.activeElement).not.toBe(trigger);

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(document.activeElement).toBe(trigger);
  });

  it("closes on a backdrop click but not on a click inside the dialog", () => {
    const { container } = render(<Harness initialOpen />);

    fireEvent.click(screen.getByRole("dialog"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.click(container.querySelector('[role="presentation"]') as HTMLElement);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("blocks a second destructive submit while the first is pending", () => {
    const onConfirm = vi.fn();
    render(<Harness initialOpen pending onConfirm={onConfirm} />);

    const confirm = screen.getByRole("button", { name: "Saving..." });
    expect(confirm).toBeDisabled();
    fireEvent.click(confirm);
    expect(onConfirm).not.toHaveBeenCalled();

    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
  });

  it("respects an explicit child autoFocus", () => {
    render(
      <Modal open title="Edit" onClose={vi.fn()}>
        <input autoFocus aria-label="First field" />
        <button type="button">Save</button>
      </Modal>,
    );

    expect(document.activeElement).toBe(screen.getByLabelText("First field"));
  });

  it("keeps a plain Modal free of focus management regressions when closed", () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <Modal open={false} title="Closed" onClose={onClose}>
        <button type="button">Body action</button>
      </Modal>,
    );

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    rerender(
      <Modal open title="Open" onClose={onClose}>
        <button type="button">Body action</button>
      </Modal>,
    );

    expect(screen.getByRole("dialog")).toContainElement(document.activeElement as HTMLElement);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
