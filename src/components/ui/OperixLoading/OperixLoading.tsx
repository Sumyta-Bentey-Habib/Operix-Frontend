import Image from "next/image";
import type { ReactNode } from "react";

/**
 * Operix Neon loading animation (UI-FIDELITY-P2-A).
 *
 * This is the owner's supplied `Operix Neon Logo Loading Animation.gif`, served
 * from `public/brand/` exactly as provided: not redrawn, recoloured or replaced
 * with a spinner. It is used wherever an application-level loading state is shown
 * so the product has one recognisable loading identity.
 *
 * Two details are deliberate:
 *
 * - **Reduced motion.** A GIF animates on its own and cannot be paused from CSS,
 *   so the animated frame is hidden under `prefers-reduced-motion: reduce` and a
 *   static Operix mark takes its place. No extra animation file is required.
 * - **No arbitrary delay.** The animation appears only while real work is in
 *   flight; nothing here waits to make the logo visible.
 *
 * The component is intentionally paint-only: it carries `role="status"` and
 * `aria-busy` for assistive tech and never touches fetching, auth or layout
 * ownership, so surrounding panels stay mounted while data loads.
 */
export interface OperixLoadingProps {
  /** Visible and announced status text, e.g. "Loading Dashboard...". */
  message?: string;
  /**
   * Rendered diameter of the mark, in px. Kept modest so a panel loader does not
   * push the surrounding layout around.
   */
  size?: number;
  /** Fills the height it is given, e.g. a full route boundary. */
  fullPage?: boolean;
  /** Replace the default mark; used only when a caller already has the logo. */
  fallback?: ReactNode;
  className?: string;
}

/** Shared loading status text, so every surface speaks in one voice. */
export const OPERIX_LOADING_MESSAGE = "Loading…";

export const OperixLoading = ({
  message = OPERIX_LOADING_MESSAGE,
  size = 112,
  fullPage = false,
  fallback,
  className,
}: OperixLoadingProps) => (
  <div
    role="status"
    aria-busy="true"
    aria-live="polite"
    data-operix-loading=""
    className={[
      "flex w-full flex-col items-center justify-center gap-3 text-center text-ink-secondary",
      fullPage ? "min-h-[calc(100vh-120px)]" : "min-h-[220px] flex-1",
      "px-4 py-8",
      className ?? "",
    ]
      .filter(Boolean)
      .join(" ")}
  >
    <span
      className="relative grid place-items-center overflow-hidden rounded-[22px] bg-black/95 shadow-[0_10px_30px_rgba(0,0,0,0.28)] ring-1 ring-black/10 dark:ring-white/10"
      style={{ width: size, height: size }}
    >
      {/* The owner's animated asset. Hidden only when the user asks for less motion. */}
      <Image
        src="/brand/operix-neon-loading.gif"
        alt=""
        aria-hidden="true"
        width={size}
        height={size}
        unoptimized
        loading="eager"
        className="size-full object-contain motion-reduce:hidden"
      />
      {/* Non-animated fallback: the same mark, so reduced-motion users still see
          a genuine Operix loading state rather than an empty box. */}
      {fallback ?? (
        <Image
          src="/icon.svg"
          alt=""
          aria-hidden="true"
          width={Math.round(size * 0.42)}
          height={Math.round(size * 0.42)}
          unoptimized
          className="hidden object-contain opacity-80 motion-reduce:block"
        />
      )}
    </span>
    <span data-operix-loading-message="" className="text-sm font-semibold tracking-[0.01em]">
      {message}
    </span>
  </div>
);
