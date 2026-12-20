import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LoadingState } from "@/components/ui/LoadingState";
import { OperixLoading } from "@/components/ui/OperixLoading";

describe("Operix loading", () => {
  it.each(["fullscreen", "section", "inline"] as const)(
    "renders a single accessible status and code-rendered %s art",
    (variant) => {
      const { container } = render(<OperixLoading message="Checking data…" variant={variant} />);

      const status = screen.getByRole("status");
      expect(status).toHaveAttribute("data-operix-loading-variant", variant);
      expect(within(status).getByText("Checking data…")).toBeVisible();
      expect(status.querySelector("[role=status], [aria-live]")).toBeNull();
      expect(container.querySelector("img, image")).toBeNull();
      expect(status.querySelector("[data-operix-loading-graphic]")).toHaveAttribute(
        "aria-hidden",
        "true",
      );
      expect(status.querySelector("svg")).toBeInTheDocument();
      expect(status.querySelector("text")?.textContent).toBe(
        variant === "inline" ? undefined : "Operix",
      );
    },
  );

  it("keeps loading contexts and skeleton mode distinct", () => {
    const { rerender } = render(<LoadingState message="Checking your session..." fullPage />);
    expect(screen.getByRole("status")).toHaveAttribute("data-operix-loading-variant", "fullscreen");

    rerender(<LoadingState message="Loading Overview..." />);
    expect(screen.getByRole("status")).toHaveAttribute("data-operix-loading-variant", "section");

    rerender(<LoadingState message="Loading Teams..." variant="inline" />);
    expect(screen.getByRole("status")).toHaveAttribute("data-operix-loading-variant", "inline");

    rerender(<LoadingState message="Loading records..." variant="skeleton" rows={2} />);
    const skeleton = screen.getByRole("status", { name: "Loading records..." });
    expect(skeleton).not.toHaveAttribute("data-operix-loading-variant");
    expect(skeleton.querySelector("svg")).toBeNull();
  });
});
