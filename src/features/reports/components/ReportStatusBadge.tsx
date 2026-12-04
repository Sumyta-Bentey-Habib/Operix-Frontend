import type { ManagementReportStatus } from "../types/report.types";

export const ReportStatusBadge = ({ status }: { status: ManagementReportStatus }) => {
  const tone = {
    DRAFT: "bg-hover text-ink-secondary",
    SUBMITTED: "bg-caution/10 text-caution",
    UNDER_REVIEW: "bg-caution/10 text-caution",
    REVISION_REQUIRED: "bg-critical/10 text-critical",
    APPROVED: "bg-positive/10 text-positive",
  }[status];

  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-xs leading-5 font-semibold whitespace-nowrap ${tone}`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
};
