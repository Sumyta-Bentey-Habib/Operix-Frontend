"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircleIcon } from "@/components/icons/CheckCircleIcon";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { isOperixApiError } from "@/lib/api";
import { adminApi } from "../../api/admin.api";
import { useAdmin } from "../../hooks/use-admin";
import { useAdminTeams } from "../../hooks/use-admin-teams";
import type { CreateAdminInput, UpdateAdminInput } from "../../types/admin.types";
import { getAdminErrorView } from "../admin-errors";
import { adminStatusLabel } from "../admin-ui";
import { AdminEditDialog } from "../AdminEditDialog";
import type { AdminFormFieldErrors } from "../AdminForm";
import { AdminGlyph } from "../AdminGlyph";
import { AdminStatusDialog } from "../AdminStatusDialog";
import {
  AdminDateValue,
  AdminInfoPanel,
  AdminInfoRow,
  AdminProfileHero,
  AdminRoleChip,
  AdminStatusChip,
  AdminSummaryCards,
  AdminTeamsPanel,
} from "./AdminProfileSections";
import type { UserStatus } from "@/types/auth";

export interface AdminDetailsProps {
  adminId: string;
}

/**
 * UI-ADMIN-A4 Admin View.
 *
 * The page is composed from the approved Admin View reference and the real
 * `GET /admins/:id` record. Editable identity comes from the A2 dialog and
 * status from the A3 dialog; this page never writes a field itself.
 */
export const AdminDetails = ({ adminId }: AdminDetailsProps) => {
  const { admin, loading, error, setAdmin, refresh } = useAdmin(adminId);
  const teams = useAdminTeams(admin?.id ?? null);
  const [editing, setEditing] = useState(false);
  const [updatePending, setUpdatePending] = useState(false);
  const [statusPending, setStatusPending] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<AdminFormFieldErrors>({});
  const [statusError, setStatusError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!successMessage) return;
    const timeoutId = window.setTimeout(() => setSuccessMessage(null), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  const handleUpdate = async (input: CreateAdminInput | UpdateAdminInput) => {
    if (!admin || updatePending || Object.keys(input).length === 0) return;
    const updatedName = admin.name;
    setUpdatePending(true);
    setFieldErrors({});
    setSuccessMessage(null);

    try {
      const updated = await adminApi.update(admin.id, input as UpdateAdminInput);
      setAdmin(updated);
      setEditing(false);
      setSuccessMessage(`${updatedName} was updated.`);
    } catch (updateError) {
      const view = getAdminErrorView(updateError);
      setFieldErrors(view.field ? { [view.field]: view.message } : { form: view.message });
    } finally {
      setUpdatePending(false);
    }
  };

  const handleStatus = async (status: UserStatus) => {
    if (!admin || statusPending || admin.status === status) return;
    setStatusPending(true);
    setStatusError(null);
    setSuccessMessage(null);

    try {
      const updated = await adminApi.updateStatus(admin.id, { status });
      setAdmin(updated);
      setStatusOpen(false);
      setSuccessMessage(`${updated.name} is now ${adminStatusLabel[status].toLowerCase()}.`);
    } catch (statusUpdateError) {
      setStatusError(getAdminErrorView(statusUpdateError).message);
    } finally {
      setStatusPending(false);
    }
  };

  const errorTitle =
    isOperixApiError(error) && error.code === "ADMIN_NOT_FOUND" ? "Admin unavailable" : undefined;

  return (
    <section className="flex w-full min-w-0 flex-col gap-5 lg:gap-4">
      <header className="min-w-0">
        <Link
          href="/admins"
          className="inline-flex min-h-8 items-center gap-1.5 rounded-md text-[13px] font-semibold text-brand transition-colors hover:text-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <AdminGlyph kind="arrowLeft" size={15} />
          Back to Admins
        </Link>
        <h1 className="mt-1.5 text-[26px] leading-tight font-bold text-balance text-ink sm:text-[30px]">
          Admin Profile
        </h1>
        <p className="mt-1 text-sm text-pretty text-ink-secondary">
          View admin details, access, and account activity.
        </p>
      </header>

      {loading ? (
        <div className="rounded-[16px] border border-line bg-elevated">
          <LoadingState message="Loading Admin details..." />
        </div>
      ) : !admin || error ? (
        <ErrorState
          title={errorTitle}
          message={getAdminErrorView(error).message}
          onRetry={() => void refresh()}
        />
      ) : (
        <>
          {successMessage && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-[10px] border border-positive/40 bg-positive/10 px-3 py-2 text-xs text-positive"
            >
              <CheckCircleIcon size={15} />
              <span className="min-w-0 flex-1 wrap-anywhere">{successMessage}</span>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setSuccessMessage(null)}
                className="grid size-6 shrink-0 place-items-center rounded-md text-positive hover:bg-positive/15 focus-visible:outline-2 focus-visible:outline-brand"
              >
                ✕
              </button>
            </div>
          )}

          <AdminProfileHero
            admin={admin}
            onEdit={() => {
              setFieldErrors({});
              setSuccessMessage(null);
              setEditing(true);
            }}
            onChangeStatus={() => {
              setStatusError(null);
              setSuccessMessage(null);
              setStatusOpen(true);
            }}
          />

          <AdminSummaryCards admin={admin} />

          <div className="grid min-w-0 gap-6 lg:grid-cols-2">
            <AdminInfoPanel
              panelKey="personal"
              title="Personal Information"
              description="Basic profile information of the admin."
              icon="person"
            >
              <AdminInfoRow label="Full Name">{admin.name}</AdminInfoRow>
              <AdminInfoRow label="Work Email">{admin.email}</AdminInfoRow>
            </AdminInfoPanel>

            <AdminInfoPanel
              panelKey="employment"
              title="Employment Details"
              description="Employment and organizational information."
              icon="briefcase"
            >
              <AdminInfoRow label="Employee ID">{admin.employeeId ?? "Not set"}</AdminInfoRow>
              <AdminInfoRow label="Designation">{admin.designation ?? "Not set"}</AdminInfoRow>
            </AdminInfoPanel>

            <AdminInfoPanel
              panelKey="access"
              title="Access & Status"
              description="Access level and current account status."
              icon="shield"
            >
              <AdminInfoRow label="Role">
                <AdminRoleChip role={admin.role} />
              </AdminInfoRow>
              <AdminInfoRow label="Status">
                <AdminStatusChip status={admin.status} />
              </AdminInfoRow>
            </AdminInfoPanel>

            <AdminInfoPanel
              panelKey="metadata"
              title="Activity / Account Metadata"
              description="Account creation and last update information."
              icon="calendar"
            >
              <AdminInfoRow label="Created">
                <AdminDateValue value={admin.createdAt} />
              </AdminInfoRow>
              <AdminInfoRow label="Updated">
                <AdminDateValue value={admin.updatedAt} />
              </AdminInfoRow>
            </AdminInfoPanel>
          </div>

          <AdminTeamsPanel teams={teams.teams} loading={teams.loading} error={teams.error} />

          <AdminEditDialog
            admin={editing ? admin : null}
            pending={updatePending}
            fieldErrors={fieldErrors}
            onSubmit={handleUpdate}
            onClose={() => !updatePending && setEditing(false)}
            onFieldEdit={(field) =>
              setFieldErrors((current) => {
                if (!(field in current)) return current;
                const next = { ...current };
                delete next[field];
                return next;
              })
            }
          />

          <AdminStatusDialog
            admin={statusOpen ? admin : null}
            pending={statusPending}
            error={statusError}
            onSubmit={handleStatus}
            onClose={() => !statusPending && setStatusOpen(false)}
          />
        </>
      )}
    </section>
  );
};
