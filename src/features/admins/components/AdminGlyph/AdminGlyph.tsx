/**
 * Page-local line glyphs for the Admin workspace.
 *
 * The shared icon set has no ID-card, briefcase, alert, info, refresh or
 * pencil marks, so these follow the same page-local glyph precedent as the
 * registration workspace.
 */
export type AdminGlyphKind =
  | "id"
  | "briefcase"
  | "alert"
  | "info"
  | "person"
  | "users"
  | "shield"
  | "calendar"
  | "pencil"
  | "refresh"
  | "arrowLeft";

const PATHS: Record<AdminGlyphKind, string> = {
  id: "M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm5 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm-3 7c.4-1.5 1.6-2.3 3-2.3s2.6.8 3 2.3m2-7h4m-4 4h4",
  briefcase:
    "M4 8h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Zm5 0V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2m-6 4v2m6-2v2M2 12h20",
  alert: "M12 3 2 20h20L12 3Zm0 6v5m0 3v.5",
  info: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-5h.01M11 11v5h1",
  person: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z",
  users:
    "M17 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9.5 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Zm-3-10 2 2 4-4",
  calendar:
    "M4 5h16a2 2 0 0 1 2 2v13a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm3-3v4m10-4v4M2 10h20",
  pencil: "M12 20h9M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5Z",
  refresh: "M21 12a9 9 0 1 1-3.2-6.9M21 3v6h-6",
  arrowLeft: "M19 12H5m0 0 7 7m-7-7 7-7",
};

export function AdminGlyph({
  kind,
  size = 16,
  className,
}: {
  kind: AdminGlyphKind;
  size?: number;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <path d={PATHS[kind]} />
    </svg>
  );
}
