import type { RegistrationRequest } from "@/features/auth/types/registration.types";
import type { RegistrationStatusCounts } from "../../hooks/use-registration-summary";
import { ReviewGlyph, type ReviewGlyphKind } from "./ReviewGlyph";
import { reviewPanel } from "./registration-review-surface";

interface MetricCard {
  key: string;
  label: string;
  value: number | null;
  note: string;
  glyph: ReviewGlyphKind;
  tone: "brand" | "positive" | "critical" | "neutral";
}

const TONE_WELL: Record<MetricCard["tone"], string> = {
  brand: "border-brand/35 bg-brand/12 text-brand",
  positive: "border-positive/35 bg-positive/12 text-positive",
  critical: "border-critical/35 bg-critical/12 text-critical",
  neutral: "border-line bg-subtle text-ink-secondary",
};

/**
 * Real review totals only.
 *
 * Pending / Approved / Rejected come from `meta.total` of the existing
 * registration endpoint; Total Admins comes from the Admin directory's own
 * total. The reference also shows week/month deltas (`+2 this week`, `+33%`);
 * Operix records no comparable history surface, so those badges are omitted
 * instead of invented. Zero, loading, unavailable and error stay distinct.
 */
export function RegistrationMetrics({
  counts,
  loading,
  error,
  totalAdmins,
  adminsLoading,
}: {
  counts: RegistrationStatusCounts | null;
  loading: boolean;
  error: boolean;
  totalAdmins: number | null;
  adminsLoading: boolean;
}) {
  const noteFor = (value: number | null, note: string, isLoading: boolean) => {
    if (isLoading) return "Loading…";
    if (error) return "Unavailable";
    if (value === null) return "Unavailable";
    return note;
  };

  const cards: MetricCard[] = [
    {
      key: "pending",
      label: "Pending Requests",
      value: counts?.PENDING ?? null,
      note: "Awaiting review",
      glyph: "pending",
      tone: "brand",
    },
    {
      key: "approved",
      label: "Approved",
      value: counts?.APPROVED ?? null,
      note: "Accounts approved",
      glyph: "approved",
      tone: "positive",
    },
    {
      key: "rejected",
      label: "Rejected",
      value: counts?.REJECTED ?? null,
      note: "Declined requests",
      glyph: "rejected",
      tone: "critical",
    },
    {
      key: "admins",
      label: "Total Admins",
      value: totalAdmins,
      note: "Admin directory",
      glyph: "admins",
      tone: "neutral",
    },
  ];

  return (
    <dl
      aria-label="Registration review metrics"
      className="grid min-w-0 grid-cols-2 gap-2.5 @min-[52rem]:grid-cols-4 @min-[52rem]:gap-3"
    >
      {cards.map((card) => {
        const isLoading = card.key === "admins" ? adminsLoading : loading;
        const isError = card.key === "admins" ? totalAdmins === null && !adminsLoading : error;
        const value = card.value;
        const unavailable = value === null || isError;
        const display = unavailable || value === null ? "—" : value.toLocaleString();

        return (
          <div
            key={card.key}
            data-pending-metric={card.key}
            className={`relative flex min-h-[78px] min-w-0 items-center gap-2.5 overflow-hidden rounded-[12px] border px-3 py-2 ${
              card.key === "pending"
                ? "border-brand/60 bg-linear-to-br from-brand-soft to-elevated dark:from-[#321719] dark:to-[#221114] dark:shadow-[inset_0_0_16px_#7a1c25,0_0_10px_rgba(232,50,62,0.18)]"
                : reviewPanel
            }`}
          >
            <span
              aria-hidden="true"
              className={`grid size-9 shrink-0 place-items-center rounded-[10px] border ${TONE_WELL[card.tone]}`}
            >
              <ReviewGlyph kind={card.glyph} size={19} />
            </span>
            <div className="min-w-0">
              <dt className="text-[13px] leading-tight font-semibold text-balance text-ink">
                {card.label}
              </dt>
              <dd className="mt-0.5 text-[26px] leading-none font-bold tabular-nums text-ink">
                {display}
              </dd>
              <dd className="mt-1 text-[11px] leading-tight text-ink-secondary">
                {noteFor(card.value, card.note, isLoading)}
              </dd>
            </div>
          </div>
        );
      })}
    </dl>
  );
}

/**
 * Supporting review panel.
 *
 * The reference shows an assurance card ("No urgent conflicts / within normal
 * review time"). Operix has no review-SLA or conflict model, so claiming that
 * would be fabricated. The panel keeps the same structural role - a supporting
 * summary beside the review table - but reports only measurable facts from the
 * loaded registrations: the requested-role mix and the password-setup split.
 */
export function ReviewQueuePanel({
  activeTab,
  requests,
  counts,
  loading,
  error,
}: {
  activeTab: "PENDING" | "APPROVED";
  requests: RegistrationRequest[];
  counts: RegistrationStatusCounts | null;
  loading: boolean;
  error: boolean;
}) {
  const pendingView = activeTab === "PENDING";
  const total = counts?.PENDING ?? null;
  const adminRequested = requests.filter((request) => request.selectedRole === "ADMIN").length;
  const memberRequested = requests.filter((request) => request.selectedRole === "MEMBER").length;
  const undecided = requests.filter((request) => request.selectedRole === null).length;
  const setupComplete = requests.filter((request) => request.passwordConfiguredAt).length;
  const setupPending = requests.length - setupComplete;

  /*
   * Approved onboarding summary.
   *
   * The reference asserts "All approved admins are active". That is only true
   * when every approved account on the loaded page has completed password
   * setup, which is exactly what activates a registration-provisioned account.
   * The headline follows the data instead of the reference's fixed copy, and
   * the counts below stay page-scoped.
   */
  if (activeTab !== "PENDING") {
    const noPageRows = !loading && !error && requests.length === 0;
    const allActive = !loading && !error && requests.length > 0 && setupPending === 0;
    const unavailable = error || counts === null;

    const approvedHeadline = error
      ? "Approved accounts unavailable"
      : loading && !requests.length
        ? "Loading approved accounts"
        : counts === null
          ? "Approved accounts unavailable"
          : counts.APPROVED === 0
            ? "No approved accounts"
            : noPageRows
              ? "No approved accounts on this page"
              : allActive
                ? "All approved admins on this page are active"
                : `${setupPending.toLocaleString()} awaiting password setup`;

    const approvedSupporting = error
      ? "The approved accounts could not be loaded."
      : loading
        ? "Reading the approved registrations."
        : counts?.APPROVED === 0
          ? "Approved registrations appear here once a request is approved."
          : noPageRows
            ? "Adjust the filters or open another page to see approved accounts."
            : allActive
              ? "Every approved registration on this page is onboarded and has active access."
              : "These approved accounts become active once their password setup is complete.";

    const approvedTone = unavailable
      ? "border-line bg-subtle text-ink-muted"
      : counts?.APPROVED === 0 || noPageRows
        ? "border-line bg-subtle text-ink-secondary"
        : allActive
          ? "border-positive/40 bg-positive/10 text-positive"
          : "border-caution/40 bg-caution/10 text-caution";

    return (
      <aside
        data-review-aside=""
        aria-label="Approved onboarding summary"
        className={`${reviewPanel} flex flex-col justify-center gap-3 p-4 text-center`}
      >
        <span
          aria-hidden="true"
          className={`relative mx-auto grid size-16 place-items-center rounded-full border ${approvedTone}`}
        >
          <span className="absolute inset-1 rounded-full bg-current opacity-10 blur-lg" />
          <ReviewGlyph kind={error ? "alert" : "shield"} size={30} className="relative" />
        </span>

        <div>
          <h2 className="text-[15px] leading-tight font-semibold text-balance text-ink">
            {approvedHeadline}
          </h2>
          <p className="mt-1.5 text-[11px] leading-relaxed text-pretty text-ink-secondary">
            {approvedSupporting}
          </p>
        </div>

        <dl className="grid gap-1.5 border-t border-line-subtle pt-3 text-left text-[11px]">
          <QueueRow
            label="Password setup done"
            value={loading ? null : setupComplete}
            loading={loading}
          />
          <QueueRow
            label="Awaiting setup"
            value={loading ? null : setupPending}
            loading={loading}
          />
        </dl>

        <p className="text-[10px] leading-tight text-ink-muted">
          {loading ? "Reading the current page…" : "Counts the current page of registrations."}
        </p>
      </aside>
    );
  }

  const headline = error
    ? pendingView
      ? "Review queue unavailable"
      : "Approved accounts unavailable"
    : pendingView
      ? loading && !requests.length
        ? "Loading review queue"
        : total === null
          ? "Review queue unavailable"
          : total === 0
            ? "Queue clear"
            : `${total.toLocaleString()} awaiting review`
      : loading && !requests.length
        ? "Loading approved accounts"
        : counts === null
          ? "Approved accounts unavailable"
          : counts.APPROVED === 0
            ? "No approved accounts"
            : `${counts.APPROVED.toLocaleString()} approved`;

  const supporting = error
    ? "The registration totals could not be loaded."
    : loading
      ? "Reading the registration queue."
      : pendingView
        ? total === 0
          ? "No pending registrations are waiting for review."
          : "Registration requests are waiting for a role decision and approval."
        : counts?.APPROVED === 0
          ? "Approved registrations appear here until password setup is complete."
          : "Approved accounts appear here until their password setup is complete.";

  return (
    <aside
      data-review-aside=""
      aria-label={pendingView ? "Review queue summary" : "Onboarding summary"}
      className={`${reviewPanel} flex flex-col justify-center gap-3 p-4 text-center`}
    >
      <span
        aria-hidden="true"
        className={`mx-auto grid size-12 place-items-center rounded-full border ${
          error || counts === null
            ? "border-line bg-subtle text-ink-muted"
            : (pendingView ? total === 0 : counts.APPROVED === 0)
              ? "border-positive/35 bg-positive/10 text-positive"
              : pendingView
                ? "border-caution/35 bg-caution/10 text-caution"
                : "border-positive/35 bg-positive/10 text-positive"
        }`}
      >
        <ReviewGlyph kind={error ? "alert" : pendingView ? "shield" : "approved"} size={24} />
      </span>

      <div>
        <h2 className="text-[15px] leading-tight font-semibold text-balance text-ink">
          {headline}
        </h2>
        <p className="mt-1.5 text-[11px] leading-relaxed text-pretty text-ink-secondary">
          {supporting}
        </p>
      </div>

      <dl className="grid gap-1.5 border-t border-line-subtle pt-3 text-left text-[11px]">
        {pendingView ? (
          <>
            <QueueRow
              label="Admin requested"
              value={loading ? null : adminRequested}
              loading={loading}
            />
            <QueueRow
              label="Member requested"
              value={loading ? null : memberRequested}
              loading={loading}
            />
            <QueueRow
              label="Role not chosen"
              value={loading ? null : undecided}
              loading={loading}
            />
          </>
        ) : (
          <>
            <QueueRow
              label="Password setup done"
              value={loading ? null : setupComplete}
              loading={loading}
            />
            <QueueRow
              label="Awaiting setup"
              value={loading ? null : setupPending}
              loading={loading}
            />
          </>
        )}
      </dl>

      <p className="text-[10px] leading-tight text-ink-muted">
        {loading ? "Reading the current page…" : "Counts the current page of registrations."}
      </p>
    </aside>
  );
}

function QueueRow({
  label,
  value,
  loading,
}: {
  label: string;
  value: number | null;
  loading: boolean;
}) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-2">
      <dt className="min-w-0 text-ink-secondary">{label}</dt>
      <dd className="shrink-0 font-semibold tabular-nums text-ink">
        {loading || value === null ? "—" : value.toLocaleString()}
      </dd>
    </div>
  );
}
