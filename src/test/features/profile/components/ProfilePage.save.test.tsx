import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProfilePage } from "@/features/profile/components/ProfilePage";
import type { UserProfile } from "@/features/profile/types/profile.types";

const mocks = vi.hoisted(() => ({
  useProfile: vi.fn(),
  useAuth: vi.fn(),
  useActivities: vi.fn(),
  retryHydration: vi.fn(),
  replaceProfile: vi.fn(),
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

/**
 * The real dialog is covered by its own suite. This mock lets the page suite
 * prove the post-save refresh path (profile replacement, banner and identity
 * cache) without duplicating form interactions.
 */
vi.mock("@/features/profile/components/EditProfileDialog", () => ({
  EditProfileDialog: ({
    profile,
    onSaved,
    onClose,
  }: {
    profile: UserProfile;
    onSaved: (next: UserProfile) => void;
    onClose: () => void;
  }) => (
    <div role="dialog" aria-label="Edit Profile">
      <button type="button" onClick={() => onSaved({ ...profile, name: "Renamed Member" })}>
        Simulate save
      </button>
      <button type="button" onClick={onClose}>
        Cancel
      </button>
    </div>
  ),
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

describe("ProfilePage save pipeline", () => {
  it("replaces the profile, announces success and refreshes the identity cache", async () => {
    mocks.useAuth.mockReturnValue({
      viewer: {
        userId: "a1",
        role: "SUPER_ADMIN",
        status: "ACTIVE",
        scope: { type: "GLOBAL" },
      },
      retryHydration: mocks.retryHydration,
    });
    mocks.useActivities.mockReturnValue({
      activities: [],
      meta: { page: 1, limit: 8, total: 0, totalPages: 0 },
      loading: false,
      error: null,
      refresh: vi.fn(),
    });
    mocks.useProfile.mockReturnValue({
      profile,
      loading: false,
      error: null,
      refresh: vi.fn(),
      replaceProfile: mocks.replaceProfile,
    });

    render(<ProfilePage />);

    fireEvent.click(screen.getByRole("button", { name: "Edit Profile" }));
    fireEvent.click(screen.getByRole("button", { name: "Simulate save" }));

    const updated = { ...profile, name: "Renamed Member" };
    expect(mocks.replaceProfile).toHaveBeenCalledWith(updated);
    expect(mocks.retryHydration).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole("status")).toHaveTextContent("Profile updated.");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  });
});
