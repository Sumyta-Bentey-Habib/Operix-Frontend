import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { MessageReactions } from "@/features/connect/components/MessageReactions/MessageReactions";

describe("MessageReactions", () => {
  it("shows aggregate counts and the viewer's own reaction state", () => {
    render(
      <MessageReactions
        reactions={[
          { emoji: "👍", count: 3, reactedByViewer: false },
          { emoji: "❤️", count: 1, reactedByViewer: true },
        ]}
        onToggle={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: /👍 3/ })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: /❤️ 1/ })).toHaveAttribute("aria-pressed", "true");
  });

  it("toggles the clicked reaction using its own state", () => {
    const onToggle = vi.fn();

    render(
      <MessageReactions
        reactions={[
          { emoji: "👍", count: 3, reactedByViewer: false },
          { emoji: "❤️", count: 1, reactedByViewer: true },
        ]}
        onToggle={onToggle}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /👍 3/ }));
    fireEvent.click(screen.getByRole("button", { name: /❤️ 1/ }));

    expect(onToggle).toHaveBeenNthCalledWith(1, "👍", false);
    expect(onToggle).toHaveBeenNthCalledWith(2, "❤️", true);
  });

  it("opens the palette and adds a new reaction", () => {
    const onToggle = vi.fn();

    render(<MessageReactions reactions={[]} onToggle={onToggle} />);

    fireEvent.click(screen.getByRole("button", { name: "Add a reaction" }));
    fireEvent.click(screen.getByRole("button", { name: "React with ✅" }));

    expect(onToggle).toHaveBeenCalledWith("✅", false);
    expect(screen.queryByRole("group", { name: "Choose a reaction" })).toBeNull();
  });

  it("does not render zero-count reactions", () => {
    render(
      <MessageReactions
        reactions={[{ emoji: "👍", count: 0, reactedByViewer: false }]}
        onToggle={vi.fn()}
      />,
    );

    expect(screen.queryByRole("button", { name: /👍/ })).toBeNull();
  });
});
