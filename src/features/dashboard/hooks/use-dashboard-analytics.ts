"use client";

import { useMemo, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import { obfuscateId } from "@/utils/id-obfuscator";
import { useTasks } from "@/features/tasks/hooks/use-tasks";
import { normalizeDashboardOverview } from "../utils/overview-normalizer";
import { useDashboardOverview } from "./use-dashboard-overview";
import { useDashboardKpiComparison } from "./use-dashboard-kpi-comparison";
import { useDashboardTrends } from "./use-dashboard-trends";
import { useDashboardWorkload } from "./use-dashboard-workload";

/**
 * Composite hook that aggregates all dashboard data sources and auth context
 * into a single return value consumed by `DashboardAnalytics`.
 */
export const useDashboardAnalytics = () => {
  const { viewer, profile, hydrationStatus } = useAuth();
  const overviewState = useDashboardOverview();
  const workloadState = useDashboardWorkload(viewer?.role ?? null);
  const trendState = useDashboardTrends();
  const comparisonState = useDashboardKpiComparison(
    Boolean(viewer),
    viewer ? `${viewer.role}:${viewer.userId}:${JSON.stringify(viewer.scope)}` : "",
  );
  const tasksState = useTasks(viewer, 1, 100);
  const [selectedSnapshotDate, setSelectedSnapshotDate] = useState<string | undefined>(undefined);

  const normalizedOverview = useMemo(
    () => normalizeDashboardOverview(overviewState.overview, viewer),
    [overviewState.overview, viewer],
  );

  const displayName = profile?.name ?? profile?.email ?? obfuscateId(viewer?.userId ?? "", "USR");

  /**
   * UI-D05-VP1: the greeting addresses a person, so it takes the profile name
   * only. `displayName` keeps its historical email/obfuscated-id fallback for
   * the places that need *some* label (workload owner row); the introduction
   * must never render an identifier as a name.
   */
  const profileName = profile?.name?.trim() || null;

  return {
    viewer,
    hydrationStatus,
    displayName,
    profileName,
    selectedSnapshotDate,
    setSelectedSnapshotDate,
    normalizedOverview,
    overviewState,
    workloadState,
    trendState,
    comparisonState,
    tasksState,
  };
};
