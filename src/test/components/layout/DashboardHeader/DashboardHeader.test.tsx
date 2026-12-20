import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardHeader } from "@/components/layout/DashboardHeader";

/**
 * Dashboard welcome heading (UI-D03-A).
 *
 * The heading previously fell back to `viewer.userId` and then to sample data,
 * so a cold route could show a UUID or a fabricated name. These tests lock the
 * two acceptable states: the real profile name, or a neutral loading skeleton.
 */

const mocks = vi.hoisted(() => ({
  profile: null as { name: string | null; email: string; image: string | null } | null,
  viewerId: "1f0f9c1e-6c1a-4a4b-9a67-1f0f9c1e6c1a",
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    viewer: { userId: mocks.viewerId, role: "MEMBER", status: "ACTIVE" },
    profile: mocks.profile,
  }),
}));

beforeEach(() => {
  mocks.profile = { name: "Avijit Dey", email: "owner@example.test", image: null };
});

describe("DashboardHeader identity", () => {
  it("greets the authenticated profile name", () => {
    render(<DashboardHeader />);

    expect(screen.getByRole("heading")).toHaveTextContent("Welcome Back, Avijit Dey");
  });

  it("never prints the viewer id while the profile is loading", () => {
    mocks.profile = null;
    render(<DashboardHeader />);

    const heading = screen.getByRole("heading");
    expect(heading).toHaveTextContent("Welcome Back,");
    expect(heading).not.toHaveTextContent(mocks.viewerId);
    expect(heading).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Loading profile")).toBeInTheDocument();
  });

  it("never falls back to the bundled sample profile", () => {
    mocks.profile = null;
    render(<DashboardHeader />);

    expect(screen.getByRole("heading")).not.toHaveTextContent("Sujon");
  });

  it("settles on the name after hydration", () => {
    mocks.profile = null;
    const { rerender } = render(<DashboardHeader />);

    expect(screen.getByText("Loading profile")).toBeInTheDocument();

    mocks.profile = { name: "Avijit Dey", email: "owner@example.test", image: null };
    rerender(<DashboardHeader />);

    expect(screen.getByRole("heading")).toHaveTextContent("Welcome Back, Avijit Dey");
    expect(screen.queryByText("Loading profile")).toBeNull();
    expect(screen.getByRole("heading")).not.toHaveAttribute("aria-busy");
  });

  it("treats a blank profile name as not hydrated", () => {
    mocks.profile = { name: "   ", email: "owner@example.test", image: null };
    render(<DashboardHeader />);

    expect(screen.getByRole("heading")).not.toHaveTextContent(mocks.viewerId);
    expect(screen.getByText("Loading profile")).toBeInTheDocument();
  });
});
