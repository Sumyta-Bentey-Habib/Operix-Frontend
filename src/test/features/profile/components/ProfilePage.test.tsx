import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProfilePage } from "@/features/profile/components/ProfilePage";
import type { UserProfile } from "@/features/profile/types/profile.types";

const mocks = vi.hoisted(() => ({
  useProfile: vi.fn(),
  useAuth: vi.fn(),
  useActivities: vi.fn(),
}));

vi.mock("@/features/profile/hooks/use-profile", () => ({
  useProfile: mocks.useProfile,
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: mocks.useAuth,
}));

vi.mock("@/features/activities/hooks/use-activities", () => ({
  useActivities: mocks.useActivities,
}));

vi.mock("@/features/admin-promotion/api/admin-promotion.api", () => ({
  adminPromotionApi: {
    getMyStatus: vi.fn().mockResolvedValue({
      canRequest: false,
      latestRequest: null,
      requests: [],
    }),
  },
}));

vi.mock("@/context/ThemeContext", () => ({
  useTheme: () => ({
    theme: "dark",
    resolvedTheme: "dark",
    setTheme: vi.fn(),
    toggleTheme: vi.fn(),
  }),
}));

const profile: UserProfile = {
  id: "8a1b2c3d-4e5f-4a6b-8c9d-0e1f2a3b4c5d",
  name: "Avijit Dey",
  email: "avijit.dey@operix.com",
  emailVerified: true,
  image: null,
  employeeId: "EMP-0001",
  designation: "Chief Operating Officer",
  role: "SUPER_ADMIN",
  status: "ACTIVE",
  passwordSetupRequired: false,
  team: { id: "team-1", name: "HELLO TEAM" },
  administeredTeams: [],
  editableFields: ["name", "designation"],
  createdAt: "2026-12-09T00:00:00.000Z",
  updatedAt: "2026-12-11T09:30:00.000Z",
};

const refresh = vi.fn();
const retryHydration = vi.fn();

function defaultProfileHook(overrides: Record<string, unknown> = {}) {
  return {
    profile,
    loading: false,
    error: null,
    refresh,
    replaceProfile: vi.fn(),
    ...overrides,
  };
}

describe("ProfilePage", () => {
  beforeEach(() => {
    refresh.mockReset();
    retryHydration.mockReset();
    mocks.useAuth.mockReturnValue({
      viewer: {
        userId: "a1",
        role: "SUPER_ADMIN",
        status: "ACTIVE",
        scope: { type: "GLOBAL" },
      },
      retryHydration,
    });
    mocks.useActivities.mockReturnValue({
      activities: [],
      meta: { page: 1, limit: 8, total: 0, totalPages: 0 },
      loading: false,
      error: null,
      refresh: vi.fn(),
    });
    mocks.useProfile.mockReturnValue(defaultProfileHook());
  });

  it("renders the Operix loading state while the profile is read", () => {
    mocks.useProfile.mockReturnValue(defaultProfileHook({ profile: null, loading: true }));

    render(<ProfilePage />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading profile.");
    expect(screen.queryByRole("heading", { level: 1 })).not.toBeInTheDocument();
  });

  it("renders a retryable error without inventing a profile", () => {
    mocks.useProfile.mockReturnValue(
      defaultProfileHook({
        profile: null,
        loading: false,
        error: new Error("The profile service is unavailable."),
      }),
    );

    render(<ProfilePage />);

    expect(screen.getByText("Profile could not be loaded")).toBeInTheDocument();
    expect(screen.getByText("The profile service is unavailable.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("renders the stored profile with identity, organization and account facts", () => {
    render(<ProfilePage />);

    expect(screen.getByRole("heading", { level: 1, name: "Avijit Dey" })).toBeInTheDocument();
    expect(screen.getAllByText("avijit.dey@operix.com").length).toBeGreaterThan(0);
    expect(screen.getAllByText("HELLO TEAM").length).toBeGreaterThan(0);
    expect(screen.getByText("EMP-0001")).toBeInTheDocument();
    expect(screen.getByText("Chief Operating Officer")).toBeInTheDocument();
    expect(screen.getByText("09 Dec 2026")).toBeInTheDocument();
    expect(screen.getAllByText("Active").length).toBeGreaterThan(0);
    expect(screen.getByText("Personal Information")).toBeInTheDocument();
    expect(screen.getByText("Organization")).toBeInTheDocument();
    expect(screen.getByRole("tablist", { name: "Profile sections" })).toBeInTheDocument();
  });

  it("switches between the approved sections", () => {
    render(<ProfilePage />);

    fireEvent.click(screen.getByRole("tab", { name: "Account & Access" }));
    expect(screen.getByText("Sign-in & Security")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Preferences" }));
    expect(screen.getByText("Appearance")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Activity" }));
    expect(screen.getByText("Your Activity")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Overview" }));
    expect(screen.getByText("Personal Information")).toBeInTheDocument();
  });

  it("supports arrow-key navigation between tabs", () => {
    render(<ProfilePage />);

    const overview = screen.getByRole("tab", { name: "Overview" });
    overview.focus();
    fireEvent.keyDown(overview, { key: "ArrowRight" });

    expect(screen.getByRole("tab", { name: "Account & Access" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByText("Sign-in & Security")).toBeInTheDocument();
  });

  it("opens the edit dialog from the hero", () => {
    render(<ProfilePage />);

    fireEvent.click(screen.getByRole("button", { name: "Edit Profile" }));

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).getByLabelText("Full name")).toHaveValue("Avijit Dey");
    expect(within(dialog).getByLabelText("Designation")).toHaveValue("Chief Operating Officer");
  });

  it("does not offer editing when the backend allowlist is empty", () => {
    mocks.useProfile.mockReturnValue(
      defaultProfileHook({ profile: { ...profile, editableFields: [] } }),
    );

    render(<ProfilePage />);

    expect(screen.getByText("Profile editing is managed by an administrator.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit Profile" })).not.toBeInTheDocument();
  });

  it("accounts for an administered Team list and a Teamless Admin", () => {
    mocks.useProfile.mockReturnValue(
      defaultProfileHook({
        profile: {
          ...profile,
          role: "ADMIN",
          team: null,
          administeredTeams: [
            { id: "team-1", name: "HELLO TEAM" },
            { id: "team-2", name: "QUALITY CONTROL" },
          ],
        },
      }),
    );

    render(<ProfilePage />);

    expect(screen.getByText("No team membership")).toBeInTheDocument();
    expect(screen.getByText("Administered Teams")).toBeInTheDocument();
    expect(screen.getByText("QUALITY CONTROL")).toBeInTheDocument();
  });
});
