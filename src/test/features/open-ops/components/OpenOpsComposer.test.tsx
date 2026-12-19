import { fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { describe, expect, it, vi } from "vitest";
import { OpenOpsComposer } from "@/features/open-ops/components/OpenOpsComposer/OpenOpsComposer";

const setup = (overrides: Partial<ComponentProps<typeof OpenOpsComposer>> = {}) => {
  const props: ComponentProps<typeof OpenOpsComposer> = {
    value: "",
    onChange: vi.fn(),
    onSend: vi.fn(),
    onRetry: vi.fn(),
    sending: false,
    disabled: false,
    disabledReason: null,
    error: null,
    rateLimitRemaining: 0,
    ...overrides,
  };
  render(<OpenOpsComposer {...props} />);
  return props;
};

describe("OpenOpsComposer", () => {
  it("sends with Enter and leaves Shift+Enter for a newline", () => {
    const props = setup({ value: "Show overdue Tasks" });
    const textarea = screen.getByLabelText("Message Open Ops");

    fireEvent.keyDown(textarea, { key: "Enter", shiftKey: true });
    expect(props.onSend).not.toHaveBeenCalled();

    fireEvent.keyDown(textarea, { key: "Enter" });
    expect(props.onSend).toHaveBeenCalledTimes(1);
  });

  it("does not send a composing Enter event", () => {
    const props = setup({ value: "Show overdue Tasks" });
    const textarea = screen.getByLabelText("Message Open Ops");
    fireEvent.keyDown(textarea, { key: "Enter", isComposing: true });
    expect(props.onSend).not.toHaveBeenCalled();
  });

  it("disables submission for empty, whitespace-only and too-short content", () => {
    const baseProps: ComponentProps<typeof OpenOpsComposer> = {
      value: "   ",
      onChange: vi.fn(),
      onSend: vi.fn(),
      onRetry: vi.fn(),
      sending: false,
      disabled: false,
      error: null,
      rateLimitRemaining: 0,
    };
    const { rerender } = render(<OpenOpsComposer {...baseProps} />);
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();

    rerender(<OpenOpsComposer {...baseProps} value="ab" />);
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();
    expect(screen.getByText("At least 3 characters")).toBeInTheDocument();

    rerender(<OpenOpsComposer {...baseProps} value="abc" />);
    expect(screen.getByRole("button", { name: "Send message" })).toBeEnabled();
  });

  it("bounds input at 1000 characters and reports the count", () => {
    const props = setup({ value: "a".repeat(1000) });
    const textarea = screen.getByLabelText("Message Open Ops");
    expect(screen.getByText("1000/1000")).toBeInTheDocument();

    fireEvent.change(textarea, { target: { value: "b".repeat(1500) } });
    const next = (props.onChange as ReturnType<typeof vi.fn>).mock.calls[0]?.[0] as string;
    expect(next).toHaveLength(1000);
  });

  it("disables sending while pending and exposes an accessible pending state", () => {
    setup({ value: "Show overdue Tasks", sending: true });
    expect(screen.getByLabelText("Message Open Ops")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();
    expect(screen.getByText("Waiting for Open Ops…")).toBeInTheDocument();
  });

  it("shows a disable reason without redundant advisory or supported-data copy", () => {
    setup({ disabled: true, disabledReason: "Loading conversation history…" });
    expect(screen.getByLabelText("Message Open Ops")).toBeDisabled();
    expect(screen.queryByText(/advisory and read-only/i)).toBeNull();
    expect(screen.queryByText(/Supported data:/i)).toBeNull();
    expect(
      screen.queryByText(
        "Open Ops is advisory and read-only. Answers use only authorized Operix data and never change records.",
      ),
    ).toBeNull();
    expect(
      screen.queryByText("Supported data: Task queries and current Operations Snapshot."),
    ).toBeNull();
    expect(screen.getAllByText("Loading conversation history…").length).toBeGreaterThan(0);
  });

  it("shows send failure with a retry action while draft stays in the textarea", () => {
    const props = setup({
      value: "Retry this draft",
      error: "Open Ops took too long to answer. Try a shorter question or try again.",
    });

    expect(screen.getByRole("alert")).toHaveTextContent("Open Ops took too long");
    fireEvent.click(screen.getByRole("button", { name: "Retry sending" }));
    expect(props.onRetry).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText("Message Open Ops")).toHaveValue("Retry this draft");
  });

  it("respects the throttling countdown", () => {
    const props = setup({
      value: "Show overdue Tasks",
      error: "You have reached the Open Ops message limit. Try again in 30 seconds.",
      rateLimitRemaining: 30,
    });

    expect(screen.getByText("You can try again in 30s.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Retry sending" })).toBeDisabled();
    fireEvent.keyDown(screen.getByLabelText("Message Open Ops"), { key: "Enter" });
    expect(props.onSend).not.toHaveBeenCalled();
  });
});
