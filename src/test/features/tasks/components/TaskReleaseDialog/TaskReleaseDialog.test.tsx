import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { TaskReleaseDialog } from "@/features/tasks/components/TaskReleaseDialog";

describe("TaskReleaseDialog", () => {
  it("explains that responsibility is given up, not reassigned", () => {
    render(<TaskReleaseDialog open pending={false} onConfirm={vi.fn()} onClose={vi.fn()} />);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByText("Release this Task")).toBeInTheDocument();
    expect(screen.getByText(/no longer be responsible for it/i)).toBeInTheDocument();
  });

  it("confirms once and blocks repeat submits while pending", () => {
    const onConfirm = vi.fn();
    const { rerender } = render(
      <TaskReleaseDialog open pending={false} onConfirm={onConfirm} onClose={vi.fn()} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Release" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);

    rerender(<TaskReleaseDialog open pending onConfirm={onConfirm} onClose={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled();
  });

  it("cancels without confirming", () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    render(<TaskReleaseDialog open pending={false} onConfirm={onConfirm} onClose={onClose} />);

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onConfirm).not.toHaveBeenCalled();
  });
});
