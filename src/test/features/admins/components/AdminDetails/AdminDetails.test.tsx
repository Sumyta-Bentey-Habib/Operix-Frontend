import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OperixApiError } from "@/lib/api";
import { AdminDetails } from "@/features/admins/components/AdminDetails/AdminDetails";
import type { Admin } from "@/features/admins/types/admin.types";

const mocks = vi.hoisted(() => ({
  useAdmin: vi.fn(),
  update: vi.fn(),
  updateStatus: vi.fn(),
  useAdminTeams: vi.fn(),
}));

vi.mock("@/features/admins/hooks/use-admin", () => ({
  useAdmin: mocks.useAdmin,
}));

vi.mock("@/features/admins/hooks/use-admin-teams", () => ({
  useAdminTeams: mocks.useAdminTeams,
}));

vi.mock("@/features/admins/api/admin.api", () => ({
  adminApi: {
    update: mocks.update,
    updateStatus: mocks.updateStatus,
  },
}));

const admin: Admin = {
  id: "admin-1",
  name: "Admin A",
  email: "admin@example.com",
  employeeId: "EMP-1",
  designation: "Manager",
  role: "ADMIN",
  status: "ACTIVE",
  createdAt: "2026-08-23T00:00:00.000Z",
  updatedAt: "2026-08-23T00:00:00.000Z",
};

const defaultHook = {
  admin,
  loading: false,
  error: null,
  setAdmin: vi.fn(),
  refresh: vi.fn(),
};

const teamsHook = (teams: Array<{ id: string; name: string }> = []) => ({
  teams,
  loading: false,
  error: null,
});

describe("AdminDetails", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useAdminTeams.mockReturnValue(teamsHook());
  });

  it("renders loading state", () => {
    mocks.useAdmin.mockReturnValue({
      ...defaultHook,
      admin: null,
      loading: true,
    });

    render(<AdminDetails adminId="admin-1" />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading Admin details");
  });

  it("renders not found error state", () => {
    mocks.useAdmin.mockReturnValue({
      ...defaultHook,
      admin: null,
      error: new OperixApiError("Admin not found.", {
        status: 404,
        code: "ADMIN_NOT_FOUND",
      }),
    });

    render(<AdminDetails adminId="admin-1" />);

    expect(screen.getByRole("alert")).toHaveTextContent("Admin unavailable");
  });

  it("renders the Admin View header and identity", () => {
    mocks.useAdmin.mockReturnValue(defaultHook);

    render(<AdminDetails adminId="admin-1" />);

    expect(screen.getByRole("heading", { name: "Admin Profile" })).toBeInTheDocument();
    expect(
      screen.getByText("View admin details, access, and account activity."),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Back to Admins/ })).toHaveAttribute("href", "/admins");
    expect(screen.getAllByText("Admin A").length).toBeGreaterThan(0);
    expect(screen.getAllByText("admin@example.com").length).toBeGreaterThan(0);
  });

  it("renders the supported profile panels", () => {
    mocks.useAdmin.mockReturnValue(defaultHook);

    render(<AdminDetails adminId="admin-1" />);

    expect(screen.getByText("Personal Information")).toBeInTheDocument();
    expect(screen.getByText("Employment Details")).toBeInTheDocument();
    expect(screen.getByText("Access & Status")).toBeInTheDocument();
    expect(screen.getByText("Activity / Account Metadata")).toBeInTheDocument();
    expect(screen.getByText("EMP-1")).toBeInTheDocument();
    expect(screen.getAllByText("Manager").length).toBeGreaterThan(0);
  });

  it("renders administered Teams from the real relationship", () => {
    mocks.useAdmin.mockReturnValue(defaultHook);
    mocks.useAdminTeams.mockReturnValue(
      teamsHook([
        { id: "team-1", name: "Operations" },
        { id: "team-2", name: "Quality" },
      ]),
    );

    render(<AdminDetails adminId="admin-1" />);

    expect(screen.getByText("Administered Teams")).toBeInTheDocument();
    expect(screen.getByText("Operations")).toBeInTheDocument();
    expect(screen.getByText("Quality")).toBeInTheDocument();
  });

  it("reports no administered Teams without inventing data", () => {
    mocks.useAdmin.mockReturnValue(defaultHook);

    render(<AdminDetails adminId="admin-1" />);

    expect(screen.getByText(/No Teams administered/)).toBeInTheDocument();
  });

  it("reports unavailable Teams instead of zero on read failure", () => {
    mocks.useAdmin.mockReturnValue(defaultHook);
    mocks.useAdminTeams.mockReturnValue({
      teams: [],
      loading: false,
      error: new Error("Teams failed"),
    });

    render(<AdminDetails adminId="admin-1" />);

    expect(screen.getByText(/Teams unavailable/)).toBeInTheDocument();
    expect(screen.queryByText(/No Teams administered/)).not.toBeInTheDocument();
  });

  it("opens the Edit Admin dialog from the view header", () => {
    mocks.useAdmin.mockReturnValue(defaultHook);

    render(<AdminDetails adminId="admin-1" />);

    fireEvent.click(screen.getByRole("button", { name: /Edit Admin/ }));

    expect(screen.getByRole("dialog")).toHaveTextContent("Edit Admin");
    expect(screen.getByLabelText(/Designation/)).toHaveValue("Manager");
  });

  it("opens the Change Admin Status dialog from the view header", () => {
    mocks.useAdmin.mockReturnValue(defaultHook);

    render(<AdminDetails adminId="admin-1" />);

    fireEvent.click(screen.getByRole("button", { name: /Change Status/ }));

    expect(screen.getByRole("dialog")).toHaveTextContent("Change Admin Status");
    expect(screen.getAllByRole("radio")).toHaveLength(3);
  });

  it("updates changed fields only", async () => {
    mocks.useAdmin.mockReturnValue(defaultHook);
    mocks.update.mockResolvedValueOnce({
      ...admin,
      designation: "Operations Lead",
    });

    render(<AdminDetails adminId="admin-1" />);

    fireEvent.click(screen.getByRole("button", { name: /Edit Admin/ }));
    fireEvent.change(screen.getByLabelText(/Designation/), {
      target: { value: "Operations Lead" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));

    await waitFor(() =>
      expect(mocks.update).toHaveBeenCalledWith("admin-1", {
        designation: "Operations Lead",
      }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent("Admin A was updated.");
  });

  it("refreshes the displayed status after a successful change", async () => {
    mocks.useAdmin.mockReturnValue(defaultHook);
    mocks.updateStatus.mockResolvedValueOnce({ ...admin, status: "SUSPENDED" });

    render(<AdminDetails adminId="admin-1" />);

    fireEvent.click(screen.getByRole("button", { name: /Change Status/ }));
    fireEvent.click(screen.getAllByRole("radio")[2]!);
    fireEvent.click(screen.getByRole("button", { name: "Save Status" }));
    fireEvent.click(await screen.findByRole("button", { name: /Set SUSPENDED/ }));

    await waitFor(() =>
      expect(mocks.updateStatus).toHaveBeenCalledWith("admin-1", {
        status: "SUSPENDED",
      }),
    );
    expect(await screen.findByRole("status")).toHaveTextContent("Admin A is now suspended.");
  });
});
