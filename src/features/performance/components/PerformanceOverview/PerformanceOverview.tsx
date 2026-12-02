"use client";

import { ErrorState } from "@/components/ui/ErrorState";
import { LoadingState } from "@/components/ui/LoadingState";
import { useAuth } from "@/context/AuthContext";
import { MemberPerformanceDetails } from "../MemberPerformanceDetails";
import { MemberPerformanceList } from "../MemberPerformanceList";
import { TeamPerformancePicker } from "../TeamPerformancePicker";

export const PerformanceOverview = () => {
  const { viewer, hydrationStatus } = useAuth();

  if (hydrationStatus === "IDLE" || hydrationStatus === "LOADING") {
    return <LoadingState message="Loading Performance..." />;
  }

  if (!viewer) {
    return <ErrorState title="Performance unavailable" message="Sign in to view Performance." />;
  }

  if (viewer.role === "MEMBER") {
    return <MemberPerformanceDetails memberId={viewer.userId} title="My Performance" />;
  }

  return (
    <div className="grid w-full min-w-0 gap-4">
      <header>
        <div>
          <h1 className="text-balance text-2xl font-bold text-ink sm:text-3xl">
            Performance & Workload
          </h1>
          <p className="mt-1 text-pretty text-sm text-ink-secondary">
            All-time task execution metrics and current workload, calculated from live Operix data.
          </p>
        </div>
      </header>
      <MemberPerformanceList viewer={viewer} />
      <TeamPerformancePicker />
    </div>
  );
};
