import React from "react";
import {
  BarChartIcon,
  ChatBubbleIcon,
  ContactsIcon,
  DocumentsIcon,
  ReportsIcon,
  SparklesIcon,
  TodoIcon,
  WorkspaceIcon,
} from "@/components/icons";
import { HOME_STRINGS, type HomeFeatureId } from "@/constants/home-strings";
import { HomeReveal } from "../HomeReveal/HomeReveal";
import { PreviewShot } from "../PreviewShot/PreviewShot";

type FeatureIcon = React.ComponentType<{ size?: number; className?: string }>;
type FeatureItem = (typeof HOME_STRINGS.features.items)[number];

const FEATURE_ICONS: Record<HomeFeatureId, FeatureIcon> = {
  tasks: TodoIcon,
  teams: ContactsIcon,
  kpi: BarChartIcon,
  reports: ReportsIcon,
  inventory: WorkspaceIcon,
  documents: DocumentsIcon,
  connect: ChatBubbleIcon,
  openOps: SparklesIcon,
};

const FEATURED_ORDER = ["tasks", "kpi", "connect", "openOps"] as const;
const FEATURED_SPANS: Record<(typeof FEATURED_ORDER)[number], string> = {
  tasks: "lg:col-span-7",
  kpi: "lg:col-span-5",
  connect: "lg:col-span-5",
  openOps: "lg:col-span-7",
};
const FEATURED_IDS = new Set<string>(FEATURED_ORDER);

const SUPPORTING_META: Record<string, string> = {
  teams: "02",
  reports: "04",
  inventory: "05",
  documents: "06",
};
const FEATURED_META: Record<string, string> = {
  tasks: "01",
  kpi: "03",
  connect: "07",
  openOps: "08",
};

const CONTAINER_CLASS =
  "mx-auto w-full max-w-[1680px] px-5 sm:px-8 lg:px-[clamp(2rem,6.5vw,6.5rem)]";

/**
 * Authentic, pre-cropped fragments of the real Operix application screens.
 * Each fragment is captured from the corresponding production route with
 * sanitized demonstration data; none of these are recreated as fake UI.
 */
const FEATURE_VISUALS: Record<HomeFeatureId, { name: string; width: number; height: number }> = {
  tasks: { name: "feature-tasks", width: 1034, height: 432 },
  kpi: { name: "feature-kpi", width: 824, height: 352 },
  connect: { name: "feature-connect", width: 830, height: 550 },
  openOps: { name: "feature-open-ops", width: 1010, height: 550 },
  teams: { name: "feature-teams", width: 434, height: 260 },
  reports: { name: "feature-reports", width: 354, height: 230 },
  inventory: { name: "feature-inventory", width: 444, height: 235 },
  documents: { name: "feature-documents", width: 474, height: 245 },
};

const MicroNote: React.FC = () => (
  <p className="mt-2 text-[10px] leading-none tracking-[0.01em] text-ink-muted">
    {HOME_STRINGS.features.illustrativeNote}
  </p>
);

const FeatureVisual: React.FC<{ id: HomeFeatureId }> = ({ id }) => {
  const visual = FEATURE_VISUALS[id];
  return (
    <div
      aria-hidden="true"
      data-feature-visual={id}
      className="relative overflow-hidden rounded-[14px] border border-line bg-canvas/65"
    >
      <PreviewShot name={visual.name} width={visual.width} height={visual.height} />
    </div>
  );
};

export const HomeFeatures: React.FC = () => {
  const items = HOME_STRINGS.features.items as readonly FeatureItem[];
  const featured = FEATURED_ORDER.map((id) => items.find((item) => item.id === id)).filter(
    (item): item is FeatureItem => Boolean(item),
  );
  const supporting = items.filter((item) => !FEATURED_IDS.has(item.id));

  return (
    <section
      id="features"
      className="relative scroll-mt-8 overflow-hidden bg-canvas py-16 sm:py-20 lg:py-[96px]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-4 hidden h-[560px] w-[680px] bg-[radial-gradient(ellipse_at_center,var(--primary-emerald-glow),transparent_66%)] opacity-25 blur-3xl lg:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-32 bottom-10 hidden h-[460px] w-[560px] bg-[radial-gradient(ellipse_at_center,var(--primary-emerald-glow),transparent_68%)] opacity-15 blur-3xl lg:block"
      />

      <div className={`${CONTAINER_CLASS} relative`}>
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.76fr)] lg:items-end lg:gap-16">
          <HomeReveal>
            <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-brand">
              <span aria-hidden="true" className="h-px w-7 bg-brand/60" />
              {HOME_STRINGS.features.eyebrow}
            </p>
            <h2
              aria-label={`${HOME_STRINGS.features.title} ${HOME_STRINGS.features.accent}`}
              className="mt-4 text-balance text-[clamp(2.35rem,4.1vw,4.35rem)] font-semibold leading-[0.97] tracking-[-0.055em]"
            >
              <span className="block text-ink">{HOME_STRINGS.features.title}</span>
              <span className="block text-ink-secondary">{HOME_STRINGS.features.accent}</span>
            </h2>
          </HomeReveal>
          <HomeReveal kind="right" delay={80} className="lg:ml-auto lg:max-w-[480px]">
            <p className="text-[15px] leading-relaxed text-ink-secondary lg:text-[16px]">
              {HOME_STRINGS.features.description}
            </p>
            <p className="mt-5 border-t border-line-subtle pt-4 text-[11.5px] leading-relaxed text-ink-muted">
              {HOME_STRINGS.features.accessNote}
            </p>
          </HomeReveal>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:mt-12 lg:grid-cols-12">
          {featured.map((feature, index) => {
            const Icon = FEATURE_ICONS[feature.id];
            const tag =
              HOME_STRINGS.features.featuredTags[
                feature.id as keyof typeof HOME_STRINGS.features.featuredTags
              ];
            return (
              <HomeReveal
                key={feature.id}
                className={`h-full ${FEATURED_SPANS[feature.id as (typeof FEATURED_ORDER)[number]] ?? ""}`}
                kind={index % 2 === 0 ? "left" : "right"}
                delay={index * 60}
                threshold={0.08}
              >
                <article
                  tabIndex={0}
                  data-feature-tier="featured"
                  data-feature-id={feature.id}
                  className="group relative flex h-full flex-col overflow-hidden rounded-[22px] border border-line bg-[linear-gradient(160deg,var(--bg-card)_0%,var(--bg-canvas)_100%)] p-5 shadow-[0_26px_70px_-44px_rgba(0,0,0,0.92)] transition-[border-color,box-shadow,background-color] duration-500 hover:border-brand/35 hover:shadow-[0_34px_88px_-42px_rgba(0,0,0,0.95),0_0_64px_-34px_var(--primary-emerald-glow)] focus-visible:border-brand/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:p-6 lg:p-7"
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-[radial-gradient(circle,var(--primary-emerald-glow),transparent_68%)] opacity-0 transition-opacity duration-500 group-hover:opacity-45 group-focus-visible:opacity-45"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-7 top-0 h-px bg-gradient-to-r from-transparent via-brand/50 to-transparent opacity-45 transition-opacity duration-500 group-hover:opacity-100 group-focus-visible:opacity-100"
                  />

                  <div className="relative flex items-start justify-between gap-3">
                    <span className="grid size-11 place-items-center rounded-[12px] border border-line bg-subtle text-ink-secondary transition-colors duration-300 group-hover:border-brand/30 group-hover:bg-brand-soft group-hover:text-brand group-focus-visible:border-brand/30 group-focus-visible:bg-brand-soft group-focus-visible:text-brand">
                      <Icon size={19} />
                    </span>
                    <span className="flex items-center gap-2">
                      <span className="rounded-full border border-line bg-canvas/60 px-2.5 py-1 text-[9px] font-medium uppercase tracking-[0.16em] text-ink-secondary">
                        {tag}
                      </span>
                      <span className="text-[10px] font-medium tabular-nums tracking-[0.08em] text-ink-muted">
                        {FEATURED_META[feature.id]}
                      </span>
                    </span>
                  </div>

                  <h3 className="relative mt-5 text-[21px] font-semibold tracking-[-0.04em] text-ink lg:text-[25px]">
                    {feature.title}
                  </h3>
                  <p className="relative mt-2.5 max-w-[430px] text-[13px] leading-relaxed text-ink-secondary lg:text-[13.5px]">
                    {feature.description}
                  </p>

                  <div className="relative mt-auto pt-6">
                    <FeatureVisual id={feature.id} />
                    <MicroNote />
                  </div>
                </article>
              </HomeReveal>
            );
          })}
        </div>

        <div className="mt-10 lg:mt-12">
          <HomeReveal threshold={0.06}>
            <p className="flex items-center gap-3 text-[10.5px] font-medium uppercase tracking-[0.22em] text-ink-muted">
              <span aria-hidden="true" className="h-px w-6 bg-line-strong" />
              {HOME_STRINGS.features.supportingLabel}
            </p>
            <div className="mt-4 grid gap-px overflow-hidden rounded-[18px] border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
              {supporting.map((feature) => {
                const Icon = FEATURE_ICONS[feature.id];
                return (
                  <div key={feature.id} className="h-full bg-canvas">
                    <article
                      tabIndex={0}
                      data-feature-tier="supporting"
                      data-feature-id={feature.id}
                      className="group relative flex h-full flex-col bg-canvas p-5 transition-colors duration-300 hover:bg-subtle/35 focus-visible:bg-subtle/45 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand lg:p-6"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className="grid size-8 place-items-center rounded-[9px] border border-line bg-subtle text-ink-secondary transition-colors duration-300 group-hover:border-brand/30 group-hover:bg-brand-soft group-hover:text-brand group-focus-visible:border-brand/30 group-focus-visible:bg-brand-soft group-focus-visible:text-brand">
                          <Icon size={15} />
                        </span>
                        <span className="text-[9.5px] font-medium tabular-nums tracking-[0.08em] text-ink-muted">
                          {SUPPORTING_META[feature.id]}
                        </span>
                      </div>
                      <h3 className="mt-4 text-[15.5px] font-semibold tracking-[-0.03em] text-ink">
                        {feature.title}
                      </h3>
                      <p className="mt-2 text-[12.5px] leading-relaxed text-ink-secondary">
                        {feature.description}
                      </p>
                      <div className="mt-auto pt-5">
                        <FeatureVisual id={feature.id} />
                        <MicroNote />
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>
          </HomeReveal>
        </div>
      </div>
    </section>
  );
};
