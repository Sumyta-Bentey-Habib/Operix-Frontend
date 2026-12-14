import { readFileSync } from "node:fs";
import path from "node:path";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HeaderSearch } from "@/components/layout/UtilityHeader/HeaderSearch";
import { APP_STRINGS } from "@/constants/strings";

/**
 * Header search (UI-D05-VP3-A).
 *
 * Covers what the owner can actually do with the new control: open it from the
 * header or with Ctrl/Cmd+K, read only the destinations they are allowed to
 * open, move with the keyboard, activate a result, and get out again with focus
 * back where it started. Also pins the honesty rules - no entity results, no
 * invented loading state, no request.
 */

type Role = "SUPER_ADMIN" | "ADMIN" | "MEMBER";

const mocks = vi.hoisted(() => ({
  role: "SUPER_ADMIN" as Role,
  push: vi.fn(),
  replace: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.replace }),
  usePathname: () => "/dashboard",
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    viewer: {
      userId: `${mocks.role}-viewer`,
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

/**
 * Two explicit renderers. Passing `undefined` to a defaulted parameter would
 * silently fall back to a mock handler, which is exactly how the "action is
 * omitted" cases went wrong the first time.
 */
const renderSearch = (onAskOperix: () => void = vi.fn()) =>
  render(<HeaderSearch onAskOperix={onAskOperix} />);

/** No `onAskOperix` prop at all: the palette must then offer pages only. */
const renderBareSearch = () => render(<HeaderSearch />);

const trigger = () => screen.getByRole("button", { name: APP_STRINGS.search.triggerLabel });
const dialog = () => screen.getByRole("dialog", { name: APP_STRINGS.search.dialogTitle });
const input = () => screen.getByRole("combobox", { name: APP_STRINGS.search.dialogTitle });
const options = () => screen.queryAllByRole("option");
const optionLabels = () => options().map((option) => option.textContent?.trim() ?? "");

const openWithKeyboard = () => {
  fireEvent.keyDown(window, { key: "k", ctrlKey: true });
};

beforeEach(() => {
  vi.clearAllMocks();
  mocks.role = "SUPER_ADMIN";
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("Opening and closing", () => {
  it("renders one search trigger and no dialog until it is opened", () => {
    renderSearch();

    expect(trigger()).toHaveAttribute("aria-haspopup", "dialog");
    expect(trigger()).toHaveAttribute("aria-expanded", "false");
    expect(trigger()).toHaveAttribute("aria-keyshortcuts", "Control+K Meta+K");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens on click and moves focus into the palette input", () => {
    renderSearch();

    fireEvent.click(trigger());

    expect(dialog()).toBeInTheDocument();
    expect(trigger()).toHaveAttribute("aria-expanded", "true");
    expect(input()).toHaveFocus();
  });

  it("opens with Ctrl+K", () => {
    renderSearch();

    openWithKeyboard();

    expect(dialog()).toBeInTheDocument();
    expect(input()).toHaveFocus();
  });

  it("opens with Cmd+K", () => {
    renderSearch();

    fireEvent.keyDown(window, { key: "k", metaKey: true });

    expect(dialog()).toBeInTheDocument();
  });

  it("ignores Ctrl+K when Alt is held or another key is pressed", () => {
    renderSearch();

    fireEvent.keyDown(window, { key: "k", ctrlKey: true, altKey: true });
    fireEvent.keyDown(window, { key: "j", ctrlKey: true });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("closes on Escape and restores focus to the trigger", () => {
    renderSearch();
    fireEvent.click(trigger());

    fireEvent.keyDown(input(), { key: "Escape" });

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  it("closes on the close control and restores focus to the trigger", () => {
    renderSearch();
    fireEvent.click(trigger());

    fireEvent.click(screen.getByRole("button", { name: APP_STRINGS.search.closeLabel }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  it("does not close when the pointer presses inside the panel", () => {
    renderSearch();
    fireEvent.click(trigger());

    fireEvent.mouseDown(input());

    expect(dialog()).toBeInTheDocument();
  });

  it("closes when the pointer presses the scrim", () => {
    renderSearch();
    fireEvent.click(trigger());

    const scrim = dialog().parentElement as HTMLElement;
    fireEvent.mouseDown(scrim);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});

describe("Keyboard model", () => {
  it("moves the active row with Arrow keys and wraps at both ends", () => {
    renderSearch();
    fireEvent.click(trigger());

    const first = options()[0];
    expect(first).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(input(), { key: "ArrowDown" });
    expect(options()[1]).toHaveAttribute("aria-selected", "true");
    expect(options()[0]).toHaveAttribute("aria-selected", "false");

    fireEvent.keyDown(input(), { key: "ArrowUp" });
    expect(options()[0]).toHaveAttribute("aria-selected", "true");

    // Wrapping upwards from the first row lands on the last one.
    fireEvent.keyDown(input(), { key: "ArrowUp" });
    expect(options().at(-1)).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(input(), { key: "ArrowDown" });
    expect(options()[0]).toHaveAttribute("aria-selected", "true");
  });

  it("supports Home and End", () => {
    renderSearch();
    fireEvent.click(trigger());

    fireEvent.keyDown(input(), { key: "End" });
    expect(options().at(-1)).toHaveAttribute("aria-selected", "true");

    fireEvent.keyDown(input(), { key: "Home" });
    expect(options()[0]).toHaveAttribute("aria-selected", "true");
  });

  it("points aria-activedescendant at the active row and keeps focus on the input", () => {
    renderSearch();
    fireEvent.click(trigger());

    const activeId = options()[0].getAttribute("id");
    expect(activeId).toBeTruthy();
    expect(input()).toHaveAttribute("aria-activedescendant", activeId as string);
    // The combobox pattern: the list is never focused, only referenced.
    expect(input()).toHaveFocus();

    fireEvent.keyDown(input(), { key: "ArrowDown" });
    expect(input()).toHaveAttribute("aria-activedescendant", options()[1].getAttribute("id"));
    expect(input()).toHaveFocus();
  });

  it("traps Tab between the input and the close control", () => {
    renderSearch();
    fireEvent.click(trigger());

    const close = screen.getByRole("button", { name: APP_STRINGS.search.closeLabel });
    expect(input()).toHaveFocus();

    fireEvent.keyDown(input(), { key: "Tab" });
    expect(close).toHaveFocus();

    fireEvent.keyDown(close, { key: "Tab" });
    expect(input()).toHaveFocus();

    fireEvent.keyDown(input(), { key: "Tab", shiftKey: true });
    expect(close).toHaveFocus();
  });

  it("marks rows so the pointer can track the active row", () => {
    renderSearch();
    fireEvent.click(trigger());

    fireEvent.mouseEnter(options()[2]);

    expect(options()[2]).toHaveAttribute("data-command-palette-active", "true");
    expect(options()[2]).toHaveAttribute("aria-selected", "true");
  });
});

describe("Activating a result", () => {
  it("opens the active destination with Enter", () => {
    renderSearch();
    fireEvent.click(trigger());

    fireEvent.keyDown(input(), { key: "ArrowDown" }); // Tasks
    fireEvent.keyDown(input(), { key: "Enter" });

    expect(mocks.push).toHaveBeenCalledWith("/tasks");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("opens a clicked destination", () => {
    renderSearch();
    fireEvent.click(trigger());

    const inventory = screen
      .getAllByRole("option")
      .find((option) => option.getAttribute("data-command-palette-option") === "inventory");

    expect(inventory).toBeTruthy();
    fireEvent.click(inventory as HTMLElement);

    expect(mocks.push).toHaveBeenCalledWith("/inventory");
  });

  it("runs the Ask Operix action without navigating", () => {
    const onAskOperix = vi.fn();
    renderSearch(onAskOperix);
    fireEvent.click(trigger());

    // "assistant" appears only in the action description, so the row is unique.
    fireEvent.change(input(), { target: { value: "assistant" } });
    expect(options()).toHaveLength(1);
    expect(options()[0]).toHaveAttribute("data-command-palette-kind", "action");

    fireEvent.keyDown(input(), { key: "Enter" });

    expect(onAskOperix).toHaveBeenCalledOnce();
    expect(mocks.push).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("omits the action when the shell did not wire it", () => {
    renderBareSearch();
    fireEvent.click(trigger());

    expect(optionLabels().join(" ")).not.toMatch(/Ask Operix/);
    expect(
      options().every((option) => option.getAttribute("data-command-palette-kind") === "page"),
    ).toBe(true);
  });
});

describe("Filtering and empty states", () => {
  it("filters as the query changes and clears back to the full list", () => {
    renderSearch();
    fireEvent.click(trigger());

    const total = options().length;
    expect(total).toBeGreaterThan(10);

    fireEvent.change(input(), { target: { value: "invent" } });
    expect(options()).toHaveLength(1);
    expect(options()[0]).toHaveAttribute("data-command-palette-option", "inventory");

    fireEvent.change(input(), { target: { value: "" } });
    expect(options()).toHaveLength(total);
  });

  it("shows a truthful no-results state instead of a fake row", () => {
    renderSearch();
    fireEvent.click(trigger());

    fireEvent.change(input(), { target: { value: "zzzz" } });

    expect(options()).toHaveLength(0);
    expect(screen.getByText(APP_STRINGS.search.noResultsTitle("zzzz"))).toBeInTheDocument();
    expect(screen.getByText(APP_STRINGS.search.noResultsHint)).toBeInTheDocument();
    expect(document.querySelector("[data-command-palette-empty]")).not.toBeNull();
  });

  it("reports the exact result count it is showing", () => {
    renderSearch();
    fireEvent.click(trigger());

    expect(document.querySelector("[data-command-palette-count]")).toHaveTextContent("14 results");

    fireEvent.change(input(), { target: { value: "inventory" } });
    expect(document.querySelector("[data-command-palette-count]")).toHaveTextContent("1 result");
  });

  it("states the search scope while the query is empty and hides it once typing starts", () => {
    renderSearch();
    fireEvent.click(trigger());

    expect(screen.getByText(APP_STRINGS.search.scope)).toBeInTheDocument();

    fireEvent.change(input(), { target: { value: "a" } });
    expect(screen.queryByText(APP_STRINGS.search.scope)).not.toBeInTheDocument();
  });

  it("has no loading or error surface, because nothing is requested", () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    renderSearch();
    fireEvent.click(trigger());
    fireEvent.change(input(), { target: { value: "dash" } });

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("Authorization", () => {
  it("shows a Super Admin the Admin destination", () => {
    renderSearch();
    fireEvent.click(trigger());

    expect(
      screen
        .getAllByRole("option")
        .some((option) => option.getAttribute("data-command-palette-option") === "admins"),
    ).toBe(true);
  });

  it("hides Admins from an Admin", () => {
    mocks.role = "ADMIN";
    renderSearch();
    fireEvent.click(trigger());

    const labels = optionLabels().join(" | ");
    expect(labels).not.toMatch(/Admins/);
    expect(labels).toMatch(/Members/);
  });

  it("never exposes an organizational destination to a Member", () => {
    mocks.role = "MEMBER";
    renderSearch();
    fireEvent.click(trigger());

    const labels = optionLabels().join(" | ");
    for (const forbidden of ["Members", "Teams", "Admins", "Contacts", "Reports", "Todo List"]) {
      expect(labels).not.toMatch(new RegExp(`\\b${forbidden}\\b`));
    }

    // …and searching for one cannot conjure it either.
    fireEvent.change(input(), { target: { value: "admin" } });
    expect(options()).toHaveLength(0);
  });

  it("offers a Member only their own destinations plus the Guide", () => {
    mocks.role = "MEMBER";
    renderBareSearch();
    fireEvent.click(trigger());

    // RELEASE-S1: Todo List is no longer a Member destination (8, not 9).
    expect(optionLabels()).toHaveLength(8);
  });
});

describe("Structure and honesty", () => {
  it("keeps one combobox, one listbox and unique ids", () => {
    renderSearch();
    fireEvent.click(trigger());

    expect(screen.getAllByRole("combobox")).toHaveLength(1);
    expect(screen.getAllByRole("listbox")).toHaveLength(1);
    expect(input()).toHaveAttribute("aria-controls", screen.getByRole("listbox").id);
    expect(input()).toHaveAttribute("aria-expanded", "true");
    expect(input()).toHaveAttribute("aria-autocomplete", "list");

    const ids = [...document.querySelectorAll("[id]")].map((node) => node.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("lists destinations only - no task, member or report records", () => {
    renderSearch();
    fireEvent.click(trigger());

    for (const option of options()) {
      expect(option.getAttribute("data-command-palette-kind")).toMatch(/^(page|action)$/);
    }

    // A record row would have no destination; pages all have one.
    const pages = buildLabels();
    expect(pages).toContain("Dashboard");
    expect(pages).toContain("Tasks");
    expect(pages).not.toMatch(/USR-|TASK-\d/i);
  });

  it("does not render a second search trigger", () => {
    renderSearch();

    expect(screen.getAllByRole("button", { name: APP_STRINGS.search.triggerLabel })).toHaveLength(
      1,
    );
  });

  it("keeps the responsive collapse contract on the trigger", () => {
    renderSearch();

    // Compact 38px icon by default, full-width field from `lg` — one control, so
    // no duplicate trigger can appear at any width.
    const className = trigger().className;
    expect(className).toContain("w-[38px]");
    expect(className).toContain("lg:w-full");
    expect(className).not.toMatch(/lg:max-w-\[/);
  });

  it("is styled with Tailwind utilities and adds no stylesheet", () => {
    const dir = path.resolve(import.meta.dirname, "../../../../components/layout/UtilityHeader");

    for (const file of ["HeaderSearch.tsx", "CommandPalette.tsx", "command-palette.ts"]) {
      const source = readFileSync(path.join(dir, file), "utf8");
      expect(source).not.toMatch(/\.module\.css/);
      expect(source).not.toMatch(/@apply/);
      expect(source).not.toMatch(/styled\(|css`/);
    }

    const palette = readFileSync(path.join(dir, "CommandPalette.tsx"), "utf8");
    expect(palette).toContain("bg-elevated");
    expect(palette).toContain("border-line");
    expect(palette).toContain("motion-reduce:transition-none");
  });

  it("renders inside a labelled modal dialog", () => {
    renderSearch();
    fireEvent.click(trigger());

    expect(dialog()).toHaveAttribute("aria-modal", "true");
    expect(dialog()).toHaveAttribute("data-command-palette");
    expect(within(dialog()).getByRole("combobox")).toBe(input());
  });
});

/** Visible labels of the current options, for readable assertions. */
const buildLabels = (): string => optionLabels().join(" | ");
