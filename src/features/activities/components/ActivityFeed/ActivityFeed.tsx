"use client";

import { useAuth } from "@/context/AuthContext";
import type { UserRole } from "@/types/auth";
import { ACTIVITY_STRINGS } from "../../constants/activity-strings";
import { getActivityErrorMessage } from "../../activity-errors";
import { useActivities } from "../../hooks/use-activities";
import type { ActivityFilterState, ActivityRecord } from "../../types/activity.types";
import { formatActivityGroupDate, getActivityDateKey } from "../../utils/activity-display";
import { ActivityFilters } from "../ActivityFilters";
import { ActivityItem } from "../ActivityItem";
import {
  ActivityEmptyState,
  ActivityErrorState,
  ActivityListSkeleton,
  ActivityPageHeader,
  ActivityPagination,
  ActivityScopePanel,
} from "./ActivityWorkspaceParts";

interface ActivityGroup {
  key: string;
  label: string;
  items: ActivityRecord[];
}

const groupActivitiesByDay = (activities: ActivityRecord[]): ActivityGroup[] => {
  const groups: ActivityGroup[] = [];

  for (const activity of activities) {
    const key = getActivityDateKey(activity.createdAt);
    const previous = groups[groups.length - 1];
    if (previous && previous.key === key) {
      previous.items.push(activity);
    } else {
      groups.push({ key, label: formatActivityGroupDate(key), items: [activity] });
    }
  }

  return groups;
};

const hasAppliedFilters = (filters: ActivityFilterState, role: UserRole): boolean =>
  Boolean(
    filters.action.trim() ||
    filters.entityType.trim() ||
    filters.from.trim() ||
    filters.to.trim() ||
    (role !== "MEMBER" && filters.actorId.trim()),
  );

export const ActivityFeed = () => {
  const { viewer } = useAuth();
  const {
    activities,
    meta,
    draftFilters,
    appliedFilters,
    filterError,
    loading,
    error,
    setPage,
    setDraftFilters,
    applyFilters,
    resetFilters,
    refresh,
  } = useActivities(viewer);

  if (!viewer) return null;

  const filteredEmpty = hasAppliedFilters(appliedFilters, viewer.role);
  const loadError = Boolean(error) && !loading;
  const groups = groupActivitiesByDay(activities);

  return (
    <section
      aria-busy={loading || undefined}
      data-activity-workspace=""
      className="@container/activity flex min-w-0 grow flex-col gap-3"
    >
      <ActivityPageHeader description={ACTIVITY_STRINGS.pageSubtitle} />

      <ActivityFilters
        viewer={viewer}
        filters={draftFilters}
        error={filterError}
        onChange={setDraftFilters}
        onApply={applyFilters}
        onReset={resetFilters}
      />

      <div className="flex min-w-0 flex-col @min-[1180px]/activity:min-h-0 @min-[1180px]/activity:flex-1">
        <div className="grid min-w-0 gap-3 @min-[1180px]/activity:min-h-0 @min-[1180px]/activity:flex-1 @min-[1180px]/activity:grid-cols-[minmax(0,1fr)_360px] @min-[1180px]/activity:grid-rows-[minmax(0,1fr)] @min-[1180px]/activity:items-stretch">
          <div className="flex min-w-0 flex-col @min-[1180px]/activity:min-h-0">
            <div
              data-activity-feed=""
              className="flex min-w-0 flex-col @min-[1180px]/activity:min-h-0 @min-[1180px]/activity:flex-1 @min-[1180px]/activity:[contain:size]"
            >
              {loading ? (
                <ActivityListSkeleton />
              ) : loadError ? (
                <ActivityErrorState
                  message={getActivityErrorMessage(error)}
                  onRetry={() => void refresh()}
                />
              ) : activities.length === 0 ? (
                <ActivityEmptyState filtered={filteredEmpty} onResetFilters={resetFilters} />
              ) : (
                <>
                  <div
                    role="region"
                    aria-label="Activity timeline"
                    tabIndex={0}
                    data-activity-list=""
                    className="min-w-0 rounded-[2px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand @min-[1180px]/activity:min-h-0 @min-[1180px]/activity:flex-1 @min-[1180px]/activity:overflow-y-auto"
                  >
                    <div className="flex min-w-0 flex-col gap-5 pr-1 pb-1">
                      {groups.map((group) => (
                        <section
                          key={group.key}
                          className="min-w-0"
                          aria-labelledby={`activity-day-${group.key}`}
                        >
                          <h2
                            id={`activity-day-${group.key}`}
                            className="m-0 mb-2.5 text-[13px] leading-snug font-semibold tracking-[-0.005em] text-ink"
                          >
                            {group.label}
                          </h2>
                          <ol
                            role="list"
                            className="@container/activity-list relative m-0 grid list-none gap-3 p-0"
                          >
                            {group.items.length > 1 ? (
                              <span
                                aria-hidden="true"
                                className="absolute top-4 bottom-4 left-[6.5px] hidden w-px bg-line @min-[720px]/activity-list:block"
                              />
                            ) : null}
                            {group.items.map((activity) => (
                              <ActivityItem key={activity.id} activity={activity} />
                            ))}
                          </ol>
                        </section>
                      ))}
                    </div>
                  </div>

                  <ActivityPagination meta={meta} onPageChange={setPage} disabled={loading} />
                </>
              )}
            </div>
          </div>

          <ActivityScopePanel
            role={viewer.role}
            meta={meta}
            appliedFilters={appliedFilters}
            loading={loading}
            hasError={loadError}
          />
        </div>
      </div>
    </section>
  );
};
