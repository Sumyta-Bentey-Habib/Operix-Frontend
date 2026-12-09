import React from "react";
import { OperixLoading } from "../OperixLoading";
import styles from "./LoadingState.module.css";

export interface LoadingStateProps {
  message?: string;
  variant?: "spinner" | "skeleton" | "inline";
  rows?: number;
  fullPage?: boolean;
  className?: string;
}

/** Keep skeletons for layout placeholders, and use the branded loader for pending requests. */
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

  return (
    <OperixLoading
      message={message}
      variant={fullPage ? "fullscreen" : variant === "inline" ? "inline" : "section"}
      className={className}
    />
  );
};
