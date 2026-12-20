"use client";

import React, { type CSSProperties, type ReactNode } from "react";
import { useReveal } from "../../hooks/useHomeMotion";

export interface HomeRevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  kind?: "rise" | "scale" | "left" | "right";
  threshold?: number;
  rootMargin?: string;
}

export const HomeReveal: React.FC<HomeRevealProps> = ({
  children,
  className = "",
  delay = 0,
  kind = "rise",
  threshold,
  rootMargin,
}) => {
  const { ref, state } = useReveal<HTMLDivElement>({
    ...(threshold !== undefined ? { threshold } : {}),
    ...(rootMargin !== undefined ? { rootMargin } : {}),
  });
  const style = delay > 0 ? ({ "--reveal-delay": `${delay}ms` } as CSSProperties) : undefined;

  return (
    <div
      ref={ref}
      data-reveal={state}
      data-reveal-kind={kind}
      className={["home-reveal", className].filter(Boolean).join(" ")}
      style={style}
    >
      {children}
    </div>
  );
};
