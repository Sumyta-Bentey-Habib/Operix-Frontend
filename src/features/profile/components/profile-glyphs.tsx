import type { SVGProps } from "react";

/**
 * Small profile-only glyphs that have no equivalent in the shared icon set.
 * They are inline SVG in TSX, not a stylesheet.
 */

export const CrownGlyph = ({
  size = 13,
  ...props
}: SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
    <path
      d="M3 7.5L6.4 10L9.6 5L12 9.2L14.4 5L17.6 10L21 7.5L19.2 17H4.8L3 7.5Z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M4.8 20H19.2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const BuildingGlyph = ({
  size = 14,
  ...props
}: SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
    <path
      d="M4 20V5.5C4 4.7 4.7 4 5.5 4H14.5C15.3 4 16 4.7 16 5.5V20"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M16 9H19C19.6 9 20 9.4 20 10V20"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M2.5 20H21.5M7.5 8H12M7.5 12H12M7.5 16H12M18 13V16"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const HomeGlyph = ({ size = 13, ...props }: SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
    <path
      d="M4 10.5L12 3.5L20 10.5V20H14.5V14.5H9.5V20H4V10.5Z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const PencilGlyph = ({
  size = 14,
  ...props
}: SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
    <path
      d="M4 20H8.5L19.2 9.3C19.6 8.9 19.6 8.3 19.2 7.9L16.1 4.8C15.7 4.4 15.1 4.4 14.7 4.8L4 15.5V20Z"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path d="M13.5 6L18 10.5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
  </svg>
);

export const ShieldPersonGlyph = ({
  size = 16,
  ...props
}: SVGProps<SVGSVGElement> & { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
    <path
      d="M12 3L4.5 6V11.5C4.5 16.2 7.7 20.2 12 21.5C16.3 20.2 19.5 16.2 19.5 11.5V6L12 3Z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="10" r="2.2" stroke="currentColor" strokeWidth="1.6" />
    <path
      d="M8.4 16.2C8.9 14.9 10.3 14 12 14C13.7 14 15.1 14.9 15.6 16.2"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);
