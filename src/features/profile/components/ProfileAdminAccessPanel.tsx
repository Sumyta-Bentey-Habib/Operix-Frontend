"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircleIcon, ClockIcon, LockIcon, ShieldCheckIcon } from "@/components/icons";
import { Modal } from "@/components/ui/Modal";
import { adminPromotionApi } from "@/features/admin-promotion/api/admin-promotion.api";
import type {
  AdminPromotionMyStatus,
  AdminPromotionRequest,
} from "@/features/admin-promotion/types/admin-promotion.types";
import {
  ADMIN_PROMOTION_STATUS_LABELS,
  getAdminPromotionErrorMessage,
} from "@/features/admin-promotion/utils/admin-promotion-errors";
import { formatDisplayDate } from "@/utils/date";
import type { UserProfile } from "../types/profile.types";
import { RoleBadge } from "./ProfileBadges";
import { ProfileCardHeader, ProfileRow } from "./ProfileCardParts";
import { profileCard } from "./profile-surface";

const statusBadgeClass = (status: AdminPromotionRequest["status"]) => {
  if (status === "PENDING") {
    return "border-caution/40 bg-caution/10 text-caution";
  }
  if (status === "APPROVED") {
    return "border-positive/40 bg-positive/10 text-positive";
  }
  if (status === "REJECTED") {
    return "border-critical/40 bg-critical/10 text-critical";
  }
  return "border-line bg-subtle text-ink-secondary";
};

export function ProfileAdminAccessPanel({
  profile,
  onPromotionApproved,
}: {
  profile: UserProfile;
  /** Re-fetch trusted viewer/profile after an approved promotion is observed. */
  onPromotionApproved?: () => void;
}) {
  const [status, setStatus] = useState<AdminPromotionMyStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const previousRoleStatusRef = useRef(`${profile.role}:${profile.status}`);
  const approvedNotifiedRef = useRef(false);

  const load = useCallback(async (signal?: AbortSignal) => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setLoading(true);
    setError(null);
    try {
      const next = await adminPromotionApi.getMyStatus(signal ? { signal } : undefined);
      if (signal?.aborted || requestIdRef.current !== requestId) return;
      setStatus(next);
    } catch (loadError) {
      if (signal?.aborted || requestIdRef.current !== requestId) return;
      setError(loadError);
    } finally {
      if (requestIdRef.current === requestId) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      void load(controller.signal);
    }, 0);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [load]);

  useEffect(() => {
    const nextKey = `${profile.role}:${profile.status}`;
    if (previousRoleStatusRef.current === nextKey) return;
    previousRoleStatusRef.current = nextKey;
    void load();
  }, [load, profile.role, profile.status]);

  const latestRequest = status?.latestRequest ?? null;

  useEffect(() => {
    if (
      latestRequest?.status === "APPROVED" &&
      profile.role === "MEMBER" &&
      !approvedNotifiedRef.current
    ) {
      approvedNotifiedRef.current = true;
      onPromotionApproved?.();
    }
  }, [latestRequest?.status, onPromotionApproved, profile.role]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = reason.trim();
    if (submitting) return;
    if (trimmed.length === 0) {
      setSubmitError("Provide a reason for requesting Admin access.");
      return;
    }
    setSubmitting(true);
    setSubmitError(null);
    try {
      await adminPromotionApi.createRequest(trimmed);
      setDialogOpen(false);
      setReason("");
      setSuccessMessage("Admin access request submitted for Super Admin review.");
      await load();
    } catch (createError) {
      setSubmitError(getAdminPromotionErrorMessage(createError));
    } finally {
      setSubmitting(false);
    }
  };

  const pendingRequest = status?.requests.find((request) => request.status === "PENDING") ?? null;
  const eligibleMember = profile.role === "MEMBER" && profile.status === "ACTIVE";
  const canRequest = eligibleMember && status?.canRequest === true && !pendingRequest;

  return (
    <section
      aria-labelledby="profile-admin-access-heading"
      className={profileCard}
      data-profile-admin-access=""
    >
      <ProfileCardHeader
        id="profile-admin-access-heading"
        icon={<ShieldCheckIcon size={17} />}
        title="Admin Access"
      />

      <div className="mt-3 grid gap-3">
        {profile.role !== "MEMBER" ? (
          <p className="m-0 text-[13px] leading-relaxed text-ink-secondary">
            {profile.role === "ADMIN"
              ? "You already hold Admin access. Team assignment is managed separately by a Super Admin."
              : "Super Admin accounts cannot request Admin promotion."}
          </p>
        ) : profile.status !== "ACTIVE" ? (
          <p className="m-0 text-[13px] leading-relaxed text-ink-secondary">
            Only active Member accounts can request Admin access.
          </p>
        ) : loading && !status ? (
          <p className="m-0 text-[13px] text-ink-secondary" role="status">
            Checking Admin access request status...
          </p>
        ) : error && !status ? (
          <div className="flex flex-wrap items-center gap-2" role="alert">
            <p className="m-0 text-[13px] text-critical">{getAdminPromotionErrorMessage(error)}</p>
            <button
              type="button"
              onClick={() => void load()}
              className="text-[12px] font-semibold text-brand underline-offset-2 hover:underline"
            >
              Retry
            </button>
          </div>
        ) : (
          <>
            <dl className="divide-y divide-line-subtle">
              <ProfileRow label="Current Role">
                <RoleBadge role={profile.role} tone="inline" />
              </ProfileRow>
              <ProfileRow label="Request Status">
                {pendingRequest ? (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClass("PENDING")}`}
                  >
                    <ClockIcon size={12} />
                    Pending Approval
                  </span>
                ) : latestRequest ? (
                  <span className="flex flex-wrap items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${statusBadgeClass(latestRequest.status)}`}
                    >
                      {ADMIN_PROMOTION_STATUS_LABELS[latestRequest.status] ?? latestRequest.status}
                    </span>
                    {latestRequest.reviewer && latestRequest.decisionAt ? (
                      <span className="text-[11px] text-ink-secondary">
                        {latestRequest.reviewer.name} ·{" "}
                        {formatDisplayDate(latestRequest.decisionAt)}
                      </span>
                    ) : null}
                  </span>
                ) : (
                  <span className="text-[12px] text-ink-secondary">No request submitted</span>
                )}
              </ProfileRow>
            </dl>

            {successMessage && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-[9px] border border-positive/35 bg-positive/10 px-3 py-2 text-[12px] font-medium text-positive"
              >
                <CheckCircleIcon size={14} className="mt-0.5 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            {pendingRequest ? (
              <div className="grid gap-2 rounded-[10px] border border-caution/35 bg-caution/10 p-3">
                <p className="m-0 text-[12.5px] leading-relaxed text-ink">
                  Your request is waiting for Super Admin review. Submitting a request does not
                  change your role or Team access.
                </p>
                <p className="m-0 text-[11.5px] text-ink-secondary">
                  Submitted {formatDisplayDate(pendingRequest.createdAt)}
                </p>
                <p className="m-0 text-[12px] text-ink-secondary wrap-anywhere">
                  <span className="font-semibold text-ink">Reason:</span> {pendingRequest.reason}
                </p>
              </div>
            ) : latestRequest?.status === "REJECTED" ? (
              <div className="grid gap-2 rounded-[10px] border border-critical/30 bg-critical/10 p-3">
                <p className="m-0 text-[12.5px] leading-relaxed text-ink">
                  Your last request was rejected. You may submit a new request; approval still
                  requires an active Super Admin.
                </p>
                {latestRequest.reviewReason ? (
                  <p className="m-0 text-[12px] text-ink-secondary wrap-anywhere">
                    <span className="font-semibold text-ink">Reviewer note:</span>{" "}
                    {latestRequest.reviewReason}
                  </p>
                ) : null}
              </div>
            ) : latestRequest?.status === "APPROVED" ? (
              <div className="flex items-start gap-2 rounded-[10px] border border-positive/35 bg-positive/10 p-3 text-[12.5px] leading-relaxed text-ink">
                <CheckCircleIcon size={15} className="mt-0.5 shrink-0 text-positive" />
                <p className="m-0">
                  Your Admin access request was approved. Your role updates from trusted server
                  state; Team assignment remains managed separately by a Super Admin.
                </p>
              </div>
            ) : (
              <p className="m-0 text-[13px] leading-relaxed text-ink-secondary">
                Request the global Admin role for operational management. A Super Admin reviews
                every request, and approval does not automatically assign a Team.
              </p>
            )}

            {canRequest && (
              <button
                type="button"
                className="inline-flex min-h-9 w-fit items-center gap-1.5 rounded-[8px] border border-brand bg-brand px-3.5 text-[12.5px] font-semibold text-ink-onbrand transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-55"
                onClick={() => {
                  setSubmitError(null);
                  setReason("");
                  setDialogOpen(true);
                }}
              >
                <ShieldCheckIcon size={14} />
                Request Admin Access
              </button>
            )}

            {status && status.requests.length > 0 && (
              <div className="grid gap-2 border-t border-line-subtle pt-3">
                <h3 className="m-0 text-[13px] font-semibold text-ink">Request History</h3>
                <ul className="m-0 grid list-none gap-2 p-0">
                  {status.requests.map((request) => (
                    <li
                      key={request.id}
                      className="rounded-[9px] border border-line-subtle bg-subtle/40 p-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${statusBadgeClass(request.status)}`}
                        >
                          {ADMIN_PROMOTION_STATUS_LABELS[request.status] ?? request.status}
                        </span>
                        <span className="text-[10.5px] text-ink-secondary">
                          {formatDisplayDate(request.createdAt)}
                        </span>
                      </div>
                      <p className="m-0 mt-1 text-[11.5px] text-ink-secondary wrap-anywhere">
                        {request.reason}
                      </p>
                      {request.reviewReason ? (
                        <p className="m-0 mt-1 text-[11px] text-ink-muted wrap-anywhere">
                          Reviewer note: {request.reviewReason}
                        </p>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <p className="m-0 flex items-start gap-1.5 border-t border-line-subtle pt-3 text-[10px] leading-relaxed text-ink-muted">
              <span aria-hidden="true" className="mt-0.5 shrink-0">
                <LockIcon size={11} />
              </span>
              Members cannot change their own role. Only an active Super Admin can approve or reject
              a request, and approval never assigns Team ownership.
            </p>
          </>
        )}
      </div>

      <Modal
        open={dialogOpen}
        title="Request Admin Access"
        description="A Super Admin reviews every promotion request."
        onClose={() => !submitting && setDialogOpen(false)}
      >
        <form className="grid gap-4" onSubmit={handleSubmit}>
          <div className="rounded-[10px] border border-line bg-field px-3 py-2.5">
            <p className="m-0 text-[10.5px] font-semibold uppercase tracking-wide text-ink-muted">
              Requested Role
            </p>
            <p className="m-0 mt-1 text-[13px] font-semibold text-ink">Admin (read-only)</p>
          </div>
          <label className="grid gap-1.5 text-[12.5px] font-semibold text-ink">
            Reason for requesting Admin access *
            <textarea
              rows={4}
              maxLength={2000}
              required
              value={reason}
              disabled={submitting}
              onChange={(event) => {
                setReason(event.target.value);
                if (submitError) setSubmitError(null);
              }}
              placeholder="Describe your responsibilities and why you need Admin access..."
              className="rounded-[9px] border border-line bg-field px-3 py-2 text-[12.5px] font-normal leading-relaxed text-ink placeholder:text-ink-muted focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
            />
            <span className="text-right text-[10.5px] font-normal text-ink-muted">
              {reason.length} / 2000
            </span>
          </label>
          <p className="m-0 rounded-[9px] border border-line bg-subtle/60 px-3 py-2 text-[11.5px] leading-relaxed text-ink-secondary">
            Submitting does not change your role immediately. A Super Admin must approve. Approval
            grants the global Admin role only and does not automatically assign a Team.
          </p>
          {submitError && (
            <p className="m-0 text-[12px] font-semibold text-critical" role="alert">
              {submitError}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setDialogOpen(false)}
              className="inline-flex h-9 items-center justify-center rounded-[9px] border border-line bg-field px-3.5 text-[12.5px] font-semibold text-ink disabled:opacity-55"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || reason.trim().length === 0}
              className="inline-flex h-9 items-center justify-center rounded-[9px] border border-brand bg-brand px-3.5 text-[12.5px] font-semibold text-ink-onbrand disabled:cursor-not-allowed disabled:opacity-55"
            >
              {submitting ? "Submitting..." : "Submit Request"}
            </button>
          </div>
        </form>
      </Modal>
    </section>
  );
}
