/**
 * UI-TEAM-DETAIL-F1 - inline glyphs for the Single Team Detail workspace.
 *
 * Stroke-based, 24x24, `currentColor`: the surrounding utility classes own the
 * colour. Kept next to the Team Detail components so the workspace does not
 * depend on a new icon dependency.
 */

export type TeamDetailGlyphKind =
  | "people"
  | "overview"
  | "edit"
  | "user-plus"
  | "arrow-left"
  | "arrow-right"
  | "target"
  | "tasks"
  | "check-circle"
  | "clock"
  | "alert"
  | "chart"
  | "pie"
  | "shield"
  | "calendar"
  | "plus"
  | "refresh"
  | "layers"
  | "info";

const PATHS: Record<TeamDetailGlyphKind, string> = {
  people:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9M16 3a4 4 0 0 1 0 8M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  overview: "M4 4h6v6H4V4Zm10 0h6v6h-6V4ZM4 14h6v6H4v-6Zm10 0h6v6h-6v-6Z",
  edit: "M4 20h4l10.5-10.5a2.8 2.8 0 0 0-4-4L4 16v4Zm9.5-13.5 4 4",
  "user-plus":
    "M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M17 11h6m-3-3v6M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  "arrow-left": "M20 12H5m0 0 5.5-5.5M5 12l5.5 5.5",
  "arrow-right": "M4 12h15m0 0-5.5-5.5M19 12l-5.5 5.5",
  target:
    "M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M12 12m-4.5 0a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0M12 12h.01",
  tasks: "M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01",
  "check-circle": "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-4-9 3 3 5-6",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7.5V12l3 1.8",
  alert: "M12 3.5 2.8 20h18.4L12 3.5Zm0 6v4.5m0 3v.4",
  chart: "M4 20V10m5 10V4m5 16v-7m5 7V8",
  pie: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 3v9h9",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z",
  calendar:
    "M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm3-3v4m8-4v4M4 11h16",
  plus: "M12 5v14M5 12h14",
  refresh: "M21 12a9 9 0 1 1-2.6-6.4M21 3v6h-6",
  layers: "m12 2 10 5.5L12 13 2 7.5 12 2ZM2 12l10 5.5L22 12M2 16.5 12 22l10-5.5",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-10v5m0-8v.4",
};

export function TeamDetailGlyph({
  kind,
  size = 16,
  strokeWidth = 1.9,
  className,
}: {
  kind: TeamDetailGlyphKind;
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
