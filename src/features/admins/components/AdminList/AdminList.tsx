"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircleIcon } from "@/components/icons/CheckCircleIcon";
import { SearchIcon } from "@/components/icons/SearchIcon";
import { ShieldCheckIcon } from "@/components/icons/ShieldCheckIcon";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { GlideSelect } from "@/components/ui/GlideSelect";
import { LoadingState } from "@/components/ui/LoadingState";
import { Pagination } from "@/components/ui/Pagination";
import { AUTH_STRINGS } from "@/constants/auth-strings";
import { adminApi } from "../../api/admin.api";
import { useAdmins } from "../../hooks/use-admins";
import type { Admin, UpdateAdminInput } from "../../types/admin.types";
import { getAdminErrorView } from "../admin-errors";
import { adminStatusLabel } from "../admin-ui";
import { AdminEditDialog } from "../AdminEditDialog";
import type { AdminFormFieldErrors } from "../AdminForm";
import { AdminStatusDialog } from "../AdminStatusDialog";
import { AdminTable } from "../AdminTable";
import { RegistrationRequests } from "../RegistrationRequests";
import { RolePromotionRequests } from "@/features/admin-promotion/components/RolePromotionRequests";
import type { UserStatus } from "@/types/auth";
import { AdminActivity, AdminMetrics, AdminStatusSummary, adminPanel } from "./AdminOverview";

type AdminViewTab = "admins" | "pending" | "promotion-requests";

export const AdminList = () => {
  const searchParams = useSearchParams();
  const [selectedTab, setSelectedTab] = useState<AdminViewTab | null>(null);
  const requestedTab = searchParams?.get("tab");
  const defaultTab: AdminViewTab =
    requestedTab === "pending"
      ? "pending"
      : requestedTab === "promotion-requests"
        ? "promotion-requests"
        : "admins";

  const activeTab: AdminViewTab = selectedTab ?? defaultTab;

  const { admins, meta, loading, error, setPage, refresh } = useAdmins();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<UserStatus | "">("");
  const [activityRevision, setActivityRevision] = useState(0);
  const [editingAdmin, setEditingAdmin] = useState<Admin | null>(null);
  const [updatePending, setUpdatePending] = useState(false);
  const [statusAdmin, setStatusAdmin] = useState<Admin | null>(null);
  const [statusPending, setStatusPending] = useState(false);
  const [formErrors, setFormErrors] = useState<AdminFormFieldErrors>({});
  const [statusError, setStatusError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!successMessage) return;
    const timeoutId = window.setTimeout(() => setSuccessMessage(null), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  const handleUpdate = async (input: UpdateAdminInput) => {
    if (!editingAdmin || updatePending || Object.keys(input).length === 0) return;
    const updatedName = editingAdmin.name;
    setUpdatePending(true);
    setFormErrors({});
    setSuccessMessage(null);

    try {
      await adminApi.update(editingAdmin.id, input as UpdateAdminInput);
      setEditingAdmin(null);
      setSuccessMessage(`${updatedName} was updated.`);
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
    setSuccessMessage(null);

    try {
      const updated = await adminApi.updateStatus(statusAdmin.id, { status });
      setStatusAdmin(null);
      setSuccessMessage(`${updated.name} is now ${adminStatusLabel[status].toLowerCase()}.`);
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
            Manage administrator accounts, review staff registration requests, and review Member
            role promotion requests.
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
          <button
            type="button"
            role="tab"
            id="admin-promotion-tab"
            aria-controls="admin-promotion-panel"
            aria-selected={activeTab === "promotion-requests"}
            className={headerPill(activeTab === "promotion-requests")}
            onClick={() => setSelectedTab("promotion-requests")}
          >
            Role Promotion Requests
          </button>
        </div>
      </header>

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
      ) : activeTab === "promotion-requests" ? (
        <div
          role="tabpanel"
          id="admin-promotion-panel"
          aria-labelledby="admin-promotion-tab"
          className="flex min-w-0 flex-1 flex-col"
        >
          <RolePromotionRequests />
        </div>
      ) : (
        <div
          role="tabpanel"
          id="admin-directory-panel"
          aria-labelledby="admin-directory-tab"
          className="flex min-w-0 flex-1 flex-col gap-4"
        >
          <AdminMetrics
            admins={admins}
            total={meta.total}
            unavailable={loading || Boolean(error)}
          />
          <div className="grid min-w-0 gap-4 @min-[60rem]:min-h-0 @min-[60rem]:flex-1 @min-[60rem]:grid-cols-[minmax(0,3fr)_minmax(16rem,1fr)]">
            <div className="flex min-w-0 flex-col gap-3 @min-[60rem]:min-h-0">
              <div
                aria-label="Admin filters"
                className="flex min-w-0 shrink-0 flex-wrap items-center gap-2"
              >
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
                <GlideSelect
                  ariaLabel="Filter by status"
                  value={statusFilter}
                  onChange={(next) => setStatusFilter(next as UserStatus | "")}
                  options={[
                    { value: "", label: "Status: All" },
                    { value: "ACTIVE", label: "Active" },
                    { value: "INACTIVE", label: "Inactive" },
                    { value: "SUSPENDED", label: "Suspended" },
                  ]}
                  variant="field"
                  size="auto"
                  triggerClassName="min-h-8 rounded-lg px-2 text-xs text-ink"
                />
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
              <section
                aria-label="Admin directory"
                className={adminPanel + " flex min-h-0 flex-1 flex-col overflow-hidden"}
              >
                {loading && (
                  <div className="grid min-h-0 flex-1 place-items-center overflow-auto p-4">
                    <LoadingState message="Loading Admins..." />
                  </div>
                )}
                {error && !loading && (
                  <div className="grid min-h-0 flex-1 place-items-center overflow-auto p-4">
                    <ErrorState
                      message={getAdminErrorView(error).message}
                      onRetry={() => void refresh()}
                    />
                  </div>
                )}
                {!loading && !error && (
                  <>
                    <AdminTable
                      admins={filtered}
                      onEdit={(admin) => {
                        setFormErrors({});
                        setSuccessMessage(null);
                        setEditingAdmin(admin);
                      }}
                      onChangeStatus={(admin) => {
                        setStatusError(null);
                        setSuccessMessage(null);
                        setStatusAdmin(admin);
                      }}
                      emptyState={
                        !filtered.length ? (
                          <EmptyState
                            title={admins.length ? "No matching Admins" : "No Admins found"}
                            message={
                              admins.length
                                ? "Adjust your filters or change pages."
                                : "No Admin accounts are available yet. Review pending registrations to onboard staff."
                            }
                          />
                        ) : null
                      }
                    />
                    {meta.total > 0 && (
                      <div className="shrink-0 border-t border-line-subtle px-3 py-2">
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
              className="grid min-w-0 content-start gap-3 sm:grid-cols-2 @min-[60rem]:min-h-0 @min-[60rem]:grid-cols-1 @min-[60rem]:grid-rows-[auto_minmax(0,1fr)] @min-[60rem]:content-stretch"
            >
              <AdminStatusSummary admins={admins} unavailable={loading || Boolean(error)} />
              <AdminActivity key={activityRevision} />
            </aside>
          </div>

          <AdminEditDialog
            admin={editingAdmin}
            pending={updatePending}
            fieldErrors={formErrors}
            onSubmit={handleUpdate}
            onClose={() => !updatePending && setEditingAdmin(null)}
            onFieldEdit={(field) =>
              setFormErrors((current) => {
                if (!(field in current)) return current;
                const next = { ...current };
                delete next[field];
                return next;
              })
            }
          />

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
