/**
 * UI-TASK-DETAIL-F1 - inline glyphs for the Single Task Detail workspace.
 *
 * Stroke-based, 24x24, `currentColor`: surrounding utility classes own the
 * colour. Kept next to the Task Detail components so the workspace does not
 * depend on a new icon dependency.
 */

export type TaskDetailGlyphKind =
  | "layers"
  | "file"
  | "calendar"
  | "users"
  | "arrow-left"
  | "edit"
  | "user-plus"
  | "check"
  | "check-circle"
  | "clock"
  | "flame"
  | "upload"
  | "paperclip"
  | "history"
  | "cube"
  | "play"
  | "undo"
  | "shield"
  | "flag"
  | "refresh"
  | "info"
  | "alert";

const PATHS: Record<TaskDetailGlyphKind, string> = {
  layers: "m12 2 10 5.5L12 13 2 7.5 12 2ZM2 12l10 5.5L22 12M2 16.5 12 22l10-5.5",
  file: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6Zm0 0v6h6M8 13h8m-8 4h6",
  calendar:
    "M5 6h14a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1Zm3-3v4m8-4v4M4 11h16",
  users:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9M16 3a4 4 0 0 1 0 8M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  "arrow-left": "M20 12H5m0 0 5.5-5.5M5 12l5.5 5.5",
  edit: "M4 20h4l10.5-10.5a2.8 2.8 0 0 0-4-4L4 16v4Zm9.5-13.5 4 4",
  "user-plus":
    "M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M17 11h6m-3-3v6M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  check: "m5 12.5 4.5 4.5L19 7.5",
  "check-circle": "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm-4-9 3 3 5-6",
  clock: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7.5V12l3 1.8",
  flame:
    "M12 22c4 0 6.5-2.7 6.5-6.3 0-2.7-1.5-4.8-4.2-6.7-.6 1.2-1.4 2-2.4 2.7.1-2.5-.6-5-3-7.7.2 2.7-.7 4.4-2.2 6.4-1.2 1.7-1.7 3.3-1.7 5.3C5.5 19.3 8 22 12 22Z",
  upload: "M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3",
  paperclip:
    "m21.4 11.1-8.9 8.9a5.5 5.5 0 0 1-7.8-7.8l9.2-9.2a3.7 3.7 0 0 1 5.2 5.2l-9.2 9.2a1.8 1.8 0 0 1-2.6-2.6l8.4-8.4",
  history: "M3 12a9 9 0 1 0 3-6.7M3 4v5h5M12 7.5V12l3 1.8",
  cube: "M12 2.5 20.5 7v10L12 21.5 3.5 17V7L12 2.5Zm0 0V12m8.5-5L12 12 3.5 7",
  play: "m8 5 11 7-11 7V5Z",
  undo: "M9 7H4m0 0v5m0-5 3.5 3.5A7 7 0 1 1 5 14",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z",
  flag: "M5 21V4m0 0h13l-2.5 4L18 12H5",
  refresh: "M21 12a9 9 0 1 1-2.6-6.4M21 3v6h-6",
  info: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18Zm0-10v5m0-8v.4",
  alert: "M12 3.5 2.8 20h18.4L12 3.5Zm0 6v4.5m0 3v.4",
};

export function TaskDetailGlyph({
  kind,
  size = 16,
  strokeWidth = 1.9,
  className,
}: {
  kind: TaskDetailGlyphKind;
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
