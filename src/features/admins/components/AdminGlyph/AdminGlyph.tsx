/**
 * Page-local line glyphs for the Admin edit and status dialogs.
 *
 * The shared icon set has no ID-card, briefcase, alert or info marks, so these
 * follow the same page-local glyph precedent as the registration workspace.
 */
export type AdminGlyphKind = "id" | "briefcase" | "alert" | "info";

const PATHS: Record<AdminGlyphKind, string> = {
  id: "M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm5 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm-3 7c.4-1.5 1.6-2.3 3-2.3s2.6.8 3 2.3m2-7h4m-4 4h4",
  briefcase:
    "M4 8h16a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2Zm5 0V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2m-6 4v2m6-2v2M2 12h20",
  alert: "M12 3 2 20h20L12 3Zm0 6v5m0 3v.5",
  info: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-5h.01M11 11v5h1",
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
