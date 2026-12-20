import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { OperixWordmark } from "@/features/home/components/OperixWordmark/OperixWordmark";
import { HOME_STRINGS } from "@/constants/home-strings";

describe("OperixWordmark", () => {
  it("renders the canonical shared LogoIcon lockup with the capitalized wordmark and tagline", () => {
    const { container } = render(<OperixWordmark size="lg" />);

    const svg = container.querySelector("svg");
    expect(svg).not.toBeNull();
    expect(svg).toHaveAttribute("viewBox", "0 0 32 32");
    expect(svg).toHaveAttribute("width", "40");
    expect(svg).toHaveAttribute("height", "40");
    expect(svg?.querySelector("rect")).toHaveAttribute("fill", "#dc2626");
    expect(svg?.querySelector("path")).toHaveAttribute("fill", "white");
    expect(svg?.querySelector("circle")).toBeNull();

    const wordmark = screen.getByText(HOME_STRINGS.brand.wordmark);
    expect(wordmark).toHaveTextContent("Operix");
    expect(wordmark).not.toHaveClass("lowercase");
    expect(wordmark).toHaveClass("font-bold");
    expect(screen.getByText(HOME_STRINGS.brand.tagline)).toHaveTextContent("Operations");
  });

  it("scales the logo mark and type for compact and medium placements", () => {
    const { container, rerender } = render(<OperixWordmark size="sm" />);
    expect(container.querySelector("svg")).toHaveAttribute("width", "26");

    rerender(<OperixWordmark size="md" />);
    expect(container.querySelector("svg")).toHaveAttribute("width", "32");
    expect(screen.getByText(HOME_STRINGS.brand.wordmark)).toHaveTextContent("Operix");
  });
});
