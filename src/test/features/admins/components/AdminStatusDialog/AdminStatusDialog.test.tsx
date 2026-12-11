import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminStatusDialog } from "@/features/admins/components/AdminStatusDialog/AdminStatusDialog";
import type { Admin } from "@/features/admins/types/admin.types";

const mocks = vi.hoisted(() => ({
  useAdminTeams: vi.fn(),
}));

vi.mock("@/features/admins/hooks/use-admin-teams", () => ({
  useAdminTeams: mocks.useAdminTeams,
}));

const admin: Admin = {
  id: "admin-1",
  name: "Admin A",
  email: "admin@example.com",
  employeeId: null,
  designation: null,
  role: "ADMIN",
  status: "ACTIVE",
  createdAt: "2026-08-23T00:00:00.000Z",
  updatedAt: "2026-08-23T00:00:00.000Z",
};

describe("AdminStatusDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useAdminTeams.mockReturnValue({ teams: [], loading: false, error: null });
  });

  it("selects the current status and disables same-status submission", () => {
    render(<AdminStatusDialog admin={admin} onSubmit={vi.fn()} onClose={vi.fn()} />);

    expect(screen.getByRole("radio", { name: /^Active/ })).toBeChecked();
    expect(screen.getByText("Current")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save Status" })).toBeDisabled();
  });

  it("renders the identity card and all supported statuses", () => {
    render(<AdminStatusDialog admin={admin} onSubmit={vi.fn()} onClose={vi.fn()} />);

    expect(screen.getByText("Admin A")).toBeInTheDocument();
    expect(screen.getByText("Employee ID")).toBeInTheDocument();
    expect(screen.getByText("Not set")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /^Active/ })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /^Inactive/ })).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /^Suspended/ })).toBeInTheDocument();
  });

  it("requires confirmation for suspended status", () => {
    const onSubmit = vi.fn();

    render(<AdminStatusDialog admin={admin} onSubmit={onSubmit} onClose={vi.fn()} />);

    fireEvent.click(screen.getByRole("radio", { name: /^Suspended/ }));
    fireEvent.click(screen.getByRole("button", { name: "Save Status" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Confirm status change")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Set SUSPENDED" }));
    expect(onSubmit).toHaveBeenCalledWith("SUSPENDED");
  });

  it("requires confirmation for inactive status", () => {
    const onSubmit = vi.fn();

    render(<AdminStatusDialog admin={admin} onSubmit={onSubmit} onClose={vi.fn()} />);

    fireEvent.click(screen.getByRole("radio", { name: /^Inactive/ }));
    fireEvent.click(screen.getByRole("button", { name: "Save Status" }));
    fireEvent.click(screen.getByRole("button", { name: "Set INACTIVE" }));

    expect(onSubmit).toHaveBeenCalledWith("INACTIVE");
  });

  it("reactivates without a destructive confirmation", () => {
    const onSubmit = vi.fn();

    render(
      <AdminStatusDialog
        admin={{ ...admin, status: "SUSPENDED" }}
        onSubmit={onSubmit}
        onClose={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("radio", { name: /^Active/ }));
    fireEvent.click(screen.getByRole("button", { name: "Save Status" }));

    expect(onSubmit).toHaveBeenCalledWith("ACTIVE");
    expect(screen.queryByText("Confirm status change")).not.toBeInTheDocument();
  });

  it("returns to the status dialog when the confirmation is cancelled", () => {
    const onSubmit = vi.fn();

    render(<AdminStatusDialog admin={admin} onSubmit={onSubmit} onClose={vi.fn()} />);

    fireEvent.click(screen.getByRole("radio", { name: /^Suspended/ }));
    fireEvent.click(screen.getByRole("button", { name: "Save Status" }));
    expect(screen.getByText("Confirm status change")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.queryByText("Confirm status change")).not.toBeInTheDocument();
    expect(screen.getByRole("radio", { name: /^Suspended/ })).toBeChecked();
  });

  it("renders specific conflict errors", () => {
    render(
      <AdminStatusDialog
        admin={admin}
        error="This Admin still owns one or more teams. Reassign those teams before making the account inactive or suspended."
        onSubmit={vi.fn()}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent("Reassign those teams");
  });

  it("explains Team ownership before a disabling change", () => {
    mocks.useAdminTeams.mockReturnValue({
      teams: [
        { id: "t1", name: "Operations" },
        { id: "t2", name: "Quality" },
      ],
      loading: false,
      error: null,
    });

    render(<AdminStatusDialog admin={admin} onSubmit={vi.fn()} onClose={vi.fn()} />);

    expect(screen.queryByText(/This Admin administers/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("radio", { name: /^Suspended/ }));

    expect(screen.getByText(/This Admin administers 2 Teams/)).toBeInTheDocument();
    expect(screen.getByText(/Operations, Quality/)).toBeInTheDocument();
  });

  it("cancels without submitting", () => {
    const onSubmit = vi.fn();
    const onClose = vi.fn();

    render(<AdminStatusDialog admin={admin} onSubmit={onSubmit} onClose={onClose} />);

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
