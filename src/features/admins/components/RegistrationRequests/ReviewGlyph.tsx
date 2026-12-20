/**
 * Page-local line glyphs for the Admin review workspace.
 *
 * The shared icon set has no close/refresh/users marks, so - following the
 * `TeamGlyph` precedent - the review page keeps its own small stroke icons
 * instead of changing the global icon barrel.
 */
export type ReviewGlyphKind =
  | "pending"
  | "approved"
  | "rejected"
  | "admins"
  | "shield"
  | "eye"
  | "chevron"
  | "search"
  | "filter"
  | "calendar"
  | "refresh"
  | "mail"
  | "team"
  | "id"
  | "lock"
  | "clock"
  | "alert";

const PATHS: Record<ReviewGlyphKind, string> = {
  pending:
    "M15 20v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm8 4h6m-3-3v6",
  approved: "M22 11.1V12a10 10 0 1 1-5.9-9.1M22 4 12 14.01l-3-3",
  rejected: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-12-3 6 6m0-6-6 6",
  admins:
    "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2m20 0v-2a4 4 0 0 0-3-3.9M16 3a4 4 0 0 1 0 8M13 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z",
  shield: "M12 22s8-3.5 8-10V5l-8-3-8 3v7c0 6.5 8 10 8 10Zm-3-10 2 2 4-4",
  eye: "M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Zm10 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  chevron: "m6 9 6 6 6-6",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm10 2-4.35-4.35",
  filter: "M4 5h16l-6 7v6l-4 2v-8L4 5Z",
  calendar:
    "M8 2v4m8-4v4M3 10h18M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z",
  refresh: "M20.5 12a8.5 8.5 0 0 1-14.7 6M3.5 12a8.5 8.5 0 0 1 14.7-6M3 4v4h4m14 12v-4h-4",
  mail: "M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm18 2-10 6L2 7",
  team: "M4 21V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v16M2 21h15M8 7h3M8 11h3M8 15h3m5 6v-7h2.5a2 2 0 0 1 2 2v5",
  id: "M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm5 5a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm-3 7c.4-1.5 1.6-2.3 3-2.3s2.6.8 3 2.3m2-7h4m-4 4h4",
  lock: "M6 10V8a6 6 0 0 1 12 0v2M5 10h14a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1Zm7 4v3",
  clock: "M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-5v5l3 2",
  alert: "M12 3 2 20h20L12 3Zm0 6v5m0 3v.5",
};

export function ReviewGlyph({
  kind,
  size = 18,
  className,
}: {
  kind: ReviewGlyphKind;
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
