import React, { type ReactNode } from "react";

export interface PreviewFigureProps {
  alt: string;
  caption: string;
  children: ReactNode;
  className?: string;
  frameClassName?: string;
  plain?: boolean;
}

export const PreviewFigure: React.FC<PreviewFigureProps> = ({
  alt,
  caption,
  children,
  className = "",
  frameClassName = "",
  plain = false,
}) => (
  <figure className={["text-left", className].join(" ")}>
    <div
      role="img"
      aria-label={alt}
      className={[
        plain
          ? "relative"
          : "home-preview-frame relative overflow-hidden rounded-[24px] border border-line-strong/70 bg-canvas shadow-[0_36px_110px_-32px_rgba(0,0,0,0.82),0_0_78px_-36px_var(--primary-emerald-glow)] before:pointer-events-none before:absolute before:inset-x-10 before:top-0 before:z-10 before:h-px before:bg-gradient-to-r before:from-transparent before:via-line-strong before:to-transparent dark:shadow-[0_42px_120px_-30px_rgba(0,0,0,0.96),0_0_96px_-38px_var(--primary-emerald-glow)] dark:before:via-white/25",
        frameClassName,
      ].join(" ")}
    >
      <div aria-hidden="true">{children}</div>
    </div>
    <figcaption className="mt-1.5 text-[10.5px] leading-[1.25] tracking-[0.01em] text-ink-muted">
      {caption}
    </figcaption>
  </figure>
);
