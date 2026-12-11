"use client";

import { SettingsIcon } from "@/components/icons/SettingsIcon";
import { ThemeToggle } from "@/components/layout";
import { useTheme } from "@/context/ThemeContext";
import { ProfileCardHeader } from "./ProfileCardParts";
import { profileCard } from "./profile-surface";

/**
 * Preferences tab.
 *
 * Theme is the only real, browser-stored preference Operix exposes. No
 * notification, language or profile-visibility preference is invented because
 * no such contract exists.
 */
export function ProfilePreferencesPanel() {
  const { theme, resolvedTheme } = useTheme();
  const themeLabel =
    theme === "system"
      ? `System (${resolvedTheme === "dark" ? "dark" : "light"})`
      : theme === "dark"
        ? "Dark"
        : "Light";

  return (
    <div className="grid min-w-0 items-start gap-4 @min-[60rem]:grid-cols-2">
      <section
        aria-labelledby="profile-appearance-heading"
        className={profileCard}
        data-profile-preferences="theme"
      >
        <ProfileCardHeader
          id="profile-appearance-heading"
          icon={<SettingsIcon size={17} />}
          title="Appearance"
        />
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="min-w-0">
            <p className="text-[13px] font-medium text-ink">Theme</p>
            <p className="mt-0.5 text-[11px] text-ink-secondary">Current: {themeLabel}</p>
          </div>
          <div className="flex items-center gap-2 rounded-[9px] border border-line bg-field py-1 pr-1.5 pl-2.5">
            <span className="text-[11px] font-medium text-ink-secondary">Switch</span>
            <ThemeToggle size={17} />
          </div>
        </div>
        <p className="border-t border-line-subtle pt-3 text-[11px] leading-relaxed text-pretty text-ink-secondary">
          The theme is saved in this browser. It does not change your Operix account or role.
        </p>
      </section>

      <section
        aria-labelledby="profile-stored-heading"
        className={profileCard}
        data-profile-preferences="stored"
      >
        <ProfileCardHeader
          id="profile-stored-heading"
          icon={<SettingsIcon size={17} />}
          title="Stored Preferences"
        />
        <div className="grid gap-2 pt-3">
          <p className="text-[12px] leading-relaxed text-pretty text-ink-secondary">
            Only the theme preference is stored for your profile. Notification, language and
            profile-visibility preferences are not part of the current Operix contract.
          </p>
          <p className="text-[10px] leading-relaxed text-pretty text-ink-muted">
            Account defaults come from your role and Team membership, not from this page.
          </p>
        </div>
      </section>
    </div>
  );
}
