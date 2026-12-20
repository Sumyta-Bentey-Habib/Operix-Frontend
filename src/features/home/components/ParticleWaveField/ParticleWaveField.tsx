import React from "react";

const seeded = (index: number, salt: number) => {
  const value = Math.sin(index * 127.1 + salt * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

const VIEW_WIDTH = 1440;
const VIEW_HEIGHT = 320;
const EMITTERS = [
  { x: 432, y: 300, side: -1 },
  { x: 1008, y: 300, side: 1 },
] as const;
const MAX_REACH = 248;

const round = (value: number) => Math.round(value * 100) / 100;

const PARTICLE_POINTS = Array.from({ length: 700 }, (_, index) => {
  const emitter = EMITTERS[seeded(index, 1) < 0.5 ? 0 : 1];
  const angle = 0.04 + Math.pow(seeded(index, 2), 0.92) * 1.4;
  const r = 5 + Math.pow(seeded(index, 3), 1.62) * MAX_REACH;
  const x = emitter.x + emitter.side * Math.sin(angle) * r;
  const y = emitter.y - Math.cos(angle) * r * 0.72;
  const fade = Math.min(1, r / 16) * Math.pow(Math.max(0, 1 - r / (MAX_REACH + 8)), 0.72);
  const opacity = (0.12 + Math.pow(seeded(index, 4), 1.7) * 0.8) * fade;
  const radius = 0.5 + Math.pow(seeded(index, 5), 2.3) * 1.85;
  return {
    x: round(x),
    y: round(y),
    radius: round(radius),
    opacity: round(opacity),
  };
});

const RAY_PATHS = EMITTERS.flatMap((emitter, sideIndex) =>
  Array.from({ length: 7 }, (_, index) => {
    const seed = seeded(index + 11, sideIndex + 3);
    const spread = 0.16 + (index + seed * 0.55) * 0.19;
    const reach = 180 + seed * 90;
    const endX = emitter.x + emitter.side * Math.sin(spread) * reach;
    const endY = emitter.y - Math.cos(spread) * reach * 0.74;
    const controlX = emitter.x + emitter.side * Math.sin(spread * 0.58) * reach * 0.55;
    const controlY = emitter.y - Math.cos(spread * 0.58) * reach * 0.38;
    return {
      key: `${sideIndex}-${index}`,
      d: `M ${emitter.x} ${emitter.y} Q ${round(controlX)} ${round(controlY)}, ${round(endX)} ${round(endY)}`,
      stroke: sideIndex === 0 ? "url(#home-wave-ray-left)" : "url(#home-wave-ray-right)",
    };
  }),
);

export const ParticleWaveField: React.FC<{ className?: string }> = ({ className = "" }) => (
  <div
    aria-hidden="true"
    className={["pointer-events-none overflow-hidden", className].join(" ")}
    style={{
      maskImage: "linear-gradient(to bottom, transparent 0%, black 44%, black 100%)",
      WebkitMaskImage: "linear-gradient(to bottom, transparent 0%, black 44%, black 100%)",
    }}
  >
    <div className="absolute inset-0 bg-[radial-gradient(ellipse_62%_58%_at_50%_72%,var(--primary-emerald-glow),transparent_72%)] opacity-25" />
    <svg
      viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
      preserveAspectRatio="xMidYMax slice"
      className="home-wave-parallax absolute -inset-x-[2%] inset-y-0 h-full w-[104%]"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="home-wave-emitter">
          <stop offset="0%" stopColor="var(--primary-emerald)" stopOpacity="0.42" />
          <stop offset="42%" stopColor="var(--primary-emerald)" stopOpacity="0.12" />
          <stop offset="100%" stopColor="var(--primary-emerald)" stopOpacity="0" />
        </radialGradient>
        <linearGradient
          id="home-wave-ray-left"
          gradientUnits="userSpaceOnUse"
          x1="432"
          y1="300"
          x2="120"
          y2="170"
        >
          <stop offset="0%" stopColor="var(--primary-emerald)" stopOpacity="0.5" />
          <stop offset="58%" stopColor="var(--primary-emerald)" stopOpacity="0.14" />
          <stop offset="100%" stopColor="var(--primary-emerald)" stopOpacity="0" />
        </linearGradient>
        <linearGradient
          id="home-wave-ray-right"
          gradientUnits="userSpaceOnUse"
          x1="1008"
          y1="300"
          x2="1320"
          y2="170"
        >
          <stop offset="0%" stopColor="var(--primary-emerald)" stopOpacity="0.5" />
          <stop offset="58%" stopColor="var(--primary-emerald)" stopOpacity="0.14" />
          <stop offset="100%" stopColor="var(--primary-emerald)" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="home-wave-bridge" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="var(--primary-emerald)" stopOpacity="0" />
          <stop offset="18%" stopColor="var(--primary-emerald)" stopOpacity="0.42" />
          <stop offset="50%" stopColor="var(--primary-emerald)" stopOpacity="0.16" />
          <stop offset="82%" stopColor="var(--primary-emerald)" stopOpacity="0.42" />
          <stop offset="100%" stopColor="var(--primary-emerald)" stopOpacity="0" />
        </linearGradient>
      </defs>

      <ellipse cx="432" cy="300" rx="260" ry="70" fill="url(#home-wave-emitter)" />
      <ellipse cx="1008" cy="300" rx="260" ry="70" fill="url(#home-wave-emitter)" />

      <path
        d="M 120 292 Q 432 272 720 280 T 1320 292"
        fill="none"
        stroke="url(#home-wave-bridge)"
        strokeWidth="1.1"
      />

      <g fill="none" strokeWidth="0.8" opacity="0.55">
        {RAY_PATHS.map((ray) => (
          <path key={ray.key} d={ray.d} stroke={ray.stroke} />
        ))}
      </g>

      {PARTICLE_POINTS.map((particle, index) => (
        <circle
          key={`${index}-${particle.x}-${particle.y}`}
          cx={particle.x}
          cy={particle.y}
          r={particle.radius}
          fill="var(--primary-emerald)"
          opacity={particle.opacity}
        />
      ))}
    </svg>
  </div>
);
