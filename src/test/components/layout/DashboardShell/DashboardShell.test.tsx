import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { DashboardShell } from "@/components/layout/DashboardShell";
import { useOpenAskOperix } from "@/components/layout/DashboardShell/ask-operix-context";

/**
 * Application shell (UI-D02-B).
 *
 * Proves the shell now mounts the sidebar instead of the horizontal navigation
 * bar, keeps the utility controls wired, and that a stale `activeTab` value can
 * no longer override the URL.
 */

const mocks = vi.hoisted(() => ({
  role: "ADMIN" as "SUPER_ADMIN" | "ADMIN" | "MEMBER",
  pathname: "/dashboard",
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => mocks.pathname,
  useRouter: () => ({ replace: mocks.replace, push: vi.fn() }),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    viewer: {
      userId: "viewer-1",
      role: mocks.role,
      status: "ACTIVE",
      scope: { type: "ADMIN", teamIds: ["team-1"] },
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
  AskOperixPanel: ({ open }: { open: boolean }) => (open ? <div>Ask Operix panel open</div> : null),
}));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.role = "ADMIN";
  mocks.pathname = "/dashboard";
});

describe("DashboardShell mounting", () => {
  it("mounts the sidebar navigation and the page content", () => {
    render(
      <DashboardShell>
        <p>Page content</p>
      </DashboardShell>,
    );

    expect(screen.getByRole("navigation", { name: "Main navigation sidebar" })).toBeInTheDocument();
    expect(screen.getByRole("main")).toHaveTextContent("Page content");
  });

  it("no longer renders the horizontal navigation", () => {
    render(
      <DashboardShell>
        <p>Page content</p>
      </DashboardShell>,
    );

    expect(screen.queryByRole("navigation", { name: "Top navigation tabs" })).toBeNull();
    expect(screen.queryByRole("button", { name: "People management menu" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Operations menu" })).toBeNull();
    expect(screen.getAllByRole("navigation")).toHaveLength(1);
  });

  it("renders the utility controls exactly once", () => {
    render(
      <DashboardShell>
        <p>Page content</p>
      </DashboardShell>,
    );

    expect(screen.getAllByRole("button", { name: "Ask Operix" })).toHaveLength(1);
    expect(screen.getAllByRole("link", { name: "User Guide" })).toHaveLength(1);
    expect(screen.getByRole("button", { name: "Notifications" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "User Profile Menu" })).toBeInTheDocument();
  });

  it("renders the welcome header by default and omits it when hidden", () => {
    const { rerender } = render(
      <DashboardShell>
        <p>Page content</p>
      </DashboardShell>,
    );
    expect(screen.getByRole("heading", { name: /Welcome Back,/ })).toBeInTheDocument();

    rerender(
      <DashboardShell hideHeader>
        <p>Page content</p>
      </DashboardShell>,
    );
    expect(screen.queryByRole("heading", { name: /Welcome Back,/ })).toBeNull();
  });

  it("renders a supplied header instead of the default one", () => {
    render(
      <DashboardShell header={<h2>Custom header</h2>}>
        <p>Page content</p>
      </DashboardShell>,
    );

    expect(screen.getByRole("heading", { name: "Custom header" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /Welcome Back,/ })).toBeNull();
  });

  it("renders without hydration errors", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => undefined);

    render(
      <DashboardShell>
        <p>Page content</p>
      </DashboardShell>,
    );

    const hydrationMessages = consoleError.mock.calls
      .map((call) => String(call[0]))
      .filter((message) => /hydrat|did not match/i.test(message));
    expect(hydrationMessages).toEqual([]);

    consoleError.mockRestore();
  });
});

describe("DashboardShell active destination", () => {
  it("lets the pathname decide when activeTab disagrees", () => {
    mocks.pathname = "/kpi";
    render(
      <DashboardShell activeTab="tasks">
        <p>Page content</p>
      </DashboardShell>,
    );

    const nav = screen.getByRole("navigation", { name: "Main navigation sidebar" });

    expect(within(nav).getByRole("link", { name: "KPIs" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Tasks" })).not.toHaveAttribute("aria-current");
  });

  it("does not highlight Dashboard on a page without a destination", () => {
    mocks.pathname = "/notifications";
    render(
      <DashboardShell activeTab="dashboard">
        <p>Page content</p>
      </DashboardShell>,
    );

    const nav = screen.getByRole("navigation", { name: "Main navigation sidebar" });
    const current = within(nav)
      .getAllByRole("link")
      .filter((link) => link.getAttribute("aria-current") === "page");

    expect(current).toHaveLength(0);
  });
});

describe("DashboardShell mobile navigation", () => {
  it("opens the drawer from the header and hides the background from assistive tech", () => {
    render(
      <DashboardShell>
        <p>Page content</p>
      </DashboardShell>,
    );

    expect(screen.getByRole("main")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Open navigation menu" }));

    expect(screen.getByRole("dialog", { name: "Navigation menu" })).toBeInTheDocument();
    expect(screen.queryByRole("main")).toBeNull();
    expect(screen.queryByRole("banner")).toBeNull();
    expect(screen.getAllByRole("navigation")).toHaveLength(1);
  });

  it("closes the drawer with Escape and restores the background", () => {
    render(
      <DashboardShell>
        <p>Page content</p>
      </DashboardShell>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Open navigation menu" }));
    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(screen.getByRole("banner")).toBeInTheDocument();
  });
});

describe("DashboardShell inert background", () => {
  /**
   * `inert` behaviour itself is browser-only; jsdom never blocks focus. These
   * assertions lock the attribute contract and the DOM placement that makes
   * the browser behaviour correct.
   */
  it("makes the background inert while the drawer is open and restores it after", () => {
    render(
      <DashboardShell>
        <p>Page content</p>
      </DashboardShell>,
    );

    const contentWrapper = screen.getByRole("main").parentElement;
    expect(contentWrapper).not.toBeNull();
    expect(contentWrapper).not.toHaveAttribute("inert");

    const main = screen.getByRole("main");
    const opener = screen.getByRole("button", { name: "Open navigation menu" });
    const askOperix = screen.getByRole("button", { name: "Ask Operix" });
    const guide = screen.getByRole("link", { name: "User Guide" });

    fireEvent.click(opener);

    const dialog = screen.getByRole("dialog", { name: "Navigation menu" });

    expect(contentWrapper).toHaveAttribute("inert");
    expect(contentWrapper).toHaveAttribute("aria-hidden", "true");

    // The hidden desktop rail and the utility controls must not compete with
    // the mobile drawer's only accessible support controls.
    const rail = document.getElementById("app-sidebar-rail");
    expect(rail).toHaveAttribute("aria-hidden", "true");
    expect(askOperix.closest("#app-sidebar-rail")).toBe(rail);
    expect(guide.closest("#app-sidebar-rail")).toBe(rail);
    expect(within(dialog).getByRole("button", { name: "Ask Operix" })).toBeInTheDocument();
    expect(within(dialog).getByRole("link", { name: "User Guide" })).toHaveAttribute(
      "href",
      "/guide",
    );
    expect(main.closest("[inert]")).toBe(contentWrapper);

    // The drawer itself must never be inert, or it would trap nothing and
    // swallow its own interaction.
    expect(dialog.closest("[inert]")).toBeNull();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(contentWrapper).not.toHaveAttribute("inert");
    expect(contentWrapper).not.toHaveAttribute("aria-hidden");
  });

  it("mounts no floating shortcut and keeps Todo List in the navigation", () => {
    render(
      <DashboardShell>
        <p>Page content</p>
      </DashboardShell>,
    );

    expect(screen.queryByRole("button", { name: "Todo list" })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Todo List" })).toHaveAttribute("href", "/todos");
  });

  it("lets page content open the shell's assistant panel", () => {
    const Consumer = () => {
      const open = useOpenAskOperix();
      return (
        <button type="button" onClick={() => open?.()}>
          Page assistant action
        </button>
      );
    };
    render(
      <DashboardShell>
        <Consumer />
      </DashboardShell>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Page assistant action" }));
    expect(screen.getByText("Ask Operix panel open")).toBeInTheDocument();
  });
});

describe("DashboardShell Ask Operix integration", () => {
  it("opens the existing assistant from the mobile support section and closes the drawer", () => {
    render(
      <DashboardShell>
        <p>Page content</p>
      </DashboardShell>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Open navigation menu" }));
    const drawer = screen.getByRole("dialog", { name: "Navigation menu" });
    fireEvent.click(within(drawer).getByRole("button", { name: "Ask Operix" }));

    expect(screen.queryByRole("dialog", { name: "Navigation menu" })).not.toBeInTheDocument();
    expect(screen.getByText("Ask Operix panel open")).toBeInTheDocument();
  });

  it("opens the panel through the header control", () => {
    render(
      <DashboardShell>
        <p>Page content</p>
      </DashboardShell>,
    );

    expect(screen.queryByText("Ask Operix panel open")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Ask Operix" }));

    expect(screen.getByText("Ask Operix panel open")).toBeInTheDocument();
  });
});

describe("DashboardShell header integration (UI-D03-A)", () => {
  it("renders exactly one banner, above the content column", () => {
    render(
      <DashboardShell>
        <p>Page content</p>
      </DashboardShell>,
    );

    const banners = screen.getAllByRole("banner");
    expect(banners).toHaveLength(1);

    const banner = banners[0];
    const main = screen.getByRole("main");

    // The header is a sibling of <main>, not a child of it and not part of the
    // sidebar landmark, so each region keeps its own semantics.
    expect(banner.parentElement).toBe(main.parentElement);
    expect(banner.compareDocumentPosition(main) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it("keeps the header outside the sidebar navigation landmark", () => {
    render(
      <DashboardShell>
        <p>Page content</p>
      </DashboardShell>,
    );

    const nav = screen.getByRole("navigation", { name: "Main navigation sidebar" });
    expect(nav.querySelector("header")).toBeNull();
  });

  it("shows the current destination in the header", () => {
    mocks.pathname = "/kpi";

    render(
      <DashboardShell activeTab="tasks">
        <p>Page content</p>
      </DashboardShell>,
    );

    expect(screen.getByTestId("page-context-label")).toHaveTextContent("KPIs");
  });

  it("keeps the header visible for a destination without a sidebar entry", () => {
    mocks.pathname = "/notifications";

    render(
      <DashboardShell>
        <p>Page content</p>
      </DashboardShell>,
    );

    expect(screen.getByTestId("page-context-label")).toHaveTextContent("Notifications");
    expect(screen.getByRole("banner")).toBeInTheDocument();
  });
});
