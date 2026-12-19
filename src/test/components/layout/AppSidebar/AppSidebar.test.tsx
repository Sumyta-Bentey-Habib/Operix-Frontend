import React, { useRef, useState } from "react";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppSidebar, SIDEBAR_COLLAPSED_STORAGE_KEY } from "@/components/layout/AppSidebar";
import type { AppSidebarProps } from "@/components/layout/AppSidebar";

/**
 * Collapsible sidebar (UI-D02-B).
 *
 * Covers the three states required by the approved shell: expanded desktop,
 * collapsed desktop and the mobile modal drawer, plus the pathname-authoritative
 * active destination that replaces the previous prop override.
 */

const mocks = vi.hoisted(() => ({
  role: "MEMBER" as "SUPER_ADMIN" | "ADMIN" | "MEMBER",
  pathname: "/dashboard",
}));

vi.mock("next/navigation", () => ({
  usePathname: () => mocks.pathname,
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    viewer: {
      userId: "viewer-1",
      role: mocks.role,
      status: "ACTIVE",
      scope:
        mocks.role === "SUPER_ADMIN"
          ? { type: "GLOBAL" }
          : mocks.role === "ADMIN"
            ? { type: "ADMIN", teamIds: ["team-1"] }
            : { type: "MEMBER", teamId: "team-1" },
    },
    profile: { name: "Operix User", email: "user@example.test", image: null },
    signOut: vi.fn(),
  }),
}));

vi.mock("@/components/layout/ThemeToggle", () => ({
  ThemeToggle: () => <button type="button">Theme</button>,
}));

const NAV_LABEL = "Main navigation sidebar";

const renderSidebar = (props: Partial<AppSidebarProps> = {}) => {
  const onCloseMobile = vi.fn();
  const result = render(<AppSidebar mobileOpen={false} onCloseMobile={onCloseMobile} {...props} />);
  return { ...result, onCloseMobile };
};

const rail = (): HTMLElement => {
  const element = document.getElementById("app-sidebar-rail");
  if (!element) throw new Error("sidebar rail not rendered");
  return element;
};

const currentLinks = (scope: HTMLElement = document.body): HTMLElement[] =>
  within(scope)
    .queryAllByRole("link")
    .filter((link) => link.getAttribute("aria-current") === "page");

const renderedHrefs = (): string[] =>
  Array.from(document.querySelectorAll("a[href]"))
    .map((anchor) => anchor.getAttribute("href"))
    .filter((href): href is string => Boolean(href));

beforeEach(() => {
  vi.clearAllMocks();
  mocks.role = "MEMBER";
  mocks.pathname = "/dashboard";
  window.localStorage.clear();
});

describe("AppSidebar navigation landmark", () => {
  it("renders exactly one navigation landmark while closed", () => {
    renderSidebar();

    expect(screen.getAllByRole("navigation")).toHaveLength(1);
    expect(screen.getByRole("navigation", { name: NAV_LABEL })).toBeInTheDocument();
  });

  it("keeps exactly one navigation landmark while the drawer is open", () => {
    renderSidebar({ mobileOpen: true });

    const landmarks = screen.getAllByRole("navigation");
    expect(landmarks).toHaveLength(1);
    expect(within(landmarks[0]).getAllByRole("link").length).toBeGreaterThan(0);
  });

  it("renders only declared destinations", () => {
    mocks.role = "SUPER_ADMIN";
    renderSidebar();

    const hrefs = new Set(renderedHrefs());

    expect([...hrefs].sort()).toEqual(
      [
        "/activity",
        "/admins",
        "/connect",
        "/dashboard",
        "/documents",
        "/guide",
        "/inventory",
        "/kpi",
        "/members",
        "/open-ops",
        "/reports",
        "/tasks",
        "/teams",
        "/todos",
      ].sort(),
    );
    expect(hrefs.has("/workspace")).toBe(false);
    expect(hrefs.has("/settings")).toBe(false);
  });
});

describe("AppSidebar role visibility", () => {
  it("gives a Member Connect through People and Operations only", () => {
    renderSidebar();

    const nav = screen.getByRole("navigation", { name: NAV_LABEL });

    expect(within(nav).getByRole("link", { name: "Dashboard" })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Tasks" })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "KPIs" })).toBeInTheDocument();
    expect(within(nav).queryByRole("link", { name: "Reports" })).toBeNull();

    expect(within(nav).getByRole("heading", { name: "People" })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Connect" })).toHaveAttribute("href", "/connect");
    expect(within(nav).queryByRole("link", { name: "Members" })).toBeNull();
    expect(within(nav).queryByRole("link", { name: "Teams" })).toBeNull();
    expect(within(nav).queryByRole("link", { name: "Admins" })).toBeNull();

    expect(within(nav).getByRole("heading", { name: "Operations" })).toBeInTheDocument();
    // RELEASE-S1: Todo List is a Super Admin/Admin destination only.
    expect(within(nav).queryByRole("link", { name: "Todo List" })).toBeNull();
  });

  it("gives an Admin People management without Admins", () => {
    mocks.role = "ADMIN";
    renderSidebar();

    const nav = screen.getByRole("navigation", { name: NAV_LABEL });

    expect(within(nav).getByRole("heading", { name: "People" })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Connect" })).toHaveAttribute("href", "/connect");
    expect(within(nav).getByRole("link", { name: "Members" })).toHaveAttribute("href", "/members");
    expect(within(nav).getByRole("link", { name: "Teams" })).toHaveAttribute("href", "/teams");
    expect(within(nav).queryByRole("link", { name: "Contacts" })).toBeNull();
    expect(within(nav).queryByRole("link", { name: "Admins" })).toBeNull();
    expect(within(nav).getByRole("link", { name: "Reports" })).toBeInTheDocument();
  });

  it("gives a Super Admin the complete People group", () => {
    mocks.role = "SUPER_ADMIN";
    renderSidebar();

    const nav = screen.getByRole("navigation", { name: NAV_LABEL });

    expect(within(nav).getByRole("link", { name: "Admins" })).toHaveAttribute("href", "/admins");
    expect(within(nav).getAllByRole("link")).toHaveLength(14);
  });

  it("places Connect immediately before Members for every role", () => {
    for (const role of ["SUPER_ADMIN", "ADMIN", "MEMBER"] as const) {
      mocks.role = role;
      const { unmount } = renderSidebar();

      const nav = screen.getByRole("navigation", { name: NAV_LABEL });
      const links = within(nav).getAllByRole("link");
      const connectIndex = links.findIndex((link) => link.textContent?.trim() === "Connect");

      expect(connectIndex, role).toBeGreaterThanOrEqual(0);
      if (role !== "MEMBER") {
        expect(links[connectIndex + 1]?.textContent?.trim(), role).toBe("Members");
      }

      unmount();
    }
  });

  it("keeps the retired Contacts destination absent for every role", () => {
    for (const role of ["SUPER_ADMIN", "ADMIN", "MEMBER"] as const) {
      mocks.role = role;
      const { unmount } = renderSidebar();

      const nav = screen.getByRole("navigation", { name: NAV_LABEL });
      expect(within(nav).queryByRole("link", { name: "Contacts" }), role).toBeNull();
      expect(renderedHrefs(), role).not.toContain("/contacts");

      unmount();
    }
  });
});

describe("AppSidebar active destination", () => {
  const ACTIVE_CASES: Array<[string, string]> = [
    ["/dashboard", "Dashboard"],
    ["/tasks", "Tasks"],
    ["/tasks/task-1", "Tasks"],
    ["/submissions/submission-1", "Tasks"],
    ["/kpi", "KPIs"],
    ["/kpi/teams/team-1", "KPIs"],
    ["/reports", "Reports"],
    ["/reports/report-1/edit", "Reports"],
    ["/members/member-1", "Members"],
    ["/teams/team-1", "Teams"],
    ["/admins/admin-1", "Admins"],
    ["/inventory/items/item-1/edit", "Inventory"],
    ["/documents", "Documents"],
    ["/todos", "Todo List"],
    ["/activity", "Activity Feed"],
    ["/guide", "User Guide"],
    ["/open-ops", "Open Ops"],
  ];

  it.each(ACTIVE_CASES)("marks %s as %s", (pathname, label) => {
    mocks.role = "SUPER_ADMIN";
    mocks.pathname = pathname;
    renderSidebar();

    const active = currentLinks(rail());
    expect(active).toHaveLength(1);
    expect(active[0]).toHaveAccessibleName(label);
  });

  it("treats /history as the Activity Feed destination without a /history entry", () => {
    mocks.role = "SUPER_ADMIN";
    mocks.pathname = "/history";
    renderSidebar();

    const active = currentLinks(rail());
    expect(active).toHaveLength(1);
    expect(active[0]).toHaveAccessibleName("Activity Feed");
    expect(active[0]).toHaveAttribute("href", "/activity");
    expect(renderedHrefs()).not.toContain("/history");
  });

  it("leaves every destination inactive on an unmapped page", () => {
    mocks.pathname = "/notifications";
    renderSidebar();

    expect(currentLinks(rail())).toHaveLength(0);
  });

  it("marks User Guide in AI & Support as active on /guide", () => {
    mocks.pathname = "/guide";
    renderSidebar();

    const active = currentLinks(rail());
    expect(active).toHaveLength(1);
    expect(active[0]).toHaveAccessibleName("User Guide");
  });

  it.each(["SUPER_ADMIN", "ADMIN", "MEMBER"] as const)(
    "exposes Open Ops then User Guide in AI & Support for %s without an Ask Operix item",
    (role) => {
      mocks.role = role;
      mocks.pathname = "/open-ops";
      renderSidebar();

      const nav = screen.getByRole("navigation", { name: NAV_LABEL });
      expect(within(nav).getByRole("heading", { name: "AI & Support" })).toBeInTheDocument();

      const link = within(nav).getByRole("link", { name: "Open Ops" });
      expect(link).toHaveAttribute("href", "/open-ops");
      expect(link).toHaveAttribute("aria-current", "page");

      const supportItems = Array.from(
        within(nav).getByRole("heading", { name: "AI & Support" }).nextElementSibling?.children ??
          [],
      ).map((item) => item.textContent?.trim());
      expect(supportItems).toEqual(["Open Ops", "User Guide"]);
      expect(within(nav).queryByRole("button", { name: "Ask Operix" })).toBeNull();
      expect(within(nav).queryByText(/Ask Operix/i)).toBeNull();
    },
  );
});

describe("AppSidebar expand / collapse", () => {
  it("defaults to expanded with visible labels and no tooltips", () => {
    renderSidebar();

    expect(rail()).toHaveAttribute("data-state", "expanded");
    expect(screen.getByRole("link", { name: "KPIs" })).not.toHaveAttribute("title");
  });

  it("collapses to a rail while preserving accessible names and tooltips", () => {
    renderSidebar();

    fireEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));

    expect(rail()).toHaveAttribute("data-state", "collapsed");
    expect(screen.getByRole("link", { name: "KPIs" })).toHaveAttribute("title", "KPIs");
    expect(screen.getByRole("link", { name: "Tasks" })).toHaveAttribute("title", "Tasks");
  });

  it("keeps group context available when collapsed", () => {
    renderSidebar();

    fireEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));

    const nav = screen.getByRole("navigation", { name: NAV_LABEL });
    expect(within(nav).getByRole("heading", { name: "Operations" })).toBeInTheDocument();
  });

  it("expands again from the collapsed state", () => {
    renderSidebar();

    fireEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    fireEvent.click(screen.getByRole("button", { name: "Expand sidebar" }));

    expect(rail()).toHaveAttribute("data-state", "expanded");
    expect(screen.getByRole("button", { name: "Collapse sidebar" })).toBeInTheDocument();
  });

  it("shows the brand caption only while expanded, without changing the link name", () => {
    const { container } = renderSidebar();

    // UI-D05-VP1: the reference brand block is a stacked wordmark.
    expect(container.querySelector("[data-sidebar-tagline]")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Operix" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));

    expect(container.querySelector("[data-sidebar-tagline]")).not.toBeInTheDocument();
    // Collapsed rail keeps the same accessible destination name.
    expect(screen.getByRole("link", { name: "Operix" })).toBeInTheDocument();
  });
});

describe("AppSidebar persisted preference", () => {
  it("writes the desktop preference when collapsed", () => {
    renderSidebar();

    fireEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));

    expect(window.localStorage.getItem(SIDEBAR_COLLAPSED_STORAGE_KEY)).toBe("true");
  });

  it("restores a persisted collapsed preference on the client", () => {
    window.localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, "true");

    renderSidebar();

    expect(rail()).toHaveAttribute("data-state", "collapsed");
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeInTheDocument();
  });

  it("keeps the server render expanded so hydration cannot mismatch", () => {
    window.localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, "true");

    const markup = renderToStaticMarkup(
      <AppSidebar mobileOpen={false} onCloseMobile={() => undefined} />,
    );

    expect(markup).toContain('data-state="expanded"');
  });
});

describe("AppSidebar mobile drawer", () => {
  it("renders no drawer while closed", () => {
    renderSidebar();

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens a labelled modal drawer and focuses the close control", () => {
    renderSidebar({ mobileOpen: true });

    const dialog = screen.getByRole("dialog", { name: "Navigation menu" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByRole("button", { name: "Close navigation menu" })).toHaveFocus();
  });

  it("dismisses on Escape", () => {
    const { onCloseMobile } = renderSidebar({ mobileOpen: true });

    fireEvent.keyDown(document, { key: "Escape" });

    expect(onCloseMobile).toHaveBeenCalledTimes(1);
  });

  it("contains keyboard focus inside the drawer", () => {
    renderSidebar({ mobileOpen: true });

    const dialog = screen.getByRole("dialog", { name: "Navigation menu" });
    // First and last focusable controls in DOM order.
    const first = within(dialog).getByRole("link", { name: "Operix" });
    const last = within(dialog).getByRole("button", { name: "Theme" });

    last.focus();
    fireEvent.keyDown(document, { key: "Tab" });
    expect(first).toHaveFocus();

    first.focus();
    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(last).toHaveFocus();
  });

  it("locks background scrolling while open", () => {
    const { unmount } = renderSidebar({ mobileOpen: true });
    expect(document.body.style.overflow).toBe("hidden");

    unmount();
    expect(document.body.style.overflow).toBe("");
  });

  it("closes after a route change", () => {
    const { onCloseMobile, rerender } = renderSidebar({ mobileOpen: true });

    mocks.pathname = "/tasks";
    rerender(<AppSidebar mobileOpen onCloseMobile={onCloseMobile} />);

    expect(onCloseMobile).toHaveBeenCalled();
  });

  it("closes when the viewport becomes desktop sized", () => {
    const listeners = new Set<(event: MediaQueryListEvent) => void>();
    const query = {
      matches: false,
      media: "(min-width: 1024px)",
      addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
        listeners.add(listener);
      },
      removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => {
        listeners.delete(listener);
      },
    };
    vi.stubGlobal("matchMedia", () => query);

    const { onCloseMobile } = renderSidebar({ mobileOpen: true });

    listeners.forEach((listener) => listener({ matches: true } as MediaQueryListEvent));

    expect(onCloseMobile).toHaveBeenCalled();

    vi.unstubAllGlobals();
  });

  it("lists the same authorized destinations as the desktop rail", () => {
    mocks.role = "ADMIN";
    renderSidebar({ mobileOpen: true });

    const dialog = screen.getByRole("dialog", { name: "Navigation menu" });
    const names = within(dialog)
      .getAllByRole("link")
      .map((link) => link.textContent?.trim())
      .filter((text): text is string => Boolean(text));

    expect(names[0]).toMatch(/^Operix/);
    expect(names.slice(1)).toEqual([
      "Dashboard",
      "Tasks",
      "KPIs",
      "Reports",
      "Connect",
      "Members",
      "Teams",
      "Inventory",
      "Documents",
      "Todo List",
      "Activity Feed",
      "Open Ops",
      "User Guide",
    ]);
    expect(within(dialog).queryByRole("button", { name: "Ask Operix" })).toBeNull();
  });
});

describe("AppSidebar desktop rail positioning", () => {
  /**
   * jsdom cannot compute sticky layout, so this suite locks the class contract
   * that produces the behaviour. Real-Chrome measurement covers the effect.
   */
  it("pins the rail to the viewport instead of stretching with the document", () => {
    renderSidebar();

    const element = rail();
    expect(element).toHaveClass("lg:sticky", "lg:top-0", "lg:h-dvh", "lg:self-start");
  });

  it("does not fall back to a fixed-position overlay hack", () => {
    renderSidebar();

    const classes = rail().className.split(/\s+/);
    expect(classes).not.toContain("fixed");
    expect(classes).not.toContain("lg:fixed");
    expect(classes).not.toContain("absolute");
  });

  it("keeps branding and the collapse control inside the pinned rail", () => {
    renderSidebar();

    const element = rail();
    expect(within(element).getByRole("link", { name: "Operix" })).toBeInTheDocument();
    expect(within(element).getByRole("button", { name: "Collapse sidebar" })).toBeInTheDocument();
  });

  it("keeps the rail navigation in its own scroll container", () => {
    renderSidebar();

    const nav = screen.getByRole("navigation", { name: NAV_LABEL });
    const scrollContainer = nav.parentElement;

    expect(scrollContainer).not.toBeNull();
    expect(scrollContainer?.className).toContain("overflow-y-auto");
    expect(scrollContainer?.className).toContain("flex-1");
  });

  it("keeps the pinned positioning intact while collapsed", () => {
    renderSidebar();

    fireEvent.click(screen.getByRole("button", { name: "Collapse sidebar" }));

    expect(rail()).toHaveClass("lg:sticky", "lg:h-dvh", "w-[72px]");
  });
});

describe("AppSidebar mobile focus restoration", () => {
  it("returns focus to the trigger after the drawer closes", () => {
    const Harness: React.FC = () => {
      const [open, setOpen] = useState(false);
      const triggerRef = useRef<HTMLButtonElement>(null);

      return (
        <>
          <button ref={triggerRef} type="button" onClick={() => setOpen(true)}>
            Open navigation menu
          </button>
          <AppSidebar
            mobileOpen={open}
            onCloseMobile={() => setOpen(false)}
            mobileTriggerRef={triggerRef}
          />
        </>
      );
    };

    render(<Harness />);

    const trigger = screen.getByRole("button", { name: "Open navigation menu" });
    fireEvent.click(trigger);

    expect(screen.getByRole("dialog", { name: "Navigation menu" })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog")).toBeNull();
    expect(trigger).toHaveFocus();
  });
});

describe("Navigation icons (UI-CAL-S1)", () => {
  const pathOf = (name: string): string => {
    const nav = screen.getByRole("navigation", { name: NAV_LABEL });
    const link = within(nav).getByRole("link", { name });
    return link.querySelector("svg path")?.getAttribute("d") ?? "";
  };

  it("draws Members and Teams with clearly different glyphs", () => {
    mocks.role = "SUPER_ADMIN";
    renderSidebar();

    const members = pathOf("Members");
    const teams = pathOf("Teams");

    // users-round vs network: two people are no longer the same shape as a
    // connected node graph, so the two destinations read apart at 20px.
    expect(members).not.toBe(teams);
    expect(members).toContain("M18 21a8 8 0 0 0-16 0");
    expect(teams).toContain("M16 16h6v6h-6z");
    expect(teams).not.toContain("M18 21a8 8 0 0 0-16 0");
  });

  it("uses the same distinct glyphs in the collapsed rail", () => {
    mocks.role = "SUPER_ADMIN";
    window.localStorage.setItem(SIDEBAR_COLLAPSED_STORAGE_KEY, "1");
    renderSidebar();

    const members = pathOf("Members");
    const teams = pathOf("Teams");

    expect(members).toContain("M18 21a8 8 0 0 0-16 0");
    expect(teams).toContain("M16 16h6v6h-6z");
  });
});
