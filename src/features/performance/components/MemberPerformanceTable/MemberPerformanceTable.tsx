"use client";

import React from "react";
import Link from "next/link";
import { UserStatusBadge } from "@/features/user-management";
import type { MemberPerformanceSummary } from "../../types/performance.types";
import { formatAverageMinutes, formatNumber, formatRate } from "../../utils/performance-format";
import { PERFORMANCE_TABLE_STRINGS } from "../../utils/performance-strings";

const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "MB";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

export interface MemberPerformanceTableProps {
  members: MemberPerformanceSummary[];
}

const { columns, badges, actions, aria } = PERFORMANCE_TABLE_STRINGS;
const metricClass = "whitespace-nowrap text-end tabular-nums";

export const MemberPerformanceTable: React.FC<MemberPerformanceTableProps> = ({ members }) => (
  <div
    className="min-w-0 overflow-x-auto border-y border-line focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
    tabIndex={0}
    role="region"
    aria-label="Scrollable member performance results"
  >
    <table
      className="w-full min-w-[56rem] border-collapse text-[13px] text-ink"
      aria-label={aria.memberPerformanceTable}
    >
      <thead className="border-b border-line bg-subtle text-[11px] leading-tight text-ink-secondary [&_th]:h-[34px] [&_th]:px-1.5 [&_th]:py-1 [&_th]:font-semibold [&_th:first-child]:ps-3 [&_th:last-child]:pe-3">
        <tr>
          <th scope="col" className="text-start">
            {columns.member}
          </th>
          <th scope="col" className="text-start">
            {columns.team}
          </th>
          <th scope="col" className="text-start">
            {columns.status}
          </th>
          <th scope="col" className="text-end">
            {columns.completedEligible}
          </th>
          <th scope="col" className="text-end">
            {columns.completionRate}
          </th>
          <th scope="col" className="text-end">
            {columns.onTimeRate}
          </th>
          <th scope="col" className="text-end">
            {columns.avgCompletion}
          </th>
          <th scope="col" className="text-end">
            {columns.activeTasks}
          </th>
          <th scope="col" className="text-end">
            {columns.overdue}
          </th>
          <th scope="col" className="text-end">
            {columns.revisions}
          </th>
          <th scope="col" className="text-start">
            {columns.actions}
          </th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line-subtle">
        {members.map(({ member, performance, workload }) => (
          <tr
            key={member.id}
            className="hover:bg-hover focus-within:bg-hover [&>td]:px-1.5 [&>td]:py-1 [&>th]:py-1 [&>th]:ps-3 [&>th]:pe-1.5 [&>td:last-child]:pe-3"
          >
            <th scope="row" className="min-w-40 max-w-56 text-start font-normal">
              <div className="flex items-center gap-2">
                <span
                  className="grid size-7 shrink-0 place-items-center rounded-full border border-brand/30 bg-brand/15 text-[11px] font-semibold text-brand"
                  aria-hidden="true"
                >
                  {getInitials(member.name)}
                </span>
                <div className="grid min-w-0 gap-0.5 leading-tight">
                  <span className="font-semibold wrap-anywhere">{member.name}</span>
                  <div className="flex flex-wrap gap-x-1.5 text-[11px] text-ink-secondary">
                    <span>{member.employeeId || badges.noMetadata}</span>
                    {member.designation && <span>• {member.designation}</span>}
                  </div>
                </div>
              </div>
            </th>
            <td className="min-w-24 max-w-36">
              <span className="inline-block rounded-[7px] border border-line bg-subtle px-2 py-0.5 text-[11px] leading-tight text-ink wrap-break-word">
                {member.teamName || badges.unassigned}
              </span>
            </td>
            <td className="whitespace-nowrap [&>span]:px-2! [&>span]:py-0.5! [&>span]:text-[10px]!">
              <UserStatusBadge status={member.status} />
            </td>
            <td className={metricClass}>
              {formatNumber(performance.completedTasks)} / {formatNumber(performance.eligibleTasks)}
            </td>
            <td className={metricClass}>{formatRate(performance.completionRate)}</td>
            <td className={metricClass}>{formatRate(performance.onTimeRate)}</td>
            <td className={metricClass}>
              {formatAverageMinutes(performance.averageCompletionMinutes)}
            </td>
            <td className={metricClass}>{formatNumber(workload.activeTasks)}</td>
            <td className={metricClass}>{formatNumber(workload.overdueTasks)}</td>
            <td className={metricClass}>{formatNumber(performance.revisionCount)}</td>
            <td>
              <Link
                className="inline-flex min-h-8 items-center rounded-[7px] border border-line bg-subtle px-2.5 text-xs font-semibold hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
                href={`/kpi/members/${member.id}`}
              >
                {actions.view}
              </Link>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
