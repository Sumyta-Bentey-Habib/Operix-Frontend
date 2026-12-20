import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons/ArrowRightIcon";
import { ClockIcon } from "@/components/icons/ClockIcon";
import { ContactsIcon } from "@/components/icons/ContactsIcon";
import type { UserProfile } from "../types/profile.types";
import { RoleBadge, StatusBadge, VerifiedBadge } from "./ProfileBadges";
import { BuildingGlyph } from "./profile-glyphs";
import { ProfileActivityList } from "./ProfileActivityList";
import { ProfileCardHeader, ProfileRow } from "./ProfileCardParts";
import { formatProfileDate, profileCard } from "./profile-surface";

function PersonalInformationCard({ profile }: { profile: UserProfile }) {
  return (
    <section
      aria-labelledby="profile-personal-heading"
      className={profileCard}
      data-profile-personal=""
    >
      <ProfileCardHeader
        id="profile-personal-heading"
        icon={<ContactsIcon size={17} />}
        title="Personal Information"
      />
      <dl className="divide-y divide-line-subtle">
        <ProfileRow label="Full Name">{profile.name}</ProfileRow>
        <ProfileRow label="Work Email">
          <span className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="min-w-0 wrap-anywhere">{profile.email}</span>
            <VerifiedBadge verified={profile.emailVerified} />
          </span>
        </ProfileRow>
        <ProfileRow label="Employee ID">
          {profile.employeeId ?? <span className="text-ink-secondary">Not assigned</span>}
        </ProfileRow>
        <ProfileRow label="Designation">
          {profile.designation ?? <span className="text-ink-secondary">Not set</span>}
        </ProfileRow>
        <ProfileRow label="Role">
          <RoleBadge role={profile.role} tone="inline" />
        </ProfileRow>
      </dl>
      <p className="border-t border-line-subtle pt-3 text-[10px] text-ink-muted">
        Last updated {formatProfileDate(profile.updatedAt)}
      </p>
    </section>
  );
}

function OrganizationCard({ profile }: { profile: UserProfile }) {
  const teamLabel = profile.team
    ? profile.team.name
    : profile.role === "SUPER_ADMIN"
      ? "Organization-wide access"
      : "No team membership";

  const showAdministeredTeams = profile.administeredTeams.length > 0 || profile.role === "ADMIN";

  return (
    <section
      aria-labelledby="profile-organization-heading"
      className={profileCard}
      data-profile-organization=""
    >
      <ProfileCardHeader
        id="profile-organization-heading"
        icon={<BuildingGlyph size={17} />}
        title="Organization"
      />
      <dl className="divide-y divide-line-subtle">
        <ProfileRow label="Team">{teamLabel}</ProfileRow>
        {showAdministeredTeams && (
          <ProfileRow label="Administered Teams">
            {profile.administeredTeams.length > 0 ? (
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
            ) : (
              <span className="text-ink-secondary">No administered teams</span>
            )}
          </ProfileRow>
        )}
        <ProfileRow label="Joined On">{formatProfileDate(profile.createdAt)}</ProfileRow>
        <ProfileRow label="Account Status">
          <StatusBadge status={profile.status} />
        </ProfileRow>
      </dl>
    </section>
  );
}

function RecentActivityCard({ activityRevision }: { activityRevision: number }) {
  return (
    <section
      aria-labelledby="profile-activity-heading"
      className={`${profileCard} flex h-full min-h-0 flex-col`}
      data-profile-recent-activity=""
    >
      <ProfileCardHeader
        id="profile-activity-heading"
        icon={<ClockIcon size={17} />}
        title="Recent Activity"
        action={
          <Link
            href="/activity"
            className="inline-flex min-h-7 items-center gap-1 rounded-[7px] border border-line bg-field px-2 text-[11px] font-semibold text-ink-secondary hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
          >
            View All
            <ArrowRightIcon size={12} />
          </Link>
        }
      />
      <div className="min-h-0 flex-1 pt-4">
        <ProfileActivityList limit={8} refreshToken={activityRevision} />
      </div>
      <p className="mt-3 border-t border-line-subtle pt-3 text-[10px] text-ink-muted">
        Latest records visible to your role and scope.
      </p>
    </section>
  );
}

/**
 * Overview composition.
 *
 * Left column: stored personal and organization facts. Right column: the real
 * authorized Activity feed. The reference's four metric cards are omitted
 * because the profile contract has no task/completion/on-time values; nothing
 * is fabricated to fill the row.
 */
export function ProfileOverview({
  profile,
  activityRevision,
}: {
  profile: UserProfile;
  activityRevision: number;
}) {
  return (
    <div className="grid min-w-0 gap-4 @min-[60rem]:grid-cols-[minmax(0,0.72fr)_minmax(0,1fr)]">
      <div className="grid min-w-0 content-start gap-4">
        <PersonalInformationCard profile={profile} />
        <OrganizationCard profile={profile} />
      </div>
      <div className="min-w-0">
        <RecentActivityCard activityRevision={activityRevision} />
      </div>
    </div>
  );
}
