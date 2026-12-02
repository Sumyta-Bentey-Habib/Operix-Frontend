import { readFileSync } from "node:fs";
import path from "node:path";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { DashboardRecentActivity } from "@/features/dashboard/components/RecentFeed/RecentFeed";
import {
  formatRecentActivityTime,
  resolveRecentActivityPresentation,
} from "@/features/dashboard/components/RecentFeed/recent-activity.helpers";
import { SuperAdminDashboard } from "@/features/dashboard/components/RoleDashboards/SuperAdminDashboard";
import { MemberDashboard } from "@/features/dashboard/components/RoleDashboards/MemberDashboard";
import type { ActivityRecord } from "@/features/activities/types/activity.types";
import { formatDisplayDate } from "@/utils/date";
import {
  makeMemberOverview,
  makeSuperAdminOverview,
  makeTrends,
} from "@/test/support/fixtures/dashboard";

/**
 * Recent Activity feed (UI-D05-VP5-D1).
 *
 * The Dashboard preview used to render each event as its own bordered card with
 * a separate "Open" chip. It is now one compact feed: icon, event text, actor,
 * timestamp, inside the shared Dashboard card surface.
 *
 * Two rules run through every case here:
 *
 * 1. the feed renders only what the activity record carries - no invented
 *    event, actor, description, rank, count or timestamp;
 * 2. the presentation never changes what the event means: the same action code
 *    always keeps its own identity, and an unreadable timestamp is reported as
 *    unavailable rather than guessed.
 *
 * Geometry (row density, timestamp alignment) is proven in the real-browser
 * gate; jsdom has no layout engine.
 */

const COMPONENT_DIR = path.resolve(
  import.meta.dirname,
  "../../../../features/dashboard/components",
);

const source = (relative: string) => readFileSync(path.join(COMPONENT_DIR, relative), "utf8");

const feedSource = source("RecentFeed/RecentFeed.tsx");
const helperSource = source("RecentFeed/recent-activity.helpers.ts");

/** The fixture overview's own snapshot time. */
const AS_OF = "2026-08-23T00:00:00.000Z";
const AS_OF_MS = Date.parse(AS_OF);

const hoursBefore = (hours: number) => new Date(AS_OF_MS - hours * 3_600_000).toISOString();
const daysBefore = (days: number) => new Date(AS_OF_MS - days * 86_400_000).toISOString();

const activity = (
  id: string,
  action: string,
  entityType: string,
  createdAt: string,
  actorName: string | null,
  entityId: string | null = null,
): ActivityRecord => ({
  id,
  actorId: actorName ? `member-${id}` : null,
  action,
  entityType,
  entityId,
  metadata: null,
  createdAt,
  actor: actorName ? { id: `member-${id}`, name: actorName } : null,
});

/* Real action codes from the backend activity allowlist. */
const EVENTS: ActivityRecord[] = [
  activity(
    "a1",
    "REGISTRATION_PASSWORD_CONFIGURED",
    "USER",
    hoursBefore(2),
    "Nusrat Hasan",
    "user-9",
  ),
  activity("a2", "REGISTRATION_APPROVED", "USER", hoursBefore(5), "Avijit Dey", "user-9"),
  activity("a3", "TASK_COMPLETED_DIRECT", "TASK", hoursBefore(26), "Alexandra Sultana", "task-14"),
  activity("a4", "TASK_SUBMITTED", "TASK", daysBefore(3), "Javier Rahman", "task-15"),
  activity("a5", "MEMBER_IMPORT_EXECUTED", "IMPORT", daysBefore(12), null),
];

const renderFeed = (activities: ActivityRecord[], asOf: string | undefined = AS_OF) =>
  render(<DashboardRecentActivity activities={activities} asOf={asOf} />);

const rows = (container: HTMLElement) => [
  ...container.querySelectorAll<HTMLElement>("[data-recent-activity-row]"),
];

describe("one event keeps one identity", () => {
  it.each([
    ["REGISTRATION_PASSWORD_CONFIGURED", "USER", "security", "neutral"],
    ["REGISTRATION_SETUP_RESENT", "USER", "security", "neutral"],
    ["REGISTRATION_APPROVED", "USER", "approved", "positive"],
    ["TASK_COMPLETED_DIRECT", "TASK", "approved", "positive"],
    ["TASK_APPROVED", "TASK", "approved", "positive"],
    ["REGISTRATION_REJECTED", "USER", "rejected", "negative"],
    ["TASK_REVISION_REQUESTED", "TASK", "task", "neutral"],
    ["TASK_ATTACHMENTS_ADDED", "TASK", "document", "neutral"],
    ["MEMBER_IMPORT_EXECUTED", "IMPORT", "document", "neutral"],
    ["REPORT_SUBMITTED", "REPORT", "report", "neutral"],
    ["TASK_REMINDER_SENT", "TASK", "task", "neutral"],
    ["TEAM_UPDATED", "TEAM", "people", "neutral"],
  ])("%s reads as %s", (action, entityType, kind, tone) => {
    expect(resolveRecentActivityPresentation({ action, entityType })).toEqual({ kind, tone });
  });

  it("falls back to the entity type, then to a claim-free generic icon", () => {
    // Unknown action, known entity: the entity still says what moved.
    expect(
      resolveRecentActivityPresentation({ action: "SOME_FUTURE_ACTION", entityType: "TASK" }),
    ).toEqual({ kind: "task", tone: "neutral" });
    // Unknown on both axes: nothing is claimed.
    expect(
      resolveRecentActivityPresentation({ action: "SOME_FUTURE_ACTION", entityType: "UNKNOWN" }),
    ).toEqual({ kind: "generic", tone: "neutral" });
  });

  it("reserves the two verdict tones for verdicts only", () => {
    const kindTones = [
      "security",
      "approved",
      "rejected",
      "document",
      "report",
      "task",
      "people",
      "generic",
    ].map((kind) => {
      const action =
        kind === "security"
          ? "PASSWORD_CHANGED"
          : kind === "approved"
            ? "TASK_COMPLETED_DIRECT"
            : kind === "rejected"
              ? "REGISTRATION_REJECTED"
              : kind === "document"
                ? "FILE_UPLOADED"
                : kind === "report"
                  ? "REPORT_SUBMITTED"
                  : kind === "task"
                    ? "TASK_CREATED"
                    : "UNKNOWN_ACTION";
      return resolveRecentActivityPresentation({ action, entityType: "UNKNOWN" }).tone;
    });

    expect(kindTones.filter((tone) => tone === "positive")).toHaveLength(1);
    expect(kindTones.filter((tone) => tone === "negative")).toHaveLength(1);
  });
});

describe("timestamps are reported, never invented", () => {
  it.each([
    [30, "Just now"],
    [90, "1m ago"],
    [59 * 60, "59m ago"],
    [2 * 3600, "2h ago"],
    [26 * 3600, "1d ago"],
    [6 * 86_400, "6d ago"],
  ])("labels %i seconds of age as %s", (seconds, label) => {
    const createdAt = new Date(AS_OF_MS - seconds * 1000).toISOString();
    expect(formatRecentActivityTime(createdAt, AS_OF_MS).label).toBe(label);
  });

  it("keeps the absolute date for anything a week old or older", () => {
    const createdAt = daysBefore(8);
    const time = formatRecentActivityTime(createdAt, AS_OF_MS);

    expect(time.isRelative).toBe(false);
    expect(time.label).toBe(formatDisplayDate(createdAt));
    expect(time.label).not.toMatch(/ago/);
  });

  it("never renders a future timestamp as if it were recent", () => {
    // Clock skew must not produce "in 3h" or a negative age.
    const createdAt = new Date(AS_OF_MS + 3 * 3_600_000).toISOString();
    const time = formatRecentActivityTime(createdAt, AS_OF_MS);

    expect(time.isRelative).toBe(false);
    expect(time.label).toBe(formatDisplayDate(createdAt));
  });

  it("reports an unreadable timestamp as missing instead of NaN", () => {
    expect(formatRecentActivityTime("not-a-date", AS_OF_MS)).toEqual({
      label: null,
      absolute: null,
      iso: null,
      isRelative: false,
    });
  });

  it("falls back to the absolute date when the snapshot time is unusable", () => {
    const createdAt = hoursBefore(2);
    const time = formatRecentActivityTime(createdAt, Number.NaN);

    expect(time.isRelative).toBe(false);
    expect(time.label).toBe(formatDisplayDate(createdAt));
  });

  it("carries the machine value on every row and the absolute date for screen readers", () => {
    const { container } = renderFeed(EVENTS);
    const [first] = rows(container);
    const time = first.querySelector("time") as HTMLTimeElement;

    expect(time.getAttribute("datetime")).toBe(hoursBefore(2));
    expect(time).toHaveAttribute("title", formatDisplayDate(hoursBefore(2)));
    expect(within(first).getByText("2h ago")).toBeInTheDocument();
    expect(within(first).getByText(formatDisplayDate(hoursBefore(2)))).toBeInTheDocument();
    // Exactly one timestamp element: the accessible alternative is not a second clock.
    expect(first.querySelectorAll("time")).toHaveLength(1);
  });
});

describe("the feed shows the real events in the real order", () => {
  it("renders every returned event once, in payload order, with its own title", () => {
    const { container } = renderFeed(EVENTS);
    const rendered = rows(container);

    expect(rendered).toHaveLength(5);
    expect(rendered.map((row) => row.querySelector("p")!.textContent)).toEqual([
      "Registration Password Configured",
      "Registration Approved",
      "Task Completed Direct",
      "Task Submitted",
      "Member Import Executed",
    ]);
    expect(container.querySelector("[data-recent-activity-count]")).toHaveAttribute(
      "data-recent-activity-count",
      "5",
    );
  });

  it("shows the recorded actor and falls back to System only when none is stored", () => {
    const { container } = renderFeed(EVENTS);

    expect(within(rows(container)[0]).getByText("Nusrat Hasan")).toBeInTheDocument();
    expect(within(rows(container)[4]).getByText("System")).toBeInTheDocument();
  });

  it("renders a single event without padding the list", () => {
    const { container } = renderFeed([EVENTS[1]]);

    expect(rows(container)).toHaveLength(1);
    expect(screen.getByText("Registration Approved")).toBeInTheDocument();
  });

  it("invents no event, count, percentage, rank or relative time", () => {
    const { container } = renderFeed(EVENTS);
    const text = container.textContent ?? "";

    // Nothing from the design reference's sample feed may appear here.
    expect(text).not.toMatch(/New document uploaded/i);
    expect(text).not.toMatch(/\b(1st|2nd|3rd)\b/i);
    expect(text).not.toMatch(/\d+\s*%/);
    // Actor names are the only secondary line; no synthesised descriptions.
    expect(text).not.toMatch(/successfully|failed|could not/i);
  });

  it("keeps a long title and a long actor name intact instead of truncating them", () => {
    const longEvent = activity(
      "long-1",
      "TASK_ATTACHMENTS_ADDED",
      "TASK",
      hoursBefore(3),
      "Mohammad Abdul Karim Hossain Chowdhury",
      "task-77",
    );
    const { container } = renderFeed([longEvent]);
    const [row] = rows(container);
    const title = row.querySelector("[data-recent-activity-title]") as HTMLElement;
    const context = row.querySelector("[data-recent-activity-context]") as HTMLElement;

    expect(title.textContent).toBe("Task Attachments Added");
    expect(context.textContent).toBe("Mohammad Abdul Karim Hossain Chowdhury");
    // Wrapping, not ellipsis: no truncate/line-clamp utility may creep in.
    expect(title.className).toContain("break-words");
    expect(title.className).not.toContain("truncate");
    expect(title.className).not.toContain("line-clamp");
    expect(context.className).toContain("break-words");
  });

  it("keeps an unreadable timestamp visible as unavailable and does not crash", () => {
    const broken = activity("bad-1", "REGISTRATION_APPROVED", "USER", "not-a-date", "Avijit Dey");
    const { container } = renderFeed([broken]);
    const [row] = rows(container);

    expect(row.querySelector("time")).not.toHaveAttribute("datetime");
    expect(row.textContent).toMatch(/Timestamp unavailable/);
    expect(row.textContent).not.toMatch(/NaN|Invalid Date/);
  });
});

describe("the empty feed is a measured zero", () => {
  it("states the empty feed without inventing a placeholder event", () => {
    const { container } = renderFeed([]);
    const empty = container.querySelector("[data-recent-activity-empty]");

    expect(empty).toBeInTheDocument();
    expect(rows(container)).toHaveLength(0);
    expect(screen.getByText("No recent activity")).toBeInTheDocument();
    expect(screen.getByText("No activity records returned.")).toBeInTheDocument();
    expect(screen.queryByText(/unavailable/i)).not.toBeInTheDocument();
  });

  it("keeps the empty state distinguishable from loading and error", () => {
    // The panel never renders a skeleton or an error itself: the Dashboard
    // section owns those states, so an empty array can only mean "no events".
    const { container } = renderFeed([]);

    expect(container.querySelector("[data-recent-activity-empty]")).toBeInTheDocument();
    expect(container.querySelector("[aria-busy='true']")).toBeNull();
    expect(container.querySelector("[role='alert']")).toBeNull();
  });
});

describe("navigation keeps working without pretending", () => {
  it("keeps View all Activity pointing at the existing feed route", () => {
    const { container } = renderFeed(EVENTS);
    const link = within(container).getByRole("link", { name: /view all activity/i });

    expect(link).toHaveAttribute("href", "/activity");
    expect(link.className).toContain("focus-visible:outline");
  });

  it("links an event to its real target and leaves unresolvable events as text", () => {
    const { container } = renderFeed(EVENTS);
    const rendered = rows(container);

    // TASK events resolve to the task route.
    expect(within(rendered[2]).getByRole("link")).toHaveAttribute("href", "/tasks/task-14");
    // USER and IMPORT records have no destination, so no link and no fake action.
    expect(rendered[0].querySelector("a")).toBeNull();
    expect(rendered[4].querySelector("a")).toBeNull();
    expect(container.textContent).not.toMatch(/\bOpen\b/);
  });
});

describe("role scope and surrounding surfaces are untouched", () => {
  it("gives Super Admin the activity feed inside the unchanged dashboard frame", () => {
    const { container } = render(
      <SuperAdminDashboard
        overview={makeSuperAdminOverview({}, { recentActivity: EVENTS })}
        trends={makeTrends()}
        days={7}
      />,
    );

    const feed = container.querySelector("[data-recent-activity]");
    expect(feed).toBeInTheDocument();
    expect(rows(feed as HTMLElement)).toHaveLength(5);

    // VP5-A and VP5-B surfaces are untouched by this batch.
    expect(container.querySelectorAll("[data-exec-kpi-card]")).toHaveLength(4);
    expect(container.querySelector("[data-dashboard-analytics]")).toBeInTheDocument();
    expect(container.querySelector("[data-operational-details]")).toBeInTheDocument();
  });

  it("gives a Member only its own notifications, never another user's activity", () => {
    const { container } = render(
      <MemberDashboard overview={makeMemberOverview()} trends={makeTrends()} />,
    );

    expect(container.querySelector("[data-recent-activity]")).toBeNull();
    expect(container.textContent).toMatch(/Recent Notifications/);
  });

  it("drops the previous viewer's rows when the data changes", () => {
    const { container, rerender } = renderFeed([EVENTS[0]]);
    expect(screen.getByText("Registration Password Configured")).toBeInTheDocument();

    rerender(<DashboardRecentActivity activities={[EVENTS[2]]} asOf={AS_OF} />);

    expect(screen.queryByText("Registration Password Configured")).not.toBeInTheDocument();
    expect(screen.getByText("Task Completed Direct")).toBeInTheDocument();
    expect(rows(container)).toHaveLength(1);
  });

  it("requests nothing: the feed renders the payload it was given", () => {
    const fetchMock = vi.spyOn(globalThis, "fetch");
    renderFeed(EVENTS);

    expect(fetchMock).not.toHaveBeenCalled();
    fetchMock.mockRestore();
  });
});

describe("presentation stays inside the Tailwind-only boundary", () => {
  it("moves the timestamp under the text through a container query, not a viewport one", () => {
    const { container } = renderFeed(EVENTS);
    const list = container.querySelector("[data-recent-activity] ul") as HTMLElement;
    const [row] = rows(container);

    expect(list.className).toContain("@container/feed");
    // The row box is the <li>; the grid that moves the timestamp is its child.
    const rowBody = row.firstElementChild as HTMLElement;
    expect(rowBody.className).toContain("@min-[300px]/feed:grid-cols-[auto_minmax(0,1fr)_auto]");
    const time = row.querySelector("time") as HTMLElement;
    expect(time.className).toContain("col-start-2");
    expect(time.className).toContain("row-start-2");
    expect(time.className).toContain("@min-[300px]/feed:col-start-3");
    expect(time.className).toContain("@min-[300px]/feed:row-start-1");
    expect(feedSource).not.toMatch(/sm:|md:|lg:|xl:/);
  });

  it("treats the event glyph as decoration next to the spelled-out action", () => {
    const { container } = renderFeed(EVENTS);
    const [row] = rows(container);
    const well = row.querySelector("[data-recent-activity-icon]") as HTMLElement;

    expect(well).toHaveAttribute("aria-hidden", "true");
    expect(well.querySelector("svg")).not.toBeNull();
    // The action is still spelled out in full, so colour is never the only signal.
    expect(within(row).getByText("Registration Password Configured")).toBeInTheDocument();
  });

  it("uses the shared Dashboard card surface and the canonical strings", () => {
    const { container } = renderFeed(EVENTS);
    const card = container.querySelector("[data-recent-activity]") as HTMLElement;

    expect(card.className).toContain("rounded-[20px]");
    expect(card.className).toContain("border-line");
    expect(card.className).toContain("bg-linear-to-br");
    expect(card.querySelector("h3")).toHaveTextContent("Recent Activity");
  });

  it("adds no stylesheet, module import, @apply, CSS-in-JS or inline presentation style", () => {
    expect(helperSource).not.toContain(".module.css");
    for (const text of [feedSource, helperSource]) {
      expect(text).not.toMatch(/@apply/);
      expect(text).not.toMatch(/\bstyled\./);
      expect(text).not.toMatch(/style=\{\{/);
    }
    // UI-D05-VP5-D3: the notifications panel was the last consumer of the legacy
    // module, so the whole file is now stylesheet-free. Both panels are asserted
    // separately rather than trusting the file-level check alone.
    expect(feedSource).not.toContain(".module.css");
    expect(feedSource).not.toContain("styles.");
    const activityBlock = feedSource.slice(
      feedSource.indexOf("export const DashboardRecentActivity"),
      feedSource.indexOf("export const DashboardRecentNotifications"),
    );
    const notificationBlock = feedSource.slice(
      feedSource.indexOf("export const DashboardRecentNotifications"),
    );
    expect(activityBlock.length).toBeGreaterThan(0);
    expect(notificationBlock.length).toBeGreaterThan(0);
    expect(activityBlock).not.toContain("styles.");
    expect(notificationBlock).not.toContain("styles.");
  });
});
