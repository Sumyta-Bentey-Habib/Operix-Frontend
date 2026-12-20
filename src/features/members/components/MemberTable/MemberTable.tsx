import Link from "next/link";
import type { OperixViewer, UserStatus } from "@/types/auth";
import { formatDisplayDate } from "@/utils/date";
import type { Member } from "../../types/member.types";

export interface MemberTableProps {
  members: Member[];
  viewer: OperixViewer;
  onEdit: (member: Member) => void;
  onChangeStatus: (member: Member) => void;
}

const headings = ["Member", "Role", "Employee ID", "Designation", "Status", "Created", "Actions"];
const action =
  "inline-flex min-h-8 items-center rounded-[7px] border border-line bg-subtle px-2 text-xs font-semibold text-ink hover:border-line-strong hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand";
const badge = "inline-flex rounded-[7px] px-2.5 py-1 text-xs font-semibold whitespace-nowrap";
const statusTone: Record<UserStatus, string> = {
  ACTIVE: "bg-positive/15 text-positive",
  INACTIVE: "bg-caution/15 text-caution",
  SUSPENDED: "bg-critical/15 text-critical",
};
const statusLabel: Record<UserStatus, string> = {
  ACTIVE: "Active",
  INACTIVE: "Inactive",
  SUSPENDED: "Suspended",
};

export const MemberTable = ({ members, viewer, onEdit, onChangeStatus }: MemberTableProps) => {
  const canChangeStatus = viewer.role === "SUPER_ADMIN";

  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Scrollable Member directory"
      className="min-w-0 overflow-x-auto rounded-t-[10px] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
    >
      <table className="w-full min-w-[49rem] border-collapse text-left text-sm">
        <caption className="sr-only">Members in the current directory view</caption>
        <thead className="border-b border-line bg-subtle text-[13px] whitespace-nowrap text-ink">
          <tr>
            {headings.map((heading) => (
              <th
                key={heading}
                scope="col"
                className="h-[42px] px-2 font-semibold first:ps-4 @min-[76rem]:px-3"
              >
                {heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line-subtle">
          {members.map((member) => {
            const initials = member.name
              .trim()
              .split(/\s+/)
              .slice(0, 2)
              .map((part) => part[0] ?? "")
              .join("")
              .toUpperCase();
            return (
              <tr
                key={member.id}
                className="h-[58px] hover:bg-hover focus-within:bg-hover [&>td]:px-2 [&>td]:py-2 @min-[76rem]:[&>td]:px-3 [&>th]:py-2 [&>th]:ps-4 [&>th]:pe-2 @min-[76rem]:[&>th]:pe-3 hover:[&>th]:shadow-[inset_2px_0_0_var(--color-brand)] focus-within:[&>th]:shadow-[inset_2px_0_0_var(--color-brand)]"
              >
                <th scope="row" className="min-w-44 max-w-64 font-normal">
                  <div className="flex items-center gap-2.5">
                    <span
                      aria-hidden="true"
                      className="grid size-[38px] shrink-0 place-items-center rounded-full border border-brand/30 bg-brand/15 text-[13px] font-semibold text-brand"
                    >
                      {initials}
                    </span>
                    <div className="min-w-0">
                      <span className="block text-[0.9rem] leading-tight font-semibold wrap-anywhere text-ink">
                        {member.name}
                      </span>
                      <span className="mt-0.5 block text-xs leading-tight wrap-anywhere text-ink-secondary">
                        {member.email}
                      </span>
                    </div>
                  </div>
                </th>
                <td>
                  <span className={`${badge} bg-hover text-ink`}>
                    {member.role === "MEMBER" ? "Member" : member.role}
                  </span>
                </td>
                <td className="text-[13px] whitespace-nowrap tabular-nums text-ink">
                  {member.employeeId ?? "Not set"}
                </td>
                <td className="max-w-44 text-[13px] wrap-anywhere text-ink">
                  {member.designation ?? "Not set"}
                </td>
                <td>
                  <span className={`${badge} ${statusTone[member.status]}`}>
                    {statusLabel[member.status]}
                  </span>
                </td>
                <td className="text-[13px] whitespace-nowrap tabular-nums text-ink-secondary">
                  {formatDisplayDate(member.createdAt)}
                </td>
                <td>
                  <div className="flex items-center gap-1 whitespace-nowrap">
                    <Link className={action} href={`/members/${member.id}`}>
                      View
                    </Link>
                    <button type="button" className={action} onClick={() => onEdit(member)}>
                      Edit
                    </button>
                    {canChangeStatus && (
                      <button
                        type="button"
                        className={action}
                        onClick={() => onChangeStatus(member)}
                      >
                        Change Status
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
