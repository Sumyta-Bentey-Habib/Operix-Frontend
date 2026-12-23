import type { ReactNode } from "react";
import { getFileTypeInfo, type FileTypeKind } from "../../utils/file-type";

interface IconProps {
  size?: number;
  className?: string;
}

const IconBase = ({ size = 16, className, children }: IconProps & { children: ReactNode }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    className={className}
  >
    {children}
  </svg>
);

const FileTextIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
    <path d="M14 3v5h5" />
    <path d="M9 13h6M9 17h6" />
  </IconBase>
);

const TableIcon = (props: IconProps) => (
  <IconBase {...props}>
    <rect x="4" y="5" width="16" height="14" rx="2" />
    <path d="M4 10h16M9 5v14M15 5v14" />
  </IconBase>
);

const PresentationIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M4 4h16v11H4z" />
    <path d="M12 15v5M8 20h8M9 8h6M9 11h4" />
  </IconBase>
);

const ImageIcon = (props: IconProps) => (
  <IconBase {...props}>
    <rect x="4" y="4" width="16" height="16" rx="2" />
    <circle cx="9" cy="9" r="1.5" />
    <path d="m20 15-4.5-4.5L6 20" />
  </IconBase>
);

const FileQuestionIcon = (props: IconProps) => (
  <IconBase {...props}>
    <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8Z" />
    <path d="M14 3v5h5" />
    <path d="M10 13a2 2 0 1 1 3 1.7c-.7.4-1 .8-1 1.8M12 18h.01" />
  </IconBase>
);

const GLYPH_ICONS: Record<FileTypeKind, (props: IconProps) => ReactNode> = {
  pdf: FileTextIcon,
  word: FileTextIcon,
  sheet: TableIcon,
  slides: PresentationIcon,
  image: ImageIcon,
  other: FileQuestionIcon,
};

const TONE_CLASSES: Record<FileTypeKind, string> = {
  pdf: "border-brand/25 bg-brand-soft text-brand",
  word: "border-line bg-subtle text-ink-secondary",
  sheet: "border-positive/25 bg-positive/10 text-positive",
  slides: "border-caution/30 bg-caution/10 text-caution",
  image: "border-line bg-subtle text-ink-secondary",
  other: "border-line bg-subtle text-ink-secondary",
};

export interface FileTypeIconProps {
  name: string;
  mimeType: string;
  size?: "sm" | "md";
}

export const FileTypeIcon = ({ name, mimeType, size = "sm" }: FileTypeIconProps) => {
  const type = getFileTypeInfo(mimeType, name);
  const Icon = GLYPH_ICONS[type.kind];
  const sizeClass =
    size === "md"
      ? "size-11 rounded-[11px] [&_svg]:size-[19px]"
      : "size-9 rounded-[9px] [&_svg]:size-[16px]";
  const labelClass = size === "md" ? "text-[8.5px]" : "text-[7.5px]";

  return (
    <span
      aria-hidden="true"
      data-file-kind={type.kind}
      className={`flex shrink-0 flex-col items-center justify-center gap-0.5 border ${sizeClass} ${TONE_CLASSES[type.kind]}`}
    >
      <Icon />
      <span className={`${labelClass} leading-none font-bold tracking-[0.02em]`}>
        {type.extension}
      </span>
    </span>
  );
};
