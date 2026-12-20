import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OperixApiError } from "@/lib/api";
import { EditProfileDialog } from "@/features/profile/components/EditProfileDialog";
import type { UserProfile } from "@/features/profile/types/profile.types";

const mocks = vi.hoisted(() => ({
  update: vi.fn(),
}));

vi.mock("@/features/profile/api/profile.api", () => ({
  profileApi: {
    get: vi.fn(),
    update: mocks.update,
  },
}));

const baseProfile: UserProfile = {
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

function renderDialog(
  overrides: Partial<UserProfile> = {},
  handlers: { onClose?: () => void; onSaved?: (profile: UserProfile) => void } = {},
) {
  const profile = { ...baseProfile, ...overrides };
  const onClose = handlers.onClose ?? vi.fn();
  const onSaved = handlers.onSaved ?? vi.fn();

  render(<EditProfileDialog profile={profile} onClose={onClose} onSaved={onSaved} />);

  return { profile, onClose, onSaved };
}

describe("EditProfileDialog", () => {
  beforeEach(() => {
    mocks.update.mockReset();
  });

  it("renders only the backend-authorized fields and a read-only context", () => {
    renderDialog();

    expect(screen.getByLabelText("Full name")).toHaveValue("Avijit Dey");
    expect(screen.getByLabelText("Designation")).toHaveValue("Chief Operating Officer");
    expect(screen.queryByLabelText("Email")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Employee ID")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Role")).not.toBeInTheDocument();
    expect(screen.getByText("Managed by Operix")).toBeInTheDocument();
  });

  it("honours a reduced allowlist", () => {
    renderDialog({ editableFields: ["name"] });

    expect(screen.getByLabelText("Full name")).toBeInTheDocument();
    expect(screen.queryByLabelText("Designation")).not.toBeInTheDocument();
  });

  it("explains when no self-service field is available", () => {
    renderDialog({ editableFields: [] });

    expect(screen.getByText(/Your profile is managed by an administrator/i)).toBeInTheDocument();
    expect(screen.queryByLabelText("Full name")).not.toBeInTheDocument();
  });

  it("submits only the changed name", async () => {
    const updated = { ...baseProfile, name: "Renamed Member" };
    mocks.update.mockResolvedValue(updated);
    const { onSaved } = renderDialog();

    fireEvent.change(screen.getByLabelText("Full name"), {
      target: { value: "  Renamed Member  " },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(mocks.update).toHaveBeenCalledWith({ name: "Renamed Member" }));
    expect(onSaved).toHaveBeenCalledWith(updated);
  });

  it("clears a designation with null and sends no unchanged name", async () => {
    mocks.update.mockResolvedValue({ ...baseProfile, designation: null });
    renderDialog();

    fireEvent.change(screen.getByLabelText("Designation"), { target: { value: "" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(mocks.update).toHaveBeenCalledWith({ designation: null }));
  });

  it("does not submit when nothing changed", () => {
    renderDialog();

    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("blocks a blank name and disables saving", () => {
    renderDialog();

    fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "   " } });

    expect(screen.getByText("Enter your name.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save changes" })).toBeDisabled();
  });

  it("prevents a duplicate submit while pending and reuses the Operix loader", async () => {
    let resolveUpdate: (profile: UserProfile) => void = () => {};
    mocks.update.mockImplementation(
      () =>
        new Promise<UserProfile>((resolve) => {
          resolveUpdate = resolve;
        }),
    );
    renderDialog();

    fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Pending Name" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Saving profile.")).toBeInTheDocument();
    const save = screen.getByRole("button", { name: "Saving…" });
    expect(save).toBeDisabled();
    fireEvent.click(save);
    expect(mocks.update).toHaveBeenCalledTimes(1);

    resolveUpdate({ ...baseProfile, name: "Pending Name" });
    await waitFor(() => expect(mocks.update).toHaveBeenCalledTimes(1));
  });

  it("shows a backend validation error without closing", async () => {
    mocks.update.mockRejectedValue(
      new OperixApiError("Validation failed", {
        status: 400,
        code: "VALIDATION_ERROR",
        details: ["name must be shorter than or equal to 120 characters"],
      }),
    );
    const onSaved = vi.fn();
    renderDialog({}, { onSaved });

    fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Too long" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));

    expect(
      await screen.findByText("name must be shorter than or equal to 120 characters"),
    ).toBeInTheDocument();
    expect(onSaved).not.toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("closes on Escape and reports cancellation", async () => {
    const onClose = vi.fn();
    renderDialog({}, { onClose });

    fireEvent.keyDown(document, { key: "Escape" });

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
    expect(mocks.update).not.toHaveBeenCalled();
  });

  it("does not close on Escape while a save is pending", async () => {
    mocks.update.mockImplementation(() => new Promise<UserProfile>(() => {}));
    const onClose = vi.fn();
    renderDialog({}, { onClose });

    fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Pending Name" } });
    fireEvent.click(screen.getByRole("button", { name: "Save changes" }));
    await screen.findByText("Saving profile.");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).not.toHaveBeenCalled();
  });
});
