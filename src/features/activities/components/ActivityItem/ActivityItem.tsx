import Link from "next/link";
import {
  ArrowUpRightIcon,
  CheckCircleIcon,
  ClockIcon,
  ContactsIcon,
  FileDocIcon,
  LockIcon,
  ReportsIcon,
  ShieldCheckIcon,
  TodoIcon,
} from "@/components/icons";
import { ACTIVITY_STRINGS } from "../../constants/activity-strings";
import type { ActivityRecord } from "../../types/activity.types";
import {
  formatActivityCode,
  formatActivityDate,
  formatActivityTime,
  getActivityActorName,
  getActivityInitials,
} from "../../utils/activity-display";
import { resolveActivityTargetHref } from "../../utils/activity-target";
import { ActivityMetadata } from "../ActivityMetadata";
import { CARD_CLASS, FOCUS_RING, InventoryBoxIcon } from "../ActivityFeed/ActivityWorkspaceParts";

type ActivityTone = "positive" | "caution" | "critical" | "neutral";

const TONE_CLASS: Readonly<Record<ActivityTone, string>> = {
  positive: "border-positive/25 bg-positive/10 text-positive",
  caution: "border-caution/25 bg-caution/10 text-caution",
  critical: "border-critical/25 bg-critical/10 text-critical",
  neutral: "border-line bg-subtle text-ink-secondary",
};

const getActivityPresentation = (activity: ActivityRecord) => {
  const upper = activity.action.toUpperCase();
  const entityType = activity.entityType.toUpperCase();

  if (/PASSWORD|AUTH|SECURITY|LOCK|SESSION|SETUP_RESENT/.test(upper)) {
    return { Icon: LockIcon, tone: "neutral" as const };
  }
  if (/REJECT|DENY|CANCEL|DELETE|REVOKE|PURGE|FAILED|BLOCKED|_REMOVED/.test(upper)) {
    return { Icon: ShieldCheckIcon, tone: "critical" as const };
  }
  if (/REVISION/.test(upper)) {
    return { Icon: ClockIcon, tone: "caution" as const };
  }
  if (/APPROV|COMPLET|SUCCESS|ACTIVATED|ENABLED/.test(upper)) {
    return { Icon: CheckCircleIcon, tone: "positive" as const };
  }
  if (/INVENTORY|STOCK|ADJUST|RETURNED/.test(upper) || entityType.startsWith("INVENTORY_")) {
    return { Icon: InventoryBoxIcon, tone: "caution" as const };
  }
  if (/REPORT/.test(upper) || entityType === "REPORT") {
    return { Icon: ReportsIcon, tone: "neutral" as const };
  }
  if (/(^|_)TASK(_|$)/.test(upper) || entityType === "TASK" || entityType === "TASK_RECURRENCE") {
    return { Icon: TodoIcon, tone: "neutral" as const };
  }
  if (/IMPORT|DOCUMENT|FILE|UPLOAD|ATTACH|EXPORT/.test(upper) || entityType === "IMPORT") {
    return { Icon: FileDocIcon, tone: "neutral" as const };
  }
  if (
    /REGISTER|TEAM|MEMBER|ADMIN|PROFILE|REQUEST/.test(upper) ||
    entityType === "USER" ||
    entityType === "TEAM" ||
    entityType === "REGISTRATION_REQUEST"
  ) {
    return { Icon: ContactsIcon, tone: "neutral" as const };
  }
  return { Icon: ClockIcon, tone: "neutral" as const };
};

const hasRenderableMetadata = (metadata: ActivityRecord["metadata"]): boolean => {
  if (metadata === null) return false;
  if (typeof metadata === "object" && !Array.isArray(metadata)) {
    return Object.keys(metadata).length > 0;
  }
  return true;
};

export const ActivityItem = ({ activity }: { activity: ActivityRecord }) => {
  const actorName = getActivityActorName(activity);
  const initials = getActivityInitials(actorName);
  const targetHref = resolveActivityTargetHref(activity);
  const { Icon, tone } = getActivityPresentation(activity);
  const toneClass = TONE_CLASS[tone];
  const timeLabel = formatActivityTime(activity.createdAt);
  const dateLabel = formatActivityDate(activity.createdAt);
  const parsedDate = new Date(activity.createdAt);
  const dateTimeAttr = Number.isNaN(parsedDate.getTime()) ? undefined : activity.createdAt;
  const metadataVisible = hasRenderableMetadata(activity.metadata);

  return (
    <li
      data-activity-row=""
      className="relative grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 @min-[720px]/activity-list:grid-cols-[14px_82px_36px_minmax(0,1fr)] @min-[720px]/activity-list:gap-x-3"
    >
      <span
        aria-hidden="true"
        className="hidden justify-center pt-4 @min-[720px]/activity-list:flex"
      >
        <span className="mt-0.5 size-3 shrink-0 rounded-full border-2 border-brand bg-elevated" />
      </span>

      <div className="hidden min-w-0 pt-3 @min-[720px]/activity-list:block">
        <time
          dateTime={dateTimeAttr}
          title={`${dateLabel}, ${timeLabel}`}
          className="block text-[12px] leading-tight font-semibold text-ink tabular-nums"
        >
          {timeLabel}
        </time>
        <span className="mt-1 block text-[10px] leading-tight text-ink-muted tabular-nums">
          {dateLabel}
        </span>
      </div>

      <span
        aria-hidden="true"
        className={`hidden size-9 shrink-0 items-center justify-center rounded-full border @min-[720px]/activity-list:flex ${toneClass}`}
      >
        <Icon size={16} />
      </span>

      <article
        className={`${CARD_CLASS} min-w-0 bg-linear-to-br from-elevated to-subtle p-3.5 transition-colors motion-reduce:transition-none hover:border-line-strong @min-[720px]/activity-list:p-4`}
      >
        <div className="flex min-w-0 flex-wrap items-start gap-x-3 gap-y-2">
          <div className="flex min-w-0 flex-1 basis-[240px] items-start gap-3">
            <span
              aria-hidden="true"
              className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-subtle text-[11px] font-bold tracking-[0.02em] text-ink"
            >
              {initials}
            </span>

            <div className="min-w-0 flex-1">
              <h3
                title={activity.action}
                className="m-0 text-[14px] leading-snug font-semibold tracking-[-0.01em] break-words text-ink [overflow-wrap:anywhere]"
              >
                {formatActivityCode(activity.action)}
              </h3>

              <p className="m-0 mt-0.5 flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[11.5px] leading-snug text-ink-secondary">
                <span className="font-semibold text-ink">{actorName}</span>
                <span className="inline-flex min-w-0 flex-wrap items-center gap-x-1 text-[10.5px] text-ink-muted @min-[720px]/activity-list:hidden">
                  <span aria-hidden="true">·</span>
                  <time dateTime={dateTimeAttr} title={`${dateLabel}, ${timeLabel}`}>
                    {timeLabel} · {dateLabel}
                  </time>
                </span>
              </p>

              {activity.entityId || metadataVisible ? (
                <div className="mt-2 flex min-w-0 flex-wrap items-center gap-1.5">
                  {activity.entityId ? (
                    <span
                      data-activity-entity-id=""
                      className="inline-flex min-w-0 max-w-full items-start gap-1 rounded-[8px] border border-line bg-subtle px-2 py-1 text-[10.5px] leading-snug text-ink-secondary"
                    >
                      <span aria-hidden="true" className="shrink-0 font-semibold text-ink-muted">
                        #
                      </span>
                      <span className="min-w-0 font-mono break-all">{activity.entityId}</span>
                    </span>
                  ) : null}
                  {metadataVisible ? <ActivityMetadata metadata={activity.metadata} /> : null}
                </div>
              ) : null}
            </div>
          </div>

          <div className="ml-auto flex min-w-0 shrink-0 flex-col items-end gap-1">
            <span
              data-activity-category={activity.entityType}
              className={`inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10.5px] leading-4 font-semibold ${toneClass}`}
            >
              <span aria-hidden="true" className="inline-flex shrink-0">
                <Icon size={12} />
              </span>
              <span className="min-w-0 break-words [overflow-wrap:anywhere]">
                {activity.entityType}
              </span>
            </span>

            {targetHref ? (
              <Link
                href={targetHref}
                data-activity-target-link=""
                className={`inline-flex shrink-0 items-center gap-1 rounded-[7px] px-1 py-0.5 text-[10.5px] font-semibold text-brand transition-colors hover:text-brand-hover motion-reduce:transition-none ${FOCUS_RING}`}
              >
                <span>{ACTIVITY_STRINGS.item.viewTarget}</span>
                <span aria-hidden="true" className="inline-flex">
                  <ArrowUpRightIcon size={12} />
                </span>
              </Link>
            ) : null}
          </div>
        </div>
      </article>
    </li>
  );
};
