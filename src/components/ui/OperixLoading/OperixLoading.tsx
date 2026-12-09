import { useId } from "react";
import { LogoIcon } from "@/components/icons/LogoIcon";

export type OperixLoadingVariant = "fullscreen" | "section" | "inline";

export interface OperixLoadingProps {
  message?: string;
  variant?: OperixLoadingVariant;
  className?: string;
}

export const OPERIX_LOADING_MESSAGE = "Loading…";

const layout: Record<OperixLoadingVariant, string> = {
  fullscreen:
    "flex min-h-dvh w-full flex-col items-center justify-center gap-3 px-4 py-6 text-center",
  section:
    "flex min-h-48 w-full flex-1 flex-col items-center justify-center gap-2 px-4 py-4 text-center",
  inline: "inline-flex min-w-0 shrink-0 items-center gap-2",
};

const art: Record<Exclude<OperixLoadingVariant, "inline">, string> = {
  fullscreen: "w-52 sm:w-64",
  section: "w-36 sm:w-40",
};

function NeonArtwork({ variant }: { variant: "fullscreen" | "section" }) {
  const id = useId();
  const halo = id + "-halo";
  const beam = id + "-beam";
  const ribbon = id + "-ribbon";
  const shimmer = id + "-shimmer";

  return (
    <svg
      data-operix-loading-graphic=""
      aria-hidden="true"
      viewBox="0 0 256 210"
      className={
        art[variant] +
        " h-auto max-w-full overflow-visible starting:opacity-0 motion-safe:transition-opacity motion-safe:duration-150"
      }
    >
      <defs>
        <radialGradient id={halo}>
          <stop offset="24%" stopColor="#ff303c" stopOpacity=".64" />
          <stop offset="63%" stopColor="#ec112b" stopOpacity=".22" />
          <stop offset="100%" stopColor="#d40922" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={beam} gradientUnits="userSpaceOnUse" x1="59" x2="197" y1="0" y2="0">
          <stop stopColor="#f92239" stopOpacity="0" />
          <stop offset="25%" stopColor="#f92239" />
          <stop offset="60%" stopColor="#ff6670" />
          <stop offset="82%" stopColor="#ff3449" />
          <stop offset="100%" stopColor="#f92239" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={ribbon} x2="0%" y2="100%">
          <stop stopColor="#fb263f" stopOpacity=".12" />
          <stop offset="45%" stopColor="#f11737" stopOpacity=".62" />
          <stop offset="100%" stopColor="#d00021" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={shimmer}>
          <stop stopColor="#ff233e" stopOpacity="0" />
          <stop offset="58%" stopColor="#ff334c" stopOpacity=".85" />
          <stop offset="100%" stopColor="#ff233e" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g className="motion-safe:animate-pulse motion-safe:[animation-duration:3s]">
        <circle cx="128" cy="57" r="67" fill={`url(#${halo})`} />
        <circle cx="128" cy="57" r="46" className="fill-none stroke-red-500/30" />
        <circle cx="128" cy="57" r="55" className="fill-none stroke-red-500/15" />
      </g>
      <svg x="92" y="21" width="72" height="72" viewBox="0 0 72 72">
        <LogoIcon size={72} />
      </svg>
      <circle cx="128" cy="57" r="35.5" className="fill-none stroke-red-400/70" />
      <text x="128" y="135" textAnchor="middle" className="fill-ink text-[42px] font-bold">
        Operix
      </text>
      <g className="motion-safe:animate-pulse">
        <path
          d="M59 151H197"
          stroke={`url(#${beam})`}
          strokeWidth="10"
          opacity=".22"
          strokeLinecap="round"
        />
        <path d="M59 151H197" stroke={`url(#${beam})`} strokeWidth="3" strokeLinecap="round" />
      </g>
      <path
        d="M0 180C41 188 70 208 112 196S201 158 256 176V202C213 179 169 198 126 206S45 211 0 196Z"
        fill={`url(#${ribbon})`}
      />
      <g className="[transform-box:fill-box] motion-safe:animate-bounce motion-safe:[animation-duration:5s]">
        <path
          d="M0 181C46 191 72 210 113 196S203 160 256 175M0 192C45 194 73 208 119 202S205 171 256 188"
          fill="none"
          stroke={`url(#${shimmer})`}
          strokeWidth="1.5"
        />
        <path
          d="M20 203C79 218 123 200 159 188S223 172 249 177"
          fill="none"
          stroke={`url(#${beam})`}
          strokeWidth="1.25"
          opacity=".8"
        />
      </g>
    </svg>
  );
}

export const OperixLoading = ({
  message = OPERIX_LOADING_MESSAGE,
  variant = "section",
  className,
}: OperixLoadingProps) => (
  <div
    role="status"
    data-operix-loading=""
    data-operix-loading-variant={variant}
    className={[layout[variant], "text-ink-secondary", className].filter(Boolean).join(" ")}
  >
    {variant === "inline" ? (
      <span
        aria-hidden="true"
        data-operix-loading-graphic=""
        className="relative grid size-5 shrink-0 place-items-center"
      >
        <span className="absolute -inset-0.5 rounded-full bg-brand/20 motion-safe:animate-pulse" />
        <LogoIcon
          size={20}
          className="relative motion-safe:animate-pulse motion-safe:[animation-duration:2.4s]"
        />
      </span>
    ) : (
      <NeonArtwork variant={variant} />
    )}
    <span
      data-operix-loading-message=""
      className={variant === "inline" ? "text-xs font-medium" : "text-sm font-semibold"}
    >
      {message}
    </span>
  </div>
);
