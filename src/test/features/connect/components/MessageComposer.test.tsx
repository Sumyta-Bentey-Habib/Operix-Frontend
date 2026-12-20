import { act, fireEvent, render, screen } from "@testing-library/react";
import type { ComponentProps } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MessageComposer } from "@/features/connect/components/MessageComposer/MessageComposer";

const setup = (overrides: Partial<ComponentProps<typeof MessageComposer>> = {}) => {
  const props: ComponentProps<typeof MessageComposer> = {
    value: "",
    onChange: vi.fn(),
    onSend: vi.fn(),
    onTypingStart: vi.fn(),
    onTypingStop: vi.fn(),
    disabled: false,
    placeholder: "Message #operations…",
    sending: false,
    ...overrides,
  };

  render(<MessageComposer {...props} />);
  return props;
};

describe("MessageComposer", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  it("sends on Enter and leaves Shift+Enter for a new line", () => {
    const props = setup({ value: "Hello team" });
    const textarea = screen.getByLabelText("Message text");

    fireEvent.keyDown(textarea, { key: "Enter", shiftKey: true });
    expect(props.onSend).not.toHaveBeenCalled();

    fireEvent.keyDown(textarea, { key: "Enter" });
    expect(props.onSend).toHaveBeenCalledTimes(1);
    expect(props.onTypingStop).toHaveBeenCalled();
  });

  it("never sends an empty or whitespace-only message", () => {
    const props = setup({ value: "   " });

    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    fireEvent.keyDown(screen.getByLabelText("Message text"), { key: "Enter" });

    expect(props.onSend).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Send message" })).toBeDisabled();
  });

  it("reports typing while text is present and stops after the idle window", () => {
    vi.useFakeTimers();
    const props = setup({ value: "" });
    const textarea = screen.getByLabelText("Message text");

    fireEvent.change(textarea, { target: { value: "Hi" } });
    expect(props.onTypingStart).toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(2_500);
    });
    expect(props.onTypingStop).toHaveBeenCalled();
  });

  it("stops typing immediately when the text is cleared", () => {
    const props = setup({ value: "Hi" });

    fireEvent.change(screen.getByLabelText("Message text"), { target: { value: "" } });

    expect(props.onTypingStop).toHaveBeenCalled();
  });

  it("bounds the message at the backend limit", () => {
    const props = setup({ value: "" });

    fireEvent.change(screen.getByLabelText("Message text"), {
      target: { value: "a".repeat(4_500) },
    });

    const next = (props.onChange as ReturnType<typeof vi.fn>).mock.calls[0]?.[0] as string;
    expect(next).toHaveLength(4_000);
  });

  it("inserts an emoji into the current text", () => {
    const props = setup({ value: "" });

    fireEvent.click(screen.getByRole("button", { name: "Insert an emoji" }));
    fireEvent.click(screen.getByRole("button", { name: "Insert ✅" }));

    expect(props.onChange).toHaveBeenCalledWith("✅");
  });

  it("is disabled when the conversation is read-only", () => {
    setup({ disabled: true, disabledReason: "You cannot send here." });

    expect(screen.getByLabelText("Message text")).toBeDisabled();
    expect(screen.getByText("You cannot send here.")).toBeInTheDocument();
  });

  it("does not present attachments or mentions as working controls", () => {
    setup();

    expect(screen.getByTitle("Attachments are not available in this release.")).toBeInTheDocument();
    expect(screen.getByText("@").closest("[aria-disabled]")).not.toBeNull();
  });
});
