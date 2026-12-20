"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { HOME_STRINGS } from "@/constants/home-strings";
import { OperixWordmark } from "../OperixWordmark/OperixWordmark";

const NAV_LINKS = [
  { href: "#platform", label: HOME_STRINGS.nav.product },
  { href: "#features", label: HOME_STRINGS.nav.features },
  { href: "#how-it-works", label: HOME_STRINGS.nav.howItWorks },
] as const;

export const HomeHeader: React.FC = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="home-enter absolute inset-x-0 top-0 z-40">
      <div className="mx-auto flex h-20 max-w-[1680px] items-center justify-between px-5 sm:px-8 lg:px-[clamp(2rem,6.7vw,7rem)]">
        <Link
          href="/"
          aria-label={HOME_STRINGS.brand.homeAriaLabel}
          onClick={closeMenu}
          className="inline-flex cursor-pointer items-center rounded-[8px] transition-opacity hover:opacity-85 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
        >
          <OperixWordmark size="lg" />
        </Link>

        <nav
          aria-label={HOME_STRINGS.nav.label}
          className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-10 lg:flex xl:gap-11"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="rounded-[4px] text-[15px] font-medium text-ink-secondary transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-6 lg:flex">
          <Link
            href="/login"
            className="rounded-[4px] text-[14.5px] font-medium text-ink transition-colors hover:text-ink-secondary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand"
          >
            {HOME_STRINGS.nav.signIn}
          </Link>
          <Link
            href="/request-portal-access"
            className="inline-flex h-11 cursor-pointer items-center justify-center rounded-[10px] bg-ink px-5 text-[13.5px] font-semibold text-ink-inverse transition-[opacity,transform] hover:opacity-90 active:translate-y-px focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            {HOME_STRINGS.nav.requestAccess}
          </Link>
        </div>

        <button
          ref={menuButtonRef}
          type="button"
          aria-label={menuOpen ? HOME_STRINGS.nav.closeMenu : HOME_STRINGS.nav.openMenu}
          aria-expanded={menuOpen}
          aria-controls="mobile-navigation"
          onClick={() => setMenuOpen((open) => !open)}
          className="grid size-10 place-items-center rounded-[9px] border border-line bg-elevated text-ink transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand lg:hidden"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 18 18"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            aria-hidden="true"
          >
            {menuOpen ? (
              <path d="M4 4 14 14M14 4 4 14" />
            ) : (
              <path d="M2.5 5h13M2.5 9h13M2.5 13h13" />
            )}
          </svg>
        </button>
      </div>

      {menuOpen && (
        <div
          id="mobile-navigation"
          className="home-menu-in absolute inset-x-4 top-[74px] rounded-[16px] border border-line bg-elevated p-4 shadow-2xl lg:hidden"
        >
          <nav aria-label={HOME_STRINGS.nav.mobileLabel} className="flex flex-col">
            {NAV_LINKS.map((link, index) => (
              <a
                key={link.href}
                href={link.href}
                onClick={closeMenu}
                className={[
                  "rounded-[6px] py-3 text-[15px] font-medium text-ink transition-colors hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
                  index < NAV_LINKS.length - 1 ? "border-b border-line-subtle" : "",
                ].join(" ")}
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-4 grid gap-2.5">
            <Link
              href="/login"
              onClick={closeMenu}
              className="inline-flex h-11 items-center justify-center rounded-[9px] border border-line bg-canvas text-[13px] font-semibold text-ink transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              {HOME_STRINGS.nav.signIn}
            </Link>
            <Link
              href="/request-portal-access"
              onClick={closeMenu}
              className="inline-flex h-11 items-center justify-center rounded-[9px] bg-ink text-[13px] font-semibold text-ink-inverse transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              {HOME_STRINGS.nav.requestAccess}
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
