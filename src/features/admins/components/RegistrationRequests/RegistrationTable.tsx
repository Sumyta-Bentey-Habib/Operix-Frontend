import type { ReactNode } from "react";
import { AUTH_STRINGS } from "@/constants/auth-strings";
import type { RegistrationRequest } from "@/features/auth/types/registration.types";
import { ReviewGlyph, type ReviewGlyphKind } from "./ReviewGlyph";
import { reviewPanel, reviewStatusChip } from "./registration-review-surface";

export type ReviewTab = "PENDING" | "APPROVED";

const submittedFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const formatSubmitted = (value: string) => submittedFormatter.format(new Date(value));

const dateOnlyFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

const timeOnlyFormatter = new Intl.DateTimeFormat("en-GB", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const formatDateOnly = (value: string) => dateOnlyFormatter.format(new Date(value));
const formatTimeOnly = (value: string) => timeOnlyFormatter.format(new Date(value));

const titleCase = (value: string) => value.charAt(0) + value.slice(1).toLowerCase();

export const initialsOf = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

const ROW_GRID =
  "grid min-w-0 grid-cols-1 gap-x-3 gap-y-2 px-3 py-2 @min-[40rem]:grid-cols-2 @min-[66rem]:grid-cols-[minmax(0,2fr)_minmax(0,0.65fr)_minmax(0,0.7fr)_minmax(0,0.9fr)_minmax(0,1.05fr)_minmax(0,0.65fr)_minmax(15rem,1.05fr)] @min-[66rem]:items-center @min-[66rem]:gap-y-0";

/*
 * Approved rows drop the redundant Status column - every record in this view
 * is approved - matching the approved reference's six-column rhythm.
 */
const APPROVED_ROW_GRID =
  "grid min-w-0 grid-cols-1 gap-x-3 gap-y-2 px-3 py-2 @min-[40rem]:grid-cols-2 @min-[66rem]:min-h-[53px] @min-[66rem]:grid-cols-[minmax(0,2fr)_minmax(0,0.7fr)_minmax(0,0.7fr)_minmax(0,1fr)_minmax(0,1.05fr)_minmax(15rem,1.05fr)] @min-[66rem]:items-center @min-[66rem]:gap-y-0";

const APPROVED_HEADER_GRID =
  "hidden border-b border-line-subtle px-3 py-2.5 text-[10px] font-semibold tracking-[0.08em] uppercase text-ink-muted @min-[66rem]:grid @min-[66rem]:grid-cols-[minmax(0,2fr)_minmax(0,0.7fr)_minmax(0,0.7fr)_minmax(0,1fr)_minmax(0,1.05fr)_minmax(15rem,1.05fr)] @min-[66rem]:gap-x-3";

const rowAction =
  "inline-flex min-h-8 items-center justify-center gap-1.5 rounded-[7px] border px-2 text-[11px] font-semibold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60";

const neutralAction = rowAction + " border-line bg-field text-ink hover:bg-hover";
const approveAction =
  rowAction + " border-positive/45 bg-positive/12 text-positive hover:bg-positive/20";
const rejectAction =
  rowAction + " border-critical/45 bg-critical/12 text-critical hover:bg-critical/20";

const cellLabel =
  "text-[10px] font-semibold tracking-[0.06em] uppercase text-ink-muted @min-[66rem]:hidden";

function StatusChip({ status }: { status: RegistrationRequest["status"] }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
        reviewStatusChip[status] ?? "border-line bg-subtle text-ink-secondary"
      }`}
    >
      {titleCase(status)}
    </span>
  );
}

/**
 * Password-setup state as a badge, matching the approved reference's green
 * "Completed" mark. The value is the existing `passwordConfiguredAt` field:
 * `Completed` means the account completed setup and is active, `Pending` means
 * the setup email is still outstanding (and remains resendable).
 */
function SetupBadge({ configured }: { configured: boolean }) {
  return configured ? (
    <span className="inline-flex items-center gap-1 rounded-full border border-positive/45 bg-positive/12 px-2 py-0.5 text-[10px] font-semibold text-positive">
      <ReviewGlyph kind="approved" size={11} />
      {AUTH_STRINGS.adminApproval.passwordSetupCompleted}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full border border-caution/45 bg-caution/12 px-2 py-0.5 text-[10px] font-semibold text-caution">
      <ReviewGlyph kind="clock" size={11} />
      {AUTH_STRINGS.adminApproval.passwordSetupPending}
    </span>
  );
}

function MetaRow({
  glyph,
  label,
  children,
}: {
  glyph: ReviewGlyphKind;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-w-0 items-start gap-2 text-[11px]">
      <span aria-hidden="true" className="mt-0.5 shrink-0 text-ink-muted">
        <ReviewGlyph kind={glyph} size={13} />
      </span>
      <span className="shrink-0 text-ink-muted">{label}</span>
      <span className="min-w-0 wrap-anywhere font-medium text-ink">{children}</span>
    </div>
  );
}

export interface RegistrationTableProps {
  activeTab: ReviewTab;
  requests: RegistrationRequest[];
  expandedId: string | null;
  onToggle: (requestId: string) => void;
  onReview: (request: RegistrationRequest) => void;
  onReject: (request: RegistrationRequest) => void;
  renderResend: (request: RegistrationRequest) => ReactNode;
  footer?: ReactNode;
}

/**
 * Review table.
 *
 * Desktop keeps the reference's column rhythm as a CSS grid. Pending keeps the
 * seven columns (including the review Status) while Approved drops the
 * redundant Status column, because every record in that view is approved.
 * Below the content breakpoint each application becomes a labelled card in the
 * same DOM, so no page-level horizontal scrolling is introduced and no markup
 * is duplicated for assistive technology.
 *
 * The reference's row kebab and "View Profile" action are intentionally absent:
 * this build exposes no extra per-row commands, and an approved registration
 * does not return a profile identifier to link to. See the handoff notes.
 */
export function RegistrationTable({
  activeTab,
  requests,
  expandedId,
  onToggle,
  onReview,
  onReject,
  renderResend,
  footer,
}: RegistrationTableProps) {
  const isApproved = activeTab === "APPROVED";

  return (
    <div data-review-table="" className={reviewPanel + " overflow-hidden"}>
      <div
        aria-hidden="true"
        className={
          isApproved
            ? APPROVED_HEADER_GRID
            : "hidden border-b border-line-subtle px-3 py-2.5 text-[10px] font-semibold tracking-[0.08em] uppercase text-ink-muted @min-[66rem]:grid @min-[66rem]:grid-cols-[minmax(0,2fr)_minmax(0,0.65fr)_minmax(0,0.7fr)_minmax(0,0.9fr)_minmax(0,1.05fr)_minmax(0,0.65fr)_minmax(15rem,1.05fr)] @min-[66rem]:gap-x-3"
        }
      >
        <span>Applicant</span>
        <span>Employee ID</span>
        <span>{isApproved ? "Role" : "Requested Role"}</span>
        {isApproved ? (
          <>
            <span>Password Setup</span>
            <span>Approved</span>
            <span>Actions</span>
          </>
        ) : (
          <>
            <span>Department / Team</span>
            <span>Submitted</span>
            <span>Status</span>
            <span>Actions</span>
          </>
        )}
      </div>

      <ul aria-label={isApproved ? "Approved registrations" : "Pending registration requests"}>
        {requests.map((request) => {
          const expanded = expandedId === request.id;
          const detailId = `registration-detail-${request.id}`;
          const submitted =
            isApproved && request.approvedAt ? request.approvedAt : request.createdAt;

          return (
            <li
              key={request.id}
              data-registration-row={request.id}
              className={
                "min-w-0 border-b border-line-subtle last:border-b-0 " +
                (expanded ? "shadow-[inset_0_0_0_1px_rgba(220,38,38,0.28)]" : "")
              }
            >
              <div
                className={
                  (isApproved ? APPROVED_ROW_GRID : ROW_GRID) +
                  (expanded ? " bg-brand/[0.03]" : " hover:bg-hover/60")
                }
              >
                <div className="flex min-w-0 items-center gap-2.5 @min-[40rem]:col-span-2 @min-[66rem]:col-span-1">
                  {!isApproved && (
                    <button
                      type="button"
                      aria-expanded={expanded}
                      aria-controls={detailId}
                      aria-label={`${expanded ? "Hide" : "View"} details for ${request.name}`}
                      onClick={() => onToggle(request.id)}
                      className="grid size-7 shrink-0 place-items-center rounded-[7px] border border-line bg-field text-ink-secondary hover:bg-hover focus-visible:outline-2 focus-visible:outline-brand"
                    >
                      <span className={`transition-transform ${expanded ? "rotate-180" : ""}`}>
                        <ReviewGlyph kind="chevron" size={14} />
                      </span>
                    </button>
                  )}
                  <span
                    aria-hidden="true"
                    className="grid size-8 shrink-0 place-items-center rounded-full border border-brand/25 bg-brand/10 text-[10px] font-bold text-brand"
                  >
                    {initialsOf(request.name)}
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[13px] leading-tight font-semibold text-ink">
                      {request.name}
                    </p>
                    <p className="truncate text-[11px] leading-tight text-ink-secondary">
                      {request.email}
                    </p>
                  </div>
                </div>

                <div className="flex min-w-0 items-baseline gap-2 @min-[66rem]:block">
                  <span className={cellLabel}>Employee ID</span>
                  <span className="block min-w-0 truncate text-xs tabular-nums text-ink">
                    {request.selectedEmployeeId || "—"}
                  </span>
                </div>

                <div className="flex min-w-0 items-baseline gap-2 @min-[66rem]:block">
                  <span className={cellLabel}>{isApproved ? "Role" : "Requested Role"}</span>
                  {isApproved ? (
                    <span className="block min-w-0 truncate text-[11px] font-semibold tracking-[0.04em] text-ink uppercase">
                      {request.selectedRole ?? "Not chosen"}
                    </span>
                  ) : (
                    <span className="block min-w-0 truncate text-xs text-ink">
                      {request.selectedRole ? titleCase(request.selectedRole) : "Not chosen"}
                    </span>
                  )}
                </div>

                <div className="flex min-w-0 items-center gap-2 @min-[40rem]:col-span-2 @min-[66rem]:col-span-1">
                  <span className={cellLabel}>
                    {isApproved ? "Password Setup" : "Department / Team"}
                  </span>
                  {isApproved ? (
                    <SetupBadge configured={Boolean(request.passwordConfiguredAt)} />
                  ) : (
                    <span className="block min-w-0 truncate text-xs text-ink">
                      {request.selectedTeam?.name || "—"}
                    </span>
                  )}
                </div>

                <div className="flex min-w-0 items-baseline gap-2 @min-[66rem]:block">
                  <span className={cellLabel}>{isApproved ? "Approved" : "Submitted"}</span>
                  <time
                    dateTime={submitted}
                    className="block min-w-0 text-[11px] leading-tight tabular-nums text-ink"
                  >
                    {isApproved ? (
                      formatDateOnly(submitted)
                    ) : (
                      <>
                        <span className="block @min-[75rem]:inline">
                          {formatDateOnly(submitted)}
                        </span>
                        <span className="hidden @min-[75rem]:inline">, </span>
                        <span className="block text-[10px] text-ink-secondary @min-[75rem]:inline @min-[75rem]:text-[11px] @min-[75rem]:text-ink">
                          {formatTimeOnly(submitted)}
                        </span>
                      </>
                    )}
                  </time>
                </div>

                {!isApproved && (
                  <div className="flex min-w-0 items-center gap-2 @min-[66rem]:block">
                    <span className={cellLabel}>Status</span>
                    <StatusChip status={request.status} />
                  </div>
                )}

                {!expanded && (
                  <div className="flex min-w-0 flex-nowrap items-center gap-1 @min-[40rem]:col-span-2 @min-[66rem]:col-span-1 @min-[66rem]:justify-start">
                    <button
                      type="button"
                      className={neutralAction}
                      aria-expanded={false}
                      aria-controls={detailId}
                      onClick={() => onToggle(request.id)}
                    >
                      <ReviewGlyph kind="eye" size={13} />
                      View Details
                    </button>

                    {isApproved ? (
                      !request.passwordConfiguredAt && renderResend(request)
                    ) : (
                      <>
                        <button
                          type="button"
                          className={approveAction}
                          aria-label={`Approve ${request.name}`}
                          onClick={() => onReview(request)}
                        >
                          <ReviewGlyph kind="approved" size={13} />
                          Approve
                        </button>
                        <button
                          type="button"
                          className={rejectAction}
                          aria-label={`Reject ${request.name}`}
                          onClick={() => onReject(request)}
                        >
                          <ReviewGlyph kind="rejected" size={13} />
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                )}
              </div>

              {expanded && (
                <div
                  id={detailId}
                  className="border-t border-brand/20 bg-brand/[0.04] px-3 py-3 @min-[66rem]:px-4"
                >
                  {/* Approved rows have no leading chevron, so the expanded
                      panel carries its own collapse control. */}
                  {isApproved && (
                    <div className="mb-2 flex justify-end">
                      <button
                        type="button"
                        aria-expanded="true"
                        onClick={() => onToggle(request.id)}
                        className={neutralAction}
                      >
                        <span className="rotate-180">
                          <ReviewGlyph kind="chevron" size={13} />
                        </span>
                        Hide Details
                      </button>
                    </div>
                  )}
                  <div className="grid gap-3 @min-[60rem]:grid-cols-[minmax(0,1.15fr)_minmax(0,1.1fr)_minmax(0,1.2fr)]">
                    <section
                      aria-label={`Applicant details for ${request.name}`}
                      className="min-w-0 rounded-[10px] border border-brand/15 bg-elevated p-3"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="grid size-10 shrink-0 place-items-center rounded-full border border-brand/25 bg-brand/10 text-xs font-bold text-brand"
                        >
                          {initialsOf(request.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm leading-tight font-semibold wrap-anywhere text-ink">
                            {request.name}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5">
                            <StatusChip status={request.status} />
                            <span className="text-[10px] text-ink-secondary">
                              Requested {formatSubmitted(request.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="mt-3 grid gap-1.5">
                        <MetaRow glyph="mail" label="Email">
                          {request.email}
                        </MetaRow>
                        <MetaRow glyph="id" label="Employee ID">
                          {request.selectedEmployeeId || "Not provided"}
                        </MetaRow>
                        <MetaRow glyph="team" label="Team">
                          {request.selectedTeam?.name || "Not assigned"}
                        </MetaRow>
                        <MetaRow glyph="lock" label="Designation">
                          {request.selectedDesignation || "Not provided"}
                        </MetaRow>
                      </div>
                    </section>

                    <section
                      aria-label="Requested access level"
                      className="min-w-0 rounded-[10px] border border-brand/15 bg-elevated p-3"
                    >
                      <h3 className="text-xs font-semibold text-ink">Requested Access Level</h3>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center rounded-full border border-brand/40 bg-brand/10 px-2 py-0.5 text-[10px] font-semibold text-brand">
                          {request.selectedRole
                            ? titleCase(request.selectedRole)
                            : "Awaiting decision"}
                        </span>
                        <span className="text-[10px] text-ink-secondary">
                          Chosen by the reviewer at approval
                        </span>
                      </div>
                      <p className="mt-2 text-[11px] leading-relaxed text-pretty text-ink-secondary">
                        {request.selectedRole === "ADMIN"
                          ? AUTH_STRINGS.adminApproval.roleAdminDesc
                          : request.selectedRole === "MEMBER"
                            ? AUTH_STRINGS.adminApproval.roleMemberDesc
                            : "This request did not choose a role. Approving it assigns the role and employee details below."}
                      </p>

                      <h3 className="mt-3 text-xs font-semibold text-ink">Review Trail</h3>
                      <dl className="mt-2 grid gap-1 text-[11px]">
                        <div className="flex justify-between gap-2">
                          <dt className="text-ink-secondary">Submitted</dt>
                          <dd className="text-right tabular-nums text-ink">
                            {formatSubmitted(request.createdAt)}
                          </dd>
                        </div>
                        <div className="flex justify-between gap-2">
                          <dt className="text-ink-secondary">Last update</dt>
                          <dd className="text-right tabular-nums text-ink">
                            {formatSubmitted(request.updatedAt)}
                          </dd>
                        </div>
                        {request.reviewer && (
                          <div className="flex justify-between gap-2">
                            <dt className="text-ink-secondary">Reviewer</dt>
                            <dd className="min-w-0 text-right wrap-anywhere text-ink">
                              {request.reviewer.name}
                            </dd>
                          </div>
                        )}
                        {(request.reviewedAt || request.approvedAt) && (
                          <div className="flex justify-between gap-2">
                            <dt className="text-ink-secondary">Decision</dt>
                            <dd className="text-right tabular-nums text-ink">
                              {formatSubmitted(request.approvedAt || request.reviewedAt || "")}
                            </dd>
                          </div>
                        )}
                      </dl>
                    </section>

                    <section
                      aria-label="Registration actions"
                      className="min-w-0 rounded-[10px] border border-brand/15 bg-elevated p-3"
                    >
                      <h3 className="text-xs font-semibold text-ink">Decision</h3>
                      {request.rejectionReason && (
                        <p className="mt-2 rounded-[7px] border border-critical/35 bg-critical/10 p-2 text-[11px] text-pretty text-critical">
                          {request.rejectionReason}
                        </p>
                      )}
                      <dl className="mt-2 grid gap-1 text-[11px]">
                        <div className="flex justify-between gap-2">
                          <dt className="text-ink-secondary">Password setup</dt>
                          <dd className="text-right text-ink">
                            {request.passwordConfiguredAt
                              ? AUTH_STRINGS.adminApproval.passwordSetupCompleted
                              : AUTH_STRINGS.adminApproval.passwordSetupPending}
                          </dd>
                        </div>
                      </dl>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {isApproved ? (
                          request.passwordConfiguredAt ? (
                            <span className="text-[11px] text-ink-secondary">
                              The account can sign in with the password already set.
                            </span>
                          ) : (
                            renderResend(request)
                          )
                        ) : (
                          <>
                            <button
                              type="button"
                              className={approveAction + " flex-1 basis-36"}
                              aria-label={`Approve Request: ${request.name}`}
                              onClick={() => onReview(request)}
                            >
                              <ReviewGlyph kind="approved" size={14} />
                              Approve Request
                            </button>
                            <button
                              type="button"
                              className={rejectAction + " flex-1 basis-36"}
                              aria-label={`Reject Request: ${request.name}`}
                              onClick={() => onReject(request)}
                            >
                              <ReviewGlyph kind="rejected" size={14} />
                              Reject Request
                            </button>
                          </>
                        )}
                      </div>
                      <p className="mt-2 text-[10px] leading-relaxed text-ink-muted">
                        {isApproved
                          ? "Approval provisioned the account and dispatched the password setup email."
                          : "Approving provisions the account and dispatches the password setup email."}
                      </p>
                    </section>
                  </div>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {footer}
    </div>
  );
}
