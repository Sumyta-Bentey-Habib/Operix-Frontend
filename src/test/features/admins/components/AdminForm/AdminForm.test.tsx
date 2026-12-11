import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AdminForm } from "@/features/admins/components/AdminForm/AdminForm";
import type { Admin } from "@/features/admins/types/admin.types";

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

describe("AdminForm", () => {
  it("omits blank optional fields when creating", async () => {
    const onSubmit = vi.fn();

    render(<AdminForm mode="create" onSubmit={onSubmit} onCancel={vi.fn()} />);

    fireEvent.change(screen.getByLabelText(/Full Name/), {
      target: { value: "Admin B" },
    });
    fireEvent.change(screen.getByLabelText(/Email/), {
      target: { value: "adminb@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/Initial Password/), {
      target: { value: "Password123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));

    expect(onSubmit).toHaveBeenCalledWith({
      name: "Admin B",
      email: "adminb@example.com",
      initialPassword: "Password123!",
    });
  });

  it("prepopulates the real Admin record and marks email read-only", () => {
    render(<AdminForm mode="edit" admin={admin} onSubmit={vi.fn()} onCancel={vi.fn()} />);

    expect(screen.getByLabelText(/Full Name/)).toHaveValue("Admin A");
    expect(screen.getByLabelText(/Email/)).toHaveValue("admin@example.com");
    expect(screen.getByLabelText(/Email/)).toHaveAttribute("readonly");
    expect(screen.getByLabelText(/Employee ID/)).toHaveValue("EMP-1");
    expect(screen.getByLabelText(/Designation/)).toHaveValue("Manager");
    expect(
      within(screen.getByLabelText("Admin identity")).getByText("Profile Details"),
    ).toBeInTheDocument();
    expect(
      within(screen.getByLabelText("Read-only account attributes")).getByText("Read-only"),
    ).toBeInTheDocument();
  });

  it("disables save when edit is unchanged", () => {
    render(<AdminForm mode="edit" admin={admin} onSubmit={vi.fn()} onCancel={vi.fn()} />);

    expect(screen.getByRole("button", { name: "Save Changes" })).toBeDisabled();
  });

  it("submits only changed editable fields", async () => {
    const onSubmit = vi.fn();

    render(<AdminForm mode="edit" admin={admin} onSubmit={onSubmit} onCancel={vi.fn()} />);

    fireEvent.change(screen.getByLabelText(/Designation/), {
      target: { value: "Operations Lead" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(onSubmit).toHaveBeenCalledWith({
      designation: "Operations Lead",
    });
  });

  it("uses null when clearing nullable update fields", async () => {
    const onSubmit = vi.fn();

    render(<AdminForm mode="edit" admin={admin} onSubmit={onSubmit} onCancel={vi.fn()} />);

    fireEvent.change(screen.getByLabelText(/Employee ID/), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(onSubmit).toHaveBeenCalledWith({
      employeeId: null,
    });
  });

  it("validates a blank name inline without submitting", () => {
    const onSubmit = vi.fn();

    render(<AdminForm mode="edit" admin={admin} onSubmit={onSubmit} onCancel={vi.fn()} />);

    const name = screen.getByLabelText(/Full Name/);
    fireEvent.change(name, { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Full name is required.")).toBeInTheDocument();
    expect(name).toHaveFocus();
  });

  it("validates an over-long employee ID inline", () => {
    const onSubmit = vi.fn();

    render(<AdminForm mode="edit" admin={admin} onSubmit={onSubmit} onCancel={vi.fn()} />);

    fireEvent.change(screen.getByLabelText(/Employee ID/), {
      target: { value: "X".repeat(81) },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save Changes" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText("Employee ID must be 80 characters or fewer.")).toBeInTheDocument();
  });

  it("shows a backend field error and clears it when the field is edited", () => {
    const onFieldEdit = vi.fn();

    render(
      <AdminForm
        mode="edit"
        admin={admin}
        fieldErrors={{ employeeId: "An account already uses this employee ID." }}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
        onFieldEdit={onFieldEdit}
      />,
    );

    expect(screen.getByText("An account already uses this employee ID.")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Employee ID/), {
      target: { value: "EMP-2" },
    });

    expect(onFieldEdit).toHaveBeenCalledWith("employeeId");
  });

  it("shows a form-level backend error without losing input", () => {
    render(
      <AdminForm
        mode="edit"
        admin={admin}
        fieldErrors={{ form: "The Admin request could not be completed." }}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "The Admin request could not be completed.",
    );
    expect(screen.getByLabelText(/Full Name/)).toHaveValue("Admin A");
  });

  it("displays the real administered Teams and the empty state", () => {
    const { rerender } = render(
      <AdminForm
        mode="edit"
        admin={admin}
        teams={[
          { id: "t1", name: "Operations" },
          { id: "t2", name: "Quality" },
        ]}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    const account = screen.getByLabelText("Read-only account attributes");
    expect(within(account).getByText("Operations")).toBeInTheDocument();
    expect(within(account).getByText("Quality")).toBeInTheDocument();

    rerender(
      <AdminForm mode="edit" admin={admin} teams={[]} onSubmit={vi.fn()} onCancel={vi.fn()} />,
    );
    expect(within(account).getByText("No Teams administered")).toBeInTheDocument();
  });

  it("does not claim the Admin owns no Teams when the read fails", () => {
    render(
      <AdminForm
        mode="edit"
        admin={admin}
        teamsError={new Error("boom")}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByText("Teams unavailable")).toBeInTheDocument();
    expect(screen.queryByText("No Teams administered")).not.toBeInTheDocument();
  });

  it("cancels without submitting", () => {
    const onSubmit = vi.fn();
    const onCancel = vi.fn();

    render(<AdminForm mode="edit" admin={admin} onSubmit={onSubmit} onCancel={onCancel} />);

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
