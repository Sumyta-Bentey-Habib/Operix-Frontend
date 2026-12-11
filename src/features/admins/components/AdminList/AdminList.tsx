"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { SearchIcon } from "@/components/icons/SearchIcon";
import { ShieldCheckIcon } from "@/components/icons/ShieldCheckIcon";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { AUTH_STRINGS } from "@/constants/auth-strings";
import { adminApi } from "../../api/admin.api";
import { useAdmins } from "../../hooks/use-admins";
import type { Admin, UpdateAdminInput } from "../../types/admin.types";
import { getAdminErrorView } from "../admin-errors";
import { AdminForm } from "../AdminForm";
import { AdminStatusDialog } from "../AdminStatusDialog";
import { AdminTable } from "../AdminTable";
import { RegistrationRequests } from "../RegistrationRequests";
import type { UserStatus } from "@/types/auth";
import { AdminActivity, AdminMetrics, AdminStatusSummary, adminPanel } from "./AdminOverview";

type FieldErrors = Partial<Record<"email" | "employeeId" | "form", string>>;
type AdminViewTab = "admins" | "pending";

export const AdminList = () => {
  const searchParams = useSearchParams();
  const [selectedTab, setSelectedTab] = useState<AdminViewTab | null>(null);

  const activeTab: AdminViewTab =
    selectedTab ?? (searchParams?.get("tab") === "pending" ? "pending" : "admins");

  const { admins, meta, loading, error, setPage, refresh } = useAdmins();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<UserStatus | "">("");
  const [activityRevision, setActivityRevision] = useState(0);
  const [editingAdmin, setEditingAdmin] = useState<Admin | null>(null);
  const [updatePending, setUpdatePending] = useState(false);
  const [statusAdmin, setStatusAdmin] = useState<Admin | null>(null);
  const [statusPending, setStatusPending] = useState(false);
  const [formErrors, setFormErrors] = useState<FieldErrors>({});
  const [statusError, setStatusError] = useState<string | null>(null);

  const handleUpdate = async (input: UpdateAdminInput) => {
    if (!editingAdmin || updatePending || Object.keys(input).length === 0) return;
    setUpdatePending(true);
    setFormErrors({});

    try {
      await adminApi.update(editingAdmin.id, input as UpdateAdminInput);
      setEditingAdmin(null);
      setActivityRevision((value) => value + 1);
      await refresh();
    } catch (updateError) {
      const view = getAdminErrorView(updateError);
      setFormErrors(view.field ? { [view.field]: view.message } : { form: view.message });
    } finally {
      setUpdatePending(false);
    }
  };

  const handleStatus = async (status: UserStatus) => {
    if (!statusAdmin || statusPending || statusAdmin.status === status) return;
    setStatusPending(true);
    setStatusError(null);

    try {
      await adminApi.updateStatus(statusAdmin.id, { status });
      setStatusAdmin(null);
      setActivityRevision((value) => value + 1);
      await refresh();
    } catch (statusUpdateError) {
      setStatusError(getAdminErrorView(statusUpdateError).message);
    } finally {
      setStatusPending(false);
    }
  };

  const query = search.trim().toLowerCase();
  const filtered = admins.filter(
    (admin) =>
      (!statusFilter || admin.status === statusFilter) &&
      (!query ||
        [admin.name, admin.email, admin.employeeId].some((value) =>
          value?.toLowerCase().includes(query),
        )),
  );
  const tabStyle = (selected: boolean) =>
    "min-h-8 rounded-lg border px-2.5 text-xs font-semibold focus-visible:outline-2 focus-visible:outline-brand " +
    (selected
      ? "border-brand/40 bg-brand/10 text-ink"
      : "border-line bg-elevated text-ink-secondary hover:bg-hover");
  const headerPill = (selected: boolean) =>
    "inline-flex min-h-9 items-center rounded-full border px-4 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand " +
    (selected
      ? "border-brand bg-brand text-ink-onbrand shadow-[0_0_12px_rgba(232,50,62,0.35)] hover:bg-brand-hover dark:bg-linear-to-b dark:from-brand dark:to-red-950"
      : "border-line-strong bg-elevated text-ink hover:bg-hover");

  return (
    <section className="@container flex w-full min-w-0 grow flex-col gap-3 lg:-mt-1">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl leading-tight font-bold text-balance text-ink">
            Admins{" "}
            <span className="text-brand" aria-hidden="true">
              <ShieldCheckIcon size={23} />
            </span>
          </h1>
          <p className="text-sm text-pretty text-ink-secondary">
            Manage administrator accounts and review staff registration requests.
          </p>
        </div>
        <div role="tablist" aria-label="Admin management" className="flex flex-wrap gap-2">
          <button
            type="button"
            role="tab"
            id="admin-directory-tab"
            aria-controls="admin-directory-panel"
            aria-selected={activeTab === "admins"}
            className={headerPill(activeTab === "admins")}
            onClick={() => setSelectedTab("admins")}
          >
            {AUTH_STRINGS.adminApproval.activeTab}
          </button>
          <button
            type="button"
            role="tab"
            id="admin-pending-tab"
            aria-controls="admin-pending-panel"
            aria-selected={activeTab === "pending"}
            className={headerPill(activeTab === "pending")}
            onClick={() => setSelectedTab("pending")}
          >
            {AUTH_STRINGS.adminApproval.pendingTab}
          </button>
        </div>
      </header>

      {activeTab === "pending" ? (
        <div
          role="tabpanel"
          id="admin-pending-panel"
          aria-labelledby="admin-pending-tab"
          className="flex min-w-0 flex-1 flex-col"
        >
          <RegistrationRequests
            totalAdmins={loading || error ? null : meta.total}
            adminsLoading={loading}
          />
        </div>
      ) : (
        <div
          role="tabpanel"
          id="admin-directory-panel"
          aria-labelledby="admin-directory-tab"
          className="grid min-w-0 gap-4"
        >
          <AdminMetrics
            admins={admins}
            total={meta.total}
            unavailable={loading || Boolean(error)}
          />
          <div className="grid min-w-0 content-start gap-4 @min-[60rem]:grid-cols-[minmax(0,3fr)_minmax(16rem,1fr)]">
            <div className="grid min-w-0 content-start gap-3">
              <div aria-label="Admin filters" className="flex min-w-0 flex-wrap items-center gap-2">
                <label className="flex min-h-8 min-w-0 flex-1 basis-52 items-center gap-2 rounded-lg border border-line bg-field px-2.5 text-ink-secondary @min-[60rem]:max-w-80">
                  <span aria-hidden="true">
                    <SearchIcon size={16} />
                  </span>
                  <input
                    type="search"
                    aria-label="Search Admins"
                    placeholder="Search by name, email, or employee ID"
                    className="min-w-0 flex-1 bg-transparent text-xs text-ink outline-none placeholder:text-ink-secondary focus-visible:outline-2 focus-visible:outline-brand"
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                  />
                </label>
                <select
                  aria-label="Filter by status"
                  value={statusFilter}
                  onChange={(event) => setStatusFilter(event.target.value as UserStatus | "")}
                  className="min-h-8 rounded-lg border border-line bg-field px-2 text-xs text-ink focus-visible:outline-2 focus-visible:outline-brand"
                >
                  <option value="">Status: All</option>
                  <option value="ACTIVE">Active</option>
                  <option value="INACTIVE">Inactive</option>
                  <option value="SUSPENDED">Suspended</option>
                </select>
                <button
                  type="button"
                  disabled={!search && !statusFilter}
                  className={tabStyle(false) + " disabled:opacity-50"}
                  onClick={() => {
                    setSearch("");
                    setStatusFilter("");
                  }}
                >
                  Reset
                </button>
                <span className="text-[11px] text-ink-secondary">Filters apply to this page</span>
              </div>
              <section aria-label="Admin directory" className={adminPanel + " overflow-hidden"}>
                {loading && <LoadingState message="Loading Admins..." />}
                {error && !loading && (
                  <ErrorState
                    message={getAdminErrorView(error).message}
                    onRetry={() => void refresh()}
                  />
                )}
                {!loading && !error && (
                  <>
                    <AdminTable
                      admins={filtered}
                      onEdit={(admin) => {
                        setFormErrors({});
                        setEditingAdmin(admin);
                      }}
                      onChangeStatus={(admin) => {
                        setStatusError(null);
                        setStatusAdmin(admin);
                      }}
                    />
                    {!filtered.length && (
                      <EmptyState
                        title={admins.length ? "No matching Admins" : "No Admins found"}
                        message={
                          admins.length
                            ? "Adjust your filters or change pages."
                            : "No Admin accounts are available yet. Review pending registrations to onboard staff."
                        }
                      />
                    )}
                    {meta.total > 0 && (
                      <div className="border-t border-line-subtle px-3 py-2">
                        {(query || statusFilter) && (
                          <p className="text-xs tabular-nums text-ink-secondary">
                            {filtered.length} matching on this page
                          </p>
                        )}
                        <Pagination meta={meta} onPageChange={setPage} disabled={loading} />
                      </div>
                    )}
                  </>
                )}
              </section>
            </div>
            <aside
              aria-label="Admin analytics"
              className="grid min-w-0 content-start gap-3 sm:grid-cols-2 @min-[60rem]:grid-cols-1"
            >
              <AdminStatusSummary admins={admins} unavailable={loading || Boolean(error)} />
              <AdminActivity key={activityRevision} />
            </aside>
          </div>

          <Modal
            open={Boolean(editingAdmin)}
            title="Edit Admin"
            description="Update safe Admin profile fields only."
            onClose={() => !updatePending && setEditingAdmin(null)}
          >
            {editingAdmin && (
              <AdminForm
                mode="edit"
                admin={editingAdmin}
                pending={updatePending}
                fieldErrors={formErrors}
                onSubmit={handleUpdate}
                onCancel={() => setEditingAdmin(null)}
              />
            )}
          </Modal>

          <AdminStatusDialog
            admin={statusAdmin}
            pending={statusPending}
            error={statusError}
            onSubmit={handleStatus}
            onClose={() => !statusPending && setStatusAdmin(null)}
          />
        </div>
      )}
    </section>
  );
};
