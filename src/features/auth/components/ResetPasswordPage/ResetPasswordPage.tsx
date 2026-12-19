"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AUTH_STRINGS } from "@/constants/auth-strings";
import { ArrowRightIcon } from "@/components/icons";
import { isOperixApiError } from "@/lib/api";
import { authApi } from "../../api/authApi";
import { validatePassword } from "../../utils/password-validator";
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  AuthCard,
  AuthCardFooter,
  AuthHeading,
  AuthIconTile,
  AuthLink,
  AuthLinkButton,
  AuthPasswordChecklist,
  AuthShell,
  AuthStatusMessage,
  AuthSubmitButton,
  CheckCircleGlyph,
  LockGlyph,
  PasswordField,
} from "../AuthExperience/AuthExperience";

const ERROR_ID = "reset-password-error";
const REQUIREMENTS_ID = "reset-password-requirements";

export const ResetPasswordContent: React.FC = () => {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || searchParams.get("code") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isLinkInvalid, setIsLinkInvalid] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const successHeadingRef = useRef<HTMLHeadingElement>(null);
  const invalidHeadingRef = useRef<HTMLHeadingElement>(null);
  const errorAlertRef = useRef<HTMLDivElement>(null);

  const validation = useMemo(
    () => validatePassword(password, confirmPassword),
    [password, confirmPassword],
  );

  const showInvalidLink = !token || isLinkInvalid;

  useEffect(() => {
    if (isSuccess) {
      successHeadingRef.current?.focus();
    } else if (showInvalidLink) {
      invalidHeadingRef.current?.focus();
    }
  }, [isSuccess, showInvalidLink]);

  useEffect(() => {
    if (errorMessage) {
      errorAlertRef.current?.focus();
    }
  }, [errorMessage]);

  const clearPasswordFields = () => {
    setPassword("");
    setConfirmPassword("");
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submittingRef.current) return;
    setErrorMessage(null);

    if (!token) {
      setIsLinkInvalid(true);
      return;
    }

    if (!validation.isValid) {
      setErrorMessage(
        !validation.passwordsMatch
          ? AUTH_STRINGS.resetPassword.errors.passwordMismatch
          : AUTH_STRINGS.resetPassword.errors.policyUnmet,
      );
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      await authApi.resetPassword({ token, password });
      clearPasswordFields();
      setIsSuccess(true);
    } catch (error) {
      // An expired or already-consumed token is a recovery case, not a bug:
      // offer a fresh request instead of a dead end.
      if (isOperixApiError(error) && (error.status === 400 || error.code === "INVALID_TOKEN")) {
        clearPasswordFields();
        setIsLinkInvalid(true);
        return;
      }
      setErrorMessage(
        error instanceof Error ? error.message : AUTH_STRINGS.resetPassword.errors.genericFailure,
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const passwordRules = [
    { label: AUTH_STRINGS.resetPassword.rules.minLength, met: validation.minLength },
    { label: AUTH_STRINGS.resetPassword.rules.hasUppercase, met: validation.hasUppercase },
    { label: AUTH_STRINGS.resetPassword.rules.hasLowercase, met: validation.hasLowercase },
    { label: AUTH_STRINGS.resetPassword.rules.hasNumber, met: validation.hasNumber },
    { label: AUTH_STRINGS.resetPassword.rules.hasSpecial, met: validation.hasSpecial },
    { label: AUTH_STRINGS.resetPassword.rules.passwordsMatch, met: validation.passwordsMatch },
  ];

  const describedBy = [errorMessage ? ERROR_ID : null, REQUIREMENTS_ID].filter(Boolean).join(" ");

  if (isSuccess) {
    return (
      <AuthShell compact>
        <AuthCard className="max-w-[440px]">
          <AuthIconTile tone="positive">
            <CheckCircleGlyph size={20} />
          </AuthIconTile>
          <AuthHeading
            headingRef={successHeadingRef}
            tabIndex={-1}
            title={AUTH_STRINGS.resetPassword.successTitle}
            subtitle={AUTH_STRINGS.resetPassword.successMessage}
            className="mt-5"
          />
          <div className="mt-6">
            <AuthLinkButton href="/login" icon={<ArrowRightIcon size={16} />}>
              {AUTH_STRINGS.resetPassword.backToSignIn}
            </AuthLinkButton>
          </div>
        </AuthCard>
      </AuthShell>
    );
  }

  if (showInvalidLink) {
    return (
      <AuthShell compact>
        <AuthCard className="max-w-[440px]">
          <AuthIconTile>
            <AlertCircleIcon size={20} />
          </AuthIconTile>
          <AuthHeading
            headingRef={invalidHeadingRef}
            tabIndex={-1}
            title={AUTH_STRINGS.resetPassword.invalidTokenTitle}
            subtitle={AUTH_STRINGS.resetPassword.invalidTokenMessage}
            className="mt-5"
          />
          <div className="mt-6">
            <AuthLinkButton href="/forgot-password" icon={<ArrowRightIcon size={16} />}>
              {AUTH_STRINGS.resetPassword.requestNewLink}
            </AuthLinkButton>
          </div>
          <AuthCardFooter>
            <AuthLink href="/login" className="inline-flex items-center gap-1.5 text-[12.5px]">
              <ArrowLeftIcon size={14} />
              <span>{AUTH_STRINGS.resetPassword.backToSignIn}</span>
            </AuthLink>
          </AuthCardFooter>
        </AuthCard>
      </AuthShell>
    );
  }

  return (
    <AuthShell compact>
      <AuthCard className="max-w-[440px]">
        <AuthIconTile>
          <LockGlyph size={20} />
        </AuthIconTile>
        <AuthHeading
          title={AUTH_STRINGS.resetPassword.title}
          subtitle={AUTH_STRINGS.resetPassword.subtitle}
          className="mt-5"
        />

        {errorMessage && (
          <div className="mt-5">
            <AuthStatusMessage id={ERROR_ID} focusRef={errorAlertRef} tabIndex={-1}>
              {errorMessage}
            </AuthStatusMessage>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-3.5">
          <PasswordField
            id="reset-password"
            name="newPassword"
            label={AUTH_STRINGS.resetPassword.newPasswordLabel}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            show={showPassword}
            onToggle={() => setShowPassword((previous) => !previous)}
            placeholder={AUTH_STRINGS.resetPassword.newPasswordPlaceholder}
            autoComplete="new-password"
            required
            showRequiredIndicator
            ariaDescribedBy={describedBy}
            ariaInvalid={Boolean(errorMessage)}
          />

          <PasswordField
            id="reset-confirm-password"
            name="confirmPassword"
            label={AUTH_STRINGS.resetPassword.confirmPasswordLabel}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            show={showConfirmPassword}
            onToggle={() => setShowConfirmPassword((previous) => !previous)}
            placeholder={AUTH_STRINGS.resetPassword.confirmPasswordPlaceholder}
            autoComplete="new-password"
            required
            showRequiredIndicator
            ariaDescribedBy={describedBy}
            ariaInvalid={Boolean(errorMessage)}
          />

          <AuthPasswordChecklist
            id={REQUIREMENTS_ID}
            title={AUTH_STRINGS.resetPassword.rulesTitle}
            rules={passwordRules}
          />

          <div className="pt-1.5">
            <AuthSubmitButton
              pending={isSubmitting}
              pendingLabel={AUTH_STRINGS.resetPassword.submittingBtn}
              disabled={!validation.isValid}
              icon={<ArrowRightIcon size={16} />}
            >
              {AUTH_STRINGS.resetPassword.submitBtn}
            </AuthSubmitButton>
          </div>
        </form>

        <AuthCardFooter>
          <AuthLink href="/login" className="inline-flex items-center gap-1.5 text-[12.5px]">
            <ArrowLeftIcon size={14} />
            <span>{AUTH_STRINGS.resetPassword.backToSignIn}</span>
          </AuthLink>
        </AuthCardFooter>
      </AuthCard>
    </AuthShell>
  );
};

export const ResetPasswordPage: React.FC = () => (
  <React.Suspense fallback={<div className="min-h-dvh bg-canvas" aria-hidden="true" />}>
    <ResetPasswordContent />
  </React.Suspense>
);
