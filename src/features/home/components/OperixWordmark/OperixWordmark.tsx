import React from "react";
import { LogoIcon } from "@/components/icons";
import { HOME_STRINGS } from "@/constants/home-strings";

export interface OperixWordmarkProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

/**
 * Canonical Operix brand lockup.
 *
 * Reuses the same shared LogoIcon and stacked wordmark/tagline treatment as the
 * authenticated AppSidebar brand block so the public homepage and the product
 * present the exact same identity.
 */
const ICON_SIZES = {
  sm: 26,
  md: 32,
  lg: 40,
} as const;

const WORD_CLASSES = {
  sm: "text-[16px]",
  md: "text-[20px]",
  lg: "text-[23px]",
};

const TAGLINE_CLASSES = {
  sm: "text-[7.5px] tracking-[0.13em]",
  md: "text-[9px] tracking-[0.13em]",
  lg: "text-xs tracking-[0.13em]",
};

const GAP_CLASSES = {
  sm: "gap-2",
  md: "gap-2.5",
  lg: "gap-3.5",
};

export const OperixWordmark: React.FC<OperixWordmarkProps> = ({ size = "lg", className = "" }) => (
  <span className={["inline-flex items-center", GAP_CLASSES[size], className].join(" ")}>
    <span className="shrink-0" aria-hidden="true">
      <LogoIcon size={ICON_SIZES[size]} />
    </span>
    <span className="flex min-w-0 flex-col leading-none">
      <span
        className={["truncate font-bold tracking-tight text-ink", WORD_CLASSES[size]].join(" ")}
      >
        {HOME_STRINGS.brand.wordmark}
      </span>
      <span
        aria-hidden="true"
        className={["mt-1 truncate font-semibold uppercase text-brand", TAGLINE_CLASSES[size]].join(
          " ",
        )}
      >
        {HOME_STRINGS.brand.tagline}
      </span>
    </span>
  </span>
);
