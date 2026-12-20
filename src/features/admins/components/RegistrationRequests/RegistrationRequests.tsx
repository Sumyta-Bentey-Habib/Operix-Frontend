"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { GlideSelect } from "@/components/ui/GlideSelect";
import { LoadingState } from "@/components/ui/LoadingState";
import { AUTH_STRINGS } from "@/constants/auth-strings";
import { registrationApi } from "@/features/auth/api/registrationApi";
import type {
  ApproveRegistrationInput,
  RegistrationRequest,
} from "@/features/auth/types/registration.types";
import { isOperixApiError } from "@/lib/api";
import { useRegistrationRequests } from "../../hooks/use-registration-requests";
import { useRegistrationSummary } from "../../hooks/use-registration-summary";
import { RegistrationApprovalDialog } from "../RegistrationApprovalDialog";
import { RegistrationMetrics, ReviewQueuePanel } from "./RegistrationOverview";
import { RegistrationTable, type ReviewTab } from "./RegistrationTable";
import { ReviewGlyph } from "./ReviewGlyph";
import { reviewControl } from "./registration-review-surface";

type ResendPhase = "idle" | "sending" | "failed" | "cooldown";

type RoleFilter = "ALL" | "ADMIN" | "MEMBER" | "NONE";
type DateFilter = "ALL" | "7" | "30";

interface ResendRowState {
  phase: ResendPhase;
  retryAfterSeconds?: number;
}

interface ToastState {
  message: string;
  tone: "success" | "warning";
}

const RESEND_COOLDOWN_SECONDS = 60;
const DAY_MS = 86_400_000;

const readRetryAfterSeconds = (details: unknown): number | null => {
  if (!details || typeof details !== "object") return null;
  const value = (details as Record<string, unknown>).retryAfterSeconds;
  return typeof value === "number" && Number.isFinite(value) ? Math.max(1, Math.ceil(value)) : null;
};

const formatCooldown = (seconds: number): string =>
  AUTH_STRINGS.adminApproval.resendCooldownTemplate.replace("{seconds}", String(seconds));

const resendButton =
  "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-[7px] border border-line bg-field px-2 text-[11px] font-semibold whitespace-nowrap text-ink hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60";

const tabClass = (isActive: boolean) =>
  "-mb-px border-b-2 px-0.5 pb-2 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand " +
  (isActive ? "border-brand text-ink" : "border-transparent text-ink-secondary hover:text-ink");

interface RegistrationRequestsProps {
  /** Real Admin directory total; `null` while unavailable. */
  totalAdmins?: number | null;
  adminsLoading?: boolean;
}

/**
 * Admin / Pending review workspace (UI-ADMIN-P1).
 *
 * The composition follows the approved reference: review tabs, real total
 * cards, a filter toolbar, the expandable application table and a supporting
 * side summary. All approval, rejection, resend, cooldown, confirmation and
 * authorization behaviour is the pre-existing workflow; only presentation and
 * the supported filters changed.
 */
export const RegistrationRequests: React.FC<RegistrationRequestsProps> = ({
  totalAdmins = null,
  adminsLoading = false,
}) => {
  const [activeTab, setActiveTab] = useState<ReviewTab>("PENDING");
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<RoleFilter>("ALL");
  const [dateFilter, setDateFilter] = useState<DateFilter>("ALL");
  const [dateCutoff, setDateCutoff] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const query = search.trim();
  const { requests, meta, loading, error, refresh } = useRegistrationRequests(activeTab, {
    q: query,
    page,
  });
  const summary = useRegistrationSummary();

  const [selectedRequest, setSelectedRequest] = useState<RegistrationRequest | null>(null);
  const [approvalPending, setApprovalPending] = useState(false);
  const [approvalError, setApprovalError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [resendState, setResendState] = useState<Record<string, ResendRowState>>({});
  const autoExpandedRef = useRef(false);

  /*
   * The approved reference opens on the newest pending application, with its
   * review panel already expanded. Do that once per Pending visit, and never
   * again after the reviewer has collapsed it.
   */
  useEffect(() => {
    if (activeTab !== "PENDING" || loading || requests.length === 0) return;
    if (autoExpandedRef.current) return;
    autoExpandedRef.current = true;
    setExpandedId(requests[0].id);
  }, [activeTab, loading, requests]);

  const setRowState = useCallback((requestId: string, next: ResendRowState) => {
    setResendState((current) => ({ ...current, [requestId]: next }));
  }, []);

  const hasCooldown = useMemo(
    () => Object.values(resendState).some((state) => state.phase === "cooldown"),
    [resendState],
  );

  useEffect(() => {
    if (!hasCooldown) return;
    const intervalId = window.setInterval(() => {
      setResendState((current) => {
        let changed = false;
        const next: Record<string, ResendRowState> = {};

        Object.entries(current).forEach(([requestId, state]) => {
          if (state.phase !== "cooldown") {
            next[requestId] = state;
            return;
          }
          const remaining = (state.retryAfterSeconds ?? 1) - 1;
          if (remaining <= 0) {
            next[requestId] = { phase: "idle" };
            changed = true;
            return;
          }
          next[requestId] = { phase: "cooldown", retryAfterSeconds: remaining };
        });

        return changed ? next : current;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [hasCooldown]);

  const resetView = () => {
    setExpandedId(null);
    setPage(1);
  };

  const handleTabChange = (tab: ReviewTab) => {
    setActiveTab(tab);
    setToast(null);
    setApprovalError(null);
    if (tab === "PENDING") autoExpandedRef.current = false;
    resetView();
  };

  const refreshAll = async () => {
    await Promise.all([refresh(), summary.refresh()]);
  };

  const handleApprove = async (requestId: string, input: ApproveRegistrationInput) => {
    setApprovalPending(true);
    setApprovalError(null);
    try {
      const result = await registrationApi.approveRequest(requestId, input);
      const accepted = result.setupEmail?.status === "ACCEPTED";
      setSelectedRequest(null);
      setExpandedId(null);
      setToast({
        message: accepted
          ? AUTH_STRINGS.adminApproval.approvalAccepted
          : AUTH_STRINGS.adminApproval.approvalFailed,
        tone: accepted ? "success" : "warning",
      });
      await refreshAll();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Approval failed.";
      setApprovalError(message);
    } finally {
      setApprovalPending(false);
    }
  };

  const handleReject = async (request: RegistrationRequest) => {
    if (
      !window.confirm(
        `Are you sure you want to reject the registration request for ${request.name}?`,
      )
    ) {
      return;
    }
    try {
      await registrationApi.rejectRequest(request.id, {});
      setExpandedId(null);
      setToast({
        message: AUTH_STRINGS.adminApproval.rejectionSuccess,
        tone: "success",
      });
      await refreshAll();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Rejection failed.";
      setApprovalError(message);
    }
  };

  const handleResend = async (request: RegistrationRequest) => {
    setRowState(request.id, { phase: "sending" });
    try {
      const result = await registrationApi.resendSetup(request.id);
      if (result.setupEmail?.status === "ACCEPTED") {
        setToast({
          message: AUTH_STRINGS.adminApproval.resendAccepted,
          tone: "success",
        });
        setRowState(request.id, {
          phase: "cooldown",
          retryAfterSeconds: RESEND_COOLDOWN_SECONDS,
        });
        return;
      }
      setRowState(request.id, { phase: "failed" });
      setToast({
        message: AUTH_STRINGS.adminApproval.resendFailed,
        tone: "warning",
      });
    } catch (err) {
      if (isOperixApiError(err) && err.status === 429) {
        const retryAfter = readRetryAfterSeconds(err.details) ?? RESEND_COOLDOWN_SECONDS;
        setRowState(request.id, {
          phase: "cooldown",
          retryAfterSeconds: retryAfter,
        });
        setToast({
          message: formatCooldown(retryAfter),
          tone: "warning",
        });
        return;
      }
      setRowState(request.id, { phase: "failed" });
      setToast({
        message: AUTH_STRINGS.adminApproval.resendFailed,
        tone: "warning",
      });
    }
  };

  const isApprovedTab = activeTab === "APPROVED";
  const visibleRequests = requests.filter((request) => {
    const matchesRole =
      roleFilter === "ALL" ||
      (roleFilter === "NONE" ? request.selectedRole === null : request.selectedRole === roleFilter);
    const filterDate = isApprovedTab
      ? (request.approvedAt ?? request.createdAt)
      : request.createdAt;
    const matchesDate = dateCutoff === null || Date.parse(filterDate) >= dateCutoff;
    return matchesRole && matchesDate;
  });
  const clientFiltersActive = roleFilter !== "ALL" || dateFilter !== "ALL";

  /*
   * UI-ADMIN-P1-R1: only a zero-row workspace claims the height the shell leaves
   * (empty, loading or failed), so the panel reaches the bottom of the usable
   * page instead of floating over dead space. A populated table keeps the
   * approved P1 row rhythm, and a long list still grows and scrolls the document.
   */
  const fillsWorkspace = loading || Boolean(error) || visibleRequests.length === 0;

  const renderResend = (request: RegistrationRequest) => {
    if (request.passwordConfiguredAt) {
      return <span className="text-[11px] text-ink-muted">—</span>;
    }

    const rowState = resendState[request.id] ?? { phase: "idle" as const };

    if (rowState.phase === "sending") {
      return (
        <button type="button" className={resendButton} disabled>
          {AUTH_STRINGS.adminApproval.resendSending}
        </button>
      );
    }

    if (rowState.phase === "cooldown") {
      const seconds = Math.max(1, rowState.retryAfterSeconds ?? 1);
      return (
        <button type="button" className={resendButton} disabled>
          {formatCooldown(seconds)}
        </button>
      );
    }

    return (
      <div className="min-w-0">
        <button type="button" className={resendButton} onClick={() => void handleResend(request)}>
          {AUTH_STRINGS.adminApproval.resendAction}
        </button>
        {rowState.phase === "failed" && (
          <span className="mt-1 block text-[10px] text-critical">
            {AUTH_STRINGS.adminApproval.resendFailed}
          </span>
        )}
      </div>
    );
  };

  const emptyTitle = isApprovedTab
    ? AUTH_STRINGS.adminApproval.noApprovedRequestsTitle
    : AUTH_STRINGS.adminApproval.noPendingRequestsTitle;
  const emptyMessage = isApprovedTab
    ? AUTH_STRINGS.adminApproval.noApprovedRequestsMessage
    : AUTH_STRINGS.adminApproval.noPendingRequestsMessage;

  /*
   * UI-ADMIN-P1-R1: an empty result has three different meanings. A server
   * search or a page-local filter returning nothing must not claim the queue is
   * clear, and a filtered page must not claim every request was processed.
   */
  const statusTotal = isApprovedTab ? summary.counts?.APPROVED : summary.counts?.PENDING;
  const totalsKnown = summary.counts !== null && !summary.error;
  const filtersApplied = Boolean(query) || clientFiltersActive;
  const filterHint = clientFiltersActive
    ? " Reset the role and date filters, or try a different name or email address."
    : " Try a different name or email address.";
  const emptyCopy = filtersApplied
    ? {
        title: "No matching registrations",
        message: query
          ? `No ${isApprovedTab ? "approved" : "pending"} registrations match “${query}”.${filterHint}`
          : "No registrations on this page match the role or date filter.",
      }
    : totalsKnown && statusTotal === 0
      ? { title: emptyTitle, message: emptyMessage }
      : {
          title: "No registrations on this page",
          message:
            "This page has no registrations. Use the pagination controls to return to a page with applications.",
        };

  const pageStart = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1;
  const pageEnd = Math.min(meta.page * meta.limit, meta.total);
  const pageNoun = isApprovedTab ? "approved registrations" : "pending registrations";
  const pageFooter = (
    <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle px-3 py-2.5">
      <p className="text-[11px] text-ink-secondary">
        Showing <span className="tabular-nums text-ink">{pageStart}</span>
        {"–"}
        <span className="tabular-nums text-ink">{pageEnd}</span> of{" "}
        <span className="tabular-nums text-ink">{meta.total.toLocaleString()}</span> {pageNoun}
        {clientFiltersActive && (
          <span className="text-ink-muted"> · {visibleRequests.length} match on this page</span>
        )}
      </p>
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          aria-label="Previous page"
          disabled={meta.page <= 1}
          onClick={() => {
            setPage(Math.max(1, meta.page - 1));
            setExpandedId(null);
          }}
          className="grid size-7 place-items-center rounded-[7px] border border-line bg-field text-ink hover:bg-hover focus-visible:outline-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span className="rotate-90">
            <ReviewGlyph kind="chevron" size={13} />
          </span>
        </button>
        <span className="min-w-7 text-center text-[11px] font-semibold tabular-nums text-ink">
          {meta.page}
        </span>
        <button
          type="button"
          aria-label="Next page"
          disabled={meta.page >= Math.max(meta.totalPages, 1)}
          onClick={() => {
            setPage(meta.page + 1);
            setExpandedId(null);
          }}
          className="grid size-7 place-items-center rounded-[7px] border border-line bg-field text-ink hover:bg-hover focus-visible:outline-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-40"
        >
          <span className="-rotate-90">
            <ReviewGlyph kind="chevron" size={13} />
          </span>
        </button>
      </div>
    </footer>
  );

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-3">
      <div
        role="tablist"
        aria-label="Registration review"
        className="flex gap-6 border-b border-line-subtle"
      >
        <button
          type="button"
          role="tab"
          id="registration-review-pending-tab"
          aria-controls="registration-review-pending-panel"
          aria-selected={!isApprovedTab}
          className={tabClass(!isApprovedTab)}
          onClick={() => handleTabChange("PENDING")}
        >
          {AUTH_STRINGS.adminApproval.pendingTabLabel}
        </button>
        <button
          type="button"
          role="tab"
          id="registration-review-approved-tab"
          aria-controls="registration-review-approved-panel"
          aria-selected={isApprovedTab}
          className={tabClass(isApprovedTab)}
          onClick={() => handleTabChange("APPROVED")}
        >
          {AUTH_STRINGS.adminApproval.approvedTabLabel}
        </button>
      </div>

      {toast && (
        <div
          role="status"
          className={`flex items-center gap-2 rounded-[9px] border px-3 py-2 text-xs ${
            toast.tone === "warning"
              ? "border-caution/40 bg-caution/10 text-caution"
              : "border-positive/40 bg-positive/10 text-positive"
          }`}
        >
          <ReviewGlyph kind={toast.tone === "warning" ? "alert" : "approved"} size={15} />
          <span className="min-w-0 wrap-anywhere">{toast.message}</span>
        </div>
      )}

      <div
        role="tabpanel"
        id={
          isApprovedTab ? "registration-review-approved-panel" : "registration-review-pending-panel"
        }
        aria-labelledby={
          isApprovedTab ? "registration-review-approved-tab" : "registration-review-pending-tab"
        }
        className="flex min-w-0 flex-1 flex-col gap-3"
      >
        <RegistrationMetrics
          counts={summary.counts}
          loading={summary.loading}
          error={Boolean(summary.error)}
          totalAdmins={totalAdmins}
          adminsLoading={adminsLoading}
        />

        <div
          data-review-workspace=""
          className={
            "grid min-w-0 gap-3 @min-[66rem]:grid-cols-[minmax(0,1fr)_13rem] " +
            (fillsWorkspace ? "flex-1 content-stretch" : "content-start @min-[66rem]:items-start")
          }
        >
          <div className="flex min-w-0 flex-col gap-2.5">
            <div
              data-review-toolbar=""
              role="group"
              aria-label="Registration filters"
              className="flex min-w-0 flex-wrap items-center gap-2"
            >
              <label
                className={`${reviewControl} min-w-0 flex-1 basis-56 justify-start px-3 font-normal @min-[66rem]:max-w-[24rem]`}
              >
                <span aria-hidden="true" className="shrink-0 text-ink-muted">
                  <ReviewGlyph kind="search" size={15} />
                </span>
                <input
                  type="search"
                  aria-label="Search applicants by name or email"
                  placeholder="Search applicants by name or email..."
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    resetView();
                  }}
                  className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-muted"
                />
              </label>

              <div className={reviewControl + " pl-2 text-ink-muted"}>
                <ReviewGlyph kind="filter" size={14} />
                <GlideSelect
                  options={[
                    { value: "ALL", label: "Role: All" },
                    { value: "ADMIN", label: "Role: Admin" },
                    { value: "MEMBER", label: "Role: Member" },
                    { value: "NONE", label: "Role: Not chosen" },
                  ]}
                  value={roleFilter}
                  onChange={(next) => {
                    setRoleFilter(next as RoleFilter);
                    resetView();
                  }}
                  ariaLabel="Filter by requested role"
                  variant="plain"
                  size="auto"
                  hideChevron
                  triggerClassName="min-h-8 justify-start px-0 text-sm font-normal text-ink"
                />
                <ReviewGlyph kind="chevron" size={13} />
              </div>

              <div className={reviewControl + " pl-2 text-ink-muted"}>
                <ReviewGlyph kind="shield" size={14} />
                <GlideSelect
                  options={[
                    { value: "PENDING", label: "Status: Pending" },
                    { value: "APPROVED", label: "Status: Approved" },
                  ]}
                  value={activeTab}
                  onChange={(next) => handleTabChange(next as ReviewTab)}
                  ariaLabel="Filter by status"
                  variant="plain"
                  size="auto"
                  hideChevron
                  triggerClassName="min-h-8 justify-start px-0 text-sm font-normal text-ink"
                />
                <ReviewGlyph kind="chevron" size={13} />
              </div>

              <div className={reviewControl + " pl-2 text-ink-muted"}>
                <ReviewGlyph kind="calendar" size={14} />
                <GlideSelect
                  options={[
                    { value: "ALL", label: "Date: All time" },
                    { value: "7", label: "Date: Last 7 days" },
                    { value: "30", label: "Date: Last 30 days" },
                  ]}
                  value={dateFilter}
                  onChange={(nextValue) => {
                    const next = nextValue as DateFilter;
                    setDateFilter(next);
                    setDateCutoff(next === "ALL" ? null : Date.now() - Number(next) * DAY_MS);
                    resetView();
                  }}
                  ariaLabel="Filter by submission date"
                  variant="plain"
                  size="auto"
                  hideChevron
                  triggerClassName="min-h-8 justify-start px-0 text-sm font-normal text-ink"
                />
                <ReviewGlyph kind="chevron" size={13} />
              </div>

              <button
                type="button"
                className={reviewControl + " disabled:opacity-50"}
                disabled={!query && !clientFiltersActive}
                onClick={() => {
                  setSearch("");
                  setRoleFilter("ALL");
                  setDateFilter("ALL");
                  setDateCutoff(null);
                  resetView();
                }}
              >
                <ReviewGlyph kind="refresh" size={14} />
                Reset
              </button>

              {clientFiltersActive && (
                <span className="text-[11px] text-ink-muted">Role and date apply to this page</span>
              )}
            </div>

            {error && !loading ? (
              <div className="flex flex-1 flex-col justify-center rounded-[12px] border border-line bg-elevated">
                <ErrorState
                  title="Applications could not be loaded"
                  message={error instanceof Error ? error.message : String(error)}
                  onRetry={() => void refresh()}
                />
              </div>
            ) : loading ? (
              <div className="flex flex-1 flex-col justify-center rounded-[12px] border border-line bg-elevated">
                <LoadingState
                  message={
                    isApprovedTab ? "Loading approved accounts..." : "Loading Pending requests..."
                  }
                />
              </div>
            ) : visibleRequests.length === 0 ? (
              <div
                data-review-empty=""
                className="flex flex-1 flex-col justify-center rounded-[12px] border border-line bg-elevated px-3 py-4"
              >
                <EmptyState title={emptyCopy.title} message={emptyCopy.message} />
              </div>
            ) : (
              <RegistrationTable
                activeTab={activeTab}
                requests={visibleRequests}
                expandedId={expandedId}
                footer={pageFooter}
                onToggle={(requestId) =>
                  setExpandedId((current) => (current === requestId ? null : requestId))
                }
                onReview={(request) => {
                  setApprovalError(null);
                  setSelectedRequest(request);
                }}
                onReject={(request) => void handleReject(request)}
                renderResend={renderResend}
              />
            )}
          </div>

          <ReviewQueuePanel
            activeTab={activeTab}
            requests={visibleRequests}
            counts={summary.counts}
            loading={loading || summary.loading}
            error={Boolean(summary.error) || Boolean(error)}
          />
        </div>
      </div>

      <RegistrationApprovalDialog
        request={selectedRequest}
        pending={approvalPending}
        error={approvalError}
        onApprove={handleApprove}
        onClose={() => setSelectedRequest(null)}
      />
    </div>
  );
};
