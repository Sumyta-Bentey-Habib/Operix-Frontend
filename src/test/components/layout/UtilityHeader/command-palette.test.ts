import { describe, expect, it } from "vitest";
import {
  ASK_OPERIX_ACTION_ID,
  buildPalettePages,
  createAskOperixAction,
  filterPaletteEntries,
  groupPaletteEntries,
  normalizeSearchText,
  paletteGroupOrder,
  paletteOptionId,
} from "@/components/layout/UtilityHeader/command-palette";
import type { OperixViewer } from "@/types/auth";

/**
 * Command palette registry (UI-D05-VP3-A).
 *
 * The palette must search exactly what the viewer is already allowed to open.
 * These tests pin the two failure modes that matter: leaking a destination the
 * sidebar hides, and pretending to search entities that have no API contract.
 */

const viewerFor = (role: "SUPER_ADMIN" | "ADMIN" | "MEMBER"): OperixViewer =>
  ({
    userId: `${role}-1`,
    role,
    status: "ACTIVE",
    scope:
      role === "SUPER_ADMIN"
        ? { type: "GLOBAL" }
        : role === "ADMIN"
          ? { type: "ADMIN", teamIds: ["team-1"] }
          : { type: "MEMBER", teamId: "team-1" },
  }) as OperixViewer;

const idsFor = (role: "SUPER_ADMIN" | "ADMIN" | "MEMBER") =>
  buildPalettePages(viewerFor(role)).map((entry) => entry.id);

describe("Palette entries follow the existing authorization gate", () => {
  it("offers a Super Admin every destination plus the Guide", () => {
    expect(idsFor("SUPER_ADMIN")).toEqual([
      "dashboard",
      "tasks",
      "kpi",
      "reports",
      "connect",
      "members",
      "teams",
      "admins",
      "inventory",
      "documents",
      "todos",
      "history",
      "guide",
    ]);
  });

  it("hides Admins management from an Admin, exactly as the sidebar does", () => {
    const ids = idsFor("ADMIN");

    expect(ids).not.toContain("admins");
    expect(ids).toContain("members");
    expect(ids).toContain("teams");
    expect(ids).toContain("reports");
    expect(ids).toHaveLength(12);
  });

  it("keeps a Member inside their own destinations", () => {
    const ids = idsFor("MEMBER");

    expect(ids).toEqual([
      "dashboard",
      "tasks",
      "kpi",
      "connect",
      "inventory",
      "documents",
      "todos",
      "history",
      "guide",
    ]);
    // Every organizational surface is absent, not merely disabled.
    for (const forbidden of ["members", "teams", "admins", "reports"]) {
      expect(ids).not.toContain(forbidden);
    }
  });

  it("never offers the retired Contacts destination", () => {
    for (const role of ["SUPER_ADMIN", "ADMIN", "MEMBER"] as const) {
      expect(idsFor(role), role).not.toContain("contacts");
    }
  });

  it("returns nothing at all without an authenticated viewer", () => {
    expect(buildPalettePages(null)).toEqual([]);
  });

  it("carries a real destination for every page entry", () => {
    for (const entry of buildPalettePages(viewerFor("SUPER_ADMIN"))) {
      expect(entry.kind).toBe("page");
      expect(entry.href).toMatch(/^\//);
      expect(entry.label.length).toBeGreaterThan(0);
    }
  });

  it("never invents an entity result", () => {
    const entries = buildPalettePages(viewerFor("SUPER_ADMIN"));

    // A destination is the whole result vocabulary: no task, member or report
    // rows, because no search contract exists to produce them.
    expect(entries.every((entry) => entry.kind === "page")).toBe(true);
    expect(entries.some((entry) => /task-|member-|report-/i.test(entry.id))).toBe(false);
  });
});

describe("Palette filtering and ranking", () => {
  const entries = buildPalettePages(viewerFor("SUPER_ADMIN"));

  it("returns every entry for an empty or blank query", () => {
    expect(filterPaletteEntries(entries, "")).toHaveLength(entries.length);
    expect(filterPaletteEntries(entries, "   ")).toHaveLength(entries.length);
  });

  it("matches a label prefix first", () => {
    const results = filterPaletteEntries(entries, "tas");

    expect(results[0].id).toBe("tasks");
  });

  it("finds a word inside a label", () => {
    expect(filterPaletteEntries(entries, "list").map((entry) => entry.id)).toContain("todos");
  });

  it("matches a description word", () => {
    expect(filterPaletteEntries(entries, "roster").map((entry) => entry.id)).toContain("teams");
  });

  it("is case- and accent-insensitive", () => {
    expect(normalizeSearchText("  RÉPORTS ")).toBe("reports");
    expect(filterPaletteEntries(entries, "REPORTS")[0].id).toBe("reports");
  });

  it("narrows when every token must match", () => {
    expect(filterPaletteEntries(entries, "people member").map((entry) => entry.id)).toEqual([
      "members",
    ]);
  });

  it("returns nothing for a query no destination satisfies", () => {
    expect(filterPaletteEntries(entries, "zzzz")).toEqual([]);
  });

  it("never returns a destination outside the viewer's list", () => {
    const memberEntries = buildPalettePages(viewerFor("MEMBER"));

    for (const query of ["a", "e", "report", "admin", "team", "contact"]) {
      for (const entry of filterPaletteEntries(memberEntries, query)) {
        expect(memberEntries.map((candidate) => candidate.id)).toContain(entry.id);
      }
    }
  });
});

describe("Palette grouping", () => {
  const entries = buildPalettePages(viewerFor("SUPER_ADMIN"));

  it("keeps groups in navigation order even when a later group ranks higher", () => {
    const filtered = filterPaletteEntries(entries, "records"); // Inventory only
    const groups = groupPaletteEntries(filtered, paletteGroupOrder(entries));

    expect(groups.map((group) => group.label)).toEqual(["Operations"]);
    expect(groups[0].entries.map((entry) => entry.id)).toEqual(["inventory"]);
  });

  it("drops empty groups", () => {
    const filtered = filterPaletteEntries(entries, "dashboard");
    const groups = groupPaletteEntries(filtered, paletteGroupOrder(entries));

    expect(groups.every((group) => group.entries.length > 0)).toBe(true);
    expect(groups).toHaveLength(1);
  });

  it("produces one stable option id per entry", () => {
    expect(paletteOptionId("tasks")).toBe("app-command-palette-option-tasks");
  });
});

describe("The palette's only action", () => {
  it("is an action with no destination, so it cannot navigate anywhere", () => {
    const action = createAskOperixAction("Ask Operix", "Open the Operix assistant");

    expect(action.kind).toBe("action");
    expect(action.href).toBeNull();
    expect(action.id).toBe(ASK_OPERIX_ACTION_ID);
    expect(action.group).toBe("Actions");
  });
});
