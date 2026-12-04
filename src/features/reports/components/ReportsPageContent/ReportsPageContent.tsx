"use client";

import { useState } from "react";
import Link from "next/link";
import { DownloadIcon } from "@/components/icons/DownloadIcon";
import { EmptyState } from "@/components/ui/EmptyState";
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
import { formatReportPeriod } from "../../utils/report-date";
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

const panel =
  "min-w-0 rounded-[11px] border border-line bg-elevated dark:bg-linear-to-b dark:from-subtle dark:to-elevated";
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
    <div className="min-w-0">
      <div className={labelRow}>
        <label htmlFor={id}>{label}</label>
        <div className="flex items-center gap-1 whitespace-nowrap tabular-nums">
          <span>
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
        className={field}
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
        <p className="mt-1 text-xs text-critical">Unable to load {label} options.</p>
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
      className={`grid items-start gap-x-3 gap-y-2 sm:grid-cols-2 lg:grid-cols-4 ${showAdminFilter ? "2xl:grid-cols-[1.2fr_1fr_1fr_1fr_auto]" : "2xl:grid-cols-[1.2fr_1fr_1fr_auto]"}`}
      onSubmit={(event) => {
        event.preventDefault();
        onApply();
      }}
    >
      <div className="min-w-0">
        <label className={labelRow} htmlFor="report-search">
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
        <label className={labelRow} htmlFor="status-filter">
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
      <div className="flex flex-wrap gap-2 self-start sm:col-span-2 2xl:col-span-1 2xl:mt-7 2xl:flex-nowrap">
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

function PanelHeader({ title, description }: { title: string; description: string }) {
  return (
    <div className="border-b border-line-subtle px-3.5 py-3">
      <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
        <span className="text-brand">
          <ReportIcon size={19} />
        </span>
        {title}
      </h2>
      <p className="mt-1 text-xs text-ink-secondary">{description}</p>
    </div>
  );
}

function ReportWorkspace({
  reports,
  selected,
  onSelect,
}: {
  reports: ManagementReport[];
  selected: ManagementReport;
  onSelect: (id: string) => void;
}) {
  const narrative = [
    ["Completed Work", selected.completedWorkSummary],
    ["Pending Work", selected.pendingWorkSummary],
    ["Overdue Work", selected.overdueWorkSummary],
    ["Performance Summary", selected.performanceSummary],
    ["Key Issues", selected.keyIssues],
    ["Actions Taken", selected.actionsTaken],
    ["Next Period Plan", selected.nextPeriodPlan],
    ["Remarks", selected.remarks],
  ].filter(([, value]) => Boolean(value?.trim()));
  const latestReview = selected.latestReview;

  return (
    <div className="grid items-start gap-3 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] min-[85rem]:grid-cols-[minmax(0,1.04fr)_minmax(0,1.82fr)_minmax(0,1.19fr)]">
      <section className={panel}>
        <PanelHeader
          title="Report Library"
          description="Select a report to preview its working copy."
        />
        <ul
          aria-label="Reports on this page"
          className={`grid max-h-[34rem] gap-1.5 overflow-y-auto p-2 ${focus}`}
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
                  className={`flex w-full min-w-0 items-start gap-2.5 rounded-[9px] border px-2.5 py-2 text-left ${focus} ${active ? "border-brand bg-brand-soft dark:bg-linear-to-br dark:from-brand/20 dark:to-brand/5" : "border-line bg-elevated hover:bg-hover"}`}
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand/10 text-brand">
                    <ReportIcon size={18} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm leading-5 font-semibold wrap-break-word text-ink">
                      {report.title}
                    </span>
                    <span className="mt-0.5 block text-xs leading-4 text-ink-secondary">
                      {period(report)}
                    </span>
                    <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-secondary">
                      <ReportStatusBadge status={report.status} />
                      {report.latestSubmittedVersion && version(report)}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <section className={panel} aria-label="Report preview">
        <div className="flex flex-wrap items-start justify-between gap-2.5 border-b border-line-subtle p-3.5">
          <div className="min-w-0">
            <p className="mb-1 text-xs font-semibold text-brand">Current working copy</p>
            <h2 className="text-lg leading-tight font-semibold wrap-break-word text-ink">
              {selected.title}
            </h2>
            <p className="mt-1 text-xs text-ink-secondary">{period(selected)}</p>
          </div>
          <Link href={`/reports/${selected.id}`} className={button}>
            Open Report
          </Link>
        </div>
        <div className="p-3">
          <div className="rounded-[9px] border border-line bg-subtle p-3">
            <h3 className="text-sm font-semibold text-ink">Operational Summary</h3>
            <p className="mt-1 line-clamp-4 text-sm leading-relaxed wrap-break-word whitespace-pre-line text-ink-secondary">
              {selected.operationalSummary?.trim() || "No operational summary recorded."}
            </p>
          </div>
          {narrative.length > 0 && (
            <dl className="mt-2 grid gap-2 min-[69rem]:grid-cols-2">
              {narrative.map(([label, value]) => (
                <div key={label} className="min-w-0 rounded-[9px] border border-line bg-subtle p-3">
                  <dt className="text-sm font-semibold text-ink">{label}</dt>
                  <dd className="mt-1 line-clamp-3 text-xs leading-relaxed wrap-break-word whitespace-pre-line text-ink-secondary">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      <section className={`${panel} md:col-span-2 min-[85rem]:col-span-1`}>
        <PanelHeader
          title="Report Activity"
          description="Latest version and review from the selected report."
        />
        <dl className="grid divide-y divide-line-subtle px-3.5 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <dt className="text-ink-secondary">Status</dt>
            <dd>
              <ReportStatusBadge status={selected.status} />
            </dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <dt className="text-ink-secondary">Last updated</dt>
            <dd>{formatDisplayDate(selected.updatedAt)}</dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <dt className="text-ink-secondary">Latest submitted version</dt>
            <dd>{version(selected)}</dd>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
            <dt className="text-ink-secondary">Submitted</dt>
            <dd>
              {selected.latestSubmittedVersion
                ? formatDisplayDate(selected.latestSubmittedVersion.submittedAt)
                : "Not submitted"}
            </dd>
          </div>
        </dl>
        <div className="m-3 rounded-[9px] border border-line bg-subtle p-3 text-sm">
          <h3 className="font-semibold text-ink">Latest Review</h3>
          <p className="mt-1 text-xs text-ink-secondary">
            {latestReview
              ? `${latestReview.action === "APPROVE" ? "Approved" : "Revision requested"} · ${formatDisplayDate(latestReview.reviewedAt)}`
              : "No review recorded for the latest version."}
          </p>
          {latestReview?.feedback && (
            <p className="mt-2 line-clamp-3 wrap-break-word whitespace-pre-line text-ink-secondary">
              {latestReview.feedback}
            </p>
          )}
        </div>
      </section>
    </div>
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

function ReportTable({ reports, selectedId }: { reports: ManagementReport[]; selectedId: string }) {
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
  const selected = reports.find((report) => report.id === selectedId) ?? reports[0];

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
    <section className="grid w-full min-w-0 gap-2.5 text-ink">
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

      <div aria-label="Report totals" className="grid grid-cols-2 gap-3">
        <div
          className={`${panel} flex min-h-[62px] items-center gap-3 border-brand/45 px-3 py-2 dark:bg-linear-to-br dark:from-brand/15 dark:to-elevated`}
        >
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand/10 text-brand">
            <ReportIcon />
          </span>
          <div>
            <div className="text-xs font-medium text-ink-secondary">Matching reports</div>
            <div className="text-2xl leading-tight font-bold tabular-nums">
              {loading || error ? "—" : meta.total}
            </div>
          </div>
        </div>
        <div className={`${panel} flex min-h-[62px] items-center gap-3 px-3 py-2`}>
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand/10 text-brand">
            <ReportIcon />
          </span>
          <div>
            <div className="text-xs font-medium text-ink-secondary">Reports on this page</div>
            <div className="text-2xl leading-tight font-bold tabular-nums">
              {loading || error ? "—" : reports.length}
            </div>
          </div>
        </div>
      </div>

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
      {!loading && !error && !selected && (
        <div className={panel}>
          <EmptyState title="No Reports found" message="No Management Reports match this view." />
        </div>
      )}
      {!loading && !error && selected && (
        <>
          <ReportWorkspace reports={reports} selected={selected} onSelect={setSelectedId} />
          <section className={panel}>
            <PanelHeader
              title="Report Records"
              description="Browse the full list for the applied filters."
            />
            <ReportTable reports={reports} selectedId={selected.id} />
            <Pagination meta={meta} onPageChange={setPage} disabled={loading} />
          </section>
        </>
      )}
    </section>
  );
};
