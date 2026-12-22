import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { RolePromotionRequests } from "@/features/admin-promotion/components/RolePromotionRequests";
import { OperixApiError } from "@/lib/api";

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  approve: vi.fn(),
  reject: vi.fn(),
}));

vi.mock("@/features/admin-promotion/api/admin-promotion.api", () => ({
  adminPromotionApi: {
    list: mocks.list,
    approve: mocks.approve,
    reject: mocks.reject,
  },
}));

const request = (overrides: Record<string, unknown> = {}) => ({
  id: "promotion-1",
  requestedRole: "ADMIN",
  reason: "I manage operational schedules for my Team.",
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

const page = (data = [request()]) => ({
  data,
  meta: { page: 1, limit: 10, total: data.length, totalPages: 1 },
});

describe("RolePromotionRequests", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.list.mockResolvedValue(page());
    mocks.approve.mockResolvedValue(request({ status: "APPROVED" }));
    mocks.reject.mockResolvedValue(request({ status: "REJECTED" }));
  });

  it("lists pending Member requests and approves after confirmation with a note", async () => {
    render(<RolePromotionRequests />);

    expect(await screen.findByText("Member One")).toBeInTheDocument();
    expect(screen.getByText(/member@example\.com · EMP-2 · Operations/)).toBeInTheDocument();
    expect(screen.getByText("I manage operational schedules for my Team.")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Approve Request" }));
    const dialog = screen.getByRole("dialog", { name: "Approve Admin Promotion" });
    expect(within(dialog).getByText(/No Team is assigned automatically/i)).toBeInTheDocument();
    fireEvent.change(within(dialog).getByLabelText("Approval note (optional)"), {
      target: { value: "Approved after review." },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Approve Request" }));

    await waitFor(() =>
      expect(mocks.approve).toHaveBeenCalledWith("promotion-1", "Approved after review."),
    );
    expect(await screen.findByText(/Member One is now an Admin/i)).toBeInTheDocument();
    expect(mocks.list).toHaveBeenCalledTimes(2);
  });

  it("rejects with an optional reason and keeps the dialog open with an actionable blocker error", async () => {
    mocks.list.mockResolvedValue(
      page([
        request(),
        request({
          id: "promotion-2",
          requester: {
            ...request().requester,
            id: "member-2",
            name: "Member Two",
            email: "two@example.com",
          },
        }),
      ]),
    );
    mocks.reject.mockResolvedValue(request({ status: "REJECTED" }));
    render(<RolePromotionRequests />);

    await screen.findByText("Member One");
    const rejectButtons = screen.getAllByRole("button", { name: "Reject Request" });
    fireEvent.click(rejectButtons[0]!);
    const dialog = screen.getByRole("dialog", { name: "Reject Admin Promotion" });
    fireEvent.change(within(dialog).getByLabelText("Rejection reason (optional)"), {
      target: { value: "Not yet eligible." },
    });
    fireEvent.click(within(dialog).getByRole("button", { name: "Reject Request" }));
    await waitFor(() =>
      expect(mocks.reject).toHaveBeenCalledWith("promotion-1", "Not yet eligible."),
    );

    mocks.approve.mockRejectedValueOnce(
      new OperixApiError(
        "This Member still has unresolved work: 1 active Task assignment. Resolve or reassign these items before approving promotion.",
        {
          status: 409,
          code: "ADMIN_PROMOTION_BLOCKED_BY_UNRESOLVED_WORK",
          details: { blockers: [{ code: "ACTIVE_TASK_ASSIGNMENTS", count: 1 }] },
        },
      ),
    );
    fireEvent.click(screen.getAllByRole("button", { name: "Approve Request" })[1]!);
    const approveDialog = screen.getByRole("dialog", { name: "Approve Admin Promotion" });
    fireEvent.click(within(approveDialog).getByRole("button", { name: "Approve Request" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("1 active Task assignment");
  });

  it("renders an error state with retry when loading fails", async () => {
    mocks.list.mockRejectedValueOnce(
      new OperixApiError("Forbidden", { status: 403, code: "FORBIDDEN" }),
    );
    render(<RolePromotionRequests />);

    expect(await screen.findByRole("alert")).toHaveTextContent("permission");
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));
    expect(await screen.findByText("Member One")).toBeInTheDocument();
  });
});
