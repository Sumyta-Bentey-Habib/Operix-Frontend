import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ToastProvider, useToast } from "@/components/ui/Toast";

function Trigger() {
  const { showToast } = useToast();
  return (
    <button
      type="button"
      onClick={() =>
        showToast({
          title: "Task Completed Successfully!",
          message: "Great work! Your Task has been completed.",
          tone: "positive",
        })
      }
    >
      Trigger
    </button>
  );
}

describe("ToastProvider", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("announces a toast politely, deduplicates identical repeats and auto-dismisses", () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Trigger" }));
    fireEvent.click(screen.getByRole("button", { name: "Trigger" }));

    expect(screen.getAllByText("Task Completed Successfully!")).toHaveLength(1);
    expect(screen.getByText("Great work! Your Task has been completed.")).toBeInTheDocument();
    expect(
      screen.getByText("Task Completed Successfully!").closest("[data-toast]"),
    ).toHaveAttribute("data-toast-tone", "positive");

    act(() => {
      vi.advanceTimersByTime(7000);
    });
    expect(screen.queryByText("Task Completed Successfully!")).not.toBeInTheDocument();
  });

  it("dismisses manually", () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Trigger" }));
    fireEvent.click(screen.getByRole("button", { name: "Dismiss notification" }));
    expect(screen.queryByText("Task Completed Successfully!")).not.toBeInTheDocument();
  });
});
