import { createRef, type ComponentProps } from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { UtilityHeader } from "@/components/layout/UtilityHeader";

/**
 * Utility header (UI-D02-B).
 *
 * The navigation links moved to the sidebar. This suite protects the controls
 * that stayed in the header, including the User Guide destination, and pins
 * the absence of the retired Ask Operix launcher.
 */

const mocks = vi.hoisted(() => ({
  role: "MEMBER" as "SUPER_ADMIN" | "ADMIN" | "MEMBER",
  pathname: "/dashboard",
  // A realistic viewer identifier: the header must never surface it as a name.
  viewerId: "1f0f9c1e-6c1a-4a4b-9a67-1f0f9c1e6c1a",
  replace: vi.fn(),
  signOut: vi.fn(),
  profile: { name: "Operix User", email: "user@example.test", image: null } as {
    name: string | null;
    email: string;
    image: string | null;
  } | null,
}));

vi.mock("next/navigation", () => ({
  usePathname: () => mocks.pathname,
  useRouter: () => ({ replace: mocks.replace, push: vi.fn() }),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    viewer: {
      userId: mocks.viewerId,
      role: mocks.role,
      status: "ACTIVE",
      scope:
        mocks.role === "SUPER_ADMIN"
          ? { type: "GLOBAL" }
          : mocks.role === "ADMIN"
            ? { type: "ADMIN", teamIds: ["team-1"] }
            : { type: "MEMBER", teamId: "team-1" },
    },
    profile: mocks.profile,
    signOut: mocks.signOut,
  }),
}));

vi.mock("@/features/notifications", () => ({
  NotificationBell: () => <button type="button">Notifications</button>,
}));

vi.mock("@/components/layout/ThemeToggle", () => ({
  ThemeToggle: () => <button type="button">Theme</button>,
}));

const renderHeader = (overrides: Partial<ComponentProps<typeof UtilityHeader>> = {}) => {
  const onOpenMobileNav = vi.fn();
  const menuButtonRef = createRef<HTMLButtonElement>();

  const result = render(
    <UtilityHeader
      activeTabId="dashboard"
      onOpenMobileNav={onOpenMobileNav}
      mobileOpen={false}
      menuButtonRef={menuButtonRef}
      {...overrides}
    />,
  );

  return { ...result, onOpenMobileNav };
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.role = "MEMBER";
  mocks.pathname = "/dashboard";
  mocks.profile = { name: "Operix User", email: "user@example.test", image: null };
  mocks.signOut.mockResolvedValue(undefined);
});

describe("UtilityHeader navigation after the shell change", () => {
  it("renders no navigation landmark and no navigation links", () => {
    renderHeader();

    expect(screen.queryByRole("navigation")).toBeNull();
    expect(screen.queryByRole("link", { name: "Dashboard" })).toBeNull();
    expect(screen.queryByRole("link", { name: "Tasks" })).toBeNull();
  });

  it("renders the banner landmark", () => {
    renderHeader();

    expect(screen.getByRole("banner")).toBeInTheDocument();
  });
});

describe("UtilityHeader utility controls", () => {
  it("does not render the retired Ask Operix launcher", () => {
    renderHeader();

    expect(screen.queryByRole("button", { name: "Ask Operix" })).toBeNull();
    expect(screen.queryByText(/Ask Operix/i)).toBeNull();
  });

  it("hides the standalone User Guide control when support lives in the sidebar", () => {
    renderHeader({ supportInSidebar: true });

    expect(screen.queryByRole("link", { name: "User Guide" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Ask Operix" })).toBeNull();
  });

  it("keeps a single User Guide destination", () => {
    renderHeader();

    const guides = screen.getAllByRole("link", { name: "User Guide" });
    expect(guides).toHaveLength(1);
    expect(guides[0]).toHaveAttribute("href", "/guide");
  });

  it("marks the Guide destination as current on /guide", () => {
    mocks.pathname = "/guide";
    renderHeader();

    expect(screen.getByRole("link", { name: "User Guide" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("does not mark the Guide destination as current elsewhere", () => {
    renderHeader();

    expect(screen.getByRole("link", { name: "User Guide" })).not.toHaveAttribute("aria-current");
  });

  it.each(["SUPER_ADMIN", "ADMIN", "MEMBER"] as const)(
    "exposes notifications, theme and profile to %s",
    (role) => {
      mocks.role = role;
      renderHeader();

      expect(screen.getByRole("button", { name: "Notifications" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "Theme" })).toBeInTheDocument();
      expect(screen.getByRole("button", { name: "User Profile Menu" })).toBeInTheDocument();
    },
  );
});

describe("UtilityHeader mobile menu trigger", () => {
  it("is labelled and collapsed, and does not advertise a drawer that is not mounted", () => {
    const { onOpenMobileNav } = renderHeader();

    const trigger = screen.getByRole("button", { name: "Open navigation menu" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).not.toHaveAttribute("aria-controls");

    fireEvent.click(trigger);
    expect(onOpenMobileNav).toHaveBeenCalledOnce();
  });

  it("advertises the drawer id only while the drawer exists", () => {
    renderHeader({ mobileOpen: true });

    const trigger = screen.getByRole("button", { name: "Open navigation menu" });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveAttribute("aria-controls", "app-mobile-navigation");
  });
});

describe("UtilityHeader profile and account actions", () => {
  it("opens the profile menu with the signed-in identity", () => {
    renderHeader();

    const trigger = screen.getByRole("button", { name: "User Profile Menu" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).not.toHaveAttribute("aria-controls");

    fireEvent.click(trigger);

    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(trigger).toHaveAttribute("aria-controls", "app-profile-menu");

    const menu = screen.getByRole("menu", { name: "User Profile Menu" });
    const popup = menu.parentElement;
    expect(popup).not.toBeNull();
    expect(popup).toHaveTextContent("Operix User");
    expect(popup).toHaveTextContent("user@example.test");
    expect(popup).toHaveTextContent("Member / Staff");
  });

  it("keeps only menuitems as direct children of the menu", () => {
    renderHeader();

    fireEvent.click(screen.getByRole("button", { name: "User Profile Menu" }));

    const menu = screen.getByRole("menu", { name: "User Profile Menu" });
    const children = Array.from(menu.children);

    expect(children.length).toBeGreaterThan(0);
    children.forEach((child) => expect(child).toHaveAttribute("role", "menuitem"));
    expect(within(menu).getAllByRole("menuitem")).toHaveLength(2);
  });

  it("logs out and redirects to the login page", async () => {
    renderHeader();

    fireEvent.click(screen.getByRole("button", { name: "User Profile Menu" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Log out" }));

    await waitFor(() => expect(mocks.signOut).toHaveBeenCalledOnce());
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/login"));
  });

  it("surfaces a logout failure without navigating away", async () => {
    mocks.signOut.mockRejectedValue(new Error("Session could not be closed"));
    renderHeader();

    fireEvent.click(screen.getByRole("button", { name: "User Profile Menu" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Log out" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Session could not be closed");
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("closes the profile menu on Escape", () => {
    renderHeader();

    fireEvent.click(screen.getByRole("button", { name: "User Profile Menu" }));
    expect(screen.getByRole("menu", { name: "User Profile Menu" })).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("menu")).toBeNull();
  });
});

describe("UtilityHeader account menu destinations", () => {
  const openMenu = (): void => {
    fireEvent.click(screen.getByRole("button", { name: "User Profile Menu" }));
  };
  const items = (): HTMLElement[] =>
    within(screen.getByRole("menu", { name: "User Profile Menu" })).getAllByRole("menuitem");

  it("offers My Profile directly above Log out", () => {
    renderHeader();
    openMenu();

    expect(items().map((item) => item.textContent?.trim())).toEqual(["My Profile", "Log out"]);
  });

  it("points My Profile at the existing profile route", () => {
    renderHeader();
    openMenu();

    const link = screen.getByRole("menuitem", { name: "My Profile" });
    expect(link).toHaveAttribute("href", "/profile");
    expect(link.tagName).toBe("A");
  });

  it.each(["SUPER_ADMIN", "ADMIN", "MEMBER"] as const)(
    "exposes My Profile to %s without role gating",
    (role) => {
      mocks.role = role;
      renderHeader();
      openMenu();

      expect(screen.getByRole("menuitem", { name: "My Profile" })).toHaveAttribute(
        "href",
        "/profile",
      );
      expect(screen.getByRole("menuitem", { name: "Log out" })).toBeInTheDocument();
    },
  );

  it("marks My Profile as the current page on /profile", () => {
    mocks.pathname = "/profile";
    renderHeader();
    openMenu();

    expect(screen.getByRole("menuitem", { name: "My Profile" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("does not mark My Profile as current elsewhere", () => {
    renderHeader();
    openMenu();

    expect(screen.getByRole("menuitem", { name: "My Profile" })).not.toHaveAttribute(
      "aria-current",
    );
  });

  it("closes the menu when My Profile is chosen without ending the session", () => {
    renderHeader();
    openMenu();

    const link = screen.getByRole("menuitem", { name: "My Profile" });
    // jsdom cannot follow a link to another document. Cancelling the default
    // navigation keeps the log clean while the component's own click handler,
    // which is what closes the menu, still runs.
    link.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(link);

    expect(screen.queryByRole("menu")).toBeNull();
    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it("returns focus to the trigger when My Profile is chosen on /profile", () => {
    mocks.pathname = "/profile";
    renderHeader();
    openMenu();

    const link = screen.getByRole("menuitem", { name: "My Profile" });
    link.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(link);

    // The route does not change here, so the menu must not drop focus to <body>.
    expect(screen.queryByRole("menu")).toBeNull();
    expect(screen.getByRole("button", { name: "User Profile Menu" })).toHaveFocus();
  });
});

describe("UtilityHeader profile menu keyboard model", () => {
  const trigger = (): HTMLElement => screen.getByRole("button", { name: "User Profile Menu" });
  const menu = (): HTMLElement => screen.getByRole("menu", { name: "User Profile Menu" });
  const items = (): HTMLElement[] => within(menu()).getAllByRole("menuitem");

  it("opens on ArrowDown and moves focus to the first menu item", () => {
    renderHeader();

    fireEvent.keyDown(trigger(), { key: "ArrowDown" });

    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(items()[0]).toHaveFocus();
  });

  it("opens on ArrowUp and moves focus to the last menu item", () => {
    renderHeader();

    fireEvent.keyDown(trigger(), { key: "ArrowUp" });

    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(items()[items().length - 1]).toHaveFocus();
  });

  it("wraps with ArrowDown and ArrowUp inside the menu", () => {
    renderHeader();

    fireEvent.keyDown(trigger(), { key: "ArrowDown" });
    const first = items()[0];
    const last = items()[items().length - 1];
    expect(first).toHaveTextContent("My Profile");
    expect(last).toHaveTextContent("Log out");

    fireEvent.keyDown(first, { key: "ArrowDown" });
    expect(last).toHaveFocus(); // wraps forward from the last item

    fireEvent.keyDown(last, { key: "ArrowDown" });
    expect(first).toHaveFocus(); // wraps back to the first item

    fireEvent.keyDown(first, { key: "ArrowUp" });
    expect(last).toHaveFocus();
  });

  it("supports Home and End", () => {
    renderHeader();

    fireEvent.keyDown(trigger(), { key: "ArrowDown" });

    fireEvent.keyDown(menu(), { key: "End" });
    expect(items()[items().length - 1]).toHaveFocus();

    fireEvent.keyDown(menu(), { key: "Home" });
    expect(items()[0]).toHaveFocus();
  });

  it("keeps focus on the trigger when ArrowDown is pressed while already open", () => {
    renderHeader();

    fireEvent.click(trigger());
    fireEvent.keyDown(trigger(), { key: "ArrowDown" });

    expect(items()[0]).toHaveFocus();
  });

  it("restores focus to the trigger when Escape closes from a menu item", () => {
    renderHeader();

    fireEvent.keyDown(trigger(), { key: "ArrowDown" });
    const item = items()[0];
    expect(item).toHaveFocus();

    fireEvent.keyDown(item, { key: "Escape" });

    expect(screen.queryByRole("menu")).toBeNull();
    expect(trigger()).toHaveFocus();
    expect(document.body).not.toHaveFocus();
  });

  it("restores focus to the trigger when Escape closes while focus is inside the menu", () => {
    renderHeader();

    fireEvent.keyDown(trigger(), { key: "ArrowDown" });
    fireEvent.keyDown(menu(), { key: "Escape" });

    expect(screen.queryByRole("menu")).toBeNull();
    expect(trigger()).toHaveFocus();
  });

  it("closes on Tab so focus leaves the menu naturally", () => {
    renderHeader();

    fireEvent.keyDown(trigger(), { key: "ArrowDown" });
    fireEvent.keyDown(items()[0], { key: "Tab" });

    expect(screen.queryByRole("menu")).toBeNull();
  });
});

describe("UtilityHeader page context", () => {
  const pageLabel = (): HTMLElement | null => screen.queryByTestId("page-context-label");

  it.each([
    ["/tasks", "Tasks"],
    ["/kpi", "KPIs"],
    ["/reports", "Reports"],
    ["/members", "Members"],
    ["/teams", "Teams"],
    ["/inventory", "Inventory"],
    ["/documents", "Documents"],
    ["/todos", "Todo List"],
    ["/activity", "Activity Feed"],
    ["/notifications", "Notifications"],
    ["/guide", "User Guide"],
  ])("labels %s as %s", (pathname, expected) => {
    mocks.pathname = pathname;
    renderHeader();

    expect(pageLabel()).toHaveTextContent(expected);
  });

  it("omits the context label on the self-titled Dashboard route", () => {
    mocks.pathname = "/dashboard";
    renderHeader();

    // The page greets the viewer with its own h1; a "Dashboard" chip directly
    // above it was the same word twice (UI-D05-VP1).
    expect(pageLabel()).toBeNull();
  });

  it("suppresses the label for the normalized Dashboard route only", () => {
    mocks.pathname = "/dashboard/?tab=workload";
    renderHeader();

    expect(pageLabel()).toBeNull();
  });

  it("resolves a dynamic route to its destination instead of the identifier", () => {
    mocks.pathname = "/tasks/1f0f9c1e-6c1a-4a4b-9a67-1f0f9c1e6c1a";
    renderHeader();

    expect(pageLabel()).toHaveTextContent("Tasks");
    expect(document.body).not.toHaveTextContent("1f0f9c1e");
  });

  it("renders no page context for an unknown route rather than inventing one", () => {
    mocks.pathname = "/unknown-route";
    renderHeader();

    expect(pageLabel()).toBeNull();
  });
});

describe("UtilityHeader identity hydration", () => {
  const trigger = (): HTMLElement => screen.getByRole("button", { name: "User Profile Menu" });

  it("never prints the viewer id while the profile is loading", () => {
    mocks.profile = null;
    renderHeader();

    expect(trigger()).toHaveAttribute("data-identity-state", "loading");
    expect(screen.getByText("Loading profile")).toBeInTheDocument();
    expect(document.body).not.toHaveTextContent(mocks.viewerId);
  });

  it("keeps the viewer role visible while the name is still loading", () => {
    mocks.profile = null;
    mocks.role = "ADMIN";
    renderHeader();

    expect(screen.getByText("Admin")).toBeInTheDocument();
  });

  it("replaces the skeleton with the profile name once hydrated", () => {
    renderHeader();

    expect(trigger()).toHaveAttribute("data-identity-state", "ready");
    expect(screen.queryByText("Loading profile")).toBeNull();
    expect(screen.getByText("Operix User")).toBeInTheDocument();
  });

  it("keeps identifier fallbacks out of the profile menu", () => {
    mocks.profile = null;
    renderHeader();

    fireEvent.click(trigger());

    const menu = screen.getByRole("menu", { name: "User Profile Menu" });
    const popup = menu.parentElement;
    expect(popup).not.toBeNull();
    expect(popup).not.toHaveTextContent(mocks.viewerId);
    expect(within(popup as HTMLElement).getByText("Loading profile")).toBeInTheDocument();
  });
});

describe("UtilityHeader shell structure", () => {
  it("is the single banner landmark and contains no navigation", () => {
    renderHeader();

    expect(screen.getAllByRole("banner")).toHaveLength(1);
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("declares which regions collapse at narrow widths", () => {
    mocks.pathname = "/tasks";
    renderHeader();

    const trigger = screen.getByRole("button", { name: "Open navigation menu" });
    expect(trigger).toHaveAttribute("data-header-visibility", "mobile");

    const brand = screen.getByText("Operix").parentElement;
    expect(brand).toHaveAttribute("data-header-visibility", "mobile");

    const context = screen.getByTestId("page-context-label").parentElement;
    expect(context).toHaveAttribute("data-header-visibility", "tablet-up");
  });

  it("renders exactly one of each utility control", () => {
    renderHeader();

    expect(screen.queryByRole("button", { name: "Ask Operix" })).toBeNull();
    expect(screen.getAllByRole("link", { name: "User Guide" })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "Notifications" })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "Theme" })).toHaveLength(1);
    expect(screen.getAllByRole("button", { name: "User Profile Menu" })).toHaveLength(1);
  });
});
