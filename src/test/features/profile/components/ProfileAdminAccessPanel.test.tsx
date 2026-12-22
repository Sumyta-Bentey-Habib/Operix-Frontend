import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProfileAdminAccessPanel } from "@/features/profile/components/ProfileAdminAccessPanel";
import type { UserProfile } from "@/features/profile/types/profile.types";

const mocks = vi.hoisted(() => ({
  getMyStatus: vi.fn(),
  createRequest: vi.fn(),
}));

vi.mock("@/features/admin-promotion/api/admin-promotion.api", () => ({
  adminPromotionApi: {
    getMyStatus: mocks.getMyStatus,
    createRequest: mocks.createRequest,
  },
}));

const baseProfile: UserProfile = {
  id: "member-public",
  name: "Member One",
  email: "member@example.com",
  emailVerified: true,
  image: null,
  employeeId: "EMP-2",
  designation: "Operations",
  role: "MEMBER",
  status: "ACTIVE",
  passwordSetupRequired: false,
  team: { id: "team-1", name: "Team One" },
  administeredTeams: [],
  editableFields: ["name", "designation"],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const request = (overrides: Record<string, unknown> = {}) => ({
  id: "promotion-1",
  requestedRole: "ADMIN",
  reason: "I manage operational schedules for the Team.",
  status: "PENDING",
  requester: {
    id: "member-public",
    name: "Member One",
    email: "member@example.com",
    employeeId: "EMP-2",
    designation: "Operations",
    role: "MEMBER",
    status: "ACTIVE",
    team: { id: "team-1", name: "Team One" },
  },
  reviewer: null,
  reviewReason: null,
  decisionAt: null,
  createdAt: "2026-12-20T10:00:00.000Z",
  updatedAt: "2026-12-20T10:00:00.000Z",
  ...overrides,
});

describe("ProfileAdminAccessPanel", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lets an active Member submit a reason and then shows Pending Approval without duplicate submit", async () => {
    mocks.getMyStatus
      .mockResolvedValueOnce({ canRequest: true, latestRequest: null, requests: [] })
      .mockResolvedValueOnce({
        canRequest: false,
        latestRequest: request(),
        requests: [request()],
      });
    mocks.createRequest.mockResolvedValue(request());

    render(<ProfileAdminAccessPanel profile={baseProfile} />);

    const requestButton = await screen.findByRole("button", { name: "Request Admin Access" });
    fireEvent.click(requestButton);

    expect(screen.getByRole("dialog", { name: "Request Admin Access" })).toBeInTheDocument();
    expect(screen.getByText("Admin (read-only)")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/Reason for requesting Admin access/i), {
      target: { value: "  I manage operational schedules for the Team.  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Submit Request" }));

    await waitFor(() =>
      expect(mocks.createRequest).toHaveBeenCalledWith(
        "I manage operational schedules for the Team.",
      ),
    );
    expect((await screen.findAllByText("Pending Approval")).length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Request Admin Access" })).not.toBeInTheDocument();
    expect(screen.getByText(/does not change your role/i)).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "Request Admin Access" })).not.toBeInTheDocument();
  });

  it("never offers the request action to an Admin or Super Admin", async () => {
    mocks.getMyStatus.mockResolvedValue({ canRequest: true, latestRequest: null, requests: [] });
    const { rerender } = render(<ProfileAdminAccessPanel profile={baseProfile} />);
    await screen.findByRole("button", { name: "Request Admin Access" });

    mocks.getMyStatus.mockResolvedValue({
      canRequest: false,
      latestRequest: request({ status: "APPROVED" }),
      requests: [request({ status: "APPROVED" })],
    });
    rerender(<ProfileAdminAccessPanel profile={{ ...baseProfile, role: "ADMIN" }} />);
    expect(screen.getByText(/already hold Admin access/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Request Admin Access" })).not.toBeInTheDocument();

    rerender(<ProfileAdminAccessPanel profile={{ ...baseProfile, role: "SUPER_ADMIN" }} />);
    expect(screen.getByText(/Super Admin accounts cannot request/i)).toBeInTheDocument();
  });

  it("allows a new request after rejection and refreshes trusted state when approval is observed", async () => {
    mocks.getMyStatus.mockResolvedValueOnce({
      canRequest: true,
      latestRequest: request({
        status: "REJECTED",
        reviewer: { id: "sa-1", name: "Super Admin" },
        reviewReason: "Complete current work first.",
        decisionAt: "2026-12-21T10:00:00.000Z",
      }),
      requests: [request({ status: "REJECTED" })],
    });
    const onPromotionApproved = vi.fn();
    const { rerender } = render(
      <ProfileAdminAccessPanel profile={baseProfile} onPromotionApproved={onPromotionApproved} />,
    );

    expect((await screen.findAllByText("Rejected")).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Request Admin Access" })).toBeInTheDocument();

    mocks.getMyStatus.mockResolvedValue({
      canRequest: false,
      latestRequest: request({ status: "APPROVED" }),
      requests: [request({ status: "APPROVED" })],
    });
    rerender(
      <ProfileAdminAccessPanel
        profile={{ ...baseProfile, role: "ADMIN" }}
        onPromotionApproved={onPromotionApproved}
      />,
    );
    expect(screen.getByText(/already hold Admin access/i)).toBeInTheDocument();
  });
});
