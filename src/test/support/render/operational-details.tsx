import { ModernKpiGrid } from "@/features/dashboard/components/KpiGrid/ModernKpiGrid";
import { OperationalDetails } from "@/features/dashboard/components/KpiGrid/OperationalDetails";
import {
  buildAdminOperationalKpis,
  buildMemberOperationalKpis,
  buildSuperAdminOperationalKpis,
} from "@/features/dashboard/components/KpiGrid/operational-kpis";
import type {
  AdminDashboardOverview,
  MemberDashboardOverview,
  SuperAdminDashboardOverview,
} from "@/features/dashboard/types/dashboard.types";
import { normalizeDashboardOverview } from "@/features/dashboard/utils/overview-normalizer";

/**
 * The retained operational cards, composed the way a future surface would render
 * them. The Dashboard page no longer does, so the value and honesty contracts of
 * these cards are exercised here.
 */
export const SuperAdminOperationalDetails = ({
  overview,
}: {
  overview: SuperAdminDashboardOverview;
}) => (
  <OperationalDetails>
    <ModernKpiGrid
      cards={buildSuperAdminOperationalKpis(
        normalizeDashboardOverview(overview) as SuperAdminDashboardOverview,
      )}
    />
  </OperationalDetails>
);

export const AdminOperationalDetails = ({ overview }: { overview: AdminDashboardOverview }) => (
  <OperationalDetails>
    <ModernKpiGrid
      cards={buildAdminOperationalKpis(
        normalizeDashboardOverview(overview) as AdminDashboardOverview,
      )}
    />
  </OperationalDetails>
);

export const MemberOperationalDetails = ({ overview }: { overview: MemberDashboardOverview }) => (
  <OperationalDetails>
    <ModernKpiGrid
      cards={buildMemberOperationalKpis(
        normalizeDashboardOverview(overview) as MemberDashboardOverview,
      )}
    />
  </OperationalDetails>
);
