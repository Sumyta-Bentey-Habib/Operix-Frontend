import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OperixApiError } from "@/lib/api";
import { AdminList } from "@/features/admins/components/AdminList/AdminList";
import type { Admin } from "@/features/admins/types/admin.types";
import { selectGlideOption } from "@/test/support/ui/glide-select";

const mocks = vi.hoisted(() => ({
  useAdmins: vi.fn(),
  update: vi.fn(),
  updateStatus: vi.fn(),
  listActivity: vi.fn(async () => ({ data: [] })),
  useAdminTeams: vi.fn(),
}));

vi.mock("@/features/activities/api/activity.api", () => ({
  activityApi: { list: mocks.listActivity },
}));

vi.mock("@/features/admins/hooks/use-admins", () => ({
  useAdmins: mocks.useAdmins,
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
  admins: [admin],
  meta: {
    page: 1,
    limit: 20,
    total: 1,
    totalPages: 1,
  },
  loading: false,
  error: null,
  setPage: vi.fn(),
  refresh: vi.fn(),
};

describe("AdminList", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useAdminTeams.mockReturnValue({ teams: [], loading: false, error: null });
  });

  it("renders loading state", async () => {
    mocks.useAdmins.mockReturnValue({
      ...defaultHook,
      admins: [],
      loading: true,
    });

    render(<AdminList />);

    expect(
      within(screen.getByRole("region", { name: "Admin directory" })).getByRole("status"),
    ).toHaveTextContent("Loading Admins");
    expect(await screen.findByText("No recent Admin activity.")).toBeInTheDocument();
  });

  it("renders empty state", () => {
    mocks.useAdmins.mockReturnValue({
      ...defaultHook,
      admins: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
    });

    render(<AdminList />);

    expect(screen.getByText("No Admins found")).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Scrollable Admin directory" })).getByText(
        "No Admins found",
      ),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Admin metrics")).toBeInTheDocument();
    expect(screen.getByRole("region", { name: "Admin status summary" })).toBeInTheDocument();
  });

  it("renders error state", () => {
    mocks.useAdmins.mockReturnValue({
      ...defaultHook,
      admins: [],
      error: new OperixApiError("Forbidden", {
        status: 403,
        code: "FORBIDDEN",
      }),
    });

    render(<AdminList />);

    expect(screen.getByRole("alert")).toHaveTextContent("permission to manage Admins");
  });

  it("renders success state and pagination", () => {
    const setPage = vi.fn();
    mocks.useAdmins.mockReturnValue({
      ...defaultHook,
      meta: { page: 1, limit: 20, total: 40, totalPages: 2 },
      setPage,
    });

    render(<AdminList />);

    expect(screen.getByText("Admin A")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(setPage).toHaveBeenCalledWith(2);
  });

  it("does not render the Create Admin action", () => {
    mocks.useAdmins.mockReturnValue(defaultHook);

    render(<AdminList />);

    expect(screen.queryByRole("button", { name: "Create Admin" })).not.toBeInTheDocument();
  });

  it("shows ADMIN_HAS_ASSIGNED_TEAMS conflict", async () => {
    mocks.updateStatus.mockRejectedValueOnce(
      new OperixApiError("Admin has assigned teams.", {
        status: 409,
        code: "ADMIN_HAS_ASSIGNED_TEAMS",
      }),
    );
    mocks.useAdmins.mockReturnValue(defaultHook);

    render(<AdminList />);

    fireEvent.click(screen.getByRole("button", { name: "Change Status" }));
    fireEvent.click(screen.getByRole("radio", { name: /^Suspended/ }));
    fireEvent.click(screen.getByRole("button", { name: "Save Status" }));
    fireEvent.click(screen.getByRole("button", { name: "Set SUSPENDED" }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent("Reassign those teams"),
    );
  });

  it("reports a successful status change and refreshes the directory", async () => {
    const refresh = vi.fn();
    mocks.updateStatus.mockResolvedValueOnce({ ...admin, status: "SUSPENDED" });
    mocks.useAdmins.mockReturnValue({ ...defaultHook, refresh });

    render(<AdminList />);

    fireEvent.click(screen.getByRole("button", { name: "Change Status" }));
    fireEvent.click(screen.getByRole("radio", { name: /^Suspended/ }));
    fireEvent.click(screen.getByRole("button", { name: "Save Status" }));
    fireEvent.click(screen.getByRole("button", { name: "Set SUSPENDED" }));

    await waitFor(() =>
      expect(mocks.updateStatus).toHaveBeenCalledWith("admin-1", {
        status: "SUSPENDED",
      }),
    );
    expect(await screen.findByText("Admin A is now suspended.")).toBeInTheDocument();
    expect(screen.getByText("Admin A is now suspended.").closest('[role="status"]')).not.toBeNull();
    expect(refresh).toHaveBeenCalled();
  });

  it("scopes status counts and filters to the fetched page without changing server pagination", () => {
    mocks.useAdmins.mockReturnValue({
      ...defaultHook,
      admins: [
        admin,
        {
          ...admin,
          id: "admin-2",
          name: "Other Admin",
          employeeId: "OPS-204",
          status: "SUSPENDED",
        },
      ],
      meta: { page: 1, limit: 20, total: 40, totalPages: 2 },
    });
    render(<AdminList />);
    const cards = within(screen.getByLabelText("Admin metrics"));
    expect(cards.getByText("40")).toBeInTheDocument();
    expect(cards.getAllByText("On this page")).toHaveLength(3);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "OPS-204" } });
    const directory = within(screen.getByRole("region", { name: "Admin directory" }));
    expect(directory.queryByText("Admin A")).not.toBeInTheDocument();
    expect(directory.getByText("Other Admin")).toBeInTheDocument();
    selectGlideOption(screen.getByRole("combobox", { name: "Filter by status" }), "Active");
    expect(directory.getByText("No matching Admins")).toBeInTheDocument();
    expect(directory.getByRole("button", { name: "Next" })).not.toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(directory.getByText("Admin A")).toBeInTheDocument();
  });
});
