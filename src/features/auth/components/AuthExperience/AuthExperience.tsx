"use client";

import React, { type ReactNode } from "react";
import Link from "next/link";
import { LogoIcon, EyeIcon, EyeOffIcon } from "@/components/icons";
import { AUTH_STRINGS } from "@/constants/auth-strings";

/* ------------------------------------------------------------------ */
/* Shared auth shell                                                   */
/* ------------------------------------------------------------------ */

export const AuthBackdrop: React.FC = () => (
  <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
    <div className="absolute inset-0 bg-canvas" />
    <div className="absolute inset-0 bg-[linear-gradient(to_right,var(--border-subtle)_1px,transparent_1px),linear-gradient(to_bottom,var(--border-subtle)_1px,transparent_1px)] bg-[size:72px_72px] opacity-50 [mask-image:radial-gradient(ellipse_66%_54%_at_50%_38%,black,transparent)]" />
    <div className="absolute -top-56 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full bg-[radial-gradient(ellipse_at_center,var(--primary-emerald-glow),transparent_65%)] opacity-25 dark:opacity-35" />
    <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand/35 to-transparent" />
  </div>
);

export const AuthBrand: React.FC<{ href?: string; className?: string }> = ({
  href = "/login",
  className = "",
}) => (
  <Link
    href={href}
    aria-label={`${AUTH_STRINGS.brand.name} ${AUTH_STRINGS.brand.portalSubName}`}
    className={[
      "inline-flex items-center gap-2.5 rounded-[8px] outline-none transition-opacity hover:opacity-90",
      "focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-canvas",
      className,
    ].join(" ")}
  >
    <span className="shrink-0" aria-hidden="true">
      <LogoIcon size={32} />
    </span>
    <span className="flex min-w-0 flex-col leading-none">
      <span className="text-[20px] font-semibold tracking-[-0.03em] text-ink">
        {AUTH_STRINGS.brand.name}
      </span>
      <span className="mt-1 text-[8.5px] font-semibold uppercase tracking-[0.22em] text-ink-muted">
        {AUTH_STRINGS.brand.portalSubName}
      </span>
    </span>
  </Link>
);

export const AuthShell: React.FC<{ children: ReactNode; compact?: boolean }> = ({
  children,
  compact = false,
}) => (
  <div className="relative isolate flex min-h-dvh flex-col overflow-x-hidden bg-canvas text-ink">
    <AuthBackdrop />
    <header className="absolute inset-x-0 top-0 z-20 flex w-full items-center px-5 py-5 sm:px-8 sm:py-6 lg:px-12">
      <AuthBrand />
    </header>
    <main
      className={[
        "relative z-10 flex min-h-dvh flex-1 items-center justify-center px-4 sm:px-6",
        compact ? "py-16 sm:py-24" : "py-24 sm:py-28",
      ].join(" ")}
    >
      {children}
    </main>
  </div>
);

export const AuthCard: React.FC<{ children: ReactNode; className?: string }> = ({
  children,
  className = "",
}) => (
  <div
    className={[
      "relative w-full overflow-hidden rounded-[20px] border border-line bg-elevated p-6 text-ink sm:p-8",
      "shadow-[0_1px_2px_rgba(10,10,10,0.04),0_20px_52px_-16px_rgba(10,10,10,0.14)]",
      "dark:shadow-[0_1px_0_rgba(255,255,255,0.04)_inset,0_28px_72px_-20px_rgba(0,0,0,0.9)]",
      className,
    ].join(" ")}
  >
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand/40 to-transparent"
    />
    {children}
  </div>
);

export const AuthCardFooter: React.FC<{ children: ReactNode; className?: string }> = ({
  children,
  className = "",
}) => (
  <div
    className={[
      "mt-6 border-t border-line pt-5 text-center text-[12.5px] text-ink-secondary",
      className,
    ].join(" ")}
  >
    {children}
  </div>
);

export const AuthIconTile: React.FC<{
  children: ReactNode;
  tone?: "brand" | "positive";
  className?: string;
}> = ({ children, tone = "brand", className = "" }) => (
  <span
    aria-hidden="true"
    className={[
      "inline-grid size-10 shrink-0 place-items-center rounded-[10px] border",
      tone === "positive"
        ? "border-positive/25 bg-positive/10 text-positive"
        : "border-brand/20 bg-brand-soft text-brand",
      className,
    ].join(" ")}
  >
    {children}
  </span>
);

export const AuthHeading: React.FC<{
  title: string;
  subtitle?: string;
  align?: "start" | "center";
  className?: string;
  headingRef?: React.Ref<HTMLHeadingElement>;
  tabIndex?: number;
}> = ({ title, subtitle, align = "start", className = "", headingRef, tabIndex }) => (
  <header className={[align === "center" ? "text-center" : "text-start", className].join(" ")}>
    <h1
      ref={headingRef}
      tabIndex={tabIndex}
      className="text-balance text-[28px] font-semibold leading-[1.15] tracking-[-0.03em] text-ink outline-none sm:text-[30px]"
    >
      {title}
    </h1>
    {subtitle && (
      <p
        className={[
          "mt-2.5 text-pretty text-[13px] leading-relaxed text-ink-secondary",
          align === "center" ? "mx-auto max-w-[38ch]" : "max-w-[44ch]",
        ].join(" ")}
      >
        {subtitle}
      </p>
    )}
  </header>
);

/* ------------------------------------------------------------------ */
/* Fields                                                              */
/* ------------------------------------------------------------------ */

const LABEL_CLASSNAME = "mb-1.5 flex items-center gap-1 text-[12.5px] font-medium text-ink";

const FIELD_CLASSNAME = [
  "h-11 w-full rounded-[10px] border border-line-strong/70 bg-field px-3.5 text-[14px] text-ink outline-none",
  "placeholder:text-ink-muted transition-[border-color,box-shadow,background-color] duration-150",
  "hover:border-line-strong focus:border-brand focus:shadow-[0_0_0_3px_var(--primary-emerald-glow)]",
  "disabled:cursor-not-allowed disabled:opacity-60",
].join(" ");

export interface AuthFieldProps {
  id: string;
  label: string;
  type?: string;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  showRequiredIndicator?: boolean;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  name?: string;
  autoFocus?: boolean;
  ariaDescribedBy?: string;
  ariaInvalid?: boolean;
  maxLength?: number;
}

export const AuthField: React.FC<AuthFieldProps> = ({
  id,
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  autoComplete,
  required = false,
  showRequiredIndicator = false,
  inputMode,
  name,
  autoFocus,
  ariaDescribedBy,
  ariaInvalid,
  maxLength,
}) => (
  <div className="min-w-0">
    <label htmlFor={id} className={LABEL_CLASSNAME}>
      <span>{label}</span>
      {showRequiredIndicator && (
        <span aria-hidden="true" className="text-brand">
          *
        </span>
      )}
    </label>
    <input
      id={id}
      name={name}
      type={type}
      value={value}
      onChange={onChange}
      placeholder={placeholder}
      autoComplete={autoComplete}
      required={required}
      inputMode={inputMode}
      autoFocus={autoFocus}
      aria-describedby={ariaDescribedBy}
      aria-invalid={ariaInvalid || undefined}
      maxLength={maxLength}
      className={FIELD_CLASSNAME}
    />
  </div>
);

export interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  show: boolean;
  onToggle: () => void;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  showRequiredIndicator?: boolean;
  ariaDescribedBy?: string;
  ariaInvalid?: boolean;
  name?: string;
}

export const PasswordField: React.FC<PasswordFieldProps> = ({
  id,
  label,
  value,
  onChange,
  show,
  onToggle,
  placeholder,
  autoComplete,
  required = false,
  showRequiredIndicator = false,
  ariaDescribedBy,
  ariaInvalid,
  name,
}) => (
  <div className="min-w-0">
    <label htmlFor={id} className={LABEL_CLASSNAME}>
      <span>{label}</span>
      {showRequiredIndicator && (
        <span aria-hidden="true" className="text-brand">
          *
        </span>
      )}
    </label>
    <div className="relative">
      <input
        id={id}
        name={name}
        type={show ? "text" : "password"}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
        aria-describedby={ariaDescribedBy}
        aria-invalid={ariaInvalid || undefined}
        className={`${FIELD_CLASSNAME} pe-11`}
      />
      <button
        type="button"
        onClick={onToggle}
        aria-label={show ? "Hide password" : "Show password"}
        aria-pressed={show}
        className="absolute end-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-[7px] text-ink-muted transition-colors hover:bg-hover hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand"
      >
        {show ? <EyeOffIcon size={17} /> : <EyeIcon size={17} />}
      </button>
    </div>
  </div>
);

/* ------------------------------------------------------------------ */
/* Actions and messaging                                               */
/* ------------------------------------------------------------------ */

const PRIMARY_ACTION_CLASSNAME = [
  "inline-flex h-11 w-full items-center justify-center gap-2 rounded-[10px] px-4",
  "bg-brand text-[13.5px] font-semibold text-white",
  "shadow-[0_1px_2px_rgba(10,10,10,0.16)] transition-[background-color,filter,transform] duration-150",
  "hover:bg-brand-hover active:translate-y-px dark:bg-brand-hover dark:hover:brightness-90",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
  "motion-reduce:transition-none",
].join(" ");

export const AuthSubmitButton: React.FC<{
  children: ReactNode;
  pending?: boolean;
  pendingLabel?: string;
  disabled?: boolean;
  icon?: ReactNode;
  className?: string;
}> = ({ children, pending = false, pendingLabel, disabled = false, icon, className = "" }) => (
  <button
    type="submit"
    disabled={disabled || pending}
    className={[
      PRIMARY_ACTION_CLASSNAME,
      "group disabled:cursor-not-allowed disabled:opacity-60",
      className,
    ].join(" ")}
  >
    {pending ? (
      <>
        <span
          aria-hidden="true"
          className="size-3.5 animate-spin rounded-full border-2 border-white/30 border-t-white motion-reduce:animate-none"
        />
        <span>{pendingLabel ?? children}</span>
      </>
    ) : (
      <>
        <span>{children}</span>
        {icon && (
          <span
            aria-hidden="true"
            className="shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
          >
            {icon}
          </span>
        )}
      </>
    )}
  </button>
);

export const AuthLinkButton: React.FC<{
  href: string;
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
}> = ({ href, children, icon, className = "" }) => (
  <Link href={href} className={[PRIMARY_ACTION_CLASSNAME, "group", className].join(" ")}>
    <span>{children}</span>
    {icon && (
      <span
        aria-hidden="true"
        className="shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
      >
        {icon}
      </span>
    )}
  </Link>
);

export const AuthStatusMessage: React.FC<{
  id?: string;
  children: ReactNode;
  focusRef?: React.Ref<HTMLDivElement>;
  tabIndex?: number;
}> = ({ id, children, focusRef, tabIndex }) => (
  <div
    id={id}
    ref={focusRef}
    tabIndex={tabIndex}
    role="alert"
    className="flex items-start gap-2.5 rounded-[10px] border border-brand/25 bg-brand-soft px-3.5 py-2.5 text-[12.5px] leading-relaxed text-ink outline-none"
  >
    <span aria-hidden="true" className="mt-0.5 shrink-0 text-brand">
      <AlertCircleIcon size={15} />
    </span>
    <div className="min-w-0 break-words">{children}</div>
  </div>
);

export const AuthNote: React.FC<{ icon?: ReactNode; children: ReactNode }> = ({
  icon,
  children,
}) => (
  <div className="flex items-start gap-2.5 rounded-[10px] border border-line bg-subtle px-3.5 py-3 text-[12px] leading-relaxed text-ink-secondary">
    {icon && (
      <span aria-hidden="true" className="mt-px shrink-0 text-ink-muted">
        {icon}
      </span>
    )}
    <div className="min-w-0">{children}</div>
  </div>
);

export const AuthLink: React.FC<{
  href: string;
  children: ReactNode;
  className?: string;
  tone?: "brand" | "muted";
}> = ({ href, children, className = "", tone = "brand" }) => (
  <Link
    href={href}
    className={[
      "rounded-[4px] underline-offset-4 transition-colors hover:underline",
      "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
      tone === "brand"
        ? "font-medium text-brand hover:text-brand-hover"
        : "font-medium text-ink-secondary hover:text-ink",
      className,
    ].join(" ")}
  >
    {children}
  </Link>
);

export const AuthCheckbox: React.FC<{
  id: string;
  checked: boolean;
  onChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  label: string;
}> = ({ id, checked, onChange, label }) => (
  <label
    htmlFor={id}
    className="inline-flex cursor-pointer items-center gap-2.5 text-[12.5px] text-ink-secondary"
  >
    <input
      id={id}
      type="checkbox"
      checked={checked}
      onChange={onChange}
      className="size-[15px] cursor-pointer rounded-[4px] border border-line-strong accent-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
    />
    <span>{label}</span>
  </label>
);

/* ------------------------------------------------------------------ */
/* Local auth-only icon set                                            */
/* ------------------------------------------------------------------ */

type AuthIconProps = { size?: number; className?: string };

const Svg: React.FC<AuthIconProps & { children: ReactNode }> = ({
  size = 18,
  className = "",
  children,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    {children}
  </svg>
);

export const UserPlusIcon: React.FC<AuthIconProps> = (props) => (
  <Svg {...props}>
    <circle cx="10" cy="8" r="3.5" />
    <path d="M3.5 20a6.5 6.5 0 0 1 12 0M19 8v6M16 11h6" />
  </Svg>
);

export const LockGlyph: React.FC<AuthIconProps> = (props) => (
  <Svg {...props}>
    <rect x="5" y="10" width="14" height="10" rx="2" />
    <path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v2" />
  </Svg>
);

export const ArrowLeftIcon: React.FC<AuthIconProps> = (props) => (
  <Svg {...props}>
    <path d="M19 12H5M11 6l-6 6 6 6" />
  </Svg>
);

export const AlertCircleIcon: React.FC<AuthIconProps> = (props) => (
  <Svg {...props}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 8v4M12 16h.01" />
  </Svg>
);

export const CheckCircleGlyph: React.FC<AuthIconProps> = (props) => (
  <Svg {...props}>
    <circle cx="12" cy="12" r="9" />
    <path d="m8.5 12 2.2 2.2 4.8-4.8" />
  </Svg>
);

const CheckMarkGlyph: React.FC<AuthIconProps> = (props) => (
  <Svg {...props}>
    <path d="m5 12.5 4.2 4.2L19 7" />
  </Svg>
);

export interface AuthPasswordRule {
  label: string;
  met: boolean;
}

export const AuthPasswordChecklist: React.FC<{
  id?: string;
  title: string;
  rules: AuthPasswordRule[];
  className?: string;
}> = ({ id, title, rules, className = "" }) => {
  const titleId = id ? `${id}-title` : undefined;
  return (
    <div
      id={id}
      role="group"
      aria-labelledby={titleId}
      className={["rounded-[10px] border border-line bg-subtle px-3.5 py-2.5", className].join(" ")}
    >
      <p id={titleId} className="text-[11.5px] font-semibold text-ink">
        {title}
      </p>
      <ul className="mt-1.5 grid gap-1">
        {rules.map((rule) => (
          <li
            key={rule.label}
            className={[
              "flex items-start gap-2 text-[11.5px] leading-[1.35]",
              rule.met ? "text-ink" : "text-ink-muted",
            ].join(" ")}
          >
            <span
              aria-hidden="true"
              className={[
                "mt-px grid size-4 shrink-0 place-items-center rounded-full border",
                rule.met
                  ? "border-positive/30 bg-positive/10 text-positive"
                  : "border-line-strong text-transparent",
              ].join(" ")}
            >
              <CheckMarkGlyph size={10} />
            </span>
            <span className="min-w-0">{rule.label}</span>
            <span className="sr-only">{rule.met ? " (met)" : " (not met)"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
