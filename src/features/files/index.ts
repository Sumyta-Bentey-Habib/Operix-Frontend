export { fileApi } from "./api/file.api";
export type {
  FileAssetSummary,
  FileAttachmentResponse,
  FileStorageCapabilities,
  SubmissionAttachmentResponse,
} from "./types/file.types";
export { useFileStorageCapabilities } from "./hooks/use-file-storage-capabilities";
export { triggerBrowserDownload, resolveBrowserDownloadFilename } from "./utils/browser-download";
export { formatFileSize, formatFileType } from "./utils/format-file-size";
export {
  ATTACHMENT_FILE_ACCEPT,
  getFileExtension,
  isValidFileBatch,
  MAX_ATTACHMENT_FILES_PER_BATCH,
  MAX_ATTACHMENT_FILE_SIZE,
  MAX_ORIGINAL_NAME_LENGTH,
  SUPPORTED_ATTACHMENT_EXTENSIONS,
  validateAttachmentFile,
  validateFileBatch,
} from "./utils/file-validation";
export type { ValidatedFileSelection } from "./utils/file-validation";
export { cleanFilename, sanitizeUploadFile } from "./utils/clean-filename";
export { getFileTypeInfo } from "./utils/file-type";
export type { FileTypeInfo, FileTypeKind } from "./utils/file-type";
export { FileTypeIcon } from "./components/FileTypeIcon/FileTypeIcon";
export type { FileTypeIconProps } from "./components/FileTypeIcon/FileTypeIcon";
export { FileUploadStatusBadge } from "./components/FileUploadStatusBadge/FileUploadStatusBadge";
export type { PendingFileStatus } from "./components/FileUploadStatusBadge/FileUploadStatusBadge";
export { FilePreviewModal } from "./components/FilePreviewModal";
export type { FilePreviewModalProps, FilePreviewTarget } from "./components/FilePreviewModal";
