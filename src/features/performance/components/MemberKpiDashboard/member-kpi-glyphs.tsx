/**
 * UI-KPI-M1 - inline glyphs for the Member KPI workspace.
 *
 * The shared `components/icons` set has no target/gauge/priority glyphs, so this
 * file keeps the handful the reference needs next to the feature that uses them
 * (the same pattern as `TeamGlyph`). Stroke-based, 24x24, `currentColor` - the
 * surrounding utility classes own the colour.
 */

export type MemberKpiGlyphKind =
  | "target"
  | "tasks"
  | "clock"
  | "alert"
  | "chart"
  | "trend"
  | "pie"
  | "layers"
  | "pulse"
  | "arrow-right"
  | "calendar"
  | "chevron-down"
  | "download"
  | "check"
  | "people";

const PATHS: Record<MemberKpiGlyphKind, string> = {
  target:
    "M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 12m-4.5 0a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0M12 12h.01",
  tasks: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7.5V12l3 1.8",
  alert: "M12 3.5 2.8 20h18.4L12 3.5Zm0 6v4.5m0 3v.4",
  chart: "M4 20V10m5 10V4m5 16v-7m5 7V8",
  trend: "M3 16.5 9 10l4 3.5L21 5M21 5h-5.2M21 5v5.2",
  pie: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 3v9h9",
  layers: "m12 2 10 5.5L12 13 2 7.5 12 2ZM2 12l10 5.5L22 12M2 16.5 12 22l10-5.5",
  pulse: "M2 12h4l2.5-6.5L13 18l2.5-6H22",
  "arrow-right": "M4 12h15m0 0-5.5-5.5M19 12l-5.5 5.5",
  calendar:
    "M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm3-3v4m8-4v4M4 11h16",
  "chevron-down": "m6 9.5 6 6 6-6",
  download: "M12 3v11m0 0 4.5-4.5M12 14 7.5 9.5M4 17.5V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1.5",
  check: "M20.5 6 9.5 17 3.5 11",
  people:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9M16 3a4 4 0 0 1 0 8M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
};

export function MemberKpiGlyph({
  kind,
  size = 16,
  strokeWidth = 1.9,
  className,
}: {
  kind: MemberKpiGlyphKind;
  size?: number;
  strokeWidth?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d={PATHS[kind]} />
    </svg>
  );
}
