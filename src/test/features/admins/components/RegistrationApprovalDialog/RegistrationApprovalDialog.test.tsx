import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { RegistrationApprovalDialog } from "@/features/admins/components/RegistrationApprovalDialog/RegistrationApprovalDialog";
import { AUTH_STRINGS } from "@/constants/auth-strings";
import type { RegistrationRequest } from "@/features/auth/types/registration.types";
import { selectGlideOption } from "@/test/support/ui/glide-select";

const listTeams = vi.fn();
vi.mock("@/features/teams/api/team.api", () => ({
  teamApi: {
    list: (...args: unknown[]) => listTeams(...args),
  },
}));

const mockRequest: RegistrationRequest = {
  id: "req-1",
  name: "Dr. Sarah Rahman",
  email: "sarah.rahman@operix.com",
  status: "PENDING",
  selectedRole: null,
  selectedEmployeeId: "EMP-101",
  selectedDesignation: "QA Officer",
  selectedTeam: null,
  reviewer: null,
  rejectionReason: null,
  reviewedAt: null,
  approvedAt: null,
  passwordConfiguredAt: null,
  createdAt: "2026-09-01T00:00:00Z",
  updatedAt: "2026-09-01T00:00:00Z",
};

describe("RegistrationApprovalDialog", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    listTeams.mockResolvedValue({
      data: [{ id: "team-1", name: "Operations", adminId: "admin-1" }],
      meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
    });
  });

  it("renders applicant info and role options", () => {
    render(
      <RegistrationApprovalDialog request={mockRequest} onApprove={vi.fn()} onClose={vi.fn()} />,
    );

    expect(screen.getByText("Dr. Sarah Rahman")).toBeInTheDocument();
    expect(screen.getByText("sarah.rahman@operix.com")).toBeInTheDocument();
    expect(screen.getByText(/Admin \/ Team Lead/i)).toBeInTheDocument();
    expect(screen.getByText(/Member \/ Staff/i)).toBeInTheDocument();
  });

  it("calls onApprove with selected role and details", async () => {
    const handleApprove = vi.fn();
    render(
      <RegistrationApprovalDialog
        request={mockRequest}
        onApprove={handleApprove}
        onClose={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByText(/Admin \/ Team Lead/i));
    fireEvent.click(screen.getByRole("button", { name: /Approve & Send Password Setup Email/i }));

    expect(handleApprove).toHaveBeenCalledWith("req-1", {
      role: "ADMIN",
      employeeId: "EMP-101",
      designation: "QA Officer",
      teamId: null,
    });
  });

  it("selects an approval Team through GlideSelect without a native select", async () => {
    const handleApprove = vi.fn();
    const { container } = render(
      <RegistrationApprovalDialog
        request={mockRequest}
        onApprove={handleApprove}
        onClose={vi.fn()}
      />,
    );

    await waitFor(() =>
      expect(
        screen.getByRole("combobox", { name: AUTH_STRINGS.adminApproval.teamAssignmentLabel }),
      ).toBeInTheDocument(),
    );
    expect(container.querySelector("select")).toBeNull();

    const teamTrigger = screen.getByRole("combobox", {
      name: AUTH_STRINGS.adminApproval.teamAssignmentLabel,
    });
    selectGlideOption(teamTrigger, "Operations");
    expect(teamTrigger).toHaveTextContent("Operations");

    fireEvent.click(screen.getByRole("button", { name: /Approve & Send Password Setup Email/i }));
    expect(handleApprove).toHaveBeenCalledWith("req-1", {
      role: "MEMBER",
      employeeId: "EMP-101",
      designation: "QA Officer",
      teamId: "team-1",
    });
  });
});
