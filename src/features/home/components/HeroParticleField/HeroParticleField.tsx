"use client";

import React, { useEffect, useState, type CSSProperties } from "react";
import { ParticleRays } from "../ParticleRays/ParticleRays";

interface RayPalette {
  color: string;
  particleColor: string;
  lightMode: boolean;
}

export const HeroParticleField: React.FC<{ horizon?: number; className?: string }> = ({
  horizon = 0.52,
  className = "",
}) => {
  const [palette, setPalette] = useState<RayPalette | null>(null);
  const [canvasReady, setCanvasReady] = useState(false);
  const horizonPercent = Math.round(horizon * 10000) / 100;

  useEffect(() => {
    const readPalette = () => {
      const styles = getComputedStyle(document.documentElement);
      const color = styles.getPropertyValue("--primary-emerald").trim();
      const particleColor = styles.getPropertyValue("--primary-emerald-hover").trim();
      const lightMode = document.documentElement.getAttribute("data-theme") !== "dark";
      if (color && particleColor) {
        setPalette({ color, particleColor, lightMode });
      }
    };

    readPalette();
    const observer = new MutationObserver(readPalette);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme", "class"],
    });
    return () => observer.disconnect();
  }, []);

  const fieldStyle = {
    "--hero-horizon": `${horizonPercent}%`,
  } as CSSProperties;

  return (
    <div
      aria-hidden="true"
      data-home-particle-field="true"
      style={fieldStyle}
      className={[
        "pointer-events-none absolute inset-0 select-none overflow-hidden",
        className,
      ].join(" ")}
    >
      {/* Static fallback: visible before hydration, under reduced motion and
          whenever WebGL2 is unavailable. Mirrors the two-emitter composition. */}
      <div
        data-home-particle-fallback="true"
        className={[
          "absolute inset-0 transition-opacity duration-700",
          canvasReady ? "opacity-0" : "opacity-80 dark:opacity-90",
        ].join(" ")}
        style={{
          backgroundImage: [
            "radial-gradient(ellipse 30% 46% at 30.8% var(--hero-horizon), color-mix(in srgb, var(--primary-emerald) 28%, transparent) 0%, transparent 66%)",
            "radial-gradient(ellipse 30% 46% at 69.2% var(--hero-horizon), color-mix(in srgb, var(--primary-emerald) 28%, transparent) 0%, transparent 66%)",
            "radial-gradient(ellipse 56% 26% at 50% var(--hero-horizon), color-mix(in srgb, var(--primary-emerald) 20%, transparent) 0%, transparent 72%)",
            "linear-gradient(103deg, transparent 8%, color-mix(in srgb, var(--primary-emerald) 13%, transparent) 30.8%, transparent 48%)",
            "linear-gradient(257deg, transparent 8%, color-mix(in srgb, var(--primary-emerald) 13%, transparent) 30.8%, transparent 48%)",
          ].join(", "),
          maskImage:
            "linear-gradient(to bottom, black 0%, black 68%, rgba(0,0,0,0.5) 88%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, black 0%, black 68%, rgba(0,0,0,0.5) 88%, transparent 100%)",
        }}
      />

      {/* React Bits Particle Rays, adapted with dual horizon emitters so rays
          fan up and outward while the headline band stays predominantly black. */}
      {palette && (
        <ParticleRays
          color={palette.color}
          particleColor={palette.particleColor}
          lightMode={palette.lightMode}
          onReady={() => setCanvasReady(true)}
          intensity={palette.lightMode ? 0.9 : 1.6}
          spread={1.03}
          length={1.04}
          originX={0.5}
          emitterOffset={0.192}
          horizon={horizon}
          rayCount={28}
          particleCount={14000}
          particleSize={1.85}
          speed={0.55}
          sparkle={0.78}
          hoverRadius={0.16}
          rippleStrength={0.78}
          rippleSpeed={0.72}
          intro
          introDuration={1.5}
        />
      )}

      {/* Horizon glint stays just above the product preview edge. */}
      <div className="absolute inset-x-0 h-px" style={{ top: `${horizonPercent}%` }}>
        <div className="absolute inset-x-[6%] top-0 h-px bg-gradient-to-r from-transparent via-brand/45 to-transparent" />
        <div className="absolute left-1/2 top-0 h-16 w-[58%] -translate-x-1/2 -translate-y-1/2 bg-[radial-gradient(ellipse_at_center,var(--primary-emerald-glow),transparent_68%)] opacity-40 blur-2xl" />
      </div>

      {/* Calm center vignette protects headline contrast without dimming sides. */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 44% 36% at 50% 27%, var(--bg-canvas) 0%, color-mix(in srgb, var(--bg-canvas) 68%, transparent) 44%, transparent 78%)",
        }}
      />
      <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-canvas to-transparent" />
    </div>
  );
};
