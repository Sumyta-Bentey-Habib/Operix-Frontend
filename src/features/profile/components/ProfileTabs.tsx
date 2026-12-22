"use client";

import { useRef, type KeyboardEvent, type ReactNode } from "react";
import { ClockIcon } from "@/components/icons/ClockIcon";
import { ContactsIcon } from "@/components/icons/ContactsIcon";
import { SettingsIcon } from "@/components/icons/SettingsIcon";
import { ShieldCheckIcon } from "@/components/icons/ShieldCheckIcon";

export const PROFILE_TABS = [
  { id: "overview", label: "Overview", Icon: ContactsIcon },
  { id: "security", label: "Account & Access", Icon: ShieldCheckIcon },
  { id: "preferences", label: "Preferences", Icon: SettingsIcon },
  { id: "activity", label: "Activity", Icon: ClockIcon },
] as const;

export type ProfileTabId = (typeof PROFILE_TABS)[number]["id"];

const tabClass = (isActive: boolean) =>
  "inline-flex min-h-[3.75rem] shrink-0 items-center gap-0 border-b-2 px-3 text-[12px] font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand sm:gap-2 sm:px-5 sm:text-[14px] " +
  (isActive ? "border-brand text-ink" : "border-transparent text-ink-secondary hover:text-ink");

export function ProfileTabs({
  active,
  onChange,
  panels,
}: {
  active: ProfileTabId;
  onChange: (tab: ProfileTabId) => void;
  panels: Record<ProfileTabId, ReactNode>;
}) {
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const activate = (index: number) => {
    const count = PROFILE_TABS.length;
    const next = PROFILE_TABS[(index + count) % count]!;
    onChange(next.id);
    tabRefs.current[next.id]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      activate(index + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      activate(index - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      activate(0);
    } else if (event.key === "End") {
      event.preventDefault();
      activate(PROFILE_TABS.length - 1);
    }
  };

  return (
    <div className="min-w-0">
      <div
        role="tablist"
        aria-label="Profile sections"
        className="flex min-w-0 gap-0.5 overflow-x-auto border-b border-line"
      >
        {PROFILE_TABS.map((tab, index) => {
          const isActive = tab.id === active;
          return (
            <button
              key={tab.id}
              ref={(node) => {
                tabRefs.current[tab.id] = node;
              }}
              type="button"
              role="tab"
              id={`profile-tab-${tab.id}`}
              aria-selected={isActive}
              aria-controls={`profile-panel-${tab.id}`}
              tabIndex={isActive ? 0 : -1}
              data-profile-tab={tab.id}
              className={tabClass(isActive)}
              onClick={() => onChange(tab.id)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              <span aria-hidden="true" className="hidden items-center sm:inline-flex">
                <tab.Icon size={15} />
              </span>
              {tab.label}
            </button>
          );
        })}
      </div>

      <div
        role="tabpanel"
        id={`profile-panel-${active}`}
        aria-labelledby={`profile-tab-${active}`}
        tabIndex={0}
        className="min-w-0 pt-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
      >
        {panels[active]}
      </div>
    </div>
  );
}
