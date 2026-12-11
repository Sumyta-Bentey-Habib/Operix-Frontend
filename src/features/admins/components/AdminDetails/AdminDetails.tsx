"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircleIcon } from "@/components/icons/CheckCircleIcon";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { UserStatusBadge } from "@/features/user-management";
import { isOperixApiError } from "@/lib/api";
import { formatDisplayDate } from "@/utils/date";
import { adminApi } from "../../api/admin.api";
import { useAdmin } from "../../hooks/use-admin";
import type { CreateAdminInput, UpdateAdminInput } from "../../types/admin.types";
import { getAdminErrorView } from "../admin-errors";
import { adminStatusLabel } from "../admin-ui";
import { AdminEditDialog } from "../AdminEditDialog";
import type { AdminFormFieldErrors } from "../AdminForm";
import { AdminStatusDialog } from "../AdminStatusDialog";
import styles from "./AdminDetails.module.css";
import type { UserStatus } from "@/types/auth";

export interface AdminDetailsProps {
  adminId: string;
}

export const AdminDetails = ({ adminId }: AdminDetailsProps) => {
  const { admin, loading, error, setAdmin, refresh } = useAdmin(adminId);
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

  if (loading) return <LoadingState message="Loading Admin details..." />;

  if (error || !admin) {
    return (
      <ErrorState
        title={
          isOperixApiError(error) && error.code === "ADMIN_NOT_FOUND"
            ? "Admin unavailable"
            : undefined
        }
        message={getAdminErrorView(error).message}
        onRetry={() => void refresh()}
      />
    );
  }

  return (
    <section className={styles.section}>
      <Link className={styles.backLink} href="/admins">
        Back to Admins
      </Link>
      <article className={styles.card}>
        <header className={styles.header}>
          <div>
            <h1 className={styles.title}>{admin.name}</h1>
            <p className={styles.subtitle}>{admin.email}</p>
          </div>
          <div className={styles.actions}>
            <button
              type="button"
              className={styles.button}
              onClick={() => {
                setFieldErrors({});
                setSuccessMessage(null);
                setEditing(true);
              }}
            >
              Edit
            </button>
            <button
              type="button"
              className={styles.button}
              onClick={() => {
                setStatusError(null);
                setSuccessMessage(null);
                setStatusOpen(true);
              }}
            >
              Change Status
            </button>
          </div>
        </header>
        {successMessage && (
          <div
            role="status"
            className="mx-4 mt-4 flex items-center gap-2 rounded-[10px] border border-positive/40 bg-positive/10 px-3 py-2 text-xs text-positive"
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
        <div className={styles.details}>
          <DetailItem label="Name" value={admin.name} />
          <DetailItem label="Email" value={admin.email} />
          <DetailItem label="Employee ID" value={admin.employeeId} />
          <DetailItem label="Designation" value={admin.designation} />
          <DetailItem label="Role" value={admin.role} />
          <div className={styles.item}>
            <span className={styles.label}>Status</span>
            <span className={styles.value}>
              <UserStatusBadge status={admin.status} />
            </span>
          </div>
          <DetailItem label="Created" value={formatDisplayDate(admin.createdAt)} />
          <DetailItem label="Updated" value={formatDisplayDate(admin.updatedAt)} />
        </div>
      </article>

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
    </section>
  );
};

const DetailItem = ({ label, value }: { label: string; value: string | null }) => (
  <div className={styles.item}>
    <span className={styles.label}>{label}</span>
    <span className={value ? styles.value : `${styles.value} ${styles.muted}`}>
      {value ?? "Not set"}
    </span>
  </div>
);
