"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { OperixApiError } from "@/lib/api";
import { profileApi } from "../api/profile.api";
import type { UserProfile } from "../types/profile.types";

/**
 * USER-PROFILE-F1.
 *
 * Single owner of the presentation profile. Authorization still comes from
 * `/viewer/me` through AuthContext; this hook only reads and replaces the
 * profile display record after an authorized self-update.
 */
export const useProfile = () => {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<OperixApiError | Error | null>(null);
  const requestIdRef = useRef(0);

  const fetchProfile = useCallback(async (signal?: AbortSignal) => {
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;

    setLoading(true);
    setError(null);

    try {
      const nextProfile = await profileApi.get({ signal });
      if (signal?.aborted || requestIdRef.current !== requestId) return;
      setProfile(nextProfile);
    } catch (fetchError) {
      if (signal?.aborted || requestIdRef.current !== requestId) return;
      setError(fetchError as OperixApiError | Error);
    } finally {
      if (requestIdRef.current === requestId) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    // Defer the first read out of the effect body so the initial loading state
    // is not a synchronous cascading render, matching the shared activity hook.
    const timeoutId = window.setTimeout(() => {
      void fetchProfile(controller.signal);
    }, 0);
    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [fetchProfile]);

  return {
    profile,
    loading,
    error,
    refresh: () => fetchProfile(),
    replaceProfile: setProfile,
  };
};
