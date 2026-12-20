import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { AuthBrand, AuthShell } from "@/features/auth/components/AuthExperience/AuthExperience";
import { AUTH_STRINGS } from "@/constants/auth-strings";

describe("AuthBrand", () => {
  it("renders the logo and wordmark as one descriptive link to the public homepage", () => {
    render(<AuthBrand />);

    const link = screen.getByRole("link", { name: AUTH_STRINGS.brand.homeLinkLabel });

    expect(link).toHaveAttribute("href", "/");
    expect(link).toHaveTextContent(AUTH_STRINGS.brand.name);
    expect(link).toHaveTextContent(AUTH_STRINGS.brand.portalSubName);
    expect(link.querySelector("svg")).not.toBeNull();
    expect(link).not.toHaveAttribute("tabindex", "-1");
    expect(link.className).toContain("cursor-pointer");
    expect(link.className).toContain("hover:opacity-90");
    expect(link.className).toContain("focus-visible:ring-2");
  });

  it("uses the homepage as the shared shell brand destination", () => {
    render(
      <AuthShell>
        <p>Auth content</p>
      </AuthShell>,
    );

    expect(screen.getByRole("link", { name: AUTH_STRINGS.brand.homeLinkLabel })).toHaveAttribute(
      "href",
      "/",
    );
  });
});
