import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Shell presentation contract (UI-D03-B2).
 *
 * These are structural guards over the stylesheets, not DOM snapshots: jsdom
 * does not apply CSS Modules, so computed-colour assertions are impossible there
 * and brittle at best. What we assert instead is the small set of decisions that
 * must not regress:
 *
 * - no role-specific indigo/cyan/emerald hero decoration comes back;
 * - ThemeToggle and NotificationBell stay flat and neutral like the D03-A header;
 * - they keep the same 38px / 12px geometry as the header controls;
 * - the unread badge uses a red that carries white text at AA.
 *
 * Real contrast is measured in Chrome during acceptance, not here.
 */

const SRC = path.resolve(import.meta.dirname, "../../..");

const read = (relative: string): string => readFileSync(path.join(SRC, relative), "utf8");

const stripComments = (css: string): string => css.replace(/\/\*[\s\S]*?\*\//g, "");

interface Rule {
  selector: string;
  body: string;
}

/** Extracts innermost `selector { body }` pairs (media-query wrappers are skipped). */
const parseRules = (css: string): Rule[] => {
  const rules: Rule[] = [];
  const pattern = /([^{}]+)\{([^{}]*)\}/g;
  for (const match of stripComments(css).matchAll(pattern)) {
    rules.push({ selector: match[1].trim(), body: match[2] });
  }
  return rules;
};

const dashboardCss = read("features/dashboard/components/DashboardAnalytics.module.css");
const themeToggleCss = read("components/layout/ThemeToggle/ThemeToggle.module.css");
const bellCss = read(
  "features/notifications/components/NotificationBell/NotificationBell.module.css",
);
const utilityHeaderTsx = read("components/layout/UtilityHeader/UtilityHeader.tsx");

const dashboardRules = parseRules(dashboardCss);
const toggleRules = parseRules(themeToggleCss);
const bellRules = parseRules(bellCss);

const rulesFor = (rules: Rule[], selector: string): Rule[] =>
  rules.filter((rule) => rule.selector.includes(selector));

describe("dashboard role hero contract", () => {
  it("removes every role-specific theme selector", () => {
    // The legacy design keyed decoration off exact role values. A value-less
    // `[data-role]` hook is the approved replacement.
    for (const rule of dashboardRules) {
      expect(rule.selector, "role-valued selector reintroduced").not.toMatch(/data-role="/);
    }
  });

  it("no longer ships the indigo/cyan role accents", () => {
    expect(dashboardCss).not.toMatch(/#6366f1/i);
    expect(dashboardCss).not.toMatch(/#0284c7/i);
    expect(dashboardCss).not.toMatch(/rgba\(\s*99\s*,\s*102\s*,\s*241/i);
    expect(dashboardCss).not.toMatch(/rgba\(\s*2\s*,\s*132\s*,\s*199/i);
  });

  it("renders the page introduction as a plain band with no role decoration", () => {
    /*
     * UI-D05-C1b replaced the hero card with a compact header band. The D03-B2
     * decision (no role-specific decoration) still holds - it is now enforced on
     * the band, and the hero selector must not come back at all.
     */
    expect(rulesFor(dashboardRules, ".hero")).toHaveLength(0);

    const intro = rulesFor(dashboardRules, ".intro");
    expect(intro.length).toBeGreaterThan(0);
    for (const rule of intro) {
      expect(rule.body).not.toContain("linear-gradient");
      expect(rule.body).not.toMatch(/#[0-9a-f]{3,8}/i);
      expect(rule.body).not.toMatch(/border-left/);
      expect(rule.selector).not.toMatch(/data-role/);
    }
  });

  it("renders the role label as a neutral chip", () => {
    const badge = rulesFor(dashboardRules, ".roleBadge");
    expect(badge).toHaveLength(1);
    expect(badge[0].body).toContain("var(--bg-card-subtle)");
    expect(badge[0].body).toContain("var(--text-secondary)");
    expect(badge[0].body).not.toMatch(/#[0-9a-f]{3,8}/i);
  });

  it("keeps the view-all chip off the legacy emerald tint", () => {
    const link = rulesFor(dashboardRules, ".viewAllLink");
    expect(link.length).toBeGreaterThan(0);
    for (const rule of link) {
      expect(rule.body).not.toMatch(/rgba\(\s*16\s*,\s*185\s*,\s*129/i);
    }
    expect(link[0].body).toContain("var(--primary-emerald)");
  });
});

describe("utility control contract", () => {
  it("keeps ThemeToggle and NotificationBell at the header control geometry", () => {
    expect(utilityHeaderTsx).toContain("h-[38px]");
    expect(utilityHeaderTsx).toContain("rounded-[12px]");

    for (const [name, rules, selector] of [
      ["ThemeToggle", toggleRules, ".toggleButton"],
      ["NotificationBell", bellRules, ".button"],
    ] as const) {
      const rule = rulesFor(rules, selector)[0];
      expect(rule, `${name} rule missing`).toBeDefined();
      expect(rule.body, `${name} height`).toMatch(/height:\s*38px/);
      expect(rule.body, `${name} width`).toMatch(/width:\s*38px/);
      expect(rule.body, `${name} radius`).toMatch(/border-radius:\s*12px/);
      expect(rule.body, `${name} must be flat`).toMatch(/background(-color)?:\s*transparent/);
    }
  });

  it("drops the decorative lift and glow from both controls", () => {
    for (const [name, rules] of [
      ["ThemeToggle", toggleRules],
      ["NotificationBell", bellRules],
    ] as const) {
      for (const rule of rules) {
        expect(rule.body, `${name} keeps a hover lift`).not.toMatch(/translateY/);
        expect(rule.body, `${name} keeps a glow`).not.toMatch(/box-shadow/);
      }
    }
  });

  it("keeps the theme icons neutral instead of blue/yellow", () => {
    expect(themeToggleCss).not.toMatch(/#f59e0b/i);
    expect(themeToggleCss).not.toMatch(/#60a5fa/i);
    for (const rule of rulesFor(toggleRules, ".sunIcon")) {
      expect(rule.body).toContain("currentColor");
    }
    for (const rule of rulesFor(toggleRules, ".moonIcon")) {
      expect(rule.body).toContain("currentColor");
    }
  });

  it("respects reduced motion on both controls", () => {
    expect(themeToggleCss).toContain("prefers-reduced-motion");
    expect(bellCss).toContain("prefers-reduced-motion");
  });

  it("keeps the unread badge on an AA-safe red with white text", () => {
    const badge = rulesFor(bellRules, ".badge")[0];
    expect(badge).toBeDefined();
    // White on --primary-emerald is ~3.76:1 in dark; the hover red is darker.
    expect(badge.body).toContain("var(--primary-emerald-hover)");
    expect(badge.body).toContain("var(--text-on-primary)");
  });
});
