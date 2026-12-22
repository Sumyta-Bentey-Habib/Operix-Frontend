import Link from "next/link";
import { LockIcon } from "@/components/icons/LockIcon";
import { ShieldCheckIcon } from "@/components/icons/ShieldCheckIcon";
import type { UserProfile } from "../types/profile.types";
import { RoleBadge, StatusBadge, VerifiedBadge } from "./ProfileBadges";
import { ProfileCardHeader, ProfileRow } from "./ProfileCardParts";
import { BuildingGlyph } from "./profile-glyphs";
import { formatProfileDate, getTeamSummary, profileCard } from "./profile-surface";
import { ProfileAdminAccessPanel } from "./ProfileAdminAccessPanel";

/**
 * Account & Access tab.
 *
 * Only stored, read-only facts from the B1 profile contract are shown. There is
 * no password, session or credential mutation here: password changes remain the
 * existing secure reset flow. Active Members may submit an Admin access request
 * for Super Admin review; role changes remain backend-authoritative.
 */
export function ProfileSecurityPanel({
  profile,
  onPromotionApproved,
}: {
  profile: UserProfile;
  onPromotionApproved?: () => void;
}) {
  return (
    <div className="grid min-w-0 items-start gap-4">
      <div className="grid min-w-0 items-start gap-4 @min-[60rem]:grid-cols-2">
        <section
          aria-labelledby="profile-security-heading"
          className={profileCard}
          data-profile-security=""
        >
          <ProfileCardHeader
            id="profile-security-heading"
            icon={<ShieldCheckIcon size={17} />}
            title="Sign-in & Security"
          />
          <dl className="divide-y divide-line-subtle">
            <ProfileRow label="Work Email">
              <span className="min-w-0 wrap-anywhere">{profile.email}</span>
            </ProfileRow>
            <ProfileRow label="Email Verification">
              <span className="flex flex-wrap items-center gap-2">
                <VerifiedBadge verified={profile.emailVerified} />
                <span className="text-[11px] text-ink-secondary">
                  {profile.emailVerified
                    ? "The address is confirmed."
                    : "The address has not been confirmed."}
                </span>
              </span>
            </ProfileRow>
            <ProfileRow label="Password">
              <span className={profile.passwordSetupRequired ? "text-caution" : "text-ink"}>
                {profile.passwordSetupRequired ? "Setup required" : "Set up"}
              </span>
            </ProfileRow>
            <ProfileRow label="Account Status">
              <StatusBadge status={profile.status} />
            </ProfileRow>
          </dl>

          <div className="mt-3 grid gap-2 border-t border-line-subtle pt-3">
            <p className="text-[11px] leading-relaxed text-pretty text-ink-secondary">
              Passwords are changed through the secure reset flow, not this page.
            </p>
            <Link
              href="/forgot-password"
              className="inline-flex w-fit min-h-8 items-center gap-1.5 rounded-[7px] border border-line bg-field px-2.5 text-[11px] font-semibold text-ink hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
            >
              Open password reset
              <LockIcon size={12} />
            </Link>
          </div>
        </section>

        <section
          aria-labelledby="profile-access-heading"
          className={profileCard}
          data-profile-access=""
        >
          <ProfileCardHeader
            id="profile-access-heading"
            icon={<BuildingGlyph size={17} />}
            title="Access & Membership"
          />
          <dl className="divide-y divide-line-subtle">
            <ProfileRow label="Role">
              <RoleBadge role={profile.role} tone="inline" />
            </ProfileRow>
            <ProfileRow label="Team">{getTeamSummary(profile)}</ProfileRow>
            {profile.administeredTeams.length > 0 && (
              <ProfileRow label="Administered Teams">
                <ul className="flex flex-wrap gap-1.5">
                  {profile.administeredTeams.map((team) => (
                    <li
                      key={team.id}
                      className="min-w-0 rounded-full border border-line bg-subtle px-2 py-0.5 text-[11px] font-medium text-ink wrap-anywhere"
                    >
                      {team.name}
                    </li>
                  ))}
                </ul>
              </ProfileRow>
            )}
            <ProfileRow label="Joined On">{formatProfileDate(profile.createdAt)}</ProfileRow>
          </dl>
          <p className="mt-3 flex items-start gap-1.5 border-t border-line-subtle pt-3 text-[10px] leading-relaxed text-pretty text-ink-muted">
            <span aria-hidden="true" className="mt-0.5 shrink-0">
              <LockIcon size={11} />
            </span>
            Role, account status, email, Employee ID and Team membership are managed by Operix
            administrators and cannot be edited through this profile.
          </p>
        </section>
      </div>
      <ProfileAdminAccessPanel profile={profile} onPromotionApproved={onPromotionApproved} />
    </div>
  );
}
