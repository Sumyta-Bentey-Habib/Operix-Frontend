"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { isAbortError } from "@/lib/api";
import { taskAttachmentApi } from "@/features/tasks/api/task-attachment.api";
import type { AttachmentResponse } from "@/features/tasks/types/task-attachment.types";
import { submissionApi } from "../api/submission.api";
import type { Submission } from "../types/submission.types";

export const useTaskRelatedFiles = (taskId: string, refreshKey = 0) => {
  const [taskAttachments, setTaskAttachments] = useState<AttachmentResponse[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const requestIdRef = useRef(0);

  const load = useCallback(
    async (signal?: AbortSignal) => {
      const requestId = requestIdRef.current + 1;
      requestIdRef.current = requestId;
      setLoading(true);
      setError(null);

      try {
        const [nextTaskAttachments, nextSubmissions] = await Promise.all([
          taskAttachmentApi.list(taskId, { signal }),
          submissionApi.listForTask(taskId, { page: 1, limit: 100 }, { signal }),
        ]);
        if (requestIdRef.current !== requestId) return;
        setTaskAttachments(nextTaskAttachments);
        setSubmissions(nextSubmissions.data);
      } catch (listError) {
        if (isAbortError(listError) || requestIdRef.current !== requestId) return;
        setError(listError);
      } finally {
        if (requestIdRef.current === requestId) {
          setLoading(false);
        }
      }
    },
    [taskId],
  );

  useEffect(() => {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => {
      void load(controller.signal);
    }, 0);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [load, refreshKey]);

  const refresh = useCallback(async () => {
    await load();
  }, [load]);

  return { taskAttachments, submissions, loading, error, refresh };
};
