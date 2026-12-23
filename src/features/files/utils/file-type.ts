import { cleanFilename } from "./clean-filename";
import { formatFileType } from "./format-file-size";

export type FileTypeKind = "pdf" | "word" | "sheet" | "slides" | "image" | "other";

export interface FileTypeInfo {
  kind: FileTypeKind;
  extension: string;
  extensionLabel: string;
  label: string;
}

export const getFileTypeInfo = (mimeType: string, originalName: string): FileTypeInfo => {
  const cleanName = cleanFilename(originalName);
  const dotIndex = cleanName.lastIndexOf(".");
  const rawExtension = dotIndex > 0 ? cleanName.slice(dotIndex + 1).toLowerCase() : "";
  const label = formatFileType(mimeType, cleanName);
  const extension = rawExtension || (label.toLowerCase().split(" ")[0] || "file").slice(0, 4);
  const extensionLabel = rawExtension ? `.${rawExtension}` : "extension unavailable";

  if (rawExtension === "pdf" || mimeType === "application/pdf") {
    return { kind: "pdf", extension: "PDF", extensionLabel, label };
  }
  if (["doc", "docx"].includes(rawExtension) || label === "Word document") {
    return { kind: "word", extension: "DOCX", extensionLabel, label };
  }
  if (["xls", "xlsx"].includes(rawExtension) || label === "Excel workbook") {
    return { kind: "sheet", extension: "XLSX", extensionLabel, label };
  }
  if (["ppt", "pptx"].includes(rawExtension) || label === "PowerPoint deck") {
    return { kind: "slides", extension: "PPTX", extensionLabel, label };
  }
  if (["jpg", "jpeg", "png", "webp"].includes(rawExtension) || mimeType.startsWith("image/")) {
    return { kind: "image", extension: extension.toUpperCase(), extensionLabel, label };
  }
  return {
    kind: "other",
    extension: extension ? extension.toUpperCase() : "FILE",
    extensionLabel,
    label,
  };
};
