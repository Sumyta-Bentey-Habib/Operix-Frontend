import type { ReactNode } from "react";
import { MailIcon } from "@/components/icons/MailIcon";
import { formatDisplayDate } from "@/utils/date";
import type { Admin } from "../../types/admin.types";
import type { AdminTeam } from "../../hooks/use-admin-teams";
import {
  adminInitials,
  adminRoleLabel,
  adminStatusChip,
  adminStatusDot,
  adminStatusLabel,
} from "../admin-ui";
import { AdminGlyph, type AdminGlyphKind } from "../AdminGlyph";

/**
 * UI-ADMIN-A4 Admin View surfaces.
 *
 * Tailwind utilities live in TSX only; no CSS Module is added or edited. Every
 * value comes from the real `GET /admins/:id` record or the Teams relationship
 * read - nothing here estimates a score, rate or historical figure.
 */
export const adminProfilePanel =
  "min-w-0 rounded-[16px] border border-line bg-elevated dark:bg-linear-to-b dark:from-subtle dark:to-elevated";

const heroChip =
  "inline-flex min-w-0 items-center gap-1.5 rounded-full border border-[#e7c7c9] bg-white/70 px-3 py-1 text-[12px] font-semibold text-ink dark:border-white/15 dark:bg-black/30 dark:text-white/90";

/** Identity header: avatar, name, email, role/designation/status chips, actions. */
export function AdminProfileHero({
  admin,
  onEdit,
  onChangeStatus,
}: {
  admin: Admin;
  onEdit: () => void;
  onChangeStatus: () => void;
}) {
  return (
    <header
      data-admin-hero=""
      className="relative isolate min-w-0 overflow-hidden rounded-[20px] border border-[#e7c7c9] bg-[linear-gradient(112deg,#fff7f7_0%,#ffe9e9_46%,#ffd7d9_100%)] dark:border-[#521820] dark:bg-[linear-gradient(112deg,#160508_0%,#22080c_42%,#3c0d14_74%,#55141c_100%)]"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(78%_145%_at_97%_-15%,rgba(239,68,68,0.32),transparent_62%)] dark:bg-[radial-gradient(78%_145%_at_97%_-15%,rgba(248,113,113,0.44),transparent_62%)]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 left-1/3 h-56 w-[70%] -rotate-6 rounded-[50%] bg-[radial-gradient(closest-side,rgba(239,68,68,0.18),transparent)] blur-2xl dark:bg-[radial-gradient(closest-side,rgba(190,18,35,0.45),transparent)]"
      />

      <div className="relative flex min-w-0 flex-wrap items-center gap-x-5 gap-y-4 p-4 sm:p-5">
        <span
          data-admin-avatar=""
          aria-hidden="true"
          className="grid size-20 shrink-0 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_25%,#ff7a7a,#c81e2b_55%,#7f1018_100%)] text-2xl font-bold tracking-[0.04em] text-white shadow-[0_10px_30px_rgba(190,18,35,0.45)] ring-2 ring-[#ff8a8a]/40 sm:size-24 sm:text-[32px]"
        >
          {adminInitials(admin.name)}
        </span>

        <div className="min-w-0 flex-1 basis-[18rem]">
          <h2
            data-admin-name=""
            className="min-w-0 text-[26px] leading-tight font-bold text-balance text-ink wrap-anywhere sm:text-[30px] lg:text-[32px] dark:text-white"
          >
            {admin.name}
          </h2>

          <p className="mt-1 flex min-w-0 items-center gap-2 text-[13px] text-ink-secondary dark:text-white/75">
            <span aria-hidden="true" className="shrink-0">
              <MailIcon size={15} />
            </span>
            <span data-admin-email="" className="min-w-0 wrap-anywhere">
              {admin.email}
            </span>
          </p>

          <div className="mt-2.5 flex min-w-0 flex-wrap items-center gap-2">
            {admin.designation && (
              <span className={heroChip}>
                <span aria-hidden="true" className="shrink-0 text-brand dark:text-[#ff9b9b]">
                  <AdminGlyph kind="briefcase" size={13} />
                </span>
                <span className="min-w-0 wrap-anywhere">{admin.designation}</span>
              </span>
            )}
            <span className={heroChip}>
              <span aria-hidden="true" className="shrink-0 text-brand dark:text-[#ff9b9b]">
                <AdminGlyph kind="shield" size={13} />
              </span>
              {adminRoleLabel(admin.role)}
            </span>
            <span
              data-admin-status-chip=""
              className={
                "inline-flex min-w-0 items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-semibold " +
                adminStatusChip[admin.status]
              }
            >
              <span
                aria-hidden="true"
                className={"size-1.5 shrink-0 rounded-full " + adminStatusDot[admin.status]}
              />
              {adminStatusLabel[admin.status]}
            </span>
          </div>
        </div>

        <div className="grid w-full grid-cols-2 gap-2 sm:ml-auto sm:w-auto sm:flex sm:items-center">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] border border-brand bg-brand px-4 text-[13px] font-semibold text-ink-onbrand shadow-[0_8px_20px_rgba(190,18,35,0.32)] transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            <AdminGlyph kind="pencil" size={15} />
            Edit Admin
          </button>
          <button
            type="button"
            onClick={onChangeStatus}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-[10px] border border-[#e7c7c9] bg-white/70 px-4 text-[13px] font-semibold text-ink transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand dark:border-white/20 dark:bg-black/25 dark:text-white dark:hover:bg-black/35"
          >
            <AdminGlyph kind="refresh" size={15} />
            Change Status
          </button>
        </div>
      </div>
    </header>
  );
}

/** Role / Designation / Status summary row. */
export function AdminSummaryCards({ admin }: { admin: Admin }) {
  const cards: Array<{
    key: string;
    label: string;
    value: ReactNode;
    icon: AdminGlyphKind;
  }> = [
    {
      key: "role",
      label: "Role",
      value: adminRoleLabel(admin.role),
      icon: "users",
    },
    {
      key: "designation",
      label: "Designation",
      value: admin.designation ?? "Not set",
      icon: "briefcase",
    },
    {
      key: "status",
      label: "Status",
      value: adminStatusLabel[admin.status],
      icon: "shield",
    },
  ];

  return (
    <dl data-admin-summary="" className="grid min-w-0 gap-3 sm:grid-cols-3">
      {cards.map((card) => (
        <div
          key={card.key}
          data-admin-summary-card={card.key}
          className={adminProfilePanel + " flex min-w-0 items-center gap-3 px-4 py-3"}
        >
          <span
            aria-hidden="true"
            className="grid size-10 shrink-0 place-items-center rounded-[12px] border border-brand/25 bg-brand/10 text-brand"
          >
            {card.key === "status" ? (
              <span className={"size-2.5 rounded-full " + adminStatusDot[admin.status]} />
            ) : (
              <AdminGlyph kind={card.icon} size={20} />
            )}
          </span>
          <div className="min-w-0">
            <dt className="text-[10px] font-semibold tracking-[0.12em] text-ink-secondary uppercase">
              {card.label}
            </dt>
            <dd className="min-w-0 text-[18px] leading-tight font-bold text-ink wrap-anywhere">
              {card.value}
            </dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

/** One labelled panel with an icon header and label/value rows. */
export function AdminInfoPanel({
  panelKey,
  title,
  description,
  icon,
  children,
}: {
  panelKey: string;
  title: string;
  description: string;
  icon: AdminGlyphKind;
  children: ReactNode;
}) {
  return (
    <section
      data-admin-panel={panelKey}
      aria-labelledby={`admin-panel-${panelKey}`}
      className={adminProfilePanel + " overflow-hidden"}
    >
      <header className="flex min-w-0 items-center gap-3 border-b border-line-subtle px-4 py-3">
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-[12px] border border-brand/25 bg-brand/10 text-brand"
        >
          <AdminGlyph kind={icon} size={19} />
        </span>
        <div className="min-w-0">
          <h3
            id={`admin-panel-${panelKey}`}
            className="text-[18px] leading-tight font-bold text-ink"
          >
            {title}
          </h3>
          <p className="text-[12px] leading-relaxed text-pretty text-ink-secondary">
            {description}
          </p>
        </div>
      </header>
      <dl className="divide-y divide-line-subtle px-5">{children}</dl>
    </section>
  );
}

export function AdminInfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(6.5rem,0.7fr)_minmax(0,1fr)] items-center gap-4 py-2.5">
      <dt className="text-[13px] leading-5 text-ink-secondary">{label}</dt>
      <dd className="min-w-0 text-[13px] leading-5 font-bold text-ink wrap-anywhere">{children}</dd>
    </div>
  );
}

export function AdminDateValue({ value }: { value: string }) {
  return (
    <span className="inline-flex min-w-0 items-center gap-2">
      <span aria-hidden="true" className="shrink-0 text-ink-secondary">
        <AdminGlyph kind="calendar" size={15} />
      </span>
      <span className="tabular-nums">{formatDisplayDate(value)}</span>
    </span>
  );
}

export function AdminRoleChip({ role }: { role: string }) {
  return (
    <span className="inline-flex items-center rounded-full border border-brand/30 bg-brand/10 px-3 py-1 text-[12px] font-semibold text-brand">
      {adminRoleLabel(role)}
    </span>
  );
}

export function AdminStatusChip({ status }: { status: Admin["status"] }) {
  return (
    <span
      className={
        "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-semibold " +
        adminStatusChip[status]
      }
    >
      <span aria-hidden="true" className={"size-1.5 rounded-full " + adminStatusDot[status]} />
      {adminStatusLabel[status]}
    </span>
  );
}

/**
 * Teams the Admin currently administers.
 *
 * `useAdminTeams` derives the relationship from `Team.adminId`. A failed read is
 * reported as unavailable rather than as zero Teams, because ownership still
 * blocks a status change server-side.
 */
export function AdminTeamsPanel({
  teams,
  loading,
  error,
}: {
  teams: AdminTeam[];
  loading: boolean;
  error: unknown;
}) {
  return (
    <section
      data-admin-teams=""
      aria-labelledby="admin-panel-teams"
      className={adminProfilePanel + " overflow-hidden"}
    >
      <header className="flex min-w-0 items-center gap-3 border-b border-line-subtle px-4 py-3">
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-[12px] border border-brand/25 bg-brand/10 text-brand"
        >
          <AdminGlyph kind="users" size={19} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 id="admin-panel-teams" className="text-[18px] leading-tight font-bold text-ink">
            Administered Teams
          </h3>
          <p className="text-[12px] leading-relaxed text-pretty text-ink-secondary">
            Teams this Admin is responsible for.
          </p>
        </div>
        {!loading && !error && teams.length > 0 && (
          <span className="shrink-0 rounded-full border border-line bg-subtle px-2.5 py-1 text-[11px] font-semibold tabular-nums text-ink-secondary">
            {teams.length}
          </span>
        )}
      </header>

      <div className="px-4 py-3.5">
        {loading ? (
          <p
            role="status"
            className="rounded-lg border border-line-subtle bg-subtle px-3 py-2 text-xs text-ink-secondary"
          >
            Loading Teams…
          </p>
        ) : error ? (
          <p
            role="status"
            className="rounded-lg border border-caution/35 bg-caution/10 px-3 py-2 text-xs text-pretty text-caution"
          >
            Teams unavailable. The Teams read failed, so ownership is unknown here. The server still
            enforces Team ownership when the account status changes.
          </p>
        ) : teams.length === 0 ? (
          <p className="rounded-lg border border-line-subtle bg-subtle px-3 py-2 text-xs text-ink-secondary">
            No Teams administered. This Admin does not currently own any Teams.
          </p>
        ) : (
          <ul className="flex min-w-0 flex-wrap gap-2">
            {teams.map((team) => (
              <li
                key={team.id}
                data-team-chip=""
                className="inline-flex min-w-0 items-center gap-2 rounded-[10px] border border-line bg-subtle px-3 py-2 text-[12px] font-semibold text-ink"
              >
                <span aria-hidden="true" className="shrink-0 text-brand">
                  <AdminGlyph kind="users" size={14} />
                </span>
                <span className="min-w-0 wrap-anywhere">{team.name}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
