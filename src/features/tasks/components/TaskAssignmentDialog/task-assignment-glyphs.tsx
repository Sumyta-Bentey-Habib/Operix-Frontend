/**
 * UI-TASK-ASSIGN-F1 — tiny local glyphs for the Task Assignment modal.
 * Stroke-based, 24x24, currentColor; surrounding Tailwind classes own color.
 */
export type TaskAssignmentGlyphKind = "layers" | "check" | "close";

const PATHS: Record<TaskAssignmentGlyphKind, string> = {
  layers: "m12 2 10 5.5L12 13 2 7.5 12 2ZM2 12l10 5.5L22 12M2 16.5 12 22l10-5.5",
  check: "m5 12.5 4.5 4.5L19 7.5",
  close: "M6 6l12 12M18 6 6 18",
};

export function TaskAssignmentGlyph({
  kind,
  size = 16,
  strokeWidth = 1.9,
  className,
}: {
  kind: TaskAssignmentGlyphKind;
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
