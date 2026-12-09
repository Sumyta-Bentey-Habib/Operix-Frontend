/**
 * Scope-neutral view of the KPI building blocks introduced by UI-KPI-M1.
 *
 * The Member workspace owns the implementations; the Team workspace reuses the
 * same panel chrome, glyphs and pure derivations so both KPI pages share one
 * zero contract (a measured zero prints `0`; an unmeasurable value prints an
 * absence marker with a reason).
 */

export { MemberKpiPanelShell as KpiPanelShell } from "../MemberKpiDashboard/MemberKpiPanelShell";
export { KpiOverviewPanel } from "../MemberKpiDashboard/KpiOverviewPanel";
export { PerformanceTrendPanel } from "../MemberKpiDashboard/PerformanceTrendPanel";
export { TaskStatusDistributionPanel } from "../MemberKpiDashboard/TaskStatusDistributionPanel";
export {
  MemberKpiGlyph as KpiGlyph,
  type MemberKpiGlyphKind as KpiGlyphKind,
} from "../MemberKpiDashboard/member-kpi-glyphs";
export {
  memberKpiBandWell,
  memberKpiBody,
  memberKpiChip,
  memberKpiControl,
  memberKpiMuted,
  memberKpiPanel,
  memberKpiPanelNote,
  memberKpiPanelTitle,
  memberKpiRowWell,
  memberKpiWell,
} from "../MemberKpiDashboard/member-kpi-surface";
export {
  buildDonutArcs,
  buildKpiOverviewRows,
  buildMemberStatCards,
  buildStatusDistribution,
  buildTrendGeometry,
  formatCount,
  formatPercent,
  ratio,
  type DonutArc,
  type KpiOverviewRow,
  type MemberKpiTone as KpiTone,
  type MemberStatCard as KpiStatCard,
  type StatusDistribution,
  type TrendGeometry,
} from "../MemberKpiDashboard/member-kpi-metrics";
