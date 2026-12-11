import { ClockIcon } from "@/components/icons/ClockIcon";
import { ProfileActivityList } from "./ProfileActivityList";
import { ProfileCardHeader } from "./ProfileCardParts";
import { profileCard } from "./profile-surface";

export function ProfileActivityPanel({ activityRevision = 0 }: { activityRevision?: number }) {
  return (
    <section
      aria-labelledby="profile-activity-tab-heading"
      className={profileCard}
      data-profile-activity-tab=""
    >
      <ProfileCardHeader
        id="profile-activity-tab-heading"
        icon={<ClockIcon size={17} />}
        title="Your Activity"
      />
      <div className="pt-4">
        <ProfileActivityList limit={12} refreshToken={activityRevision} />
      </div>
      <p className="mt-3 border-t border-line-subtle pt-3 text-[10px] text-ink-muted">
        Only activity records your role is authorized to see are listed. The backend enforces the
        viewer scope.
      </p>
    </section>
  );
}
