import React from "react";
import Image from "next/image";

export interface PreviewShotProps {
  /** Basename under /public/previews (e.g. "dashboard" → dashboard-dark.webp). */
  name: string;
  width: number;
  height: number;
  className?: string;
  priority?: boolean;
}

/**
 * Theme-aware static screenshot of the real Operix application.
 *
 * Renders the light asset by default and the dark asset under the app's
 * data-theme="dark" / .dark switch. The image is decorative here: its parent
 * figure or section supplies the accessible description.
 */
export const PreviewShot: React.FC<PreviewShotProps> = ({
  name,
  width,
  height,
  className = "",
  priority = false,
}) => (
  <>
    <Image
      src={`/previews/${name}-light.webp`}
      alt=""
      aria-hidden="true"
      width={width}
      height={height}
      priority={priority}
      unoptimized
      data-preview-name={name}
      data-preview-theme="light"
      className={["block h-auto w-full dark:hidden", className].join(" ")}
    />
    <Image
      src={`/previews/${name}-dark.webp`}
      alt=""
      aria-hidden="true"
      width={width}
      height={height}
      priority={priority}
      unoptimized
      data-preview-name={name}
      data-preview-theme="dark"
      className={["hidden h-auto w-full dark:block", className].join(" ")}
    />
  </>
);
