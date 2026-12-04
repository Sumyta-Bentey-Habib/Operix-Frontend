"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { CalendarIcon } from "@/components/icons/CalendarIcon";
import { ReportsIcon } from "@/components/icons/ReportsIcon";
import { DownloadIcon } from "@/components/icons/DownloadIcon";
import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { Pagination } from "@/components/ui/Pagination";
import { useAuth } from "@/context/AuthContext";
import { useAdmins } from "@/features/admins/hooks/use-admins";
import { triggerBrowserDownload } from "@/features/files/utils/browser-download";
import { useTeams } from "@/features/teams/hooks/use-teams";
import { formatDisplayDate } from "@/utils/date";
import { reportApi } from "../../api/report.api";
import { useReports } from "../../hooks/use-reports";
import {
  canCreateManagementReport,
  canFilterReportsByAdmin,
  type ManagementReport,
  type ManagementReportFilterState,
  type ManagementReportStatus,
} from "../../types/report.types";
import { formatReportPeriod, toReportDateInputValue } from "../../utils/report-date";
import { buildManagementReportListQuery } from "../../utils/report-query";
import { getReportErrorMessage } from "../report-errors";
import { ReportStatusBadge } from "../ReportStatusBadge";

const REPORT_STATUSES: ManagementReportStatus[] = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "REVISION_REQUIRED",
  "APPROVED",
];

const panelFrame = "min-w-0 rounded-[11px] border";
const panel = `${panelFrame} border-line bg-elevated dark:bg-linear-to-b dark:from-subtle dark:to-elevated`;
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand";
const field = `h-9 w-full min-w-0 rounded-[9px] border border-line bg-field px-2.5 text-sm text-ink ${focus}`;
const button = `inline-flex min-h-9 items-center justify-center gap-2 rounded-[9px] border border-line bg-elevated px-3 text-sm font-semibold text-ink hover:bg-hover disabled:opacity-50 ${focus}`;
const primary = `${button} border-brand bg-linear-to-br from-brand to-brand-hover text-ink-onbrand hover:brightness-110`;
const link = `rounded-sm font-semibold text-brand hover:underline ${focus}`;
const labelRow =
  "flex min-h-7 items-center justify-between gap-2 text-xs font-medium text-ink-secondary";
const period = (report: ManagementReport) =>
  formatReportPeriod(report.periodStart, report.periodEnd);
const version = (report: ManagementReport) =>
  report.latestSubmittedVersion ? `V${report.latestSubmittedVersion.version}` : "—";

function ReportIcon({ size = 20 }: { size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m12 2 10 5.5L12 13 2 7.5 12 2ZM2 12l10 5.5L22 12M2 16.5 12 22l10-5.5" />
    </svg>
  );
}

function OptionPicker({
  id,
  label,
  all,
  value,
  options,
  page,
  totalPages,
  loading,
  error,
  changePage,
  onChange,
}: {
  id: string;
  label: "Team" | "Admin";
  all: string;
  value: string;
  options: { id: string; name: string }[];
  page: number;
  totalPages: number;
  loading: boolean;
  error: unknown;
  changePage: (page: number) => void;
  onChange: (value: string) => void;
}) {
  return (
    <div className="min-w-0 @min-[76rem]:grid @min-[76rem]:grid-cols-[minmax(0,1fr)_auto] @min-[76rem]:items-center @min-[76rem]:gap-x-1">
      <div className={`${labelRow} @min-[76rem]:col-start-2 @min-[76rem]:row-start-1`}>
        <label className="@min-[76rem]:sr-only" htmlFor={id}>
          {label}
        </label>
        <div className="flex items-center gap-1 whitespace-nowrap tabular-nums">
          <span className="@min-[76rem]:sr-only">
            Page {page}/{totalPages || 1}
          </span>
          <button
            type="button"
            className={`h-6 w-6 rounded border border-line hover:bg-hover disabled:opacity-50 ${focus}`}
            disabled={loading || page <= 1}
            onClick={() => changePage(page - 1)}
            aria-label={`Previous ${label}s`}
          >
            ‹
          </button>
          <button
            type="button"
            className={`h-6 w-6 rounded border border-line hover:bg-hover disabled:opacity-50 ${focus}`}
            disabled={loading || page >= totalPages}
            onClick={() => changePage(page + 1)}
            aria-label={`Next ${label}s`}
          >
            ›
          </button>
        </div>
      </div>
      <select
        id={id}
        className={`${field} @min-[76rem]:col-start-1 @min-[76rem]:row-start-1`}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{all}</option>
        {options.map((option) => (
          <option key={option.id} value={option.id}>
            {option.name} ({option.id})
          </option>
        ))}
      </select>
      {Boolean(error) && (
        <p className="col-span-full mt-1 text-xs text-critical">Unable to load {label} options.</p>
      )}
    </div>
  );
}

function ReportAdminFilter({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const admins = useAdmins();
  return (
    <OptionPicker
      id="admin-filter"
      label="Admin"
      all="All Admins"
      value={value}
      options={admins.admins}
      page={admins.meta.page}
      totalPages={admins.meta.totalPages}
      loading={admins.loading}
      error={admins.error}
      changePage={admins.setPage}
      onChange={onChange}
    />
  );
}

function ReportFilters({
  filters,
  setFilters,
  onApply,
  onReset,
  showAdminFilter,
}: {
  filters: ManagementReportFilterState;
  setFilters: (filters: ManagementReportFilterState) => void;
  onApply: () => void;
  onReset: () => void;
  showAdminFilter: boolean;
}) {
  const teams = useTeams();

  return (
    <form
      aria-label="Report filters"
      className={`grid items-start gap-x-3 gap-y-2 sm:grid-cols-2 lg:grid-cols-4 ${showAdminFilter ? "@min-[76rem]:grid-cols-[1.2fr_0.8fr_1fr_1fr_auto]" : "@min-[76rem]:grid-cols-[1.2fr_1fr_1fr_auto]"}`}
      onSubmit={(event) => {
        event.preventDefault();
        onApply();
      }}
    >
      <div className="min-w-0">
        <label className={`${labelRow} @min-[76rem]:sr-only`} htmlFor="report-search">
          Search Report Title
        </label>
        <input
          id="report-search"
          className={field}
          value={filters.q}
          maxLength={100}
          onChange={(event) => setFilters({ ...filters, q: event.target.value })}
          placeholder="Filter by report title..."
        />
      </div>
      <div className="min-w-0">
        <label className={`${labelRow} @min-[76rem]:sr-only`} htmlFor="status-filter">
          Status
        </label>
        <select
          id="status-filter"
          className={field}
          value={filters.status}
          onChange={(event) =>
            setFilters({
              ...filters,
              status: event.target.value as ManagementReportFilterState["status"],
            })
          }
        >
          <option value="ALL">All Statuses</option>
          {REPORT_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status.replaceAll("_", " ")}
            </option>
          ))}
        </select>
      </div>
      <OptionPicker
        id="team-filter"
        label="Team"
        all="All visible Teams"
        value={filters.teamId}
        options={teams.teams}
        page={teams.meta.page}
        totalPages={teams.meta.totalPages}
        loading={teams.loading}
        error={teams.error}
        changePage={teams.setPage}
        onChange={(teamId) => setFilters({ ...filters, teamId })}
      />
      {showAdminFilter && (
        <ReportAdminFilter
          value={filters.adminId}
          onChange={(adminId) => setFilters({ ...filters, adminId })}
        />
      )}
      <div className="flex flex-wrap gap-2 self-start sm:col-span-2 @min-[76rem]:col-span-1 @min-[76rem]:flex-nowrap">
        <button type="submit" className={primary}>
          Apply Filters
        </button>
        <button type="button" className={button} onClick={onReset}>
          Reset Filters
        </button>
      </div>
    </form>
  );
}

function PanelHeader({
  title,
  description,
  detail,
}: {
  title: string;
  description: string;
  detail?: string;
}) {
  return (
    <div className="border-b border-line-subtle px-3.5 py-2.5">
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
          <span className="text-brand">
            <ReportIcon size={19} />
          </span>
          {title}
        </h2>
        {detail && <span className="text-xs tabular-nums text-ink-secondary">{detail}</span>}
      </div>
      <p className="mt-1 text-xs text-ink-secondary">{description}</p>
    </div>
  );
}

type ReportViewState = "ready" | "empty" | "loading" | "error";

function WorkspaceMessage({ title, children }: { title: string; children: string }) {
  return (
    <div className="grid flex-1 place-content-center justify-items-center gap-2 rounded-[9px] border border-line-subtle bg-subtle px-4 py-8 text-center">
      <span className="grid size-11 place-items-center rounded-full bg-brand/10 text-brand">
        <ReportIcon size={21} />
      </span>
      <p className="text-sm font-semibold text-balance text-ink">{title}</p>
      <p className="max-w-[34ch] text-xs leading-relaxed text-pretty text-ink-secondary">
        {children}
      </p>
    </div>
  );
}

function ReportWorkspace({
  reports,
  selected,
  state,
  onSelect,
}: {
  reports: ManagementReport[];
  selected: ManagementReport | undefined;
  state: ReportViewState;
  onSelect: (id: string) => void;
}) {
  const narrative = selected
    ? [
        ["Completed Work", selected.completedWorkSummary],
        ["Pending Work", selected.pendingWorkSummary],
        ["Overdue Work", selected.overdueWorkSummary],
        ["Performance Summary", selected.performanceSummary],
        ["Key Issues", selected.keyIssues],
        ["Actions Taken", selected.actionsTaken],
        ["Next Period Plan", selected.nextPeriodPlan],
        ["Remarks", selected.remarks],
      ].filter(([, value]) => Boolean(value?.trim()))
    : [];
  const latestReview = selected?.latestReview;
  const selectionHint =
    state === "loading"
      ? "Reports are loading."
      : state === "error"
        ? "Retry loading reports to make a selection."
        : "Select a report from the library to see its details.";

  return (
    <div className="grid gap-3 @min-[42rem]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] @min-[67rem]:min-h-[38.75rem] @min-[67rem]:grid-cols-[minmax(0,1.04fr)_minmax(0,1.82fr)_minmax(0,1.19fr)]">
      <section aria-label="Report library" className={`${panel} flex flex-col`}>
        <PanelHeader
          title="Report Library"
          description="Browse and preview reports in your current view."
          detail={
            state === "ready" || state === "empty" ? `${reports.length} on this page` : undefined
          }
        />
        {selected ? (
          <ul
            aria-label="Reports on this page"
            className={`grid max-h-[34.5rem] content-start gap-1.5 overflow-y-auto p-2 ${focus}`}
            tabIndex={0}
          >
            {reports.map((report) => {
              const active = report.id === selected.id;
              return (
                <li key={report.id} className="min-w-0">
                  <button
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSelect(report.id)}
                    className={`flex w-full min-w-0 items-start gap-2.5 rounded-[9px] border px-2.5 py-2 text-left ${focus} ${active ? "border-brand bg-brand-soft dark:bg-linear-to-br dark:from-brand/25 dark:to-brand/5" : "border-line bg-elevated hover:bg-hover"}`}
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand/10 text-brand">
                      <ReportIcon size={20} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm leading-5 font-semibold wrap-break-word text-ink">
                        {report.title}
                      </span>
                      <span className="mt-0.5 block text-xs leading-4 text-ink-secondary">
                        {period(report)}
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-secondary">
                        <time dateTime={report.updatedAt}>
                          <span className="sr-only">Updated </span>
                          {formatDisplayDate(report.updatedAt)}
                        </time>
                        <ReportStatusBadge status={report.status} />
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="flex min-h-44 flex-1 flex-col p-2">
            <WorkspaceMessage
              title={
                state === "empty"
                  ? "No reports available"
                  : state === "loading"
                    ? "Loading library"
                    : "Library unavailable"
              }
            >
              {state === "empty"
                ? "No reports match your current view. Try clearing the filters."
                : selectionHint}
            </WorkspaceMessage>
          </div>
        )}
      </section>

      <section className={`${panel} flex flex-col`} aria-label="Report preview">
        <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line-subtle px-3.5 py-2.5">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-lg leading-tight font-semibold text-balance wrap-break-word text-ink">
              <span className="shrink-0 text-brand">
                <ReportIcon size={22} />
              </span>
              {selected?.title ?? "Report Preview"}
            </h2>
            <p className="mt-1 text-xs text-ink-secondary">
              {selected ? period(selected) : "View the report summary and supporting information."}
            </p>
          </div>
          {selected && (
            <Link href={`/reports/${selected.id}`} className={primary}>
              Open Report
            </Link>
          )}
        </div>
        <div className="flex flex-1 flex-col p-2.5">
          <div className="mb-3 flex items-center gap-2 rounded-[9px] border border-line bg-subtle px-3 py-2 text-xs font-semibold text-ink">
            <span className="text-brand">
              <ReportIcon size={15} />
            </span>
            Current working copy
          </div>
          {selected ? (
            <>
              <dl className="mb-3 grid grid-cols-2 gap-2 @min-[76rem]:grid-cols-4">
                <PreviewFact label="Status">{selected.status.replaceAll("_", " ")}</PreviewFact>
                <PreviewFact label="Period start">
                  {toReportDateInputValue(selected.periodStart)}
                </PreviewFact>
                <PreviewFact label="Period end">
                  {toReportDateInputValue(selected.periodEnd)}
                </PreviewFact>
                <PreviewFact label="Latest version">{version(selected)}</PreviewFact>
              </dl>
              <div className="rounded-[9px] border border-line bg-subtle p-3">
                <h3 className="text-sm font-semibold text-ink">Operational Summary</h3>
                <p className="mt-1 line-clamp-4 text-sm leading-relaxed wrap-break-word whitespace-pre-line text-ink-secondary">
                  {selected.operationalSummary?.trim() || "No operational summary recorded."}
                </p>
              </div>
              {narrative.length > 0 && (
                <dl className="mt-3 grid gap-2 sm:grid-cols-2">
                  {narrative.map(([label, value]) => (
                    <div
                      key={label}
                      className="min-w-0 rounded-[9px] border border-line bg-subtle p-3"
                    >
                      <dt className="text-sm font-semibold text-ink">{label}</dt>
                      <dd className="mt-1 line-clamp-3 text-xs leading-relaxed wrap-break-word whitespace-pre-line text-ink-secondary">
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}
            </>
          ) : (
            <WorkspaceMessage title="No report selected">{selectionHint}</WorkspaceMessage>
          )}
        </div>
      </section>

      <aside
        aria-label="Reporting information"
        className="grid min-w-0 gap-3 @min-[42rem]:col-span-2 @min-[42rem]:grid-cols-3 @min-[67rem]:col-span-1 @min-[67rem]:grid-cols-1 @min-[67rem]:grid-rows-[minmax(min-content,169fr)_minmax(min-content,219fr)_minmax(min-content,207fr)]"
      >
        <section className={panel}>
          <PanelHeader
            title="Report Activity"
            description="Status and latest update for the selected report."
          />
          {selected ? (
            <dl className="grid divide-y divide-line-subtle px-3.5 text-sm">
              <InfoRow label="Status">
                <ReportStatusBadge status={selected.status} />
              </InfoRow>
              <InfoRow label="Last updated">{formatDisplayDate(selected.updatedAt)}</InfoRow>
            </dl>
          ) : (
            <RailEmpty>No report activity to display without a selection.</RailEmpty>
          )}
        </section>
        <section className={panel}>
          <PanelHeader
            title="Latest Review"
            description="Recorded decision and feedback from the latest version."
          />
          {latestReview ? (
            <div className="m-2.5 rounded-[9px] border border-line-subtle bg-subtle p-3">
              <p className="text-sm font-semibold text-ink">
                {latestReview.action === "APPROVE" ? "Approved" : "Revision requested"}
              </p>
              <p className="mt-0.5 text-xs text-ink-secondary">
                {formatDisplayDate(latestReview.reviewedAt)}
              </p>
              {latestReview.feedback && (
                <p className="mt-2 line-clamp-4 text-sm wrap-break-word whitespace-pre-line text-ink-secondary">
                  {latestReview.feedback}
                </p>
              )}
            </div>
          ) : (
            <RailEmpty>
              {selected
                ? "No review recorded for the latest version."
                : "No review to display without a selection."}
            </RailEmpty>
          )}
        </section>
        <section className={panel}>
          <PanelHeader
            title="Latest Submission"
            description="Version and submission date for the selected report."
          />
          {selected?.latestSubmittedVersion ? (
            <dl className="grid divide-y divide-line-subtle px-3.5 text-sm">
              <InfoRow label="Latest submitted version">{version(selected)}</InfoRow>
              <InfoRow label="Submitted">
                {formatDisplayDate(selected.latestSubmittedVersion.submittedAt)}
              </InfoRow>
            </dl>
          ) : (
            <RailEmpty>
              {selected
                ? "This report has not been submitted."
                : "No submission to display without a selection."}
            </RailEmpty>
          )}
        </section>
      </aside>
    </div>
  );
}

function PreviewFact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0 rounded-[9px] border border-line bg-subtle p-2.5">
      <dt className="text-xs text-ink-secondary">{label}</dt>
      <dd className="mt-1 text-xs font-semibold tabular-nums text-ink">{children}</dd>
    </div>
  );
}

function InfoRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
      <dt className="text-ink-secondary">{label}</dt>
      <dd className="tabular-nums">{children}</dd>
    </div>
  );
}

function RailEmpty({ children }: { children: string }) {
  return (
    <p className="m-2.5 rounded-[9px] border border-line-subtle bg-subtle p-3 text-xs text-pretty text-ink-secondary">
      {children}
    </p>
  );
}

function ReportMetrics({
  total,
  onPage,
  state,
}: {
  total: number;
  onPage: number;
  state: ReportViewState;
}) {
  const stats = [
    { label: "Matching reports", value: total, hint: "Applied filters", icon: "reports" },
    { label: "Scheduled reports", value: null, hint: "Not tracked", icon: "calendar" },
    { label: "Reports on this page", value: onPage, hint: "Current page only", icon: "page" },
    { label: "Report downloads", value: null, hint: "Not tracked", icon: "download" },
  ] as const;
  return (
    <dl aria-label="Report totals" className="grid grid-cols-2 gap-2.5 @min-[49rem]:grid-cols-4">
      {stats.map(({ label, value, hint, icon }, index) => {
        const available = value !== null && (state === "ready" || state === "empty");
        return (
          <div
            key={label}
            className={`flex min-h-[70px] items-center gap-2 px-2 py-2 sm:gap-3 sm:px-3 ${index === 0 ? `${panelFrame} border-brand/75 bg-brand-soft dark:bg-linear-to-br dark:from-brand/20 dark:to-elevated` : panel}`}
          >
            <span
              aria-hidden="true"
              className="grid size-8 shrink-0 place-items-center rounded-full bg-brand/10 text-brand sm:size-12"
            >
              {icon === "download" ? (
                <DownloadIcon size={23} />
              ) : icon === "calendar" ? (
                <CalendarIcon size={23} />
              ) : icon === "page" ? (
                <ReportsIcon size={22} />
              ) : (
                <ReportIcon size={25} />
              )}
            </span>
            <div className="min-w-0">
              <dt className="text-xs leading-tight font-medium text-ink">{label}</dt>
              <dd className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
                <span className="text-xl leading-none font-bold tabular-nums sm:text-2xl">
                  {available ? (
                    value
                  ) : (
                    <>
                      <span aria-hidden="true">—</span>
                      <span className="sr-only">
                        {value !== null && state === "loading" ? "Loading" : "Unavailable"}
                      </span>
                    </>
                  )}
                </span>
                <span className="text-[11px] leading-tight text-ink-secondary">{hint}</span>
              </dd>
            </div>
          </div>
        );
      })}
    </dl>
  );
}

const HEADERS = [
  "Title",
  "Period",
  "Status",
  "Team",
  "Admin",
  "Latest Version",
  "Last Updated",
  "Actions",
];

function ReportTable({
  reports,
  selectedId,
  state,
}: {
  reports: ManagementReport[];
  selectedId?: string;
  state: ReportViewState;
}) {
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Report records table (scroll horizontally if needed)"
      className={`overflow-x-auto ${focus}`}
    >
      <table className="w-full min-w-[54rem] border-collapse text-left text-sm">
        <caption className="sr-only">Management report records</caption>
        <thead className="bg-subtle text-xs font-semibold whitespace-nowrap text-ink-secondary">
          <tr>
            {HEADERS.map((title) => (
              <th key={title} scope="col" className="px-3 py-2.5">
                {title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {reports.length === 0 && (
            <tr className="border-t border-line-subtle">
              <td colSpan={HEADERS.length} className="px-3 py-6 text-center text-ink-secondary">
                {state === "loading"
                  ? "Loading report records…"
                  : state === "error"
                    ? "Report records unavailable."
                    : "No report records match this view."}
              </td>
            </tr>
          )}
          {reports.map((report) => (
            <tr
              key={report.id}
              className={`border-t border-line-subtle ${report.id === selectedId ? "bg-brand/5" : "hover:bg-hover"}`}
            >
              <td className="max-w-56 px-3 py-2.5 font-semibold wrap-break-word text-ink">
                {report.title}
              </td>
              <td className="px-3 py-2.5 text-ink-secondary">{period(report)}</td>
              <td className="px-3 py-2.5">
                <ReportStatusBadge status={report.status} />
              </td>
              <td className="max-w-40 px-3 py-2.5 wrap-break-word text-ink-secondary">
                {report.teamName ?? "—"}
              </td>
              <td className="max-w-40 px-3 py-2.5 wrap-break-word text-ink-secondary">
                {report.adminName ?? "—"}
              </td>
              <td className="px-3 py-2.5 text-ink-secondary">{version(report)}</td>
              <td className="px-3 py-2.5 whitespace-nowrap text-ink-secondary">
                {formatDisplayDate(report.updatedAt)}
              </td>
              <td className="px-3 py-2.5 whitespace-nowrap">
                <Link className={link} href={`/reports/${report.id}`}>
                  View Details →
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const ReportsPageContent = () => {
  const { viewer } = useAuth();
  const {
    reports,
    meta,
    loading,
    error,
    appliedFilters,
    draftFilters,
    setDraftFilters,
    setPage,
    applyFilters,
    resetFilters,
    refresh,
  } = useReports(viewer);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState(false);
  const visibleReports = loading || error ? [] : reports;
  const selected = visibleReports.find((report) => report.id === selectedId) ?? visibleReports[0];
  const state: ReportViewState = loading
    ? "loading"
    : error
      ? "error"
      : selected
        ? "ready"
        : "empty";

  if (!viewer) return null;

  const exportWorkbook = async () => {
    const { status, teamId, adminId, q } = buildManagementReportListQuery(viewer, appliedFilters);
    setExporting(true);
    setExportError(false);
    try {
      const result = await reportApi.exportWorkbook({ status, teamId, adminId, q });
      triggerBrowserDownload({ ...result, fallbackFilename: "operix-management-reports.xlsx" });
    } catch {
      setExportError(true);
    } finally {
      setExporting(false);
    }
  };

  return (
    <section className="@container grid w-full min-w-0 gap-3 text-ink lg:-mt-1.5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2.5 text-2xl leading-tight font-bold">
            Reports{" "}
            <span className="text-brand">
              <ReportIcon size={24} />
            </span>
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Create, submit, and review management reports for your operational teams.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canCreateManagementReport(viewer) && (
            <Link className={primary} href="/reports/new">
              <span aria-hidden="true">＋</span> Create Draft
            </Link>
          )}
          <button
            type="button"
            className={button}
            disabled={exporting || loading || Boolean(error) || meta.total === 0}
            onClick={() => void exportWorkbook()}
            title="Export reports matching the applied filters"
          >
            <span aria-hidden="true">
              <DownloadIcon size={17} />
            </span>
            {exporting ? "Exporting…" : "Export XLSX"}
          </button>
        </div>
      </header>
      {exportError && (
        <p role="alert" className="text-sm text-critical">
          Could not export reports. Try again.
        </p>
      )}

      <ReportMetrics total={meta.total} onPage={visibleReports.length} state={state} />

      <ReportFilters
        filters={draftFilters}
        setFilters={setDraftFilters}
        onApply={applyFilters}
        onReset={resetFilters}
        showAdminFilter={canFilterReportsByAdmin(viewer.role)}
      />

      {loading && (
        <div className={panel}>
          <LoadingState message="Loading Reports..." />
        </div>
      )}
      {error && !loading && (
        <div className={panel}>
          <ErrorState message={getReportErrorMessage(error)} onRetry={() => void refresh()} />
        </div>
      )}
      <ReportWorkspace
        reports={visibleReports}
        selected={selected}
        state={state}
        onSelect={setSelectedId}
      />
      <section className={panel}>
        <PanelHeader
          title="Report Records"
          description="Browse the full list for the applied filters."
        />
        <ReportTable reports={visibleReports} selectedId={selected?.id} state={state} />
        {selected && <Pagination meta={meta} onPageChange={setPage} disabled={loading} />}
      </section>
    </section>
  );
};
