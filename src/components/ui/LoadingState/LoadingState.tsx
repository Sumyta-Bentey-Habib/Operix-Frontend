import React from "react";
import { OperixLoading } from "../OperixLoading";
import styles from "./LoadingState.module.css";

export interface LoadingStateProps {
  message?: string;
  variant?: "spinner" | "skeleton";
  rows?: number;
  fullPage?: boolean;
  className?: string;
}

/**
 * Shared loading surface.
 *
 * UI-FIDELITY-P2-A: the animated branch is no longer the bespoke two-ring
 * spinner. Every application loading state now shows the owner's Operix Neon logo
 * animation through `OperixLoading`, so Dashboard, Tasks, KPI, Teams and every
 * other screen speak the same loading language. The skeleton variant is unchanged
 * and still uses this module's shimmer rows, because a skeleton is a layout
 * placeholder rather than an activity indicator.
 *
 * Only the presentation changed. `role="status"`, the message, and the distinction
 * between loading / empty / error are all preserved, so no data-loading semantics
 * moved.
 */
export const LoadingState = ({
  message = "Loading...",
  variant = "spinner",
  rows = 4,
  fullPage = false,
  className,
}: LoadingStateProps) => {
  if (variant === "skeleton") {
    return (
      <div className={styles.skeletonContainer} role="status" aria-label={message}>
        <div className={styles.skeletonHeader} />
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className={styles.skeletonRow} />
        ))}
      </div>
    );
  }

  return <OperixLoading message={message} fullPage={fullPage} className={className} />;
};
