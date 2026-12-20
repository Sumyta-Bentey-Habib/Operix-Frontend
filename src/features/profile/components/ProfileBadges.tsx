import { CheckCircleIcon } from "@/components/icons/CheckCircleIcon";
import { ContactsIcon } from "@/components/icons/ContactsIcon";
import { ShieldCheckIcon } from "@/components/icons/ShieldCheckIcon";
import type { UserRole, UserStatus } from "@/types/auth";
import { CrownGlyph } from "./profile-glyphs";
import { ROLE_SHORT_LABEL, STATUS_META } from "./profile-surface";

export function RoleBadge({ role, tone = "hero" }: { role: UserRole; tone?: "hero" | "inline" }) {
  const palette =
    tone === "hero"
      ? "border-brand/35 bg-white/60 text-brand dark:border-brand/45 dark:bg-brand/15 dark:text-[#fca5a5]"
      : "border-brand/35 bg-brand/10 text-brand";

  return (
    <span
      data-profile-role={role}
      className={`inline-flex min-h-6 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold whitespace-nowrap ${palette}`}
    >
      <span aria-hidden="true" className="inline-flex items-center">
        {role === "SUPER_ADMIN" ? (
          <CrownGlyph size={12} />
        ) : role === "ADMIN" ? (
          <ShieldCheckIcon size={12} />
        ) : (
          <ContactsIcon size={12} />
        )}
      </span>
      {ROLE_SHORT_LABEL[role]}
    </span>
  );
}

export function StatusBadge({ status }: { status: UserStatus }) {
  const meta = STATUS_META[status];
  return (
    <span
      data-profile-status={status}
      className={`inline-flex min-h-6 items-center gap-1.5 rounded-full border px-2.5 text-[11px] font-semibold whitespace-nowrap ${meta.chip}`}
    >
      <span aria-hidden="true" className={`size-1.5 rounded-full ${meta.dot}`} />
      {meta.label}
    </span>
  );
}

export function VerifiedBadge({ verified }: { verified: boolean }) {
  return (
    <span
      className={`inline-flex min-h-5 items-center gap-1 rounded-full border px-1.5 text-[10px] font-semibold whitespace-nowrap ${
        verified
          ? "border-positive/35 bg-positive/10 text-positive"
          : "border-caution/35 bg-caution/10 text-caution"
      }`}
    >
      <CheckCircleIcon size={10} />
      {verified ? "Verified" : "Not verified"}
    </span>
  );
}
