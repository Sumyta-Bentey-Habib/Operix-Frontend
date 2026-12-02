import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardShell } from "@/components/layout/DashboardShell";

/**
 * Shell width contract (UI-D05-VP2).
 *
 * The shell used to clamp the page to a 1600px maximum width and centre it with
 * `mx-auto`. At a 1920px viewport that meant the sidebar could collapse
 * (240px -> 72px) while the content box stayed 1536px: the page shifted left and
 * left a 156px strip of unused space on the right.
 *
 * jsdom has no layout engine, so these tests assert the *structural contract*
 * that makes the CSS resolve to `viewport - sidebar - padding`: an unbounded,
 * shrinkable content column beside a fixed-width flex sibling. The measured
 * pixel evidence comes from the browser harness recorded in the modernization
 * doc.
 */

const mocks = vi.hoisted(() => ({
  pathname: "/dashboard",
}));

vi.mock("next/navigation", () => ({
  usePathname: () => mocks.pathname,
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    viewer: {
      userId: "viewer-1",
      role: "SUPER_ADMIN",
      status: "ACTIVE",
      scope: { type: "GLOBAL" },
    },
    profile: { name: "Operix User", email: "user@example.test", image: null },
    signOut: vi.fn(),
  }),
}));

vi.mock("@/features/notifications", () => ({
  NotificationBell: () => <button type="button">Notifications</button>,
}));

vi.mock("@/components/layout/ThemeToggle", () => ({
  ThemeToggle: () => <button type="button">Theme</button>,
}));

vi.mock("@/features/todos", () => ({
  TodoFloatingButton: () => <button type="button">Todo list</button>,
}));

vi.mock("@/features/assistant", () => ({
  AskOperixPanel: () => null,
}));

const renderShell = () =>
  render(
    <DashboardShell>
      <p>Page content</p>
    </DashboardShell>,
  );

const mainEl = (): HTMLElement => document.querySelector("[data-layout-main]") as HTMLElement;
const columnEl = (): HTMLElement =>
  document.querySelector("[data-layout-content-column]") as HTMLElement;
const railEl = (): HTMLElement => document.querySelector("#app-sidebar-rail") as HTMLElement;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.pathname = "/dashboard";
  localStorage.clear();
});

describe("Shell content-region width contract", () => {
  it("keeps a full-width, shrinkable main element with no global cap", () => {
    renderShell();

    const main = mainEl();
    expect(main).not.toBeNull();
    expect(main.className).toContain("w-full");
    expect(main.className).toContain("min-w-0");

    // The retired 1600px cap and its centring are the reason collapsing the
    // sidebar released no width.
    expect(main.className).not.toMatch(/max-w-/);
    expect(main.className).not.toContain("mx-auto");
    expect(main.className).not.toContain("w-screen");
    expect(main.className).not.toContain("100vw");
  });

  it("keeps the sidebar as a fixed-width flex sibling of the content column", () => {
    renderShell();

    // The reference rail is 277px expanded; the collapsed rail remains 72px.
    expect(railEl().className).toContain("w-[277px]");
    expect(railEl().className).toContain("shrink-0");
    expect(columnEl().className).toContain("flex-1");
    expect(columnEl().className).toContain("min-w-0");
  });

  it("never bakes a width or offset onto the content from the sidebar state", () => {
    renderShell();

    const before = mainEl().className;
    const beforeStyle = mainEl().getAttribute("style");

    fireEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));

    expect(railEl()).toHaveAttribute("data-state", "collapsed");
    // Same classes, same absence of inline geometry: the browser derives the new
    // width from the flex sibling, not from a cached sidebar measurement.
    expect(mainEl().className).toBe(before);
    expect(mainEl().getAttribute("style")).toBe(beforeStyle);
    expect(mainEl().getAttribute("style")).toBeNull();
    expect(mainEl().className).not.toMatch(/(^|\s)m[lr]-/);
    expect(mainEl().className).not.toContain("translate-x");
  });

  it("returns to the same geometry when the sidebar is expanded again", () => {
    renderShell();

    const expanded = mainEl().className;
    fireEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    fireEvent.click(screen.getByRole("button", { name: "Expand sidebar" }));

    expect(railEl()).toHaveAttribute("data-state", "expanded");
    expect(mainEl().className).toBe(expanded);
  });

  it("does not narrow or shift the page when the mobile drawer opens", () => {
    renderShell();

    const before = columnEl().className;

    fireEvent.click(screen.getByRole("button", { name: "Open navigation menu" }));

    // The drawer is an overlay; the underlying column keeps identical geometry.
    expect(screen.getByRole("dialog", { name: "Navigation menu" })).toBeInTheDocument();
    expect(columnEl().className).toBe(before);
    expect(mainEl().className).not.toContain("max-w-");
  });

  it("keeps one main landmark and the sidebar navigation", () => {
    renderShell();

    expect(screen.getAllByRole("main")).toHaveLength(1);
    expect(screen.getByRole("navigation", { name: "Main navigation sidebar" })).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent("Page content");
  });
});
