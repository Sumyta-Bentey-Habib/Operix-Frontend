"use client";

import { FormEvent, ReactNode, RefObject, useId, useMemo, useRef, useState } from "react";
import { ContactsIcon, LockIcon, MailIcon, ShieldCheckIcon, UserIcon } from "@/components/icons";
import type { AdminTeam } from "../../hooks/use-admin-teams";
import type { Admin, CreateAdminInput, UpdateAdminInput } from "../../types/admin.types";
import { AdminGlyph } from "../AdminGlyph";
import {
  adminInitials,
  adminRoleChip,
  adminRoleLabel,
  adminStatusChip,
  adminStatusLabel,
} from "../admin-ui";
import { formatDisplayDate } from "@/utils/date";

export type AdminFormField = "name" | "email" | "employeeId" | "designation" | "form";
export type AdminFormFieldErrors = Partial<Record<AdminFormField, string>>;

export interface AdminFormProps {
  mode: "create" | "edit";
  admin?: Admin;
  pending?: boolean;
  fieldErrors?: AdminFormFieldErrors;
  teams?: AdminTeam[];
  teamsLoading?: boolean;
  teamsError?: unknown;
  onSubmit: (input: CreateAdminInput | UpdateAdminInput) => void;
  onCancel: () => void;
  onFieldEdit?: (field: AdminFormField) => void;
}

const trimOrUndefined = (value: string): string | undefined => {
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
};

const nullableChangedValue = (
  value: string,
  original: string | null | undefined,
): string | null | undefined => {
  const trimmed = value.trim();
  const next = trimmed ? trimmed : null;
  return next === (original ?? null) ? undefined : next;
};

const inputFrame =
  "mt-1.5 flex min-h-11 min-w-0 items-center gap-2 rounded-[10px] border px-3 transition-colors focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-brand/40";
const inputClass =
  "min-w-0 flex-1 bg-transparent py-2 text-sm text-ink outline-none placeholder:text-ink-muted read-only:cursor-default read-only:text-ink-secondary";
const fieldLabel = "flex items-center gap-1.5 text-[12px] leading-tight font-semibold text-ink";
const secondaryButton =
  "inline-flex min-h-10 items-center justify-center rounded-[10px] border border-line bg-elevated px-4 text-sm font-semibold text-ink transition-colors hover:bg-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50";
const primaryButton =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-[10px] border border-brand bg-brand px-4 text-sm font-semibold text-ink-onbrand shadow-[0_0_18px_rgba(220,38,38,0.22)] transition-colors hover:bg-brand-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-not-allowed disabled:opacity-50";

export const AdminForm = ({
  mode,
  admin,
  pending = false,
  fieldErrors,
  teams = [],
  teamsLoading = false,
  teamsError = null,
  onSubmit,
  onCancel,
  onFieldEdit,
}: AdminFormProps) => {
  const formId = useId();
  const nameId = `${formId}-name`;
  const emailId = `${formId}-email`;
  const employeeIdId = `${formId}-employee-id`;
  const designationId = `${formId}-designation`;
  const passwordId = `${formId}-password`;

  const [name, setName] = useState(admin?.name ?? "");
  const [email, setEmail] = useState(admin?.email ?? "");
  const [initialPassword, setInitialPassword] = useState("");
  const [employeeId, setEmployeeId] = useState(admin?.employeeId ?? "");
  const [designation, setDesignation] = useState(admin?.designation ?? "");
  const [localErrors, setLocalErrors] = useState<AdminFormFieldErrors>({});

  const nameRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const employeeIdRef = useRef<HTMLInputElement>(null);
  const designationRef = useRef<HTMLInputElement>(null);

  const updatePayload = useMemo<UpdateAdminInput>(() => {
    if (!admin) return {};

    return {
      ...(name.trim() !== admin.name ? { name: name.trim() } : {}),
      ...(nullableChangedValue(employeeId, admin.employeeId) !== undefined
        ? { employeeId: nullableChangedValue(employeeId, admin.employeeId) }
        : {}),
      ...(nullableChangedValue(designation, admin.designation) !== undefined
        ? { designation: nullableChangedValue(designation, admin.designation) }
        : {}),
    };
  }, [admin, designation, employeeId, name]);

  const saveDisabled =
    pending ||
    (mode === "edit" && Object.keys(updatePayload).length === 0) ||
    (mode === "create" && (!name.trim() || !email.trim() || !initialPassword));

  const errorFor = (field: AdminFormField): string | undefined =>
    localErrors[field] ?? fieldErrors?.[field];

  const clearFieldError = (field: AdminFormField) => {
    setLocalErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    onFieldEdit?.(field);
  };

  const validate = (): AdminFormFieldErrors => {
    const errors: AdminFormFieldErrors = {};
    const trimmedName = name.trim();
    if (!trimmedName) errors.name = "Full name is required.";
    else if (trimmedName.length > 120) errors.name = "Full name must be 120 characters or fewer.";

    if (employeeId.trim().length > 80)
      errors.employeeId = "Employee ID must be 80 characters or fewer.";
    if (designation.trim().length > 120)
      errors.designation = "Designation must be 120 characters or fewer.";

    if (mode === "create") {
      if (!email.trim()) errors.email = "Email is required.";
      if (!initialPassword) errors.form = "An initial password is required.";
    }

    return errors;
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (pending) return;

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setLocalErrors(errors);
      const first = (["name", "email", "employeeId", "designation"] as const).find(
        (field) => errors[field],
      );
      if (first === "name") nameRef.current?.focus();
      else if (first === "email") emailRef.current?.focus();
      else if (first === "employeeId") employeeIdRef.current?.focus();
      else if (first === "designation") designationRef.current?.focus();
      return;
    }

    setLocalErrors({});
    if (mode === "create") {
      onSubmit({
        name: name.trim(),
        email: email.trim(),
        initialPassword,
        ...(trimOrUndefined(employeeId) ? { employeeId: trimOrUndefined(employeeId) } : {}),
        ...(trimOrUndefined(designation) ? { designation: trimOrUndefined(designation) } : {}),
      });
      return;
    }

    onSubmit(updatePayload);
  };

  const formError = localErrors.form ?? fieldErrors?.form;
  const initials = admin ? adminInitials(admin.name) : "";

  return (
    <form
      id={formId}
      onSubmit={handleSubmit}
      className="@container flex min-h-full flex-col"
      noValidate
    >
      <div className="grid min-h-0 flex-1 @min-[48rem]:grid-cols-[240px_minmax(0,1fr)]">
        {mode === "edit" && admin && (
          <aside
            aria-label="Admin identity"
            className="flex min-w-0 flex-col gap-4 border-b border-line-subtle bg-subtle/50 p-5 @min-[48rem]:items-center @min-[48rem]:border-r @min-[48rem]:border-b-0 @min-[48rem]:text-center"
          >
            <div className="flex min-w-0 items-center gap-3 @min-[48rem]:flex-col">
              <span
                aria-hidden="true"
                className="grid size-16 shrink-0 place-items-center rounded-full bg-linear-to-br from-brand to-brand-hover text-xl font-bold text-ink-onbrand shadow-[0_0_24px_rgba(220,38,38,0.28)]"
              >
                {initials}
              </span>
              <div className="min-w-0">
                <p className="text-base leading-tight font-bold wrap-anywhere text-ink">
                  {admin.name}
                </p>
                <p className="mt-0.5 text-[11px] wrap-anywhere text-ink-secondary">{admin.email}</p>
                <span className={adminRoleChip + " mt-1.5"}>
                  <ShieldCheckIcon size={12} />
                  {adminRoleLabel(admin.role)}
                </span>
              </div>
            </div>

            <div
              aria-current="true"
              className="flex w-full items-center justify-center gap-2 rounded-[10px] border border-brand/30 bg-brand/10 px-3 py-2 text-xs font-semibold text-ink"
            >
              <UserIcon size={14} />
              Profile Details
            </div>

            <p className="text-[11px] leading-relaxed text-pretty text-ink-muted @min-[48rem]:text-center">
              Role, status and Team ownership are managed outside this form.
            </p>
          </aside>
        )}

        <div className="min-w-0 p-5 sm:p-6">
          <header className="flex items-start gap-2.5">
            <span aria-hidden="true" className="mt-0.5 shrink-0 text-brand">
              <UserIcon size={20} />
            </span>
            <div className="min-w-0">
              <h3 className="text-base leading-tight font-semibold text-ink">
                {mode === "create" ? "New Admin" : "Profile Details"}
              </h3>
              <p className="mt-0.5 text-[11px] text-pretty text-ink-secondary">
                {mode === "create"
                  ? "Create the administrator account and its sign-in details."
                  : "Update basic administrator information."}
              </p>
            </div>
          </header>

          {formError && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-[10px] border border-critical/40 bg-critical/10 px-3 py-2 text-[11px] leading-relaxed text-critical"
            >
              <AdminGlyph kind="alert" size={14} className="mt-0.5 shrink-0" />
              <span className="min-w-0 wrap-anywhere">{formError}</span>
            </div>
          )}

          <div className="mt-4 grid gap-4 @min-[34rem]:grid-cols-2">
            <Field
              id={nameId}
              label="Full Name"
              required
              icon={<UserIcon size={15} />}
              value={name}
              onChange={(value) => {
                setName(value);
                clearFieldError("name");
              }}
              error={errorFor("name")}
              maxLength={120}
              autoComplete="name"
              inputRef={nameRef}
              dataAutofocus={mode === "edit"}
            />

            <Field
              id={emailId}
              label="Email"
              required={mode === "create"}
              icon={<MailIcon size={15} />}
              value={email}
              onChange={(value) => {
                setEmail(value);
                clearFieldError("email");
              }}
              error={errorFor("email")}
              maxLength={320}
              type="email"
              autoComplete="email"
              inputRef={emailRef}
              readOnly={mode === "edit"}
              hint={mode === "edit" ? "Email cannot be changed from this form." : undefined}
            />

            <Field
              id={employeeIdId}
              label="Employee ID"
              icon={<AdminGlyph kind="id" size={15} />}
              value={employeeId}
              onChange={(value) => {
                setEmployeeId(value);
                clearFieldError("employeeId");
              }}
              error={errorFor("employeeId")}
              maxLength={80}
              autoComplete="off"
              inputRef={employeeIdRef}
            />

            <Field
              id={designationId}
              label="Designation"
              icon={<AdminGlyph kind="briefcase" size={15} />}
              value={designation}
              onChange={(value) => {
                setDesignation(value);
                clearFieldError("designation");
              }}
              error={errorFor("designation")}
              maxLength={120}
              autoComplete="organization-title"
              inputRef={designationRef}
            />

            {mode === "create" && (
              <Field
                id={passwordId}
                label="Initial Password"
                required
                icon={<LockIcon size={15} />}
                value={initialPassword}
                onChange={(value) => {
                  setInitialPassword(value);
                  clearFieldError("form");
                }}
                type="password"
                autoComplete="new-password"
                maxLength={128}
                hint="The Admin changes this after the first sign-in."
              />
            )}
          </div>

          {mode === "edit" && admin && (
            <section
              aria-label="Read-only account attributes"
              className="mt-6 rounded-[12px] border border-line bg-subtle/40 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-ink">Account</h3>
                <span className="text-[10px] font-semibold tracking-[0.08em] text-ink-muted uppercase">
                  Read-only
                </span>
              </div>
              <dl className="mt-3 grid gap-3 @min-[34rem]:grid-cols-2">
                <ReadOnlyItem label="Role">
                  <span className={adminRoleChip}>
                    <ShieldCheckIcon size={12} />
                    {adminRoleLabel(admin.role)}
                  </span>
                </ReadOnlyItem>
                <ReadOnlyItem label="Status">
                  <span
                    className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold tracking-[0.04em] uppercase ${adminStatusChip[admin.status]}`}
                  >
                    {adminStatusLabel[admin.status]}
                  </span>
                </ReadOnlyItem>
                <ReadOnlyItem label="Administered Teams">
                  <span className="inline-flex min-w-0 items-start gap-1.5">
                    <ContactsIcon size={13} className="mt-0.5 shrink-0 text-ink-muted" />
                    <TeamValue teams={teams} loading={teamsLoading} error={Boolean(teamsError)} />
                  </span>
                </ReadOnlyItem>
                <ReadOnlyItem label="Created">
                  <span className="tabular-nums">{formatDisplayDate(admin.createdAt)}</span>
                </ReadOnlyItem>
              </dl>
            </section>
          )}
        </div>
      </div>

      <footer className="sticky bottom-0 z-10 mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-line-subtle bg-elevated px-5 py-4 sm:px-6">
        <p className="text-[11px] text-ink-secondary">
          {mode === "edit" && admin ? (
            <>
              Last updated:{" "}
              <span className="tabular-nums text-ink">{formatDisplayDate(admin.updatedAt)}</span>
            </>
          ) : (
            "New administrator account"
          )}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" className={secondaryButton} onClick={onCancel} disabled={pending}>
            Cancel
          </button>
          <button type="submit" className={primaryButton} disabled={saveDisabled}>
            {pending && (
              <span
                aria-hidden="true"
                className="size-3.5 animate-spin rounded-full border-2 border-ink-onbrand/40 border-t-ink-onbrand"
              />
            )}
            {pending ? "Saving..." : mode === "create" ? "Save" : "Save Changes"}
          </button>
        </div>
      </footer>
    </form>
  );
};

function Field({
  id,
  label,
  required = false,
  icon,
  value,
  onChange,
  error,
  maxLength,
  type = "text",
  autoComplete,
  inputRef,
  readOnly = false,
  hint,
  dataAutofocus = false,
}: {
  id: string;
  label: string;
  required?: boolean;
  icon: ReactNode;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  maxLength: number;
  type?: string;
  autoComplete?: string;
  inputRef?: RefObject<HTMLInputElement | null>;
  readOnly?: boolean;
  hint?: string;
  dataAutofocus?: boolean;
}) {
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className="min-w-0">
      <label htmlFor={id} className={fieldLabel}>
        <span>{label}</span>
        {required && (
          <span className="text-brand" aria-hidden="true">
            *
          </span>
        )}
        {readOnly && (
          <span className="inline-flex items-center gap-0.5 rounded-full border border-line bg-subtle px-1.5 py-0.5 text-[9px] font-semibold tracking-[0.04em] text-ink-muted uppercase">
            <LockIcon size={9} />
            Read-only
          </span>
        )}
      </label>
      <div
        className={`${inputFrame} ${
          error
            ? "border-critical/60 bg-field"
            : readOnly
              ? "border-line bg-subtle"
              : "border-line bg-field"
        }`}
      >
        <span aria-hidden="true" className="shrink-0 text-ink-muted">
          {icon}
        </span>
        <input
          ref={inputRef}
          id={id}
          name={id}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          maxLength={maxLength}
          autoComplete={autoComplete}
          readOnly={readOnly}
          aria-readonly={readOnly || undefined}
          aria-invalid={Boolean(error) || undefined}
          aria-describedby={[errorId, hintId].filter(Boolean).join(" ") || undefined}
          data-autofocus={dataAutofocus || undefined}
          className={inputClass}
        />
        {readOnly && <LockIcon size={13} className="shrink-0 text-ink-muted" />}
      </div>
      {error ? (
        <p id={errorId} className="mt-1 text-[11px] leading-tight text-critical">
          {error}
        </p>
      ) : hint ? (
        <p id={hintId} className="mt-1 text-[10px] leading-tight text-ink-muted">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

function ReadOnlyItem({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-[10px] font-semibold tracking-[0.06em] text-ink-muted uppercase">
        {label}
      </dt>
      <dd className="mt-1 min-w-0 text-xs text-ink">{children}</dd>
    </div>
  );
}

function TeamValue({
  teams,
  loading,
  error,
}: {
  teams: AdminTeam[];
  loading: boolean;
  error: boolean;
}) {
  if (loading) return <span className="text-ink-secondary">Loading Teams…</span>;
  if (error) return <span className="text-critical">Teams unavailable</span>;
  if (teams.length === 0) return <span className="text-ink-secondary">No Teams administered</span>;

  return (
    <span className="flex min-w-0 flex-wrap gap-1">
      {teams.map((team) => (
        <span
          key={team.id}
          className="inline-flex max-w-full items-center rounded-full border border-line bg-elevated px-2 py-0.5 text-[10px] font-medium wrap-anywhere text-ink"
        >
          {team.name}
        </span>
      ))}
    </span>
  );
}
