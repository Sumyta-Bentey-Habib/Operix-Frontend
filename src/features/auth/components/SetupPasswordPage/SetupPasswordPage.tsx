"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AUTH_STRINGS } from "@/constants/auth-strings";
import { ArrowRightIcon, ShieldCheckIcon } from "@/components/icons";
import { registrationApi } from "../../api/registrationApi";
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
  PasswordField,
} from "../AuthExperience/AuthExperience";

const ERROR_ID = "setup-password-error";
const REQUIREMENTS_ID = "setup-password-requirements";

export const SetupPasswordContent: React.FC = () => {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || searchParams.get("code") || "";

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const successHeadingRef = useRef<HTMLHeadingElement>(null);
  const invalidHeadingRef = useRef<HTMLHeadingElement>(null);
  const errorAlertRef = useRef<HTMLDivElement>(null);

  const validation = useMemo(
    () => validatePassword(password, confirmPassword),
    [password, confirmPassword],
  );

  useEffect(() => {
    if (isSuccess) {
      successHeadingRef.current?.focus();
    } else if (!token) {
      invalidHeadingRef.current?.focus();
    }
  }, [isSuccess, token]);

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
      setErrorMessage(AUTH_STRINGS.setupPassword.errors.tokenMissing);
      return;
    }

    if (!validation.isValid) {
      if (!validation.passwordsMatch) {
        setErrorMessage(AUTH_STRINGS.setupPassword.errors.passwordMismatch);
      } else {
        setErrorMessage(AUTH_STRINGS.setupPassword.errors.policyUnmet);
      }
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      await registrationApi.setupPassword({
        token,
        password,
      });
      clearPasswordFields();
      setIsSuccess(true);
    } catch (error) {
      const message =
        error instanceof Error ? error.message : AUTH_STRINGS.setupPassword.errors.genericFailure;
      setErrorMessage(message);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const passwordRules = [
    { label: AUTH_STRINGS.setupPassword.rules.minLength, met: validation.minLength },
    { label: AUTH_STRINGS.setupPassword.rules.hasUppercase, met: validation.hasUppercase },
    { label: AUTH_STRINGS.setupPassword.rules.hasLowercase, met: validation.hasLowercase },
    { label: AUTH_STRINGS.setupPassword.rules.hasNumber, met: validation.hasNumber },
    { label: AUTH_STRINGS.setupPassword.rules.hasSpecial, met: validation.hasSpecial },
    { label: AUTH_STRINGS.setupPassword.rules.passwordsMatch, met: validation.passwordsMatch },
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
            title={AUTH_STRINGS.setupPassword.successTitle}
            subtitle={AUTH_STRINGS.setupPassword.successMessage}
            className="mt-5"
          />
          <div className="mt-6">
            <AuthLinkButton href="/login" icon={<ArrowRightIcon size={16} />}>
              {AUTH_STRINGS.setupPassword.proceedToSignIn}
            </AuthLinkButton>
          </div>
        </AuthCard>
      </AuthShell>
    );
  }

  if (!token) {
    return (
      <AuthShell compact>
        <AuthCard className="max-w-[440px]">
          <AuthIconTile>
            <AlertCircleIcon size={20} />
          </AuthIconTile>
          <AuthHeading
            headingRef={invalidHeadingRef}
            tabIndex={-1}
            title={AUTH_STRINGS.setupPassword.invalidTokenTitle}
            subtitle={AUTH_STRINGS.setupPassword.invalidTokenMessage}
            className="mt-5"
          />
          <div className="mt-6">
            <AuthLinkButton href="/login" icon={<ArrowRightIcon size={16} />}>
              {AUTH_STRINGS.setupPassword.backToSignIn}
            </AuthLinkButton>
          </div>
        </AuthCard>
      </AuthShell>
    );
  }

  return (
    <AuthShell compact>
      <AuthCard className="max-w-[440px]">
        <AuthIconTile>
          <ShieldCheckIcon size={20} />
        </AuthIconTile>
        <AuthHeading
          title={AUTH_STRINGS.setupPassword.title}
          subtitle={AUTH_STRINGS.setupPassword.subtitle}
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
            id="new-password"
            name="newPassword"
            label={AUTH_STRINGS.setupPassword.newPasswordLabel}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            show={showPassword}
            onToggle={() => setShowPassword((previous) => !previous)}
            placeholder={AUTH_STRINGS.setupPassword.newPasswordPlaceholder}
            autoComplete="new-password"
            required
            showRequiredIndicator
            ariaDescribedBy={describedBy}
            ariaInvalid={Boolean(errorMessage)}
          />

          <PasswordField
            id="confirm-password"
            name="confirmPassword"
            label={AUTH_STRINGS.setupPassword.confirmPasswordLabel}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            show={showConfirmPassword}
            onToggle={() => setShowConfirmPassword((previous) => !previous)}
            placeholder={AUTH_STRINGS.setupPassword.confirmPasswordPlaceholder}
            autoComplete="new-password"
            required
            showRequiredIndicator
            ariaDescribedBy={describedBy}
            ariaInvalid={Boolean(errorMessage)}
          />

          <AuthPasswordChecklist
            id={REQUIREMENTS_ID}
            title={AUTH_STRINGS.setupPassword.rulesTitle}
            rules={passwordRules}
          />

          <div className="pt-1.5">
            <AuthSubmitButton
              pending={isSubmitting}
              pendingLabel={AUTH_STRINGS.setupPassword.submittingBtn}
              disabled={!validation.isValid}
              icon={<ArrowRightIcon size={16} />}
            >
              {AUTH_STRINGS.setupPassword.submitBtn}
            </AuthSubmitButton>
          </div>
        </form>

        <AuthCardFooter>
          <AuthLink href="/login" className="inline-flex items-center gap-1.5 text-[12.5px]">
            <ArrowLeftIcon size={14} />
            <span>{AUTH_STRINGS.setupPassword.backToSignIn}</span>
          </AuthLink>
        </AuthCardFooter>
      </AuthCard>
    </AuthShell>
  );
};

export const SetupPasswordPage: React.FC = () => (
  <React.Suspense fallback={<div className="min-h-dvh bg-canvas" aria-hidden="true" />}>
    <SetupPasswordContent />
  </React.Suspense>
);
