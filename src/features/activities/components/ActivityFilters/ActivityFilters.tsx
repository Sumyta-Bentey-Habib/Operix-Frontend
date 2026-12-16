"use client";

import type { Dispatch, SetStateAction } from "react";
import { ContactsIcon, FilterEditIcon, SearchIcon } from "@/components/icons";
import { GlideSelect, type GlideSelectOption } from "@/components/ui/GlideSelect";
import type { OperixViewer } from "@/types/auth";
import { ACTIVITY_STRINGS } from "../../constants/activity-strings";
import { ACTIVITY_ENTITY_TYPE_OPTIONS, type ActivityFilterState } from "../../types/activity.types";
import {
  FILTER_CONTROL_ACTIVE_CLASS,
  FILTER_CONTROL_CLASS,
  FILTER_INPUT_CLASS,
  PRIMARY_BUTTON_CLASS,
  SECONDARY_BUTTON_CLASS,
} from "../ActivityFeed/ActivityWorkspaceParts";
import { ActivityDateTimeFilter } from "./ActivityDateTimeFilter";

const ENTITY_TYPE_OPTIONS: GlideSelectOption[] = [
  {
    value: "",
    label: ACTIVITY_STRINGS.filters.allEntityTypes,
    textValue: ACTIVITY_STRINGS.filters.allEntityTypes,
  },
  ...ACTIVITY_ENTITY_TYPE_OPTIONS.map((entityType) => ({
    value: entityType,
    label: entityType,
    textValue: entityType,
  })),
];

export interface ActivityFiltersProps {
  viewer: OperixViewer;
  filters: ActivityFilterState;
  error: string | null;
  onChange: Dispatch<SetStateAction<ActivityFilterState>>;
  onApply: () => void;
  onReset: () => void;
}

export const ActivityFilters = ({
  viewer,
  filters,
  error,
  onChange,
  onApply,
  onReset,
}: ActivityFiltersProps) => {
  const showActorFilter = viewer.role !== "MEMBER";

  return (
    <form
      data-activity-filters=""
      className="flex min-w-0 shrink-0 flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        onApply();
      }}
    >
      <div
        role="group"
        aria-label={ACTIVITY_STRINGS.filters.groupLabel}
        className="flex min-w-0 flex-wrap items-center gap-2"
      >
        <GlideSelect
          options={ENTITY_TYPE_OPTIONS}
          value={filters.entityType}
          onChange={(value) => onChange((current) => ({ ...current, entityType: value }))}
          ariaLabel={ACTIVITY_STRINGS.filters.entityTypeLabel}
          leadingIcon={<FilterEditIcon size={15} />}
          active={Boolean(filters.entityType)}
          size="md"
          menuWidth={200}
          className="w-full sm:w-auto"
          triggerClassName="w-full sm:w-[176px]"
        />

        <label
          className={`${FILTER_CONTROL_CLASS} w-full sm:w-auto sm:flex-1 sm:basis-[150px] ${
            filters.action.trim() ? FILTER_CONTROL_ACTIVE_CLASS : ""
          }`}
        >
          <SearchIcon size={15} className="shrink-0 text-ink-muted" />
          <span className="sr-only">{ACTIVITY_STRINGS.filters.exactActionLabel}</span>
          <input
            className={FILTER_INPUT_CLASS}
            placeholder={ACTIVITY_STRINGS.filters.exactActionPlaceholder}
            value={filters.action}
            onChange={(event) =>
              onChange((current) => ({ ...current, action: event.target.value }))
            }
          />
        </label>

        {showActorFilter && (
          <label
            className={`${FILTER_CONTROL_CLASS} w-full sm:w-auto sm:flex-1 sm:basis-[150px] ${
              filters.actorId.trim() ? FILTER_CONTROL_ACTIVE_CLASS : ""
            }`}
          >
            <ContactsIcon size={15} className="shrink-0 text-ink-muted" />
            <span className="sr-only">{ACTIVITY_STRINGS.filters.actorReferenceLabel}</span>
            <input
              className={FILTER_INPUT_CLASS}
              placeholder={ACTIVITY_STRINGS.filters.actorReferencePlaceholder}
              value={filters.actorId}
              onChange={(event) =>
                onChange((current) => ({ ...current, actorId: event.target.value }))
              }
            />
          </label>
        )}

        <ActivityDateTimeFilter
          label={ACTIVITY_STRINGS.filters.fromLabel}
          value={filters.from}
          onChange={(value) => onChange((current) => ({ ...current, from: value }))}
        />

        <ActivityDateTimeFilter
          label={ACTIVITY_STRINGS.filters.toLabel}
          value={filters.to}
          onChange={(value) => onChange((current) => ({ ...current, to: value }))}
        />

        <div className="flex w-full shrink-0 items-center gap-2 sm:ml-auto sm:w-auto">
          <button className={`${PRIMARY_BUTTON_CLASS} flex-1 sm:flex-none`} type="submit">
            {ACTIVITY_STRINGS.filters.apply}
          </button>
          <button
            className={`${SECONDARY_BUTTON_CLASS} flex-1 sm:flex-none`}
            type="button"
            onClick={onReset}
          >
            {ACTIVITY_STRINGS.filters.reset}
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-[10px] border border-critical/30 bg-critical/10 px-3 py-2"
        >
          <span
            aria-hidden="true"
            className="inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-critical text-[10px] font-bold text-ink-inverse"
          >
            !
          </span>
          <p className="m-0 text-[11.5px] leading-snug font-medium text-critical">{error}</p>
        </div>
      )}
    </form>
  );
};
