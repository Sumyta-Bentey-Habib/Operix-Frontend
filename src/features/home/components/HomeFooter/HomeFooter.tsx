import React from "react";
import Link from "next/link";
import { HOME_STRINGS } from "@/constants/home-strings";
import { OperixWordmark } from "../OperixWordmark/OperixWordmark";

const FOOTER_LINKS = [
  { href: "#platform", label: HOME_STRINGS.footer.product },
  { href: "#features", label: HOME_STRINGS.footer.features },
  { href: "#how-it-works", label: HOME_STRINGS.footer.howItWorks },
] as const;

export const HomeFooter: React.FC = () => (
  <footer className="relative z-10">
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,transparent_0%,color-mix(in_srgb,var(--bg-canvas)_62%,transparent)_100%)]"
    />
    <div className="relative mx-auto max-w-[1680px] px-5 sm:px-8 lg:px-[clamp(2rem,6.7vw,7rem)]">
      <div className="flex flex-col gap-5 border-t border-line-subtle/70 py-7 sm:flex-row sm:items-center sm:justify-between lg:py-8">
        <div className="flex flex-col gap-2.5">
          <Link
            href="/"
            aria-label={HOME_STRINGS.brand.homeAriaLabel}
            className="inline-flex w-fit cursor-pointer items-center rounded-[8px] transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
          >
            <OperixWordmark size="md" />
          </Link>
          <p className="max-w-[420px] text-[11px] leading-relaxed text-ink-muted">
            {HOME_STRINGS.footer.copyright}
          </p>
        </div>

        <nav
          aria-label={HOME_STRINGS.footer.navLabel}
          className="flex flex-wrap items-center gap-x-7 gap-y-2 text-[12.5px] font-medium text-ink-secondary sm:text-[13px]"
        >
          {FOOTER_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-[4px] text-ink-secondary transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
            >
              {link.label}
            </a>
          ))}
        </nav>
      </div>
    </div>
  </footer>
);
