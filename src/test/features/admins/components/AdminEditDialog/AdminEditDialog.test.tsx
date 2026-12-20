import { useState } from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminEditDialog } from "@/features/admins/components/AdminEditDialog/AdminEditDialog";
import type { Admin } from "@/features/admins/types/admin.types";

const mocks = vi.hoisted(() => ({
  useAdminTeams: vi.fn(),
}));

vi.mock("@/features/admins/hooks/use-admin-teams", () => ({
  useAdminTeams: mocks.useAdminTeams,
}));

const admin: Admin = {
  id: "admin-1",
  name: "Adi Dey",
  email: "adi@example.com",
  employeeId: "EMP-0002",
  designation: "Manager",
  role: "ADMIN",
  status: "ACTIVE",
  createdAt: "2026-09-09T10:24:00.000Z",
  updatedAt: "2026-12-09T10:24:00.000Z",
};

function Harness({ onClose }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Open edit
      </button>
      {open && (
        <AdminEditDialog
          admin={admin}
          onSubmit={vi.fn()}
          onClose={() => {
            setOpen(false);
            onClose?.();
          }}
        />
      )}
    </>
  );
}

describe("AdminEditDialog", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useAdminTeams.mockReturnValue({
      teams: [{ id: "t1", name: "Operations" }],
      loading: false,
      error: null,
    });
  });

  it("renders the approved identity header, fields and read-only relationship", () => {
    render(<AdminEditDialog admin={admin} onSubmit={vi.fn()} onClose={vi.fn()} />);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByText("Edit Admin")).toBeInTheDocument();
    expect(screen.getAllByText("Adi Dey").length).toBeGreaterThan(0);
    expect(screen.getByText("Operations")).toBeInTheDocument();
    expect(screen.getByLabelText(/Full Name/)).toHaveValue("Adi Dey");
    expect(screen.getByLabelText(/Email/)).toHaveAttribute("readonly");
    expect(screen.getByRole("button", { name: "Save Changes" })).toBeDisabled();
  });

  it("does not render without an Admin", () => {
    render(<AdminEditDialog admin={null} onSubmit={vi.fn()} onClose={vi.fn()} />);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("focuses the first field, closes on Escape and restores focus", async () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);

    const trigger = screen.getByRole("button", { name: "Open edit" });
    trigger.focus();
    fireEvent.click(trigger);

    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByLabelText(/Full Name/)).toHaveFocus();

    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(trigger).toHaveFocus();
  });

  it("closes from the close button and the Cancel action", () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <AdminEditDialog admin={admin} onSubmit={vi.fn()} onClose={onClose} />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Close dialog" }));
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(<AdminEditDialog admin={admin} onSubmit={vi.fn()} onClose={onClose} />);
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
