"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { CheckCircleIcon } from "@/components/icons/CheckCircleIcon";
import { ClockIcon } from "@/components/icons/ClockIcon";
import { ContactsIcon } from "@/components/icons/ContactsIcon";
import { FileDocIcon } from "@/components/icons/FileDocIcon";
import { LockIcon } from "@/components/icons/LockIcon";
import { SettingsIcon } from "@/components/icons/SettingsIcon";
import { ShieldCheckIcon } from "@/components/icons/ShieldCheckIcon";
import { OperixLoading } from "@/components/ui/OperixLoading";
import { useAuth } from "@/context/AuthContext";
import { useActivities } from "@/features/activities/hooks/use-activities";
import {
  formatActivityCode,
  getActivityActorName,
} from "@/features/activities/utils/activity-display";
import { resolveActivityTargetHref } from "@/features/activities/utils/activity-target";
import { formatActivityTimestamp, profileControl } from "./profile-surface";

const toneClass = {
  security: "border-[#818cf8]/40 bg-[#818cf8]/12 text-[#818cf8] dark:text-[#a5b4fc]",
  success: "border-positive/35 bg-positive/10 text-positive",
  info: "border-brand/35 bg-brand/10 text-brand",
  danger: "border-critical/35 bg-critical/10 text-critical",
  neutral: "border-line bg-subtle text-ink-secondary",
} as const;

const glyphFor = (action: string) => {
  const upper = action.toUpperCase();
  if (upper.includes("PROFILE_UPDATED")) {
    return { Icon: SettingsIcon, tone: toneClass.neutral };
  }
  if (upper.includes("TEAM_UPDATED") || upper.includes("TEAM_CREATED")) {
    return { Icon: ContactsIcon, tone: toneClass.info };
  }
  if (
    upper.includes("PASSWORD") ||
    upper.includes("AUTH") ||
    upper.includes("SECURITY") ||
    upper.includes("LOCK")
  ) {
    return { Icon: LockIcon, tone: toneClass.security };
  }
  if (upper.includes("APPROV") || upper.includes("SUCCESS") || upper.includes("COMPLET")) {
    return { Icon: CheckCircleIcon, tone: toneClass.success };
  }
  if (
    upper.includes("REGISTER") ||
    upper.includes("REQUEST") ||
    upper.includes("CREATE") ||
    upper.includes("SUBMIT")
  ) {
    return { Icon: FileDocIcon, tone: toneClass.info };
  }
  if (
    upper.includes("REJECT") ||
    upper.includes("CANCEL") ||
    upper.includes("DELETE") ||
    upper.includes("DENY")
  ) {
    return { Icon: ShieldCheckIcon, tone: toneClass.danger };
  }
  return { Icon: ClockIcon, tone: toneClass.neutral };
};

/**
 * Compact, read-only activity list.
 *
 * Data comes from the existing authorized `/activities` endpoint through the
 * shared hook, so the backend keeps enforcing the viewer's role and scope. The
 * profile page only changes the presentation density.
 */
export function ProfileActivityList({
  limit,
  refreshToken = 0,
}: {
  limit: number;
  refreshToken?: number;
}) {
  const { viewer } = useAuth();
  const { activities, loading, error, refresh } = useActivities(viewer, 1, limit);
  const refreshRef = useRef(refresh);

  useEffect(() => {
    refreshRef.current = refresh;
  });

  useEffect(() => {
    if (refreshToken > 0) void refreshRef.current();
  }, [refreshToken]);

  if (!viewer) return null;

  if (loading) {
    return (
      <div className="flex min-h-32 items-center justify-center">
        <OperixLoading variant="inline" message="Loading activity." />
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="grid gap-2 py-2 text-[12px] text-ink-secondary">
        <p>{error instanceof Error ? error.message : "Activity could not be loaded."}</p>
        <button type="button" className={profileControl + " w-fit"} onClick={() => void refresh()}>
          Retry
        </button>
      </div>
    );
  }

  if (activities.length === 0) {
    return (
      <div className="flex h-full min-h-48 flex-col items-center justify-center gap-2 px-4 py-8 text-center">
        <span
          aria-hidden="true"
          className="grid size-11 place-items-center rounded-full border border-line bg-subtle text-ink-secondary"
        >
          <ClockIcon size={20} />
        </span>
        <p className="text-[13px] font-semibold text-ink">No activity yet</p>
        <p className="max-w-[38ch] text-[11px] leading-relaxed text-pretty text-ink-secondary">
          Activity records appear here once your account performs an action your role is authorized
          to see.
        </p>
      </div>
    );
  }

  return (
    <ol className="relative grid min-w-0 gap-4">
      {activities.length > 1 && (
        <span
          aria-hidden="true"
          className="absolute top-10 bottom-5 left-[17px] w-px bg-line-subtle"
        />
      )}
      {activities.map((activity) => {
        const { Icon, tone } = glyphFor(activity.action);
        const href = resolveActivityTargetHref(activity);
        const title = formatActivityCode(activity.action);
        const actor = getActivityActorName(activity);

        return (
          <li
            key={activity.id}
            data-profile-activity-item=""
            className="relative flex min-w-0 gap-3"
          >
            <span
              aria-hidden="true"
              className={`relative z-10 grid size-9 shrink-0 place-items-center rounded-[10px] border ${tone}`}
            >
              <Icon size={16} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <p className="min-w-0 text-[13px] leading-snug font-semibold text-ink wrap-anywhere">
                  {href ? (
                    <Link href={href} className="hover:text-brand hover:underline">
                      {title}
                    </Link>
                  ) : (
                    title
                  )}
                </p>
                <time
                  dateTime={activity.createdAt}
                  className="shrink-0 text-[11px] tabular-nums text-ink-muted"
                >
                  {formatActivityTimestamp(activity.createdAt)}
                </time>
              </div>
              <p className="mt-0.5 text-[11px] text-pretty text-ink-secondary">
                {actor}
                <span aria-hidden="true"> · </span>
                {formatActivityCode(activity.entityType)}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
