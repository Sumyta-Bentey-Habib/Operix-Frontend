"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { taskApi } from "../api/task.api";
import { getTaskErrorView } from "../components/task-errors";
import type { BulkRecipientPreviewResponse, TaskBatchRecipientMode } from "../types/task.types";

export type BulkRecipientPreviewStatus = "idle" | "loading" | "ready" | "error";

export interface BulkRecipientPreviewState {
  status: BulkRecipientPreviewStatus;
  data: BulkRecipientPreviewResponse | null;
  message: string | null;
  refresh: () => void;
}

interface BulkRecipientPreviewInput {
  enabled: boolean;
  scope: "TEAM" | "GLOBAL";
  teamId: string | null;
  recipientMode?: TaskBatchRecipientMode;
  selectedRecipientIds?: string[];
}

interface PreviewResult {
  key: string;
  status: "ready" | "error";
  data: BulkRecipientPreviewResponse | null;
  message: string | null;
}

/**
 * Read-only Everyone-mode eligibility preview.
 *
 * The request key covers assignment scope, Team, and the manual reload token.
 * A result is only applied when its key still matches, so a slow earlier
 * response can never overwrite a newer assignment mode, scope, or Team
 * selection. A failed preview never blocks submission; the create command
 * always revalidates on the server.
 */
export const useBulkRecipientPreview = ({
  enabled,
  scope,
  teamId,
  recipientMode = "EVERYONE",
  selectedRecipientIds = [],
}: BulkRecipientPreviewInput): BulkRecipientPreviewState => {
  const [result, setResult] = useState<PreviewResult | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const requestIdRef = useRef(0);

  const refresh = useCallback(() => {
    setReloadToken((token) => token + 1);
  }, []);

  const selectedKey = selectedRecipientIds.join(",");
  const hasSelection = recipientMode !== "SELECTED_INDIVIDUALS" || selectedKey.length > 0;
  const shouldFetch = enabled && hasSelection && (scope === "GLOBAL" || Boolean(teamId));
  const requestKey = shouldFetch
    ? `${scope}:${teamId ?? ""}:${recipientMode}:${selectedKey}:${reloadToken}`
    : null;

  useEffect(() => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    if (!requestKey) return;

    const controller = new AbortController();
    const selectedIds = selectedKey ? selectedKey.split(",") : [];

    void (async () => {
      try {
        const data = await taskApi.previewBulkRecipients(
          {
            scope,
            ...(scope === "TEAM" && teamId ? { teamId } : {}),
            recipientMode,
            ...(selectedIds.length > 0 ? { recipientIds: selectedIds } : {}),
          },
          { signal: controller.signal },
        );
        if (controller.signal.aborted || requestIdRef.current !== requestId) return;
        setResult({ key: requestKey, status: "ready", data, message: null });
      } catch (error) {
        if (controller.signal.aborted || requestIdRef.current !== requestId) return;
        setResult({
          key: requestKey,
          status: "error",
          data: null,
          message: getTaskErrorView(error).message,
        });
      }
    })();

    return () => {
      controller.abort();
    };
  }, [requestKey, recipientMode, scope, selectedKey, teamId]);

  if (!requestKey) {
    return { status: "idle", data: null, message: null, refresh };
  }

  if (!result || result.key !== requestKey) {
    return { status: "loading", data: null, message: null, refresh };
  }

  return {
    status: result.status,
    data: result.data,
    message: result.message,
    refresh,
  };
};
