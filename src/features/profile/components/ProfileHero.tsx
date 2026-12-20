"use client";

import { useState } from "react";
import { MailIcon } from "@/components/icons/MailIcon";
import type { UserProfile } from "../types/profile.types";
import { RoleBadge } from "./ProfileBadges";
import { BuildingGlyph, PencilGlyph } from "./profile-glyphs";
import { getProfileInitials, getTeamSummary } from "./profile-surface";

const avatarSizes = {
  hero: "size-20 text-2xl sm:size-[92px] sm:text-[26px]",
  compact: "size-10 text-sm",
} as const;

export function ProfileAvatar({
  name,
  image,
  size = "hero",
}: {
  name: string;
  image: string | null;
  size?: keyof typeof avatarSizes;
}) {
  const [failedImage, setFailedImage] = useState<string | null>(null);
  const hasFailed = image !== null && failedImage === image;
  const usableImage = image && image.trim().length > 0 && !hasFailed;

  return (
    <span
      data-profile-avatar=""
      className={`grid shrink-0 place-items-center overflow-hidden rounded-full bg-[linear-gradient(145deg,#ff6b6b,#d21f2b)] font-bold tracking-[0.04em] text-white shadow-[0_8px_24px_rgba(190,18,35,0.35)] ring-1 ring-brand/30 dark:ring-white/20 ${avatarSizes[size]}`}
    >
      {usableImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- avatars are arbitrary stored URLs, not Next image-loader assets
        <img
          src={image}
          alt=""
          aria-hidden="true"
          className="size-full object-cover"
          onError={() => setFailedImage(image)}
        />
      ) : (
        <span aria-hidden="true">{getProfileInitials(name)}</span>
      )}
    </span>
  );
}

export function ProfileHero({ profile, onEdit }: { profile: UserProfile; onEdit: () => void }) {
  const canEdit = profile.editableFields.length > 0;
  const team = getTeamSummary(profile);

  return (
    <header
      data-profile-hero=""
      className="relative isolate min-w-0 overflow-hidden rounded-[16px] border border-[#e7c7c9] bg-[linear-gradient(112deg,#fff7f7_0%,#ffe9e9_46%,#ffd7d9_100%)] dark:border-[#521820] dark:bg-[linear-gradient(112deg,#1c070a_0%,#2a0b10_42%,#451018_74%,#5e1720_100%)]"
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(78%_145%_at_97%_-15%,rgba(239,68,68,0.34),transparent_62%)] dark:bg-[radial-gradient(78%_145%_at_97%_-15%,rgba(248,113,113,0.46),transparent_62%)]"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-[9%] h-[330px] w-[110px] rotate-[24deg] rounded-full bg-[linear-gradient(180deg,rgba(255,255,255,0.55),rgba(255,255,255,0))] blur-2xl dark:bg-[linear-gradient(180deg,rgba(255,120,120,0.34),rgba(255,120,120,0))]"
      />

      <div className="relative flex min-w-0 flex-wrap items-center gap-x-5 gap-y-4 p-4 sm:p-5 lg:p-6">
        <ProfileAvatar name={profile.name} image={profile.image} />

        <div className="min-w-0 flex-1 basis-[17rem]">
          <div className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1.5">
            <h1
              data-profile-name=""
              className="min-w-0 text-[26px] leading-tight font-bold text-balance text-ink wrap-anywhere sm:text-[30px] dark:text-white"
            >
              {profile.name}
            </h1>
            <RoleBadge role={profile.role} />
          </div>

          <div className="mt-1.5 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-ink-secondary sm:text-[13px] dark:text-white/75">
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <span aria-hidden="true" className="shrink-0">
                <MailIcon size={14} />
              </span>
              <span data-profile-email="" className="min-w-0 truncate">
                {profile.email}
              </span>
            </span>
            <span
              aria-hidden="true"
              className="hidden size-1 shrink-0 rounded-full bg-ink-muted/50 sm:block dark:bg-white/30"
            />
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <span aria-hidden="true" className="shrink-0">
                <BuildingGlyph size={14} />
              </span>
              <span data-profile-team="" className="min-w-0 truncate">
                {team}
              </span>
            </span>
          </div>
        </div>

        {canEdit ? (
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-[10px] border border-brand/25 bg-white/70 px-4 text-[13px] font-semibold text-ink transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand sm:ml-auto sm:w-auto dark:border-white/20 dark:bg-black/25 dark:text-white dark:hover:bg-black/35"
          >
            <PencilGlyph size={14} />
            Edit Profile
          </button>
        ) : (
          <p className="w-full text-[11px] text-ink-secondary sm:ml-auto sm:w-auto dark:text-white/70">
            Profile editing is managed by an administrator.
          </p>
        )}
      </div>
    </header>
  );
}
