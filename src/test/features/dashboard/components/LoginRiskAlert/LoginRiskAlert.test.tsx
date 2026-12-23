import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { LoginRiskAlert } from "@/features/dashboard/components/LoginRiskAlert/LoginRiskAlert";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  getAtRiskTeams: vi.fn(),
  push: vi.fn(),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: mocks.useAuth,
}));

vi.mock("@/features/dashboard/api/dashboard.api", () => ({
  dashboardApi: { getAtRiskTeams: mocks.getAtRiskTeams },
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));

const adminViewer = {
  userId: "admin-1",
  role: "ADMIN",
  status: "ACTIVE",
  scope: { type: "ADMIN", teamIds: ["team-1"] },
};

const riskTeam = (episodeId: string) => ({
  id: "team-1",
  name: "Operations",
  overdueTasks: 2,
  activeTasks: 5,
  overduePercent: 40,
  atRisk: true,
  episodeId,
  episodeStartedAt: "2026-12-23T00:00:00.000Z",
  lastEvaluatedAt: "2026-12-23T00:00:00.000Z",
});

describe("LoginRiskAlert", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    window.sessionStorage.clear();
    mocks.useAuth.mockReturnValue({
      viewer: adminViewer,
      hydrationStatus: "AUTHENTICATED",
    });
    mocks.getAtRiskTeams.mockResolvedValue({
      teams: [riskTeam("episode-1")],
      generatedAt: "2026-12-23T00:00:00.000Z",
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows one dismissible alert per episode and session, then suppresses unchanged navigation", async () => {
    const { unmount } = render(<LoginRiskAlert />);
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent("Action Required — Your Team Has Overdue Tasks");
    expect(dialog).toHaveTextContent("Operations");
    expect(dialog).toHaveTextContent("2 overdue Tasks of 5 active Tasks");
    expect(dialog).toHaveTextContent("40% overdue");

    const callsBeforeDismiss = mocks.getAtRiskTeams.mock.calls.length;
    fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    unmount();
    render(<LoginRiskAlert />);
    await waitFor(() =>
      expect(mocks.getAtRiskTeams.mock.calls.length).toBeGreaterThan(callsBeforeDismiss),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("navigates to overdue Tasks and presents a new risk episode again", async () => {
    const { unmount } = render(<LoginRiskAlert />);
    await screen.findByRole("dialog");
    fireEvent.click(screen.getByRole("button", { name: "View Overdue Tasks" }));
    expect(mocks.push).toHaveBeenCalledWith("/tasks?overdue=1");
    unmount();

    mocks.getAtRiskTeams.mockResolvedValue({
      teams: [riskTeam("episode-2")],
      generatedAt: "2026-12-24T00:00:00.000Z",
    });
    render(<LoginRiskAlert />);
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
  });

  it("does not call the endpoint or render for unauthorized roles", async () => {
    mocks.useAuth.mockReturnValue({
      viewer: { ...adminViewer, role: "MEMBER", scope: { type: "MEMBER", teamId: "team-1" } },
      hydrationStatus: "AUTHENTICATED",
    });
    render(<LoginRiskAlert />);
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10));
    });
    expect(mocks.getAtRiskTeams).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
