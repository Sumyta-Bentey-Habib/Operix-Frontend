import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DASHBOARD_STRINGS } from "@/utils/dashboard-strings";
import {
  makeAdminOverview,
  makeMemberOverview,
  makeSuperAdminOverview,
  makeTrends,
} from "@/test/support/fixtures/dashboard";
import { SuperAdminDashboard } from "@/features/dashboard/components/RoleDashboards/SuperAdminDashboard";
import {
  SuperAdminOperationalDetails,
  AdminOperationalDetails,
  MemberOperationalDetails,
} from "@/test/support/render/operational-details";

/**
 * KPI hero composition (UI-D05-C3-VP3-B).
 *
 * VP3-B rearranged the card's upper block to follow the approved reference:
 *
 *     [ icon ]  Title                      [ badge ]
 *               VALUE
 *
 * The icon spans both lines, the title and the value share one column and one
 * left edge, and the badge owns the top-right cell. No data moved: every title,
 * value, unit, badge and supporting row is the same value the role dashboard
 * supplies, and unavailable/zero handling is unchanged.
 *
 * These tests pin the *arrangement* and the responsive rules, which a class
 * rename could silently undo, and re-assert that the three panels beside the band
 * are untouched.
 */

const KPI_DIR = path.resolve(
  import.meta.dirname,
  "../../../../features/dashboard/components/KpiGrid",
);
const cardSource = readFileSync(path.join(KPI_DIR, "ModernKpiCard.tsx"), "utf8");
const rowSource = readFileSync(path.join(KPI_DIR, "ModernKpiMetricRow.tsx"), "utf8");
const gridSource = readFileSync(path.join(KPI_DIR, "ModernKpiGrid.tsx"), "utf8");

const articles = () => screen.getAllByRole("article");
const hero = (index: number): HTMLElement =>
  articles()[index].querySelector("[data-kpi-hero]") as HTMLElement;

const VIEWS = [
  {
    role: "SUPER_ADMIN",
    view: <SuperAdminOperationalDetails overview={makeSuperAdminOverview()} />,
    values: ["88", "33 People", "47.25%", "6"],
  },
  {
    role: "ADMIN",
    view: <AdminOperationalDetails overview={makeAdminOverview()} />,
    values: ["22", "8 Members", "72.5%", "3"],
  },
  {
    role: "MEMBER",
    view: <MemberOperationalDetails overview={makeMemberOverview()} />,
    values: ["4", "1 Revision", "66.67%", "3"],
  },
] as const;

const withSiblings = () => (
  <SuperAdminDashboard
    overview={makeSuperAdminOverview()}
    trends={makeTrends()}
    days={7}
    setDays={() => {}}
    topContributors={{
      contributors: null,
      loading: false,
      error: null,
      refresh: async () => {},
    }}
  />
);

describe("the hero is one block, not three stacked rows", () => {
  it.each(VIEWS)("puts the icon, title, value and badge in one grid on $role", ({ view }) => {
    const { unmount } = render(view);

    for (let index = 0; index < 4; index += 1) {
      const block = hero(index);
      expect(block, `card ${index + 1} has no hero`).not.toBeNull();
      expect(block.className).toContain("grid");
      expect(within(block).getAllByText(/.+/).length).toBeGreaterThan(0);
    }

    unmount();
  });

  it("places title and value in the same column, right of the icon", () => {
    render(<SuperAdminOperationalDetails overview={makeSuperAdminOverview()} />);

    for (let index = 0; index < 4; index += 1) {
      const plate = hero(index).querySelector("[data-kpi-plate]")!;
      const title = hero(index).querySelector("[data-kpi-title]")!;
      const value = hero(index).querySelector("[data-kpi-value]")!;

      // The plate is the left anchor and spans both hero rows.
      expect(plate.className).toContain("col-start-1");
      expect(plate.className).toContain("row-span-2");
      expect(plate.className).toContain("self-center");

      // Title above, value below, both in column 2.
      expect(title.className).toContain("col-start-2");
      expect(title.className).toContain("row-start-1");
      expect(value.className).toContain("col-start-2");
      expect(value.className).toContain("row-start-2");
    }
  });

  it("keeps the badge in the top-right cell, never over the value", () => {
    render(<SuperAdminOperationalDetails overview={makeSuperAdminOverview()} />);

    for (let index = 0; index < 4; index += 1) {
      const badge = hero(index).querySelector("[data-kpi-badge]") as HTMLElement;
      expect(badge, `card ${index + 1} lost its badge`).not.toBeNull();
      expect(badge.className).toContain("col-start-3");
      expect(badge.className).toContain("row-start-1");
      expect(badge.className).toContain("justify-self-end");
      // One line, so its text is never broken mid-word by the grid.
      expect(badge.className).toContain("whitespace-nowrap");
    }
  });

  it("reads icon, title, value, badge in DOM order", () => {
    render(<SuperAdminOperationalDetails overview={makeSuperAdminOverview()} />);

    const tags = [...hero(0).children].map((node) =>
      node.hasAttribute("data-kpi-plate")
        ? "plate"
        : node.hasAttribute("data-kpi-title")
          ? "title"
          : node.hasAttribute("data-kpi-value")
            ? "value"
            : node.hasAttribute("data-kpi-badge")
              ? "badge"
              : "other",
    );

    // The visual grid places the badge on row 1, but the reading order a screen
    // reader follows is title -> value -> badge.
    expect(tags).toEqual(["plate", "title", "value", "badge"]);
  });

  it("cannot be pushed into horizontal overflow by a long title or a wide badge", () => {
    // The middle track is `minmax(0,1fr)`, so it may collapse; an `auto` track
    // would instead take the title's min-content width and widen the card.
    expect(cardSource).toContain("grid-cols-[auto_minmax(0,1fr)_auto]");
    expect(cardSource).not.toContain("grid-cols-[auto_1fr_auto]");
    expect(cardSource).toMatch(/min-w-0/);
  });

  it("reserves two title lines so a wrapped title cannot move the divider", () => {
    // At 272px "Operational Scope" wraps; without the reserved row that card's
    // divider would sit lower than its neighbours' and the row would stop
    // reading as a row (the D04-A alignment rule).
    expect(cardSource).toContain("grid-rows-[minmax(2.125rem,auto)_auto]");

    render(<SuperAdminOperationalDetails overview={makeSuperAdminOverview()} />);
    for (let index = 0; index < 4; index += 1) {
      expect(hero(index).className).toContain("grid-rows-[minmax(2.125rem,auto)_auto]");
    }
  });

  it("keeps the icon plate decorative and out of the reading order", () => {
    render(<SuperAdminOperationalDetails overview={makeSuperAdminOverview()} />);

    for (let index = 0; index < 4; index += 1) {
      const plate = hero(index).querySelector("[data-kpi-plate]") as HTMLElement;
      expect(plate).toHaveAttribute("aria-hidden", "true");
      expect(plate.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    }
  });
});

describe("icon and headline prominence", () => {
  it("grows the icon bed to 48px with a layered surface", () => {
    expect(cardSource).toContain("size-12");
    expect(cardSource).toContain("rounded-[14px]");
    expect(cardSource).toContain("bg-linear-to-br");
    expect(cardSource).toContain("from-brand-soft");
    expect(cardSource).toContain("ring-1 ring-brand/25 ring-inset");
    // The inset highlight is what makes the bed read as raised rather than flat.
    expect(cardSource).toMatch(/shadow-\[inset_0_1px_0_0_rgba\(255,255,255,0\.14\)/);

    render(<SuperAdminOperationalDetails overview={makeSuperAdminOverview()} />);
    const plate = hero(0).querySelector("[data-kpi-plate]") as HTMLElement;
    expect(plate.className).toContain("size-12");
    // The glyph steps with the bed (18 -> 20) so its optical weight holds.
    expect(plate.querySelector("svg")!.getAttribute("width")).toBe("20");
  });

  it("steps the value by the card's own width, never the window", () => {
    // A container query on the card: the sidebar decides how wide this card is,
    // so only the card's own content width can decide its type size.
    expect(cardSource).toContain("@container/kpicard");
    // Three measured steps. The value cell is content - 60px (48px plate + 12px
    // gap), so a 272px card offers 178px and "120 Members" needs 198px at 2rem.
    expect(cardSource).toContain("text-[1.75rem]");
    expect(cardSource).toContain("@min-[280px]/kpicard:text-[2rem]");
    expect(cardSource).toContain("@min-[340px]/kpicard:text-[2.3rem]");

    render(<SuperAdminOperationalDetails overview={makeSuperAdminOverview()} />);
    for (let index = 0; index < 4; index += 1) {
      const value = hero(index).querySelector("[data-kpi-value]") as HTMLElement;
      expect(value.className).toContain("text-[1.75rem]");
      expect(value.className).toContain("@min-[280px]/kpicard:text-[2rem]");
      expect(value.className).toContain("@min-[340px]/kpicard:text-[2.3rem]");
      expect(value.className).toContain("tabular-nums");
      expect(value.className).toContain("tracking-[-0.035em]");
    }
  });

  it.each(VIEWS)("keeps every $role headline value and unit exactly", ({ view, values }) => {
    const { unmount } = render(view);

    for (let index = 0; index < 4; index += 1) {
      const value = articles()[index].querySelector("[data-kpi-value]") as HTMLElement;
      expect(value.textContent).toBe(values[index]);
    }

    unmount();
  });

  it("keeps a long text headline on one line in the hero grid", () => {
    // "33 People" / "1 Revision" are the widest supplied values; each must fit the
    // column the value spans, or the card would grow a second line for its number.
    render(<SuperAdminOperationalDetails overview={makeSuperAdminOverview()} />);
    const value = articles()[1].querySelector("[data-kpi-value]") as HTMLElement;
    expect(value.textContent).toBe("33 People");
    expect(value.className).toContain("break-words");
    // Spans the value cell and the badge column, so it is not squeezed under it.
    expect(value.className).toContain("col-span-2");
  });

  it("sizes a three-digit text headline for the narrowest card, not just the fixture", () => {
    // The browser gate caught this: at a 272px card the value cell beside the 48px
    // plate is only 178px, and "120 Members" needs 198px at 2rem, so the headline
    // wrapped onto a second line and pushed that card's divider off the row. The
    // 1.75rem base step exists for exactly this value.
    render(<AdminOperationalDetails overview={makeAdminOverview({ scopedMembers: 120 })} />);

    const value = articles()[1].querySelector("[data-kpi-value]") as HTMLElement;
    expect(value.textContent).toBe("120 Members");
    expect(value.className).toContain("text-[1.75rem]");
    // A nowrap headline would overflow instead of scaling; the ladder must be the
    // mechanism, not clipping.
    expect(value.className).not.toContain("whitespace-nowrap");
    expect(value.className).not.toContain("truncate");
  });
});

describe("badge, divider and supporting rows", () => {
  it.each(VIEWS)("keeps every $role badge text and tint", ({ view }) => {
    const { unmount } = render(view);

    for (let index = 0; index < 4; index += 1) {
      const badge = articles()[index].querySelector("[data-kpi-badge]") as HTMLElement;
      expect(badge.textContent?.trim().length).toBeGreaterThan(0);
      // Category identity is data: each card keeps one of the four tints.
      expect(badge.className).toMatch(/border-\[rgba\(\d+/);
    }

    unmount();
  });

  it("separates the supporting rows with a divider under the hero", () => {
    render(<SuperAdminOperationalDetails overview={makeSuperAdminOverview()} />);

    const metrics = articles()[0].querySelector("[data-kpi-metrics]") as HTMLElement;
    expect(metrics.className).toContain("border-t");
    expect(metrics.className).toContain("mt-3");
    expect(metrics.tagName).toBe("UL");
    expect(metrics).toHaveAttribute("role", "list");
  });

  it("right-aligns both numeric columns with tabular figures", () => {
    expect(rowSource).toContain("tabular-nums");
    expect(rowSource).toContain("text-right");
    // Both row lists on the dashboard share one inset.
    expect(rowSource).toContain("px-1");

    render(<SuperAdminOperationalDetails overview={makeSuperAdminOverview()} />);
    const row = articles()[0].querySelector("[data-kpi-row]") as HTMLElement;
    const value = row.querySelector("strong") as HTMLElement;
    expect(value.className).toContain("text-right");
    expect(value.className).toContain("tabular-nums");
  });

  it("keeps the MEMBER headline-only card free of a hero divider and rows", () => {
    render(<MemberOperationalDetails overview={makeMemberOverview()} />);

    const unread = articles()[3];
    expect(unread.querySelector("[data-kpi-metrics]")).toBeNull();
    expect(unread.querySelector("[data-kpi-hero]")).not.toBeNull();
    expect(within(unread).queryAllByRole("listitem")).toHaveLength(0);
    expect(unread.innerHTML).not.toMatch(/border-t/);
  });

  it("keeps every supporting row on every role", () => {
    const expected = [
      {
        view: <SuperAdminOperationalDetails overview={makeSuperAdminOverview()} />,
        counts: [4, 2, 4, 2],
      },
      { view: <AdminOperationalDetails overview={makeAdminOverview()} />, counts: [3, 2, 2, 2] },
      { view: <MemberOperationalDetails overview={makeMemberOverview()} />, counts: [1, 1, 3, 0] },
    ];

    for (const { view, counts } of expected) {
      const { unmount } = render(view);
      counts.forEach((count, index) => {
        expect(within(articles()[index]).queryAllByRole("listitem")).toHaveLength(count);
      });
      unmount();
    }
  });
});

describe("truthfulness survives the rearrangement", () => {
  it("keeps a genuine zero as 0 on both the value and the rows", () => {
    render(
      <MemberOperationalDetails
        overview={makeMemberOverview({
          myActiveTasks: 0,
          myDueSoonTasks: 0,
          completionRate: 0,
          onTimeRate: 0,
          averageCompletionMinutes: 0,
        })}
      />,
    );

    expect((articles()[0].querySelector("[data-kpi-value]") as HTMLElement).textContent).toBe("0");
    expect((articles()[2].querySelector("[data-kpi-value]") as HTMLElement).textContent).toBe("0%");
    // A measured zero is a number, not a dash.
    expect(articles()[2].innerHTML).not.toMatch(/—/);
  });

  it("keeps an unavailable value a dash with an explanation, not a zero", () => {
    render(<MemberOperationalDetails overview={makeMemberOverview({ completionRate: null })} />);

    const value = articles()[2].querySelector("[data-kpi-value]") as HTMLElement;
    expect(value.textContent).toContain("—");
    expect(value).toHaveAttribute("title");
    expect(value.querySelector(".sr-only")).not.toBeNull();
    expect(value.className).toContain("text-ink-secondary");
    expect(value.className).not.toContain("text-ink ");
  });

  it("adds no delta, growth arrow or period comparison to the hero", () => {
    for (const { view } of VIEWS) {
      const { container, unmount } = render(view);
      const text = container.textContent ?? "";
      expect(text).not.toMatch(/vs last/i);
      expect(text).not.toMatch(/[↑↓▲▼]/);
      expect(text).not.toMatch(/[+-]\d+(\.\d+)?%/);
      unmount();
    }
  });

  it("keeps the emphasis on the first card and off the others", () => {
    render(<SuperAdminOperationalDetails overview={makeSuperAdminOverview()} />);

    expect(articles()[0]).toHaveAttribute("data-kpi-emphasis", "true");
    expect(articles()[0].className).toContain("border-brand/35");
    for (const card of articles().slice(1)) {
      expect(card).not.toHaveAttribute("data-kpi-emphasis");
      expect(card.className).not.toContain("border-brand");
    }
  });

  it("exposes no cross-role metric on a MEMBER card", () => {
    render(<MemberOperationalDetails overview={makeMemberOverview()} />);
    const text = document.body.textContent ?? "";

    for (const forbidden of [
      DASHBOARD_STRINGS.metrics.totalAdmins,
      DASHBOARD_STRINGS.metrics.totalMembers,
      DASHBOARD_STRINGS.metrics.reviewQueue,
      DASHBOARD_STRINGS.cards.managementReports,
      DASHBOARD_STRINGS.cards.operationalScope,
    ]) {
      expect(text).not.toContain(forbidden);
    }
  });
});

describe("VP3-B leaves the rest of the dashboard alone", () => {
  it("keeps the VP2 container ladder in the grid", () => {
    expect(gridSource).toContain("@container/kpi");
    expect(gridSource).toContain("@min-[649px]/kpi:grid-cols-2");
    expect(gridSource).toContain("@min-[1077px]/kpi:grid-cols-4");
    expect(gridSource).toContain("emphasis={index === 0}");
  });

  it("does not touch the podium, the trend chart or the status donut", () => {
    render(withSiblings());

    expect(document.querySelectorAll("[data-exec-kpi-card]")).toHaveLength(4);
    expect(document.querySelector("[data-top-contributors]")).toBeInTheDocument();
    expect(document.querySelector("[data-completion-trend]")).toBeInTheDocument();
    expect(document.querySelector("[data-status-distribution]")).toBeInTheDocument();
    expect(document.querySelector("[data-status-ring]")).toBeInTheDocument();
    expect(document.querySelector("[data-dashboard-analytics]")).toBeInTheDocument();
  });

  it("adds no stylesheet, @apply or static inline style to the card", () => {
    for (const source of [cardSource, rowSource]) {
      expect(source).not.toMatch(/@apply/);
      expect(source).not.toMatch(/from\s+["'][^"']*\.module\.css["']/);
      expect(source).not.toMatch(/\bimport\s+styles\b/);
      expect(source).not.toMatch(/\bstyled\./);
    }
    // The card carries no inline presentation: every rule is a utility.
    expect(cardSource).not.toMatch(/style=\{\{/);
  });

  it("keeps the card's own query container off the viewport", () => {
    // `@container/kpicard` must sit on the card; a `min-[...]:` viewport variant
    // would size the value from the window, which the sidebar can invalidate.
    expect(cardSource).toContain("@container/kpicard");
    expect(cardSource).not.toMatch(/(^|\s)min-\[3\d\dpx\]:text-\[2\.3rem\]/);
  });
});
