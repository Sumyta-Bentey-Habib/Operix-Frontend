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
      className="w-full border-collapse text-sm text-ink"
      aria-label={aria.memberPerformanceTable}
    >
      <thead className="border-b border-line bg-subtle text-xs text-ink-secondary [&_th]:px-3 [&_th]:py-2.5">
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
            className="hover:bg-hover [&>th]:px-3 [&>td]:px-3 [&>th]:py-2.5 [&>td]:py-2.5"
          >
            <th scope="row" className="min-w-48 max-w-64 text-start font-normal">
              <div className="flex items-start gap-2.5">
                <span
                  className="grid size-8 shrink-0 place-items-center rounded-full bg-brand-soft text-xs font-semibold text-ink"
                  aria-hidden="true"
                >
                  {getInitials(member.name)}
                </span>
                <div className="grid min-w-0 gap-1">
                  <span className="font-semibold wrap-anywhere">{member.name}</span>
                  <div className="flex flex-wrap gap-x-1.5 gap-y-0.5 text-xs text-ink-secondary">
                    <span>{member.employeeId || badges.noMetadata}</span>
                    {member.designation && <span>• {member.designation}</span>}
                  </div>
                </div>
              </div>
            </th>
            <td className="min-w-28 max-w-40">
              <span className="inline-block rounded-md border border-line bg-subtle px-2 py-0.5 text-xs text-ink-secondary wrap-anywhere">
                {member.teamName || badges.unassigned}
              </span>
            </td>
            <td className="whitespace-nowrap">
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
                className="inline-flex min-h-11 items-center rounded-lg border border-line px-3 text-xs font-semibold hover:bg-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand"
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
