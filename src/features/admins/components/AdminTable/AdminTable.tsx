import type { ReactNode } from "react";
import Link from "next/link";
import { formatDisplayDate } from "@/utils/date";
import type { Admin } from "../../types/admin.types";

export interface AdminTableProps {
  admins: Admin[];
  onEdit: (admin: Admin) => void;
  onChangeStatus: (admin: Admin) => void;
  emptyState?: ReactNode;
}

const actionClass =
  "inline-flex min-h-7 items-center rounded-md border border-line px-1.5 text-[11px] font-medium text-ink hover:bg-hover focus-visible:outline-2 focus-visible:outline-brand";
const statusClass: Record<Admin["status"], string> = {
  ACTIVE: "bg-positive/12 text-positive",
  INACTIVE: "bg-subtle text-ink-secondary",
  SUSPENDED: "bg-critical/12 text-critical",
};

export const AdminTable = ({ admins, onEdit, onChangeStatus, emptyState }: AdminTableProps) => (
  <div
    role="region"
    aria-label="Scrollable Admin directory"
    tabIndex={0}
    className="min-h-0 min-w-0 flex-1 overflow-auto focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand @min-[60rem]:[contain:size]"
  >
    <table
      aria-label="Admin accounts"
      className="w-full min-w-[45rem] border-collapse text-start text-xs text-ink"
    >
      <thead className="sticky top-0 z-10 border-b border-line bg-subtle text-[11px] text-ink-secondary [&_th]:px-2.5 [&_th]:py-2 [&_th]:text-start">
        <tr>
          <th scope="col">Admin</th>
          <th scope="col">Role / Designation</th>
          <th scope="col">Employee ID</th>
          <th scope="col">Last Updated</th>
          <th scope="col">Status</th>
          <th scope="col">Actions</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line-subtle [&_td]:px-2.5 [&_td]:py-2">
        {admins.map((admin) => (
          <tr key={admin.id} className="hover:bg-hover">
            <th scope="row" className="px-2.5 py-2 text-start">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  aria-hidden="true"
                  className="grid size-7 shrink-0 place-items-center rounded-full border border-brand/25 bg-brand/10 text-[10px] font-bold text-brand"
                >
                  {admin.name
                    .trim()
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((part) => part[0])
                    .join("")
                    .toUpperCase()}
                </span>
                <div className="min-w-0">
                  <span className="block font-semibold wrap-anywhere">{admin.name}</span>
                  <span className="block text-[11px] font-normal wrap-anywhere text-ink-secondary">
                    {admin.email}
                  </span>
                </div>
              </div>
            </th>
            <td>
              <span className="inline-block rounded-full border border-line bg-subtle px-1.5 py-0.5 text-[10px] font-semibold">
                Admin
              </span>
              <span className="block text-[11px] wrap-anywhere text-ink-secondary">
                {admin.designation ?? "Not set"}
              </span>
            </td>
            <td className="tabular-nums">{admin.employeeId ?? "Not set"}</td>
            <td className="whitespace-nowrap tabular-nums">
              {formatDisplayDate(admin.updatedAt || admin.createdAt)}
            </td>
            <td>
              <span
                className={
                  "rounded-full px-2 py-0.5 text-[10px] font-semibold " + statusClass[admin.status]
                }
              >
                {admin.status}
              </span>
            </td>
            <td>
              <div className="flex flex-wrap items-center gap-1 whitespace-nowrap">
                <Link className={actionClass} href={`/admins/${admin.id}`}>
                  View
                </Link>
                <button type="button" className={actionClass} onClick={() => onEdit(admin)}>
                  Edit
                </button>
                <button type="button" className={actionClass} onClick={() => onChangeStatus(admin)}>
                  Change Status
                </button>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
    {emptyState}
  </div>
);
