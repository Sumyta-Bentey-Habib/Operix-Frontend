"use client";

import { UserIcon } from "@/components/icons";
import { useAdminTeams } from "../../hooks/use-admin-teams";
import type { Admin, CreateAdminInput, UpdateAdminInput } from "../../types/admin.types";
import { AdminDialog } from "../AdminDialog";
import { AdminForm, type AdminFormField, type AdminFormFieldErrors } from "../AdminForm";

export interface AdminEditDialogProps {
  admin: Admin | null;
  pending?: boolean;
  fieldErrors?: AdminFormFieldErrors;
  onSubmit: (input: CreateAdminInput | UpdateAdminInput) => void;
  onClose: () => void;
  onFieldEdit?: (field: AdminFormField) => void;
}

/**
 * Approved Edit Admin workspace.
 *
 * The dialog shell is page-local so it can reach the reference's 905px
 * two-column composition; the form keeps the existing `PATCH /admins/:id`
 * contract and submits only the changed `name` / `employeeId` / `designation`
 * values.
 */
export const AdminEditDialog = ({
  admin,
  pending = false,
  fieldErrors,
  onSubmit,
  onClose,
  onFieldEdit,
}: AdminEditDialogProps) => {
  const { teams, loading, error } = useAdminTeams(admin?.id ?? null);

  if (!admin) return null;

  return (
    <AdminDialog
      open
      title="Edit Admin"
      description="Update administrator details and review role and access."
      icon={<UserIcon size={22} />}
      widthClassName="max-w-[905px]"
      pending={pending}
      onClose={onClose}
      bodyClassName="p-0"
    >
      <AdminForm
        mode="edit"
        admin={admin}
        pending={pending}
        fieldErrors={fieldErrors}
        teams={teams}
        teamsLoading={loading}
        teamsError={error}
        onSubmit={onSubmit}
        onCancel={onClose}
        onFieldEdit={onFieldEdit}
      />
    </AdminDialog>
  );
};
