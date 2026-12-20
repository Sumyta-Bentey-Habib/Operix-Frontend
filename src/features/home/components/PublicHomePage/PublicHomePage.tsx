"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRightIcon, LogoIcon } from "@/components/icons";
import { useAuth } from "@/context/AuthContext";
import { HOME_STRINGS } from "@/constants/home-strings";
import { HeroParticleField } from "../HeroParticleField/HeroParticleField";
import { HeroDashboardPreview } from "../HomePreviews/HeroDashboardPreview";
import { OpenOpsPreview } from "../HomePreviews/OpenOpsPreview";
import { PerformancePreview } from "../HomePreviews/PerformancePreview";
import { TasksPreview } from "../HomePreviews/TasksPreview";
import { HomeHowItWorks } from "../HomeHowItWorks/HomeHowItWorks";
import { HomeHeader } from "../HomeHeader/HomeHeader";
import { HomeFooter } from "../HomeFooter/HomeFooter";
import { HomeFeatures } from "../HomeFeatures/HomeFeatures";
import { HomeReveal } from "../HomeReveal/HomeReveal";
import { ParticleWaveField } from "../ParticleWaveField/ParticleWaveField";
import { PreviewShot } from "../PreviewShot/PreviewShot";
import { useCardTilt } from "../../hooks/useHomeMotion";

const CONTAINER_CLASS =
  "mx-auto w-full max-w-[1680px] px-5 sm:px-8 lg:px-[clamp(2rem,6.5vw,6.5rem)]";

export const PublicHomePage: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const heroRef = useRef<HTMLElement>(null);
  const previewAnchorRef = useRef<HTMLDivElement>(null);
  const [horizonRatio, setHorizonRatio] = useState(0.52);
  const {
    ref: previewTiltRef,
    onPointerMove: handlePreviewPointerMove,
    onPointerLeave: handlePreviewPointerLeave,
  } = useCardTilt<HTMLDivElement>({
    maxTilt: 0.55,
    maxLift: 2.2,
    perspective: 1800,
    minWidth: 1024,
  });

  // Preserve the existing authenticated redirect from / to /dashboard.
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [isLoading, isAuthenticated, router]);

  // Keep the particle horizon anchored just above the product preview at
  // every viewport size without depending on a hard-coded pixel height.
  useEffect(() => {
    const updateHorizon = () => {
      const hero = heroRef.current;
      const anchor = previewAnchorRef.current;
      if (!hero || !anchor) return;
      const heroRect = hero.getBoundingClientRect();
      const anchorRect = anchor.getBoundingClientRect();
      if (!heroRect.height) return;
      const next = Math.max(
        0.3,
        Math.min(0.7, (anchorRect.top - heroRect.top - 22) / heroRect.height),
      );
      const rounded = Math.round(next * 1000) / 1000;
      setHorizonRatio((current) => (Math.abs(current - rounded) < 0.002 ? current : rounded));
    };

    updateHorizon();
    const resizeObserver =
      typeof ResizeObserver !== "undefined" ? new ResizeObserver(updateHorizon) : null;
    if (heroRef.current) resizeObserver?.observe(heroRef.current);
    if (previewAnchorRef.current) resizeObserver?.observe(previewAnchorRef.current);
    window.addEventListener("resize", updateHorizon);
    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("resize", updateHorizon);
    };
  }, []);

  return (
    <div data-home-page="true" className="relative min-h-dvh bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-[8px] focus:border focus:border-line focus:bg-elevated focus:px-4 focus:py-2.5 focus:text-[13px] focus:font-semibold focus:text-ink focus:shadow-lg"
      >
        {HOME_STRINGS.skipLink}
      </a>

      <HomeHeader />

      <main id="main-content">
        <section
          ref={heroRef}
          data-home-hero="true"
          className="relative isolate overflow-hidden bg-canvas"
        >
          <HeroParticleField horizon={horizonRatio} />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[48%] bg-[radial-gradient(ellipse_58%_50%_at_50%_34%,var(--primary-emerald-glow),transparent_70%)] opacity-20 blur-2xl"
          />
          <div
            className={`${CONTAINER_CLASS} relative z-10 pb-14 pt-[6.6rem] sm:pt-[6.7rem] lg:pb-16`}
          >
            <div className="mx-auto flex max-w-[1320px] flex-col items-center text-center">
              <div
                className="home-enter flex w-full flex-col items-center"
                style={{ "--enter-delay": "90ms" } as React.CSSProperties}
              >
                <h1
                  aria-label={`${HOME_STRINGS.hero.titleLine1} ${HOME_STRINGS.hero.titleMeasurable} ${HOME_STRINGS.hero.titleProgress}`}
                  className="text-balance text-[clamp(2.9rem,6.25vw,6.625rem)] font-bold leading-[0.86] tracking-[-0.055em] text-ink"
                >
                  <span className="block">{HOME_STRINGS.hero.titleLine1}</span>{" "}
                  <span className="block">
                    <span className="bg-[linear-gradient(180deg,var(--text-primary)_0%,var(--text-secondary)_124%)] bg-clip-text text-transparent">
                      {HOME_STRINGS.hero.titleMeasurable}{" "}
                    </span>
                    <span className="bg-[linear-gradient(180deg,var(--primary-emerald)_0%,var(--primary-emerald-hover)_100%)] bg-clip-text text-transparent">
                      {HOME_STRINGS.hero.titleProgress}
                    </span>
                  </span>
                </h1>
              </div>

              <p
                className="home-enter mt-[18px] max-w-[620px] text-[clamp(1.1rem,1.8vw,1.875rem)] leading-[1.18] text-ink-secondary"
                style={{ "--enter-delay": "240ms" } as React.CSSProperties}
              >
                {HOME_STRINGS.hero.subtitle}
              </p>

              <div
                className="home-enter mt-6 flex w-full flex-col items-stretch justify-center gap-3.5 sm:w-auto sm:flex-row sm:items-center sm:gap-4"
                style={{ "--enter-delay": "350ms" } as React.CSSProperties}
              >
                <Link
                  href="/request-portal-access"
                  className="group inline-flex h-[54px] items-center justify-center gap-2.5 rounded-[12px] bg-ink px-7 text-[15px] font-semibold text-ink-inverse transition-[opacity,transform] hover:opacity-90 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:min-w-[252px]"
                >
                  <span>{HOME_STRINGS.hero.primaryCta}</span>
                  <ArrowRightIcon
                    size={18}
                    className="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                  />
                </Link>
                <a
                  href="#platform"
                  className="inline-flex h-[54px] items-center justify-center rounded-[12px] border border-line-strong bg-elevated/30 px-7 text-[15px] font-semibold text-ink transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:min-w-[196px]"
                >
                  {HOME_STRINGS.hero.secondaryCta}
                </a>
              </div>

              <div
                className="home-enter home-enter-preview mt-14 w-full sm:mt-16 lg:mt-[80px]"
                style={{ "--enter-delay": "470ms" } as React.CSSProperties}
              >
                <div ref={previewAnchorRef} className="relative">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -inset-x-8 -top-24 bottom-[-32px]"
                  >
                    <div className="absolute inset-x-14 top-4 h-36 bg-[radial-gradient(ellipse_at_center,var(--primary-emerald-glow),transparent_68%)] opacity-55 blur-2xl" />
                    <div className="absolute inset-x-20 bottom-0 h-16 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.9),transparent_72%)] blur-2xl" />
                  </div>
                  <div
                    ref={previewTiltRef}
                    data-hero-preview-tilt="true"
                    onPointerMove={handlePreviewPointerMove}
                    onPointerLeave={handlePreviewPointerLeave}
                    className="relative transition-transform duration-500 ease-out will-change-transform motion-reduce:transition-none"
                  >
                    <HeroDashboardPreview />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="platform"
          className="relative scroll-mt-8 overflow-hidden bg-canvas py-16 sm:py-20 lg:py-[96px]"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-32 top-20 hidden h-[480px] w-[520px] bg-[radial-gradient(ellipse_at_center,var(--primary-emerald-glow),transparent_68%)] opacity-20 blur-3xl lg:block"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 top-[42%] hidden h-[540px] w-[640px] bg-[radial-gradient(ellipse_at_center,var(--primary-emerald-glow),transparent_68%)] opacity-15 blur-3xl lg:block"
          />

          <div className={`${CONTAINER_CLASS} relative`}>
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.28fr)_minmax(0,0.72fr)] lg:items-end lg:gap-10">
              <HomeReveal>
                <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-brand">
                  <span aria-hidden="true" className="h-px w-7 bg-brand/60" />
                  {HOME_STRINGS.platform.eyebrow}
                </p>
                <h2
                  aria-label={`${HOME_STRINGS.platform.title} ${HOME_STRINGS.platform.accent}`}
                  className="mt-4 text-balance text-[clamp(2.65rem,5.4vw,5.6rem)] font-semibold leading-[0.93] tracking-[-0.055em]"
                >
                  <span className="block text-ink">{HOME_STRINGS.platform.title}</span>
                  <span className="block bg-[linear-gradient(90deg,var(--primary-emerald),var(--primary-emerald-hover))] bg-clip-text text-transparent">
                    {HOME_STRINGS.platform.accent}
                  </span>
                </h2>
              </HomeReveal>
              <HomeReveal kind="right" delay={90}>
                <p className="max-w-[430px] text-[clamp(1.1rem,1.85vw,1.95rem)] leading-[1.24] text-ink-secondary lg:justify-self-end">
                  {HOME_STRINGS.platform.description}
                </p>
              </HomeReveal>
            </div>

            <HomeReveal
              kind="scale"
              delay={120}
              threshold={0.08}
              className="relative mt-10 sm:mt-11 lg:mt-12"
            >
              <TasksPreview />
            </HomeReveal>

            <div className="relative mt-16 grid gap-10 lg:mt-[84px] lg:grid-cols-[minmax(0,1.32fr)_minmax(0,0.68fr)] lg:items-center lg:gap-12">
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-x-10 -bottom-12 -top-12 -z-10 hidden bg-[radial-gradient(ellipse_at_42%_46%,var(--primary-emerald-glow),transparent_68%)] opacity-25 blur-3xl lg:block"
                />
                <HomeReveal kind="left" threshold={0.12}>
                  <PerformancePreview />
                </HomeReveal>
              </div>
              <HomeReveal kind="right" delay={80}>
                <h2 className="max-w-[520px] text-balance text-[clamp(2.5rem,4.35vw,4.4rem)] font-semibold leading-[0.96] tracking-[-0.055em] text-ink">
                  {HOME_STRINGS.platform.clarityTitle}
                </h2>
                <p className="mt-5 max-w-[420px] text-[clamp(1rem,1.3vw,1.2rem)] leading-[1.55] text-ink-secondary">
                  {HOME_STRINGS.platform.clarityDescription}
                </p>
              </HomeReveal>
            </div>
          </div>
        </section>

        <HomeFeatures />

        <HomeHowItWorks />

        <section
          id="open-ops"
          className="relative scroll-mt-8 overflow-hidden bg-canvas py-16 sm:py-20 lg:pb-16 lg:pt-[96px]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 900 520"
            preserveAspectRatio="none"
            className="pointer-events-none absolute -right-[12%] top-[34%] hidden h-[540px] w-[920px] -translate-y-1/2 opacity-80 lg:block"
          >
            <defs>
              <linearGradient id="open-ops-streak" x1="0" y1="1" x2="1" y2="0">
                <stop offset="0%" stopColor="var(--primary-emerald)" stopOpacity="0" />
                <stop offset="46%" stopColor="var(--primary-emerald)" stopOpacity="0.72" />
                <stop offset="100%" stopColor="var(--primary-emerald)" stopOpacity="0.08" />
              </linearGradient>
            </defs>
            <path
              d="M 40 470 C 310 356, 540 330, 890 118"
              fill="none"
              stroke="url(#open-ops-streak)"
              strokeWidth="16"
              className="blur-2xl"
              opacity="0.45"
            />
            <path
              d="M 40 470 C 310 356, 540 330, 890 118"
              fill="none"
              stroke="url(#open-ops-streak)"
              strokeWidth="1.4"
              opacity="0.75"
            />
          </svg>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-32 top-24 hidden h-[460px] w-[560px] bg-[radial-gradient(ellipse_at_center,var(--primary-emerald-glow),transparent_68%)] opacity-20 blur-3xl lg:block"
          />

          <div className={`${CONTAINER_CLASS} relative`}>
            <div className="relative grid gap-10 lg:grid-cols-[minmax(0,1.22fr)_minmax(0,0.78fr)] lg:items-center lg:gap-12">
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-x-10 -bottom-12 -top-12 hidden bg-[radial-gradient(ellipse_at_45%_46%,var(--primary-emerald-glow),transparent_68%)] opacity-25 blur-3xl lg:block"
                />
                <HomeReveal kind="left" threshold={0.12}>
                  <OpenOpsPreview />
                </HomeReveal>
              </div>

              <div>
                <HomeReveal kind="right">
                  <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.24em] text-brand">
                    <span aria-hidden="true" className="h-px w-7 bg-brand/60" />
                    {HOME_STRINGS.openOps.eyebrow}
                  </p>
                  <h2
                    aria-label={`${HOME_STRINGS.openOps.titleLead} ${HOME_STRINGS.openOps.titleMore} ${HOME_STRINGS.openOps.titleAccent}`}
                    className="mt-4 text-[clamp(2.2rem,3.45vw,3.55rem)] font-semibold leading-[1.02] tracking-[-0.052em]"
                  >
                    <span className="block text-ink">{HOME_STRINGS.openOps.titleLead}</span>
                    <span className="block text-ink">
                      {HOME_STRINGS.openOps.titleMore}{" "}
                      <span className="bg-[linear-gradient(90deg,var(--primary-emerald),var(--primary-emerald-hover))] bg-clip-text text-transparent">
                        {HOME_STRINGS.openOps.titleAccent}
                      </span>
                    </span>
                  </h2>
                </HomeReveal>
                <HomeReveal kind="right" delay={90}>
                  <p className="mt-5 max-w-[460px] text-[clamp(1.02rem,1.35vw,1.25rem)] leading-relaxed text-ink-secondary">
                    {HOME_STRINGS.openOps.description}
                  </p>
                  <p className="mt-3 text-[12px] text-ink-muted">
                    {HOME_STRINGS.openOps.signInNote}
                  </p>
                </HomeReveal>
                <HomeReveal delay={170}>
                  <Link
                    href="/login"
                    className="group mt-6 inline-flex items-center gap-2 rounded-[4px] text-[14.5px] font-semibold text-ink underline decoration-line-strong underline-offset-[7px] transition-colors hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
                  >
                    <span>{HOME_STRINGS.openOps.link}</span>
                    <ArrowRightIcon
                      size={16}
                      className="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                    />
                  </Link>
                </HomeReveal>
              </div>
            </div>

            <HomeReveal delay={60} className="relative mt-14 lg:mt-16">
              <div
                data-home-connect-panel="true"
                className="relative overflow-hidden rounded-[24px] border border-line bg-[linear-gradient(115deg,var(--bg-card)_0%,var(--bg-canvas)_56%,color-mix(in_srgb,var(--primary-emerald)_7%,var(--bg-canvas))_100%)] shadow-[0_34px_90px_-46px_rgba(0,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.05)]"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-16 -top-24 size-72 rounded-full bg-[radial-gradient(circle,var(--primary-emerald-glow),transparent_68%)] opacity-25 blur-3xl"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-brand/50 to-transparent"
                />
                <div className="relative grid gap-7 p-6 sm:p-8 lg:grid-cols-[minmax(0,0.82fr)_minmax(0,1.18fr)] lg:items-center lg:gap-10 lg:p-10">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <span className="flex items-center gap-2.5 text-[17px] font-semibold tracking-[-0.03em] text-ink lg:text-[19px]">
                        <span aria-hidden="true" className="shrink-0">
                          <LogoIcon size={20} />
                        </span>
                        {HOME_STRINGS.openOps.connectName}
                      </span>
                      <span className="rounded-full border border-line-strong/80 bg-canvas/70 px-3 py-1 text-[10px] font-medium text-ink-secondary">
                        {HOME_STRINGS.openOps.connectBadge}
                      </span>
                    </div>
                    <p className="mt-4 max-w-[460px] text-[14px] leading-relaxed text-ink-secondary lg:text-[15px]">
                      {HOME_STRINGS.openOps.connectDescription}
                    </p>
                    <div className="mt-5 flex flex-wrap gap-2">
                      {HOME_STRINGS.openOps.connectChannels.map((channel) => (
                        <span
                          key={channel}
                          className="inline-flex items-center gap-2 rounded-full border border-line bg-canvas/60 px-3 py-1.5 text-[11px] font-medium text-ink-secondary"
                        >
                          <span aria-hidden="true" className="size-1.5 rounded-full bg-brand/80" />
                          {channel}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div
                      role="img"
                      aria-label={HOME_STRINGS.openOps.connectPreviewAlt}
                      className="relative overflow-hidden rounded-[18px] border border-line-strong/70 bg-canvas shadow-[0_28px_70px_-36px_rgba(0,0,0,0.95)]"
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-8 top-0 z-10 h-px bg-gradient-to-r from-transparent via-brand/50 to-transparent"
                      />
                      <div aria-hidden="true" data-home-connect-preview="true">
                        <PreviewShot name="connect" width={1030} height={771} />
                      </div>
                    </div>
                    <p className="mt-2 text-[10px] leading-relaxed text-ink-muted">
                      {HOME_STRINGS.openOps.connectIllustrationNote}
                    </p>
                  </div>
                </div>
              </div>
            </HomeReveal>
          </div>
        </section>

        <section
          id="get-started"
          className="relative isolate scroll-mt-8 pb-20 pt-10 sm:pb-24 sm:pt-12 lg:pb-[96px] lg:pt-10"
        >
          <ParticleWaveField className="absolute inset-x-0 -bottom-24 -z-10 h-[420px] w-full sm:h-[470px]" />
          <div className="relative mx-auto max-w-[1200px] px-6 text-center">
            <HomeReveal>
              <h2
                aria-label={`${HOME_STRINGS.finalCta.title} ${HOME_STRINGS.finalCta.accent}`}
                className="text-balance text-[clamp(2.85rem,5.5vw,5.25rem)] font-semibold leading-[0.98] tracking-[-0.055em]"
              >
                <span className="text-ink">{HOME_STRINGS.finalCta.title} </span>
                <span className="bg-[linear-gradient(90deg,var(--primary-emerald),var(--primary-emerald-hover))] bg-clip-text text-transparent">
                  {HOME_STRINGS.finalCta.accent}
                </span>
              </h2>
            </HomeReveal>
            <HomeReveal delay={100}>
              <p className="mx-auto mt-5 max-w-[580px] text-balance text-[14.5px] leading-relaxed text-ink-secondary sm:text-[15.5px]">
                {HOME_STRINGS.finalCta.description}
              </p>
            </HomeReveal>
            <HomeReveal delay={190}>
              <div className="mt-8 flex flex-col items-center justify-center">
                <Link
                  href="/request-portal-access"
                  className="group inline-flex h-[54px] w-full items-center justify-center gap-2.5 rounded-[12px] bg-ink px-7 text-[14.5px] font-semibold text-ink-inverse transition-[opacity,transform] hover:opacity-90 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:w-auto sm:min-w-[252px]"
                >
                  <span>{HOME_STRINGS.finalCta.primaryCta}</span>
                  <ArrowRightIcon
                    size={17}
                    className="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
                  />
                </Link>
              </div>
            </HomeReveal>
          </div>
        </section>
      </main>

      <HomeFooter />
    </div>
  );
};
