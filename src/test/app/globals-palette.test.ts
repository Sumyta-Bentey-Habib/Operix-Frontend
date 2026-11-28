import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Global palette contract (UI-D03-B1).
 *
 * This is a structural guard, not a snapshot: it does not pin individual hex
 * values, because those are expected to keep being tuned. What must stay true is
 * the architectural contract of the migration:
 *
 * - surfaces, typography and borders are achromatic neutral greys (no navy);
 * - the brand accent stays red;
 * - the 21 `@theme inline` aliases and the `dark:` variant survive.
 *
 * A future batch that reintroduces a blue-tinted canvas, or drops an alias, fails
 * here instead of shipping silently.
 */

const CSS_PATH = path.resolve(import.meta.dirname, "../../app/globals.css");
const css = readFileSync(CSS_PATH, "utf8");

const DARK_BLOCK_START = /\[data-theme="dark"\],\s*\.dark\s*\{/;
const darkIndex = css.search(DARK_BLOCK_START);

const lightCss = darkIndex === -1 ? css : css.slice(0, darkIndex);
const darkCss = darkIndex === -1 ? "" : css.slice(darkIndex);

/** Reads the last declaration of a token from a CSS segment. */
const readToken = (segment: string, token: string): string | null => {
  const matches = [...segment.matchAll(new RegExp(`${token}\\s*:\\s*([^;]+);`, "g"))];
  if (matches.length === 0) return null;
  return matches[matches.length - 1][1].trim();
};

/** Parses `#rgb`, `#rrggbb` and `#rrggbbaa` into channel triples. */
const parseHex = (value: string): [number, number, number] | null => {
  const hex = value.trim().toLowerCase();
  const match = /^#([0-9a-f]{3}|[0-9a-f]{6})(?:[0-9a-f]{2})?$/.exec(hex);
  if (!match) return null;
  const body = match[1];
  if (body.length === 3) {
    return [body[0], body[1], body[2]].map((c) => parseInt(c + c, 16)) as [number, number, number];
  }
  return [
    parseInt(body.slice(0, 2), 16),
    parseInt(body.slice(2, 4), 16),
    parseInt(body.slice(4, 6), 16),
  ];
};

const SURFACE_TOKENS = [
  "--bg-canvas",
  "--bg-surface",
  "--bg-card",
  "--bg-card-subtle",
  "--bg-card-hover",
  "--bg-dropdown",
  "--bg-input",
  "--bg-muted",
  "--bg-page",
  "--text-primary",
  "--text-secondary",
  "--text-muted",
  "--text-inverse",
  "--text-on-primary",
  "--border-subtle",
  "--border-default",
  "--border-hover",
  "--grid-line-color",
  "--scrollbar-thumb",
  "--scrollbar-thumb-hover",
] as const;

describe("global palette contract", () => {
  it("keeps both theme blocks present and ordered", () => {
    expect(darkIndex).toBeGreaterThan(-1);
    expect(css).toMatch(/:root\s*{/);
    expect(css).toMatch(/\[data-theme="dark"\],\s*\n\.dark\s*{/);
  });

  it.each([
    ["light", () => lightCss],
    ["dark", () => darkCss],
  ])("declares %s surface and typography tokens", (_name, segment) => {
    for (const token of SURFACE_TOKENS) {
      expect(readToken(segment(), token), `${token} missing`).not.toBeNull();
    }
  });

  it.each([
    ["light", () => lightCss],
    ["dark", () => darkCss],
  ])("keeps %s surfaces achromatic (no navy or blue tint)", (_name, segment) => {
    for (const token of SURFACE_TOKENS) {
      const value = readToken(segment(), token);
      expect(value, `${token} missing`).not.toBeNull();
      const rgb = parseHex(value as string);
      expect(rgb, `${token} is not a hex color: ${value}`).not.toBeNull();
      const [r, g, b] = rgb as [number, number, number];
      const spread = Math.max(r, g, b) - Math.min(r, g, b);
      expect(spread, `${token} is tinted: ${value}`).toBeLessThanOrEqual(4);
    }
  });

  it("uses a pure black dark canvas and a pure white light canvas", () => {
    expect(readToken(lightCss, "--bg-canvas")?.toLowerCase()).toBe("#ffffff");
    expect(readToken(darkCss, "--bg-canvas")?.toLowerCase()).toBe("#000000");
  });

  it("keeps the brand accent red in both themes", () => {
    for (const segment of [lightCss, darkCss]) {
      const value = readToken(segment, "--primary-emerald");
      expect(value).not.toBeNull();
      const [r, g, b] = parseHex(value as string) as [number, number, number];
      expect(r, `brand is not red: ${value}`).toBeGreaterThan(g + 60);
      expect(r, `brand is not red: ${value}`).toBeGreaterThan(b + 60);
    }
  });

  it("keeps semantic state colors distinct from the brand accent", () => {
    for (const segment of [lightCss, darkCss]) {
      const success = readToken(segment, "--success");
      const warning = readToken(segment, "--warning");
      const brand = readToken(segment, "--primary-emerald");
      expect(success).not.toBeNull();
      expect(warning).not.toBeNull();
      expect(success).not.toBe(brand);
      expect(warning).not.toBe(brand);
    }
  });

  it("preserves the 21 @theme inline aliases and the dark variant", () => {
    const themeBlock = /@theme inline\s*{([\s\S]*?)}/.exec(css);
    expect(themeBlock).not.toBeNull();
    const body = themeBlock?.[1] ?? "";
    const aliases = [...body.matchAll(/--color-[a-z-]+\s*:/g)];
    expect(aliases).toHaveLength(21);
    expect(css).toContain("@custom-variant dark");
    expect(css).not.toMatch(/^\s*@theme\s*\{/m);
  });
});
