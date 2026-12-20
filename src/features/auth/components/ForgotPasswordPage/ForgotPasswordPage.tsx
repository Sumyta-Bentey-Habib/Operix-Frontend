"use client";

import React, { useRef, useState } from "react";
import { AUTH_STRINGS } from "@/constants/auth-strings";
import { ArrowRightIcon, ShieldCheckIcon } from "@/components/icons";
import { authApi } from "../../api/authApi";
import { isValidEmail } from "../../utils/password-validator";
import {
  ArrowLeftIcon,
  AuthCard,
  AuthCardFooter,
  AuthField,
  AuthHeading,
  AuthIconTile,
  AuthLink,
  AuthLinkButton,
  AuthShell,
  AuthStatusMessage,
  AuthSubmitButton,
  CheckCircleGlyph,
  LockGlyph,
} from "../AuthExperience/AuthExperience";

export const ForgotPasswordContent: React.FC = () => {
  const [email, setEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submittingRef.current) return;
    setErrorMessage(null);

    const trimmedEmail = email.trim();
    if (!isValidEmail(trimmedEmail)) {
      setErrorMessage(AUTH_STRINGS.forgotPassword.errors.invalidEmail);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      await authApi.requestPasswordReset(trimmedEmail, `${window.location.origin}/reset-password`);
      // Better Auth answers generically for known and unknown addresses alike.
      // The confirmation below must stay identical in both cases.
      setIsSubmitted(true);
    } catch {
      setErrorMessage(AUTH_STRINGS.forgotPassword.errors.genericFailure);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <AuthCard className="max-w-[430px]">
        {isSubmitted ? (
          <div>
            <AuthIconTile tone="positive">
              <CheckCircleGlyph size={20} />
            </AuthIconTile>
            <AuthHeading
              title={AUTH_STRINGS.forgotPassword.confirmationTitle}
              subtitle={AUTH_STRINGS.forgotPassword.confirmationMessage}
              className="mt-5"
            />
            <p className="mt-4 flex items-start gap-2 text-[12px] leading-relaxed text-ink-secondary">
              <span aria-hidden="true" className="mt-px shrink-0 text-ink-muted">
                <ShieldCheckIcon size={15} />
              </span>
              <span>{AUTH_STRINGS.forgotPassword.confirmationHint}</span>
            </p>
            <div className="mt-6">
              <AuthLinkButton href="/login" icon={<ArrowRightIcon size={16} />}>
                {AUTH_STRINGS.forgotPassword.backToSignIn}
              </AuthLinkButton>
            </div>
          </div>
        ) : (
          <>
            <AuthIconTile>
              <LockGlyph size={20} />
            </AuthIconTile>
            <AuthHeading
              title={AUTH_STRINGS.forgotPassword.title}
              subtitle={AUTH_STRINGS.forgotPassword.subtitle}
              className="mt-5"
            />

            {errorMessage && (
              <div className="mt-5">
                <AuthStatusMessage id="forgot-password-error">{errorMessage}</AuthStatusMessage>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-4">
              <AuthField
                id="forgot-email"
                name="email"
                label={AUTH_STRINGS.forgotPassword.emailLabel}
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder={AUTH_STRINGS.forgotPassword.emailPlaceholder}
                autoComplete="email"
                required
                ariaDescribedBy={errorMessage ? "forgot-password-error" : undefined}
                ariaInvalid={Boolean(errorMessage)}
              />

              <div className="pt-1.5">
                <AuthSubmitButton
                  pending={isSubmitting}
                  pendingLabel={AUTH_STRINGS.forgotPassword.submittingBtn}
                  icon={<ArrowRightIcon size={16} />}
                >
                  {AUTH_STRINGS.forgotPassword.submitBtn}
                </AuthSubmitButton>
              </div>
            </form>

            <p className="mt-5 flex items-start gap-2 text-[12px] leading-relaxed text-ink-secondary">
              <span aria-hidden="true" className="mt-px shrink-0 text-ink-muted">
                <ShieldCheckIcon size={15} />
              </span>
              <span>{AUTH_STRINGS.forgotPassword.securityNote}</span>
            </p>

            <AuthCardFooter>
              <AuthLink href="/login" className="inline-flex items-center gap-1.5 text-[12.5px]">
                <ArrowLeftIcon size={14} />
                <span>{AUTH_STRINGS.forgotPassword.backToSignIn}</span>
              </AuthLink>
            </AuthCardFooter>
          </>
        )}
      </AuthCard>
    </AuthShell>
  );
};

export const ForgotPasswordPage: React.FC = () => <ForgotPasswordContent />;
