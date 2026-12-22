import { apiDownload, apiRequest } from "@/lib/api";
import type { FileStorageCapabilities } from "../types/file.types";

export const fileApi = {
  download: (fileId: string) => apiDownload(`/files/${fileId}/download`),
  getCapabilities: (options?: { signal?: AbortSignal }): Promise<FileStorageCapabilities> =>
    apiRequest("/files/capabilities", {
      signal: options?.signal,
    }),
};
