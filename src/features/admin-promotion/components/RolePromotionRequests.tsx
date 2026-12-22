"use client";

import { useState } from "react";
import { CheckCircleIcon, SearchIcon } from "@/components/icons";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { GlideSelect } from "@/components/ui/GlideSelect";
import { LoadingState } from "@/components/ui/LoadingState";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { formatDisplayDate } from "@/utils/date";
import { adminPromotionApi } from "../api/admin-promotion.api";
import { useAdminPromotionRequests } from "../hooks/use-admin-promotion-requests";
import type {
  AdminPromotionRequest,
  AdminPromotionRequestStatus,
} from "../types/admin-promotion.types";
import {
  ADMIN_PROMOTION_STATUS_LABELS,
  getAdminPromotionErrorMessage,
} from "../utils/admin-promotion-errors";

type StatusFilter = AdminPromotionRequestStatus | "ALL";
type DecisionAction = { type: "approve" | "reject"; request: AdminPromotionRequest };

const badgeClass = (status: AdminPromotionRequestStatus) => {
  if (status === "PENDING") return "border-caution/40 bg-caution/10 text-caution";
  if (status === "APPROVED") return "border-positive/40 bg-positive/10 text-positive";
  if (status === "REJECTED") return "border-critical/40 bg-critical/10 text-critical";
  return "border-line bg-subtle text-ink-secondary";
};

export const RolePromotionRequests = () => {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [decision, setDecision] = useState<DecisionAction | null>(null);
  const [note, setNote] = useState("");
  const [decisionPending, setDecisionPending] = useState(false);
  const [decisionError, setDecisionError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const { requests, meta, loading, error, refresh } = useAdminPromotionRequests({
    status: statusFilter,
    q: search,
    page,
  });

  const openDecision = (type: DecisionAction["type"], request: AdminPromotionRequest) => {
    setDecision({ type, request });
    setNote("");
    setDecisionError(null);
    setSuccessMessage(null);
  };

  const handleDecision = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!decision || decisionPending) return;
    setDecisionPending(true);
    setDecisionError(null);
    const { request, type } = decision;
    try {
      if (type === "approve") {
        await adminPromotionApi.approve(request.id, note);
        setSuccessMessage(`${request.requester.name} is now an Admin.`);
      } else {
        await adminPromotionApi.reject(request.id, note);
        setSuccessMessage(`${request.requester.name}'s request was rejected.`);
      }
      setDecision(null);
      setNote("");
      await refresh();
    } catch (actionError) {
      setDecisionError(getAdminPromotionErrorMessage(actionError));
      await refresh();
    } finally {
      setDecisionPending(false);
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="m-0 text-lg font-bold text-ink">Role Promotion Requests</h2>
          <p className="m-0 text-xs text-ink-secondary">
            Review active Members requesting the global Admin role. New-account registrations are
            handled in the Pending Registrations tab.
          </p>
        </div>
      </div>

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
            ×
          </button>
        </div>
      )}

      <div
        aria-label="Promotion request filters"
        className="flex min-w-0 flex-wrap items-center gap-2"
      >
        <label className="flex min-h-8 min-w-0 flex-1 basis-56 items-center gap-2 rounded-lg border border-line bg-field px-2.5 text-ink-secondary">
          <span aria-hidden="true">
            <SearchIcon size={16} />
          </span>
          <input
            type="search"
            aria-label="Search promotion requests"
            placeholder="Search by name, email, or employee ID"
            className="min-w-0 flex-1 bg-transparent text-xs text-ink outline-none placeholder:text-ink-secondary focus-visible:outline-2 focus-visible:outline-brand"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
          />
        </label>
        <GlideSelect
          ariaLabel="Filter promotion requests by status"
          value={statusFilter}
          onChange={(next) => {
            setStatusFilter(next as StatusFilter);
            setPage(1);
          }}
          options={[
            { value: "ALL", label: "Status: All" },
            { value: "PENDING", label: "Pending" },
            { value: "APPROVED", label: "Approved" },
            { value: "REJECTED", label: "Rejected" },
          ]}
          variant="field"
          size="auto"
          triggerClassName="min-h-8 rounded-lg px-2 text-xs text-ink"
        />
        <button
          type="button"
          disabled={!search && statusFilter === "ALL"}
          className="min-h-8 rounded-lg border border-line bg-elevated px-2.5 text-xs font-semibold text-ink-secondary hover:bg-hover focus-visible:outline-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50"
          onClick={() => {
            setSearch("");
            setStatusFilter("ALL");
            setPage(1);
          }}
        >
          Reset
        </button>
      </div>

      <section
        aria-label="Role promotion requests"
        className="rounded-[14px] border border-line bg-elevated"
      >
        {loading && (
          <div className="grid min-h-[220px] place-items-center p-4">
            <LoadingState message="Loading promotion requests..." />
          </div>
        )}
        {Boolean(error) && !loading && (
          <div className="grid min-h-[220px] place-items-center p-4">
            <ErrorState
              message={getAdminPromotionErrorMessage(error)}
              onRetry={() => void refresh()}
            />
          </div>
        )}
        {!loading && !error && requests.length === 0 && (
          <div className="p-4">
            <EmptyState
              title="No promotion requests found"
              message={
                search || statusFilter !== "ALL"
                  ? "No promotion requests match the current filters."
                  : "No Member has requested Admin access yet."
              }
            />
          </div>
        )}
        {!loading && !error && requests.length > 0 && (
          <ul className="m-0 grid list-none divide-y divide-line-subtle p-0">
            {requests.map((request) => (
              <li key={request.id} className="grid gap-3 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="m-0 text-sm font-bold text-ink wrap-anywhere">
                      {request.requester.name}
                    </p>
                    <p className="m-0 text-xs text-ink-secondary wrap-anywhere">
                      {request.requester.email}
                      {request.requester.employeeId ? ` · ${request.requester.employeeId}` : ""}
                      {request.requester.designation ? ` · ${request.requester.designation}` : ""}
                    </p>
                    <p className="m-0 mt-0.5 text-[11px] text-ink-muted">
                      Current role: {request.requester.role} · Status: {request.requester.status}
                      {request.requester.team
                        ? ` · Team: ${request.requester.team.name}`
                        : " · No Team"}
                    </p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badgeClass(request.status)}`}
                  >
                    {ADMIN_PROMOTION_STATUS_LABELS[request.status] ?? request.status}
                  </span>
                </div>

                <dl className="m-0 grid gap-2 text-xs sm:grid-cols-2">
                  <div className="min-w-0 rounded-[9px] border border-line-subtle bg-subtle/40 p-2.5">
                    <dt className="font-semibold text-ink-muted">Requested Role</dt>
                    <dd className="m-0 mt-0.5 font-semibold text-ink">Admin (from Member)</dd>
                  </div>
                  <div className="min-w-0 rounded-[9px] border border-line-subtle bg-subtle/40 p-2.5">
                    <dt className="font-semibold text-ink-muted">Submitted</dt>
                    <dd className="m-0 mt-0.5 font-semibold text-ink">
                      {formatDisplayDate(request.createdAt)}
                    </dd>
                  </div>
                  <div className="min-w-0 rounded-[9px] border border-line-subtle bg-subtle/40 p-2.5 sm:col-span-2">
                    <dt className="font-semibold text-ink-muted">Member&apos;s Reason</dt>
                    <dd className="m-0 mt-0.5 whitespace-pre-wrap text-ink wrap-anywhere">
                      {request.reason}
                    </dd>
                  </div>
                  {(request.reviewer || request.decisionAt || request.reviewReason) && (
                    <div className="min-w-0 rounded-[9px] border border-line-subtle bg-subtle/40 p-2.5 sm:col-span-2">
                      <dt className="font-semibold text-ink-muted">Review Record</dt>
                      <dd className="m-0 mt-0.5 grid gap-0.5 text-ink">
                        <span>
                          {request.reviewer?.name ?? "Unknown reviewer"}
                          {request.decisionAt ? ` · ${formatDisplayDate(request.decisionAt)}` : ""}
                        </span>
                        {request.reviewReason ? (
                          <span className="whitespace-pre-wrap wrap-anywhere">
                            {request.reviewReason}
                          </span>
                        ) : null}
                      </dd>
                    </div>
                  )}
                </dl>

                {request.status === "PENDING" && (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      className="inline-flex min-h-8 items-center justify-center rounded-[8px] border border-brand bg-brand px-3 text-xs font-semibold text-ink-onbrand hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      onClick={() => openDecision("approve", request)}
                    >
                      Approve Request
                    </button>
                    <button
                      type="button"
                      className="inline-flex min-h-8 items-center justify-center rounded-[8px] border border-critical/50 bg-critical/10 px-3 text-xs font-semibold text-critical hover:bg-critical/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                      onClick={() => openDecision("reject", request)}
                    >
                      Reject Request
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
        {!loading && !error && meta.total > 0 && (
          <div className="border-t border-line-subtle px-3 py-2">
            <Pagination meta={meta} onPageChange={setPage} disabled={loading} />
          </div>
        )}
      </section>

      <Modal
        open={Boolean(decision)}
        title={decision?.type === "approve" ? "Approve Admin Promotion" : "Reject Admin Promotion"}
        description={
          decision?.type === "approve"
            ? "This promotes the Member to the global Admin role. No Team is assigned automatically."
            : "The Member keeps their Member role and may request again later."
        }
        onClose={() => !decisionPending && setDecision(null)}
      >
        {decision && (
          <form className="grid gap-4" onSubmit={handleDecision}>
            <div className="rounded-[10px] border border-line bg-field px-3 py-2.5 text-[12.5px] text-ink">
              <p className="m-0 font-semibold">{decision.request.requester.name}</p>
              <p className="m-0 text-xs text-ink-secondary">{decision.request.requester.email}</p>
            </div>
            <p className="m-0 rounded-[9px] border border-line bg-subtle/60 px-3 py-2 text-[11.5px] leading-relaxed text-ink-secondary">
              {decision.type === "approve"
                ? "Approval requires no unresolved Task assignments, pending submissions, reviewer obligations, or active recurring responsibilities. The obsolete Team membership is removed atomically, and Team assignment remains a separate Super Admin action."
                : "Rejection never changes the requester's role, status, or Team access."}
            </p>
            <label className="grid gap-1.5 text-[12.5px] font-semibold text-ink">
              {decision.type === "approve"
                ? "Approval note (optional)"
                : "Rejection reason (optional)"}
              <textarea
                rows={3}
                maxLength={2000}
                value={note}
                disabled={decisionPending}
                onChange={(event) => {
                  setNote(event.target.value);
                  if (decisionError) setDecisionError(null);
                }}
                className="rounded-[9px] border border-line bg-field px-3 py-2 text-[12.5px] font-normal leading-relaxed text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
              />
            </label>
            {decisionError && (
              <p className="m-0 text-[12px] font-semibold text-critical" role="alert">
                {decisionError}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={decisionPending}
                onClick={() => setDecision(null)}
                className="inline-flex h-9 items-center justify-center rounded-[9px] border border-line bg-field px-3.5 text-[12.5px] font-semibold text-ink disabled:opacity-55"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={decisionPending}
                className={
                  decision.type === "approve"
                    ? "inline-flex h-9 items-center justify-center rounded-[9px] border border-brand bg-brand px-3.5 text-[12.5px] font-semibold text-ink-onbrand disabled:cursor-not-allowed disabled:opacity-55"
                    : "inline-flex h-9 items-center justify-center rounded-[9px] border border-critical bg-critical px-3.5 text-[12.5px] font-semibold text-ink-onbrand disabled:cursor-not-allowed disabled:opacity-55"
                }
              >
                {decisionPending
                  ? "Saving..."
                  : decision.type === "approve"
                    ? "Approve Request"
                    : "Reject Request"}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
