import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { OperixApiError } from "@/lib/api";
import { TopContributorsPanel } from "@/features/dashboard/components/TopContributors/TopContributorsPanel";
import type { DashboardTopContributorsState } from "@/features/dashboard/hooks/use-dashboard-top-contributors";
import {
  makeMemberTopContributors,
  makeThreeContributors,
  makeTopContributorEntry,
  makeTopContributors,
} from "@/test/support/fixtures/dashboard";

/**
 * Top Contributors panel (UI-D05-C3-B3).
 *
 * Everything asserted here is bound to the backend contract: `entries` for
 * SUPER_ADMIN and ADMIN, `self` for MEMBER, `window.days` for the reporting
 * period, `eligibleMemberCount` for the population. There is no percentage and
 * no composite score in the contract, so none may appear on screen.
 */

const state = (
  overrides: Partial<DashboardTopContributorsState> = {},
): DashboardTopContributorsState => ({
  contributors: makeTopContributors(),
  loading: false,
  error: null,
  refresh: vi.fn(),
  ...overrides,
});

const renderedRanks = (container: HTMLElement): string[] =>
  [...container.querySelectorAll("[data-top-contributor-entry]")].map(
    (entry) => entry.getAttribute("data-rank") ?? "",
  );

describe("TopContributorsPanel — ranked roles", () => {
  it("renders the Super Admin organization ranking with real completed-task counts", () => {
    const { container } = render(<TopContributorsPanel state={state()} role="SUPER_ADMIN" />);

    expect(screen.getByRole("heading", { name: "Top Contributors" })).toBeInTheDocument();
    expect(container.querySelectorAll("[data-top-contributor-entry]")).toHaveLength(3);

    const counts = [...container.querySelectorAll("[data-contributor-count]")].map(
      (node) => node.textContent,
    );
    expect(counts).toEqual(["18", "11", "7"]);
    expect(screen.getByText("Alexa S.")).toBeInTheDocument();
    expect(screen.getByText("Nusrat H.")).toBeInTheDocument();
    expect(screen.getByText("Javier R.")).toBeInTheDocument();
  });

  it("keeps DOM reading order 1-2-3 while the visual order is 2-1-3", () => {
    const { container } = render(<TopContributorsPanel state={state()} role="SUPER_ADMIN" />);

    expect(renderedRanks(container)).toEqual(["1", "2", "3"]);

    // Each place is positioned by its grid column, never by reordering the DOM.
    const first = container.querySelector('[data-rank="1"]') as HTMLElement;
    expect(first.className).toContain("col-start-2");
  });

  it("renders Admin team-scoped entries exactly as returned, without adding members", () => {
    const teamEntries = [
      makeTopContributorEntry({ rank: 1, memberId: "t-1", name: "Zulu Amin", completedTasks: 9 }),
      makeTopContributorEntry({ rank: 2, memberId: "t-2", name: "Self Member", completedTasks: 5 }),
    ];
    const { container } = render(
      <TopContributorsPanel
        state={state({
          contributors: makeTopContributors(teamEntries, {
            role: "ADMIN",
            scope: "TEAM",
            eligibleMemberCount: 4,
          }),
        })}
        role="ADMIN"
      />,
    );

    expect(container.querySelectorAll("[data-top-contributor-entry]")).toHaveLength(2);
    expect(screen.getByText("Zulu Amin")).toBeInTheDocument();
    expect(screen.queryByText("Outside Star")).not.toBeInTheDocument();
    expect(screen.getByText("4 eligible")).toBeInTheDocument();
  });

  it("shows one contributor, then two, then three without fake empty places", () => {
    const entries = makeThreeContributors();

    const one = render(
      <TopContributorsPanel
        state={state({ contributors: makeTopContributors([entries[0]]) })}
        role="SUPER_ADMIN"
      />,
    );
    expect(one.container.querySelectorAll("[data-top-contributor-entry]")).toHaveLength(1);
    expect(renderedRanks(one.container)).toEqual(["1"]);
    one.unmount();

    const two = render(
      <TopContributorsPanel
        state={state({ contributors: makeTopContributors(entries.slice(0, 2)) })}
        role="SUPER_ADMIN"
      />,
    );
    expect(renderedRanks(two.container)).toEqual(["1", "2"]);
    two.unmount();

    const three = render(<TopContributorsPanel state={state()} role="SUPER_ADMIN" />);
    expect(renderedRanks(three.container)).toEqual(["1", "2", "3"]);
  });

  it("states a measured empty population instead of inventing a contributor", () => {
    const { container } = render(
      <TopContributorsPanel
        state={state({
          contributors: makeTopContributors([], { eligibleMemberCount: 0 }),
        })}
        role="SUPER_ADMIN"
      />,
    );

    expect(container.querySelector("[data-top-contributors-empty]")).toBeInTheDocument();
    expect(container.querySelectorAll("[data-top-contributor-entry]")).toHaveLength(0);
    expect(screen.getByText("No contributors yet for this period.")).toBeInTheDocument();
    // A measured zero is never phrased as a failed request.
    expect(
      screen.queryByText("Top contributors are unavailable right now."),
    ).not.toBeInTheDocument();
  });

  it("marks a historically inactive contributor without dropping the ranking", () => {
    const { container } = render(
      <TopContributorsPanel
        state={state({
          contributors: makeTopContributors([
            makeTopContributorEntry({
              rank: 1,
              memberId: "p-1",
              name: "Peer Inactive",
              status: "INACTIVE",
            }),
          ]),
        })}
        role="ADMIN"
      />,
    );

    const entry = container.querySelector("[data-top-contributor-entry]") as HTMLElement;
    expect(entry.getAttribute("data-contributor-status")).toBe("INACTIVE");
    expect(container.querySelector("[data-contributor-inactive]")).toBeInTheDocument();
    expect(screen.getByText("Not currently active")).toBeInTheDocument();
  });

  it("takes the reporting period from the response window, not from a constant", () => {
    render(
      <TopContributorsPanel
        state={state({
          contributors: makeTopContributors(makeThreeContributors(), {
            window: {
              key: "LAST_90_DAYS",
              days: 90,
              start: "2026-08-30T18:00:00.000Z",
              endExclusive: "2026-11-28T14:05:00.000Z",
            },
          }),
        })}
        role="SUPER_ADMIN"
      />,
    );

    expect(screen.getByText("Tasks completed in the last 90 days")).toBeInTheDocument();
  });

  it("never prints a fabricated performance percentage or score", () => {
    const { container } = render(<TopContributorsPanel state={state()} role="SUPER_ADMIN" />);
    const text = container.textContent ?? "";

    expect(text).not.toContain("%");
    expect(text).not.toMatch(/performance score|productivity|coefficient/i);
  });

  it("reports the eligible population, not the three rendered places", () => {
    render(
      <TopContributorsPanel
        state={state({
          contributors: makeTopContributors(makeThreeContributors(), { eligibleMemberCount: 26 }),
        })}
        role="SUPER_ADMIN"
      />,
    );

    expect(screen.getByText("26 eligible")).toBeInTheDocument();
  });
});

describe("TopContributorsPanel — member self view", () => {
  it("renders the personal contribution with no rank and no other member", () => {
    const { container } = render(
      <TopContributorsPanel
        state={state({ contributors: makeMemberTopContributors() })}
        role="MEMBER"
      />,
    );

    expect(screen.getByRole("heading", { name: "Your Contribution" })).toBeInTheDocument();
    expect(container.querySelector("[data-top-contributor-self]")).toBeInTheDocument();

    const text = container.textContent ?? "";
    expect(text).not.toMatch(/\b(1st|2nd|3rd)\b/);
    expect(text).not.toMatch(/Top Contributors/);
    expect(text).not.toMatch(/Alexa S\.|Nusrat H\.|Javier R\./);
    expect(text).not.toContain("eligible");
  });

  it("prints the four supported personal metrics", () => {
    const { container } = render(
      <TopContributorsPanel
        state={state({ contributors: makeMemberTopContributors() })}
        role="MEMBER"
      />,
    );

    const metrics = [...container.querySelectorAll("[data-contributor-self-metric]")].map((node) =>
      node.getAttribute("data-contributor-self-metric"),
    );
    expect(metrics).toEqual([
      "completedTasks",
      "onTimeCompletedTasks",
      "completedWithDeadline",
      "revisionsRequested",
    ]);
    expect(
      container.querySelector('[data-contributor-self-metric="completedTasks"] strong')
        ?.textContent,
    ).toBe("5");
  });

  it("shows a genuine zero contribution as zero, not as an error", () => {
    const { container } = render(
      <TopContributorsPanel
        state={state({
          contributors: makeMemberTopContributors({
            completedTasks: 0,
            onTimeCompletedTasks: 0,
            completedWithDeadline: 0,
            revisionsRequested: 0,
          }),
        })}
        role="MEMBER"
      />,
    );

    expect(container.querySelector("[data-top-contributors-error]")).not.toBeInTheDocument();
    expect(screen.getAllByText("0")).toHaveLength(4);
    expect(
      screen.getByText("You have not completed a task in this period yet."),
    ).toBeInTheDocument();
  });
});

describe("TopContributorsPanel — independent states", () => {
  it("renders a loading skeleton with an announced status", () => {
    const { container } = render(
      <TopContributorsPanel
        state={state({ contributors: null, loading: true })}
        role="SUPER_ADMIN"
      />,
    );

    expect(container.querySelector("[data-top-contributors-loading]")).toBeInTheDocument();
    expect(container.querySelectorAll("[data-top-contributor-entry]")).toHaveLength(0);
    expect(screen.getByText("Loading top contributors...")).toBeInTheDocument();
  });

  it("reports an unavailable endpoint and retries without blanking the panel shell", () => {
    const refresh = vi.fn();
    const { container } = render(
      <TopContributorsPanel
        state={state({ contributors: null, loading: false, error: new Error("boom"), refresh })}
        role="SUPER_ADMIN"
      />,
    );

    expect(container.querySelector("[data-top-contributors-error]")).toBeInTheDocument();
    // An unavailable request is never rendered as a measured zero.
    expect(container.querySelector("[data-top-contributors-empty]")).not.toBeInTheDocument();
    // ... and a failure never claims that nobody contributed.
    expect(screen.queryByText("No contributors yet for this period.")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Top Contributors" })).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("maps a 403 to a permission message instead of a generic failure", () => {
    const forbidden = new OperixApiError("Forbidden", { status: 403, code: "FORBIDDEN" });

    render(
      <TopContributorsPanel
        state={state({ contributors: null, loading: false, error: forbidden })}
        role="ADMIN"
      />,
    );

    expect(screen.getByText(/do not have permission/i)).toBeInTheDocument();
  });
});
