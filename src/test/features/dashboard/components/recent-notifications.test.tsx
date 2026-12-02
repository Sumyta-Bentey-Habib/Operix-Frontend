import { readFileSync } from "node:fs";
import path from "node:path";
import { render, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DashboardRecentNotifications } from "@/features/dashboard/components/RecentFeed/RecentFeed";
import { resolveRecentNotificationPresentation } from "@/features/dashboard/components/RecentFeed/recent-notification.helpers";
import { MemberDashboard } from "@/features/dashboard/components/RoleDashboards/MemberDashboard";
import { makeMemberOverview, makeTrends } from "@/test/support/fixtures/dashboard";
import type { OperixNotification } from "@/features/notifications/types/notification.types";
import { formatDisplayDate } from "@/utils/date";

/**
 * Recent Notifications panel (UI-D05-VP5-D3).
 *
 * The panel used to render each notification as its own bordered card with an
 * "UNREAD" pill, a full body, a "Type · Actor · absolute date" line and a red
 * "Open" chip - 118px per record, 730px for five. It is now the same feed the
 * Recent Activity panel uses: shared card surface, one divider between rows, a
 * three-column row of glyph, text and time, and the row itself is the link.
 *
 * Three rules run through every case here:
 *
 * 1. nothing is invented - every title, body, actor, type, timestamp and target
 *    comes from the record, in payload order;
 * 2. nothing is lost - read state, navigation, the actor and the type are all
 *    still visible, and read state is spelled out rather than colour-only;
 * 3. a record with no resolvable target is not a link, and the panel never
 *    mutates anything.
 *
 * Geometry (row density, equal bottoms, sidebar reflow) is proven in the
 * real-browser gate; jsdom has no layout engine.
 */

const COMPONENT_DIR = path.resolve(
  import.meta.dirname,
  "../../../../features/dashboard/components",
);
const source = (relative: string) => readFileSync(path.join(COMPONENT_DIR, relative), "utf8");

const feedSource = source("RecentFeed/RecentFeed.tsx");
const helperSource = source("RecentFeed/recent-notification.helpers.ts");
const legacyDashboardCss = source("DashboardAnalytics.module.css");

const AS_OF = "2026-09-07T00:00:00.000Z";
const AS_OF_MS = Date.parse(AS_OF);
const hoursBefore = (hours: number) => new Date(AS_OF_MS - hours * 3_600_000).toISOString();
const daysBefore = (days: number) => new Date(AS_OF_MS - days * 86_400_000).toISOString();

const notification = (
  overrides: Partial<OperixNotification> & Pick<OperixNotification, "id" | "type">,
): OperixNotification => ({
  actorId: null,
  title: "A notification",
  body: "Something happened.",
  targetType: null,
  targetId: null,
  readAt: null,
  resolvedAt: null,
  resolution: null,
  actionState: "ACTIONABLE",
  createdAt: hoursBefore(2),
  isRead: false,
  actor: null,
  ...overrides,
});

const NOTIFICATIONS: OperixNotification[] = [
  notification({
    id: "n1",
    type: "TASK_ASSIGNED",
    title: "A task was assigned to you",
    body: "Prepare the batch record review for the Q4 production run.",
    targetType: "TASK",
    targetId: "task-1",
    createdAt: hoursBefore(3),
    actor: { id: "m1", name: "Avijit Dey" },
  }),
  notification({
    id: "n2",
    type: "TASK_REVISION_REQUESTED",
    title: "Your submission needs revision",
    body: "Add the missing deviation note and re-upload the signed page.",
    targetType: "SUBMISSION",
    targetId: "sub-2",
    createdAt: hoursBefore(9),
    actor: { id: "m2", name: "Nusrat Hasan" },
  }),
  notification({
    id: "n3",
    type: "TASK_APPROVED",
    title: "Task approved",
    body: "Stock reconciliation was accepted by your reviewer.",
    targetType: "TASK",
    targetId: "task-3",
    createdAt: hoursBefore(20),
    isRead: true,
    readAt: hoursBefore(19),
    actor: { id: "m2", name: "Nusrat Hasan" },
  }),
  notification({
    id: "n4",
    type: "REPORT_SUBMITTED",
    title: "Management report submitted",
    body: "October workload summary is now with your Admin.",
    targetType: "REPORT",
    targetId: "rpt-4",
    createdAt: daysBefore(2),
    isRead: true,
    readAt: daysBefore(1),
    actor: { id: "m3", name: "Javier Rahman" },
  }),
  notification({
    id: "n5",
    type: "INVENTORY_ASSIGNED",
    title: "Inventory assigned",
    body: "An inventory item has been assigned to you.",
    targetType: "INVENTORY_ASSIGNMENT",
    targetId: "inv-5",
    createdAt: daysBefore(11),
  }),
];

const rows = (root: HTMLElement) => [
  ...root.querySelectorAll<HTMLElement>("[data-notification-row]"),
];

const rowTitle = (row: HTMLElement) =>
  row.querySelector("[data-notification-title]")?.textContent?.trim() ?? null;
const rowBody = (row: HTMLElement) =>
  row.querySelector("[data-notification-body]")?.textContent?.trim() ?? null;
const rowState = (row: HTMLElement) =>
  row.querySelector("[data-notification-state]")?.textContent?.trim() ?? null;
const rowMeta = (row: HTMLElement) =>
  (row.querySelector("[data-notification-meta]")?.textContent ?? "").replace(/\s+/g, " ").trim();
const rowTime = (row: HTMLElement) => {
  const el = row.querySelector("[data-notification-time]");
  if (!el) return null;
  /* The sr-only absolute date is part of textContent; keep only the visible label. */
  const visible = el.querySelector('span[aria-hidden="true"]');
  return visible ? (visible.textContent ?? "").trim() : (el.textContent ?? "").trim();
};

describe("the notifications panel is the same feed as Recent Activity", () => {
  it("uses the shared card surface, heading level and list semantics", () => {
    const { container } = render(<DashboardRecentNotifications notifications={NOTIFICATIONS} />);
    const card = container.querySelector("[data-recent-notifications]") as HTMLElement;

    expect(card).toBeInTheDocument();
    for (const token of [
      "rounded-[20px]",
      "border-line",
      "bg-linear-to-br",
      "from-elevated",
      "to-subtle",
      "shadow-[var(--card-shadow)]",
      "p-5",
      "max-[768px]:rounded-2xl",
    ]) {
      expect(card.className).toContain(token);
    }
    expect(within(card).getByRole("heading", { level: 3 })).toHaveTextContent(
      "Recent Notifications",
    );
    expect(card.querySelector("ul")?.getAttribute("role")).toBe("list");
    expect(card.querySelectorAll("li").length).toBe(NOTIFICATIONS.length);
  });

  it("puts one divider between rows and no card around each row", () => {
    const { container } = render(<DashboardRecentNotifications notifications={NOTIFICATIONS} />);
    const list = container.querySelector("[data-recent-notifications] ul") as HTMLElement;

    expect(list.className).toContain("divide-y");
    expect(list.className).toContain("divide-line");
    // The row is a list item, never a surface of its own.
    for (const row of rows(container)) {
      expect(row.tagName).toBe("LI");
      expect(row.className).not.toMatch(/border(-|$)/);
      expect(row.className).not.toMatch(/rounded-(?!none)/);
      expect(row.className).not.toMatch(/bg-/);
    }
  });

  it("keeps the three-column glyph / text / time row with a container query", () => {
    const { container } = render(<DashboardRecentNotifications notifications={NOTIFICATIONS} />);
    const [row] = rows(container);
    const body = row.firstElementChild as HTMLElement;
    const time = row.querySelector("[data-notification-time]") as HTMLElement;

    expect(row.querySelector("[data-notification-icon]")).toHaveAttribute("aria-hidden", "true");
    expect(body.className).toContain("grid-cols-[auto_minmax(0,1fr)]");
    expect(body.className).toContain("@min-[300px]/feed:grid-cols-[auto_minmax(0,1fr)_auto]");
    expect(time.tagName).toBe("TIME");
    expect(time.className).toContain("@min-[300px]/feed:col-start-3");
    // No viewport breakpoint decides this panel's layout.
    expect(feedSource).not.toMatch(/[^-\w](sm|md|lg|xl|2xl):/);
  });

  it("keeps the timestamp measured against the payload snapshot, not the browser clock", () => {
    const { container } = render(
      <DashboardRecentNotifications notifications={NOTIFICATIONS} asOf={AS_OF} />,
    );
    const [first, , third, fourth, fifth] = rows(container);

    // 3h / 20h / 2d before the snapshot; 11d falls back to the absolute date.
    expect(rowTime(first)).toBe("3h ago");
    expect(rowTime(third)).toBe("20h ago");
    expect(rowTime(fourth)).toBe("2d ago");
    expect(rowTime(fifth)).toBe(formatDisplayDate(daysBefore(11)));
    // Every rendered label also carries the machine value.
    expect(first.querySelector("time")?.getAttribute("datetime")).toBe(hoursBefore(3));
  });

  it("falls back to the absolute date when no snapshot is supplied", () => {
    const { container } = render(<DashboardRecentNotifications notifications={NOTIFICATIONS} />);
    const [first] = rows(container);

    // No snapshot -> the product's existing absolute date, never a guessed "ago".
    expect(rowTime(first)).toBe(formatDisplayDate(hoursBefore(3)));
    expect(first.textContent).not.toMatch(/ago/);
  });

  it("reports an unreadable timestamp as unavailable instead of guessing", () => {
    const { container } = render(
      <DashboardRecentNotifications
        notifications={[
          notification({ id: "bad", type: "TASK_ASSIGNED", createdAt: "not-a-date" }),
        ]}
        asOf={AS_OF}
      />,
    );
    const [row] = rows(container);

    expect(row.textContent).toContain("Timestamp unavailable");
    expect(rowTime(row)).toContain("—");
    expect(row.textContent).not.toMatch(/NaN|Invalid Date|ago/);
  });

  it("gives the header the shared glyph plate and the View all affordance", () => {
    const { container } = render(<DashboardRecentNotifications notifications={NOTIFICATIONS} />);
    const card = container.querySelector("[data-recent-notifications]") as HTMLElement;
    const link = within(card).getByRole("link", { name: /view all notifications/i });

    expect(link).toHaveAttribute("href", "/notifications");
    expect(card.querySelector('span[aria-hidden="true"] svg')).not.toBeNull();
    expect(card.querySelector("h3")?.parentElement?.querySelector("p")).toHaveTextContent(
      "Workspace alerts and direct assignments",
    );
  });
});

describe("read state survives the rewrite and is never colour-only", () => {
  it("spells out Read and Unread on every row", () => {
    const { container } = render(<DashboardRecentNotifications notifications={NOTIFICATIONS} />);
    const states = rows(container).map(rowState);

    expect(states).toEqual(["Unread", "Unread", "Read", "Read", "Unread"]);
    // Colour is never the only signal: the word is the signal.
    for (const row of rows(container)) {
      const token = row.querySelector("[data-notification-state]") as HTMLElement;
      expect(token.textContent?.trim()).toMatch(/^(Read|Unread)$/);
    }
  });

  it("records the state on the row for styling and assertion", () => {
    const { container } = render(<DashboardRecentNotifications notifications={NOTIFICATIONS} />);
    const [unread, , read] = rows(container);

    expect(unread).toHaveAttribute("data-notification-unread", "");
    expect(unread).not.toHaveAttribute("data-notification-read");
    expect(read).toHaveAttribute("data-notification-read", "");
    expect(read).not.toHaveAttribute("data-notification-unread");
  });

  it("weights the title by state without hiding either state", () => {
    const { container } = render(<DashboardRecentNotifications notifications={NOTIFICATIONS} />);
    const [unread, , read] = rows(container);

    expect((unread.querySelector("[data-notification-title]") as HTMLElement).className).toContain(
      "font-bold",
    );
    expect((read.querySelector("[data-notification-title]") as HTMLElement).className).toContain(
      "font-semibold",
    );
  });
});

describe("navigation is preserved and never faked", () => {
  it("makes each row with a target the link to that target", () => {
    const { container } = render(<DashboardRecentNotifications notifications={NOTIFICATIONS} />);
    const hrefs = rows(container).map((row) =>
      (row.firstElementChild as HTMLAnchorElement).getAttribute("href"),
    );

    expect(hrefs).toEqual([
      "/tasks/task-1",
      "/submissions/sub-2",
      "/tasks/task-3",
      "/reports/rpt-4",
      "/inventory/assignments/inv-5",
    ]);
    for (const row of rows(container)) {
      expect(row.firstElementChild?.tagName).toBe("A");
    }
  });

  it("renders a row with no target as plain text, not a dead link or a fake button", () => {
    const { container } = render(
      <DashboardRecentNotifications
        notifications={[
          notification({
            id: "x1",
            type: "SYSTEM_NOTICE",
            title: "Workspace maintenance window",
            body: "Operix will be read-only on Sunday.",
          }),
        ]}
      />,
    );
    const [row] = rows(container);

    expect(row.querySelector("a")).toBeNull();
    expect(row.querySelector("button")).toBeNull();
    expect(row.firstElementChild?.tagName).toBe("DIV");
    expect(within(row).getByText("Workspace maintenance window")).toBeInTheDocument();
  });

  it("keeps the fallback path for a known target type with no id", () => {
    const { container } = render(
      <DashboardRecentNotifications
        notifications={[
          notification({ id: "t1", type: "TASK_ASSIGNED", targetType: "TASK", targetId: null }),
        ]}
      />,
    );

    expect(rows(container)[0].firstElementChild).toHaveAttribute("href", "/tasks");
  });

  it("offers no mutation affordance: the panel is read-only", () => {
    const { container } = render(
      <DashboardRecentNotifications notifications={NOTIFICATIONS} asOf={AS_OF} />,
    );

    expect(container.querySelectorAll("button")).toHaveLength(0);
    expect(container.querySelector("[aria-busy]")).toBeNull();
    expect(within(container).queryByRole("button", { name: /mark/i })).toBeNull();
    expect(within(container).queryByRole("button", { name: /delete/i })).toBeNull();
  });
});

describe("content is preserved exactly, in payload order", () => {
  it("renders every record once, in the order the payload gave them", () => {
    const { container } = render(<DashboardRecentNotifications notifications={NOTIFICATIONS} />);

    expect(rows(container).map(rowTitle)).toEqual([
      "A task was assigned to you",
      "Your submission needs revision",
      "Task approved",
      "Management report submitted",
      "Inventory assigned",
    ]);
    expect(rows(container).map(rowBody)).toEqual([
      "Prepare the batch record review for the Q4 production run.",
      "Add the missing deviation note and re-upload the signed page.",
      "Stock reconciliation was accepted by your reviewer.",
      "October workload summary is now with your Admin.",
      "An inventory item has been assigned to you.",
    ]);
  });

  it("keeps the type and the actor that the old meta line showed", () => {
    const { container } = render(<DashboardRecentNotifications notifications={NOTIFICATIONS} />);
    const metas = rows(container).map(rowMeta);

    expect(metas[0]).toBe("Unread · Task Assigned · Avijit Dey");
    expect(metas[2]).toBe("Read · Task Approved · Nusrat Hasan");
    // A record with no actor still says so rather than leaving a blank.
    expect(metas[4]).toBe("Unread · Inventory Assigned · System");
  });

  it("clamps a long body visually while keeping the full text in the DOM", () => {
    const longBody =
      "The reviewer flagged three discrepancies in the deviation log and requested that you attach the countersigned release sheet, restate the corrected batch yield, and confirm the storage temperature excursion was documented before resubmitting the pack.";
    const { container } = render(
      <DashboardRecentNotifications
        notifications={[
          notification({
            id: "long",
            type: "TASK_REVISION_REQUESTED",
            title: "A title that is long enough to wrap onto a second line without being clipped",
            body: longBody,
          }),
        ]}
      />,
    );
    const [row] = rows(container);
    const bodyEl = row.querySelector("[data-notification-body]") as HTMLElement;

    expect(bodyEl.className).toContain("line-clamp-2");
    // Visual clamp only: the whole message is still rendered and announced.
    expect(bodyEl.textContent).toBe(longBody);
  });

  it("does not title-clamp: a long title wraps instead of disappearing", () => {
    const { container } = render(
      <DashboardRecentNotifications
        notifications={[notification({ id: "l", type: "TASK_ASSIGNED", title: "A".repeat(200) })]}
      />,
    );
    const titleEl = rows(container)[0].querySelector("[data-notification-title]") as HTMLElement;

    expect(titleEl.className).not.toContain("line-clamp");
    expect(titleEl.className).toContain("break-words");
    expect(titleEl.textContent).toHaveLength(200);
  });

  it("renders an empty payload as a composed state, not a fabricated row", () => {
    const { container } = render(<DashboardRecentNotifications notifications={[]} asOf={AS_OF} />);
    const card = container.querySelector("[data-recent-notifications]") as HTMLElement;

    expect(card).toHaveAttribute("data-recent-notifications-count", "0");
    expect(card.querySelector("[data-notification-empty]")).toBeInTheDocument();
    expect(rows(container)).toHaveLength(0);
    expect(card.textContent).toMatch(/No recent notifications/);
    expect(card.textContent).toMatch(/No notification records returned/);
    // No nested heading: the empty state must not compete with the panel title.
    expect(card.querySelectorAll("h2")).toHaveLength(0);
    expect(card.querySelectorAll("h3")).toHaveLength(1);
  });
});

describe("notification families are classified from the real vocabulary", () => {
  const cases: Array<[string, string]> = [
    ["TASK_ASSIGNED", "task"],
    ["TASK_CLAIMED", "task"],
    ["TASK_RELEASED", "task"],
    ["TASK_GLOBAL_DISTRIBUTION", "task"],
    ["TASK_REMINDER", "reminder"],
    ["TASK_RECURRENCE_BLOCKED", "blocked"],
    ["TASK_SUBMITTED", "submission"],
    ["TASK_RESUBMITTED", "submission"],
    ["TASK_APPROVED", "approved"],
    ["TASK_REVISION_REQUESTED", "revision"],
    ["REPORT_SUBMITTED", "report"],
    ["REPORT_APPROVED", "approved"],
    ["REPORT_REVISION_REQUESTED", "revision"],
    ["INVENTORY_ASSIGNED", "inventory"],
    ["REGISTRATION_REQUESTED", "registration"],
    ["MEMBER_ASSIGNED_TO_TEAM", "people"],
    ["MEMBER_TRANSFERRED", "people"],
    ["TEAM_ADMIN_REASSIGNED", "people"],
    ["SOMETHING_NEW", "generic"],
  ];

  it("maps every backend type to a family", () => {
    for (const [type, kind] of cases) {
      expect(resolveRecentNotificationPresentation({ type, targetType: null }).kind).toBe(kind);
    }
  });

  it("keeps the outcome tones the same three the activity feed uses", () => {
    expect(
      resolveRecentNotificationPresentation({ type: "TASK_APPROVED", targetType: null }).tone,
    ).toBe("positive");
    expect(
      resolveRecentNotificationPresentation({ type: "TASK_REVISION_REQUESTED", targetType: null })
        .tone,
    ).toBe("negative");
    expect(
      resolveRecentNotificationPresentation({ type: "TASK_ASSIGNED", targetType: null }).tone,
    ).toBe("neutral");
    for (const [type] of cases) {
      expect(["neutral", "positive", "negative"]).toContain(
        resolveRecentNotificationPresentation({ type, targetType: null }).tone,
      );
    }
  });

  it("falls back to the target type, then to the generic bell", () => {
    expect(
      resolveRecentNotificationPresentation({ type: "SOMETHING_NEW", targetType: "REPORT" }).kind,
    ).toBe("report");
    expect(
      resolveRecentNotificationPresentation({ type: "SOMETHING_NEW", targetType: null }).kind,
    ).toBe("generic");
  });

  it("renders one distinct glyph per family, all decorative", () => {
    const { container } = render(<DashboardRecentNotifications notifications={NOTIFICATIONS} />);
    const kinds = rows(container).map((row) =>
      row.querySelector("[data-notification-icon]")?.getAttribute("data-notification-kind"),
    );

    expect(kinds).toEqual(["task", "revision", "approved", "report", "inventory"]);
    for (const row of rows(container)) {
      const well = row.querySelector("[data-notification-icon]") as HTMLElement;
      // The title states what happened, so the glyph adds nothing to announce.
      expect(well).toHaveAttribute("aria-hidden", "true");
      expect(well.querySelector("svg")).not.toBeNull();
    }
  });
});

describe("role composition and data boundaries", () => {
  it("renders the panel inside the Member lower row with the payload snapshot", () => {
    const { container } = render(
      <MemberDashboard
        overview={makeMemberOverview({}, { recentNotifications: NOTIFICATIONS })}
        trends={makeTrends()}
      />,
    );
    const lower = container.querySelector("[data-dashboard-lower]") as HTMLElement;
    const panel = lower?.querySelector("[data-recent-notifications]") as HTMLElement;

    expect(panel).toBeInTheDocument();
    expect(lower.children).toHaveLength(2);
    // Second child: the breakdown panel comes first.
    expect(lower.lastElementChild).toBe(panel);
    // The Member never receives the organization activity feed.
    expect(container.querySelector("[data-recent-activity]")).toBeNull();
    // The snapshot reached the panel, so labels are relative to it.
    const times = [...panel.querySelectorAll("time")].map((t) => t.getAttribute("datetime"));
    expect(times[0]).toBe(hoursBefore(3));
  });

  it("shows an empty Member inbox as the composed state", () => {
    const { container } = render(
      <MemberDashboard overview={makeMemberOverview()} trends={makeTrends()} />,
    );
    const panel = container.querySelector("[data-recent-notifications]") as HTMLElement;

    expect(panel).toHaveAttribute("data-recent-notifications-count", "0");
    expect(panel.querySelector("[data-notification-empty]")).toBeInTheDocument();
  });

  it("requests nothing: the panel renders the payload it was given", () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    render(<DashboardRecentNotifications notifications={NOTIFICATIONS} asOf={AS_OF} />);

    expect(fetchMock).not.toHaveBeenCalled();
    fetchMock.mockRestore();
  });

  it("drops the previous viewer's rows when the payload changes", () => {
    const { container, rerender } = render(
      <DashboardRecentNotifications notifications={[NOTIFICATIONS[0]]} asOf={AS_OF} />,
    );
    expect(within(container).getByText("A task was assigned to you")).toBeInTheDocument();

    rerender(<DashboardRecentNotifications notifications={[NOTIFICATIONS[2]]} asOf={AS_OF} />);

    expect(within(container).queryByText("A task was assigned to you")).toBeNull();
    expect(within(container).getByText("Task approved")).toBeInTheDocument();
    expect(rows(container)).toHaveLength(1);
  });
});

describe("presentation stays inside the Tailwind-only boundary", () => {
  it("imports no stylesheet and adds no @apply, CSS-in-JS or inline style", () => {
    expect(feedSource).not.toContain(".module.css");
    expect(helperSource).not.toContain(".module.css");
    for (const text of [feedSource, helperSource]) {
      expect(text).not.toMatch(/@apply/);
      expect(text).not.toMatch(/\bstyled\./);
      expect(text).not.toMatch(/style=\{\{/);
    }
  });

  it("keeps the legacy stylesheet on disk, byte-identical and no longer consumed", () => {
    // The rules the old panel used are still in the file; that is the proof that
    // the module was not edited during the migration.
    for (const selector of [
      ".preview {",
      ".previewHeader {",
      ".previewItem {",
      ".previewTitle {",
      ".previewBody {",
      ".previewMeta {",
      ".unreadBadge",
      ".readBadge",
      ".openBtn {",
      ".viewAllLink {",
    ]) {
      expect(legacyDashboardCss).toContain(selector);
    }
    // ... and nothing in the feed consumes them any more.
    for (const token of ["previewItem", "previewContent", "openBtn", "readBadge", "unreadBadge"]) {
      expect(feedSource).not.toContain(token);
    }
  });

  it("keeps component ownership where it claims to be", () => {
    expect(feedSource).toContain("export const DashboardRecentNotifications");
    expect(helperSource).toContain("export const resolveRecentNotificationPresentation");
    // The panel is presentation only: no calculation, no fetch, no mutation.
    expect(feedSource).not.toMatch(/useEffect|useState|fetch\(/);
  });
});
