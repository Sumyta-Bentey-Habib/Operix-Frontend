"use client";

import { useEffect, useId, useMemo, useRef, useState, type FormEvent } from "react";
import { LockIcon } from "@/components/icons/LockIcon";
import { OperixLoading } from "@/components/ui/OperixLoading";
import { isOperixApiError } from "@/lib/api";
import { profileApi } from "../api/profile.api";
import type { UpdateProfileInput, UserProfile } from "../types/profile.types";
import { RoleBadge } from "./ProfileBadges";
import {
  getTeamSummary,
  profileControl,
  profileField,
  profilePrimaryButton,
} from "./profile-surface";

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  '[tabindex]:not([tabindex="-1"])',
].join(",");

interface FieldErrors {
  name?: string;
  designation?: string;
}

function mapUpdateError(error: unknown): { form?: string } & FieldErrors {
  if (!isOperixApiError(error)) {
    return { form: error instanceof Error ? error.message : "Profile update failed." };
  }

  const details = Array.isArray(error.details)
    ? error.details.filter((item): item is string => typeof item === "string")
    : [];
  const nameError = details.find((message) => /name/i.test(message));
  const designationError = details.find((message) => /designation/i.test(message));
  const mapped: { form?: string } & FieldErrors = {
    ...(nameError ? { name: nameError } : {}),
    ...(designationError ? { designation: designationError } : {}),
  };

  if (!nameError && !designationError) {
    mapped.form = details[0] ?? error.message;
  }

  return mapped;
}

/**
 * Edit Profile dialog.
 *
 * The form is generated from the backend's `editableFields` allowlist. Only the
 * fields the user may change are rendered, only changed values are submitted,
 * and role, status, email, Employee ID, Team membership and credentials are
 * shown read-only.
 */
export function EditProfileDialog({
  profile,
  onClose,
  onSaved,
}: {
  profile: UserProfile;
  onClose: () => void;
  onSaved: (profile: UserProfile) => void;
}) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);

  const [name, setName] = useState(profile.name);
  const [designation, setDesignation] = useState(profile.designation ?? "");
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  const canEditName = profile.editableFields.includes("name");
  const canEditDesignation = profile.editableFields.includes("designation");

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const preferred = dialog.querySelector<HTMLElement>("[data-autofocus]");
    const initial = preferred ?? dialog.querySelector<HTMLElement>(FOCUSABLE_SELECTOR) ?? dialog;
    initial.focus();

    return () => {
      const previous = previouslyFocusedRef.current;
      previouslyFocusedRef.current = null;
      if (previous?.isConnected) previous.focus();
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        if (!pending) onClose();
        return;
      }
      if (event.key !== "Tab") return;

      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusables = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
      if (focusables.length === 0) {
        event.preventDefault();
        dialog.focus();
        return;
      }

      const first = focusables[0]!;
      const last = focusables[focusables.length - 1]!;
      const active = document.activeElement;
      const inside = active instanceof Node && dialog.contains(active);

      if (event.shiftKey) {
        if (!inside || active === first) {
          event.preventDefault();
          last.focus();
        }
        return;
      }
      if (!inside || active === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose, pending]);

  const changes = useMemo<UpdateProfileInput>(() => {
    const next: UpdateProfileInput = {};

    if (canEditName) {
      const nextName = name.trim();
      if (nextName !== profile.name) next.name = nextName;
    }

    if (canEditDesignation) {
      const trimmed = designation.trim();
      const nextDesignation = trimmed.length > 0 ? trimmed : null;
      if (nextDesignation !== (profile.designation ?? null)) {
        next.designation = nextDesignation;
      }
    }

    return next;
  }, [canEditDesignation, canEditName, designation, name, profile.designation, profile.name]);

  const nameBlank = canEditName && name.trim().length === 0;
  const nameTooLong = name.trim().length > 120;
  const designationTooLong = designation.trim().length > 120;
  const hasChanges = Object.keys(changes).length > 0;
  const canSubmit = !pending && hasChanges && !nameBlank && !nameTooLong && !designationTooLong;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canSubmit) return;

    setPending(true);
    setFormError(null);
    setFieldErrors({});

    try {
      const updated = await profileApi.update(changes);
      onSaved(updated);
    } catch (error) {
      const mapped = mapUpdateError(error);
      const { form, ...fields } = mapped;
      setFormError(form ?? null);
      setFieldErrors(fields);
    } finally {
      setPending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-black/65 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={(event) => {
        if (!pending && dialogRef.current && !dialogRef.current.contains(event.target as Node)) {
          onClose();
        }
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        aria-busy={pending}
        tabIndex={-1}
        className="relative my-auto w-full max-w-[560px] min-w-0 rounded-[16px] border border-line bg-elevated shadow-[var(--shadow-card)]"
      >
        <header className="flex items-start justify-between gap-3 border-b border-line-subtle px-5 pt-5 pb-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg leading-tight font-bold text-ink">
              Edit Profile
            </h2>
            <p id={descriptionId} className="mt-1 text-[12px] text-pretty text-ink-secondary">
              Update the fields your account is allowed to change.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={pending}
            aria-label="Close edit profile"
            className="grid size-9 shrink-0 place-items-center rounded-[9px] border border-line bg-field text-ink-secondary hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-60"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M6 6L18 18M18 6L6 18"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </header>

        <form onSubmit={handleSubmit} noValidate>
          <div className="grid gap-3 px-5 py-4">
            {formError && (
              <p
                role="alert"
                className="rounded-[9px] border border-critical/35 bg-critical/10 px-3 py-2 text-[12px] text-pretty text-critical"
              >
                {formError}
              </p>
            )}

            {canEditName && (
              <label className="grid gap-1.5">
                <span className="text-[12px] font-semibold text-ink">Full name</span>
                <input
                  data-autofocus
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  maxLength={120}
                  autoComplete="name"
                  required
                  aria-invalid={nameBlank || Boolean(fieldErrors.name)}
                  aria-describedby={fieldErrors.name ? `${titleId}-name-error` : undefined}
                  className={profileField}
                />
                {(nameBlank || fieldErrors.name) && (
                  <span id={`${titleId}-name-error`} className="text-[11px] text-critical">
                    {fieldErrors.name ?? "Enter your name."}
                  </span>
                )}
              </label>
            )}

            {canEditDesignation && (
              <label className="grid gap-1.5">
                <span className="text-[12px] font-semibold text-ink">Designation</span>
                <input
                  value={designation}
                  onChange={(event) => setDesignation(event.target.value)}
                  maxLength={120}
                  autoComplete="organization-title"
                  aria-invalid={Boolean(fieldErrors.designation)}
                  aria-describedby={
                    fieldErrors.designation ? `${titleId}-designation-error` : undefined
                  }
                  className={profileField}
                  placeholder="No designation"
                />
                {fieldErrors.designation && (
                  <span id={`${titleId}-designation-error`} className="text-[11px] text-critical">
                    {fieldErrors.designation}
                  </span>
                )}
              </label>
            )}

            {!canEditName && !canEditDesignation && (
              <p className="rounded-[9px] border border-line bg-subtle px-3 py-2 text-[12px] text-ink-secondary">
                Your profile is managed by an administrator. There are no self-service fields to
                edit.
              </p>
            )}

            <div className="mt-1 grid gap-1.5 rounded-[9px] border border-line bg-subtle px-3 py-2.5">
              <p className="flex items-center gap-1.5 text-[11px] font-semibold text-ink-secondary">
                <span aria-hidden="true">
                  <LockIcon size={11} />
                </span>
                Managed by Operix
              </p>
              <dl className="grid gap-1 text-[11px]">
                <div className="flex min-w-0 items-center justify-between gap-2">
                  <dt className="text-ink-secondary">Email</dt>
                  <dd className="min-w-0 truncate text-right text-ink">{profile.email}</dd>
                </div>
                <div className="flex min-w-0 items-center justify-between gap-2">
                  <dt className="text-ink-secondary">Employee ID</dt>
                  <dd className="min-w-0 truncate text-right text-ink">
                    {profile.employeeId ?? "Not assigned"}
                  </dd>
                </div>
                <div className="flex min-w-0 items-center justify-between gap-2">
                  <dt className="text-ink-secondary">Role</dt>
                  <dd className="shrink-0">
                    <RoleBadge role={profile.role} tone="inline" />
                  </dd>
                </div>
                <div className="flex min-w-0 items-center justify-between gap-2">
                  <dt className="text-ink-secondary">Team</dt>
                  <dd className="min-w-0 truncate text-right text-ink">
                    {getTeamSummary(profile)}
                  </dd>
                </div>
              </dl>
              <p className="mt-0.5 text-[10px] leading-relaxed text-ink-muted">
                Role, status, email, Employee ID, Team membership and credentials cannot be changed
                here.
              </p>
            </div>
          </div>

          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-line-subtle px-5 py-4">
            <span className="min-h-5">
              {pending && <OperixLoading variant="inline" message="Saving profile." />}
            </span>
            <div className="ml-auto flex flex-wrap items-center gap-2">
              <button type="button" onClick={onClose} disabled={pending} className={profileControl}>
                Cancel
              </button>
              <button type="submit" disabled={!canSubmit} className={profilePrimaryButton}>
                {pending ? "Saving…" : "Save changes"}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  );
}
