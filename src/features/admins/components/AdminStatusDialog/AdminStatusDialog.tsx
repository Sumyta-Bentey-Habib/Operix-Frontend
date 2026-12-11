"use client";

import { useState } from "react";
import {
  CheckCircleIcon,
  ClockIcon,
  ContactsIcon,
  LockIcon,
  ShieldCheckIcon,
} from "@/components/icons";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import type { UserStatus } from "@/types/auth";
import { useAdminTeams } from "../../hooks/use-admin-teams";
import type { Admin } from "../../types/admin.types";
import { AdminDialog } from "../AdminDialog";
import { AdminGlyph } from "../AdminGlyph";
import {
  ADMIN_STATUSES,
  adminInitials,
  adminRoleChip,
  adminRoleLabel,
  adminStatusChip,
  adminStatusDescription,
  adminStatusLabel,
} from "../admin-ui";

const STATUS_ICON: Record<UserStatus, typeof CheckCircleIcon> = {
  ACTIVE: CheckCircleIcon,
  INACTIVE: ClockIcon,
  SUSPENDED: LockIcon,
};

const STATUS_ICON_TONE: Record<UserStatus, string> = {
  ACTIVE: "border-positive/35 bg-positive/10 text-positive",
  INACTIVE: "border-caution/35 bg-caution/10 text-caution",
  SUSPENDED: "border-critical/35 bg-critical/10 text-critical",
};

export interface AdminStatusDialogProps {
  admin: Admin | null;
  pending?: boolean;
  error?: string | null;
  onSubmit: (status: UserStatus) => void;
  onClose: () => void;
}

interface AdminStatusDialogContentProps {
  admin: Admin;
  pending: boolean;
  error?: string | null;
  onSubmit: (status: UserStatus) => void;
  onClose: () => void;
}

const AdminStatusDialogContent = ({
  admin,
  pending,
  error,
  onSubmit,
  onClose,
}: AdminStatusDialogContentProps) => {
  const [selectedStatus, setSelectedStatus] = useState<UserStatus>(admin.status);
  const [confirming, setConfirming] = useState(false);
  const { teams, loading: teamsLoading, error: teamsError } = useAdminTeams(admin.id);

  const unchanged = selectedStatus === admin.status;
  const needsConfirmation = selectedStatus === "INACTIVE" || selectedStatus === "SUSPENDED";
  const disabling = selectedStatus !== "ACTIVE";
  const showTeamWarning = disabling && teams.length > 0;

  const submit = () => {
    if (unchanged || pending) return;
    if (needsConfirmation) {
      setConfirming(true);
      return;
    }
    onSubmit(selectedStatus);
  };

  const confirmMessage =
    selectedStatus === "INACTIVE"
      ? `Changing ${admin.name} to Inactive will disable their login until the account is reactivated. Continue?`
      : `Changing ${admin.name} to Suspended will block their login until the account is reactivated. Continue?`;

  return (
    <>
      <AdminDialog
        open={!confirming}
        title="Change Admin Status"
        description={`Update access status for ${admin.name}.`}
        icon={<ShieldCheckIcon size={22} />}
        widthClassName="max-w-[560px]"
        pending={pending}
        onClose={onClose}
      >
        <div className="flex flex-wrap items-center gap-3 rounded-[12px] border border-line bg-subtle/60 p-3">
          <span
            aria-hidden="true"
            className="grid size-11 shrink-0 place-items-center rounded-full bg-linear-to-br from-brand to-brand-hover text-sm font-bold text-ink-onbrand"
          >
            {adminInitials(admin.name)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm leading-tight font-semibold wrap-anywhere text-ink">
              {admin.name}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <span className={adminRoleChip}>
                <ShieldCheckIcon size={11} />
                {adminRoleLabel(admin.role)}
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-[0.04em] uppercase ${adminStatusChip[admin.status]}`}
              >
                {adminStatusLabel[admin.status]}
              </span>
            </div>
          </div>
          <div className="min-w-0 text-left sm:text-right">
            <p className="text-[10px] font-semibold tracking-[0.06em] text-ink-muted uppercase">
              Employee ID
            </p>
            <p className="mt-0.5 text-xs font-medium tabular-nums wrap-anywhere text-ink">
              {admin.employeeId || "Not set"}
            </p>
          </div>
        </div>

        <fieldset className="mt-5 min-w-0">
          <legend className="text-sm font-semibold text-ink">Status</legend>
          <div className="mt-2 grid gap-2">
            {ADMIN_STATUSES.map((status) => {
              const selected = selectedStatus === status;
              const current = admin.status === status;
              const Icon = STATUS_ICON[status];

              return (
                <label
                  key={status}
                  className={`flex min-w-0 cursor-pointer items-start gap-3 rounded-[11px] border p-3 transition-colors focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-brand ${
                    selected
                      ? "border-brand/60 bg-brand/[0.06] shadow-[inset_0_0_0_1px_rgba(220,38,38,0.16)]"
                      : "border-line bg-elevated hover:bg-hover"
                  }`}
                >
                  <input
                    type="radio"
                    name={`admin-status-${admin.id}`}
                    value={status}
                    checked={selected}
                    onChange={() => setSelectedStatus(status)}
                    data-autofocus={selected || undefined}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 ${
                      selected ? "border-brand" : "border-line-strong"
                    }`}
                  >
                    {selected && <span className="size-2.5 rounded-full bg-brand" />}
                  </span>
                  <span
                    aria-hidden="true"
                    className={`grid size-8 shrink-0 place-items-center rounded-[9px] border ${STATUS_ICON_TONE[status]}`}
                  >
                    <Icon size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm leading-tight font-semibold text-ink">
                        {adminStatusLabel[status]}
                      </span>
                      {current && (
                        <span className="inline-flex items-center rounded-full border border-line bg-subtle px-1.5 py-0.5 text-[9px] font-semibold tracking-[0.04em] text-ink-secondary uppercase">
                          Current
                        </span>
                      )}
                    </span>
                    <span className="mt-0.5 block text-[11px] leading-relaxed text-pretty text-ink-secondary">
                      {adminStatusDescription[status]}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        {showTeamWarning && (
          <div className="mt-3 flex items-start gap-2 rounded-[10px] border border-caution/40 bg-caution/10 px-3 py-2 text-[11px] leading-relaxed text-caution">
            <AdminGlyph kind="alert" size={14} className="mt-0.5 shrink-0" />
            <span className="min-w-0 wrap-anywhere">
              This Admin administers {teams.length} {teams.length === 1 ? "Team" : "Teams"} (
              {teams.map((team) => team.name).join(", ")}). Reassign{" "}
              {teams.length === 1 ? "it" : "them"} before access can be disabled.
            </span>
          </div>
        )}

        {disabling && teamsLoading && (
          <p className="mt-2 flex items-center gap-1.5 text-[10px] text-ink-muted">
            <ContactsIcon size={12} />
            Checking Team ownership…
          </p>
        )}

        {disabling && teamsError && (
          <p className="mt-2 text-[10px] text-ink-muted">
            Team ownership could not be checked. The server will still enforce it.
          </p>
        )}

        <div className="mt-3 flex items-start gap-2 rounded-[10px] border border-line-subtle bg-subtle/50 px-3 py-2 text-[11px] leading-relaxed text-ink-secondary">
          <AdminGlyph kind="info" size={14} className="mt-0.5 shrink-0 text-ink-muted" />
          <span className="min-w-0">
            Status changes affect the Admin&apos;s ability to log in and use Operix. The change is
            recorded in the activity log.
          </span>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-3 rounded-[10px] border border-critical/40 bg-critical/10 px-3 py-2 text-[11px] leading-relaxed wrap-anywhere text-critical"
          >
            {error}
          </p>
        )}

        <div className="sticky bottom-0 z-10 mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-line-subtle bg-elevated pt-4">
          <button
            type="button"
            className="inline-flex min-h-10 items-center justify-center rounded-[10px] border border-line bg-elevated px-4 text-sm font-semibold text-ink transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
            onClick={onClose}
            disabled={pending}
          >
            Cancel
          </button>
          <button
            type="button"
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-[10px] border border-brand bg-brand px-4 text-sm font-semibold text-ink-onbrand shadow-[0_0_18px_rgba(220,38,38,0.22)] transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
            onClick={submit}
            disabled={pending || unchanged}
          >
            {pending && (
              <span
                aria-hidden="true"
                className="size-3.5 animate-spin rounded-full border-2 border-ink-onbrand/40 border-t-ink-onbrand"
              />
            )}
            {pending ? "Saving..." : "Save Status"}
          </button>
        </div>
      </AdminDialog>

      <ConfirmDialog
        open={confirming}
        title="Confirm status change"
        message={confirmMessage}
        confirmLabel={`Set ${selectedStatus}`}
        pending={pending}
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          onSubmit(selectedStatus);
        }}
      />
    </>
  );
};

export const AdminStatusDialog = ({
  admin,
  pending = false,
  error,
  onSubmit,
  onClose,
}: AdminStatusDialogProps) => {
  if (!admin) return null;

  return (
    <AdminStatusDialogContent
      key={admin.id}
      admin={admin}
      pending={pending}
      error={error}
      onSubmit={onSubmit}
      onClose={onClose}
    />
  );
};
