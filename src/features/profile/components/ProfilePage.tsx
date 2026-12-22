"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronRightIcon } from "@/components/icons/ChevronRightIcon";
import { ErrorState } from "@/components/ui/ErrorState";
import { OperixLoading } from "@/components/ui/OperixLoading";
import { useAuth } from "@/context/AuthContext";
import { useProfile } from "../hooks/use-profile";
import type { UserProfile } from "../types/profile.types";
import { EditProfileDialog } from "./EditProfileDialog";
import { ProfileActivityPanel } from "./ProfileActivityPanel";
import { HomeGlyph } from "./profile-glyphs";
import { ProfileHero } from "./ProfileHero";
import { ProfileOverview } from "./ProfileOverview";
import { ProfilePreferencesPanel } from "./ProfilePreferencesPanel";
import { ProfileSecurityPanel } from "./ProfileSecurityPanel";
import { ProfileTabs, type ProfileTabId } from "./ProfileTabs";
import { profilePanel } from "./profile-surface";

function profileErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) return error.message;
  return "The profile could not be loaded. Please retry.";
}

/**
 * User Profile page (USER-PROFILE-F1).
 *
 * Presentation data comes from `/profile`. Authorization continues to come from
 * `/viewer/me` through AuthContext; after a self-update the identity cache is
 * refreshed through the existing `retryHydration`, which re-reads the viewer and
 * session without changing any authorization decision.
 */
export function ProfilePage() {
  const { profile, loading, error, refresh, replaceProfile } = useProfile();
  const { retryHydration, viewer } = useAuth();
  const previousViewerKeyRef = useRef<string | null>(null);

  const [activeTab, setActiveTab] = useState<ProfileTabId>(() => {
    if (typeof window === "undefined") return "overview";
    const tab = new URLSearchParams(window.location.search).get("tab");
    return tab === "access" || tab === "security" ? "security" : "overview";
  });
  const [editing, setEditing] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [activityRevision, setActivityRevision] = useState(0);

  useEffect(() => {
    if (!successMessage) return;
    const timeoutId = window.setTimeout(() => setSuccessMessage(null), 6000);
    return () => window.clearTimeout(timeoutId);
  }, [successMessage]);

  // A trusted viewer revalidation (focus/visibility or promotion detection) can
  // change role/status; reload the profile projection so the Access card follows.
  useEffect(() => {
    const nextKey = viewer ? `${viewer.role}:${viewer.status}` : null;
    if (previousViewerKeyRef.current === null) {
      previousViewerKeyRef.current = nextKey;
      return;
    }
    if (nextKey !== previousViewerKeyRef.current) {
      previousViewerKeyRef.current = nextKey;
      void refresh();
    }
  }, [refresh, viewer]);

  const handleSaved = (updated: UserProfile) => {
    replaceProfile(updated);
    setEditing(false);
    setSuccessMessage("Profile updated.");
    setActivityRevision((value) => value + 1);
    // Refresh the shared identity cache so the Utility Header name follows the
    // profile. This re-reads the viewer/session; it grants nothing new.
    void retryHydration();
  };

  return (
    <section className="@container flex w-full min-w-0 grow flex-col gap-3 lg:-mt-1">
      <nav
        aria-label="Breadcrumb"
        className="flex min-w-0 items-center gap-1.5 text-[11px] text-ink-muted"
      >
        <Link
          href="/dashboard"
          aria-label="Dashboard"
          className="inline-flex size-5 items-center justify-center rounded-[5px] text-ink-secondary hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          <HomeGlyph size={13} />
        </Link>
        <span aria-hidden="true" className="inline-flex">
          <ChevronRightIcon size={10} />
        </span>
        <span>Profile</span>
        <span aria-hidden="true" className="inline-flex">
          <ChevronRightIcon size={10} />
        </span>
        <span aria-current="page" className="font-medium text-ink-secondary">
          Profile
        </span>
      </nav>

      {loading && !profile && (
        <div className={`${profilePanel} flex min-h-[22rem] flex-1 items-center justify-center`}>
          <OperixLoading variant="section" message="Loading profile." />
        </div>
      )}

      {!loading && error && !profile && (
        <div
          className={`${profilePanel} flex min-h-[22rem] flex-1 items-center justify-center px-4`}
        >
          <ErrorState
            title="Profile could not be loaded"
            message={profileErrorMessage(error)}
            onRetry={() => void refresh()}
          />
        </div>
      )}

      {profile && (
        <>
          <ProfileHero profile={profile} onEdit={() => setEditing(true)} />

          {successMessage && (
            <div
              role="status"
              className="flex min-w-0 items-center justify-between gap-3 rounded-[9px] border border-positive/35 bg-positive/10 px-3 py-2 text-[12px] font-medium text-positive"
            >
              <span>{successMessage}</span>
              <button
                type="button"
                onClick={() => setSuccessMessage(null)}
                aria-label="Dismiss profile update notice"
                className="grid size-6 shrink-0 place-items-center rounded-[6px] text-positive hover:bg-positive/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M6 6L18 18M18 6L6 18"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>
          )}

          <ProfileTabs
            active={activeTab}
            onChange={setActiveTab}
            panels={{
              overview: <ProfileOverview profile={profile} activityRevision={activityRevision} />,
              security: (
                <ProfileSecurityPanel
                  profile={profile}
                  onPromotionApproved={() => {
                    void retryHydration();
                    void refresh();
                  }}
                />
              ),
              preferences: <ProfilePreferencesPanel />,
              activity: <ProfileActivityPanel activityRevision={activityRevision} />,
            }}
          />
        </>
      )}

      {profile && editing && (
        <EditProfileDialog
          profile={profile}
          onClose={() => setEditing(false)}
          onSaved={handleSaved}
        />
      )}
    </section>
  );
}
