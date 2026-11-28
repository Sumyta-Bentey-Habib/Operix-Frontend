"use client";

import React from "react";
import styles from "./DashboardHeader.module.css";
import { APP_STRINGS } from "@/constants/strings";
import { useAuth } from "@/context/AuthContext";

export interface DashboardHeaderProps {
  className?: string;
}

/**
 * Dashboard welcome header.
 *
 * The former date-range picker was hardcoded to a finished period and filtered
 * no data, so it was removed rather than left as a misleading control. Real
 * period selection lives in the Completion Trends 7/30/90 selector.
 *
 * Identity comes only from the authenticated profile. UI-D03-A removed the
 * `viewer.userId` fallback that could briefly print a raw identifier as the
 * user's name before the profile hydrated; the heading now shows a neutral
 * skeleton plus a screen-reader "Loading profile" message until the name is
 * available.
 */
export const DashboardHeader: React.FC<DashboardHeaderProps> = ({ className }) => {
  const { profile } = useAuth();
  const displayName = profile?.name?.trim() || null;
  const isIdentityReady = displayName !== null;

  const containerClassName = className
    ? `${styles.headerContainer} ${className}`
    : styles.headerContainer;

  return (
    <div className={containerClassName}>
      <h1 className={styles.welcomeTitle} aria-busy={isIdentityReady ? undefined : true}>
        {APP_STRINGS.welcomePrefix}{" "}
        {isIdentityReady ? (
          displayName
        ) : (
          <>
            <span
              aria-hidden="true"
              className="inline-block h-[0.85em] w-40 animate-pulse rounded bg-neutral-200 align-middle motion-reduce:animate-none dark:bg-neutral-800"
            />
            <span className="sr-only">Loading profile</span>
          </>
        )}
      </h1>
    </div>
  );
};
