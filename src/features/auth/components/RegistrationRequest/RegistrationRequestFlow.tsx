"use client";

import React, { useRef, useState } from "react";
import { AUTH_STRINGS } from "@/constants/auth-strings";
import { ArrowRightIcon } from "@/components/icons";
import { registrationApi } from "../../api/registrationApi";
import { isValidEmail } from "../../utils/password-validator";
import {
  AuthCard,
  AuthCardFooter,
  AuthField,
  AuthHeading,
  AuthIconTile,
  AuthLink,
  AuthLinkButton,
  AuthNote,
  AuthShell,
  AuthStatusMessage,
  AuthSubmitButton,
  CheckCircleGlyph,
  LockGlyph,
  UserPlusIcon,
} from "../AuthExperience/AuthExperience";

interface SubmittedDetails {
  name: string;
  email: string;
}

export const RegistrationRequestFlow: React.FC = () => {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [submittedDetails, setSubmittedDetails] = useState<SubmittedDetails | null>(null);
  const submittingRef = useRef(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submittingRef.current) return;
    setErrorMessage(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      setErrorMessage(AUTH_STRINGS.portalAccess.errors.nameRequired);
      return;
    }

    if (!trimmedEmail) {
      setErrorMessage(AUTH_STRINGS.portalAccess.errors.emailRequired);
      return;
    }

    if (!isValidEmail(trimmedEmail)) {
      setErrorMessage(AUTH_STRINGS.portalAccess.errors.emailInvalid);
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);

    try {
      await registrationApi.submitSignupRequest({
        name: trimmedName,
        email: trimmedEmail,
      });

      setSubmittedDetails({
        name: trimmedName,
        email: trimmedEmail,
      });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : AUTH_STRINGS.portalAccess.errors.genericFailure;
      setErrorMessage(message);
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <AuthCard className="max-w-[440px]">
        {submittedDetails ? (
          <div>
            <AuthIconTile tone="positive">
              <CheckCircleGlyph size={20} />
            </AuthIconTile>
            <AuthHeading
              title={AUTH_STRINGS.portalAccess.successTitle}
              subtitle={AUTH_STRINGS.portalAccess.successMessage}
              className="mt-5"
            />

            <dl className="mt-6 overflow-hidden rounded-[10px] border border-line bg-subtle text-[12.5px]">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line px-3.5 py-2.5">
                <dt className="text-ink-muted">{AUTH_STRINGS.portalAccess.nameLabel}</dt>
                <dd className="break-words font-medium text-ink">{submittedDetails.name}</dd>
              </div>
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-3.5 py-2.5">
                <dt className="text-ink-muted">{AUTH_STRINGS.portalAccess.emailLabel}</dt>
                <dd className="break-words font-medium text-ink">{submittedDetails.email}</dd>
              </div>
            </dl>

            <p className="mt-4 text-[12px] leading-relaxed text-ink-secondary">
              {AUTH_STRINGS.portalAccess.successExplanation}
            </p>

            <div className="mt-6">
              <AuthLinkButton href="/login" icon={<ArrowRightIcon size={16} />}>
                {AUTH_STRINGS.portalAccess.backToSignIn}
              </AuthLinkButton>
            </div>
          </div>
        ) : (
          <>
            <AuthIconTile>
              <UserPlusIcon size={20} />
            </AuthIconTile>
            <AuthHeading
              title={AUTH_STRINGS.portalAccess.title}
              subtitle={AUTH_STRINGS.portalAccess.subtitle}
              className="mt-5"
            />

            {errorMessage && (
              <div className="mt-5">
                <AuthStatusMessage id="request-access-error">{errorMessage}</AuthStatusMessage>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-4">
              <AuthField
                id="request-access-name"
                name="name"
                label={AUTH_STRINGS.portalAccess.nameLabel}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={AUTH_STRINGS.portalAccess.namePlaceholder}
                autoComplete="name"
                required
                showRequiredIndicator
                ariaDescribedBy={errorMessage ? "request-access-error" : undefined}
                ariaInvalid={Boolean(errorMessage)}
              />

              <AuthField
                id="request-access-email"
                name="email"
                label={AUTH_STRINGS.portalAccess.emailLabel}
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder={AUTH_STRINGS.portalAccess.emailPlaceholder}
                autoComplete="email"
                required
                showRequiredIndicator
                ariaDescribedBy={errorMessage ? "request-access-error" : undefined}
                ariaInvalid={Boolean(errorMessage)}
              />

              <AuthNote icon={<LockGlyph size={15} />}>
                {AUTH_STRINGS.portalAccess.approvalNote}
              </AuthNote>

              <div className="pt-1.5">
                <AuthSubmitButton
                  pending={isSubmitting}
                  pendingLabel={AUTH_STRINGS.portalAccess.submittingBtn}
                  icon={<ArrowRightIcon size={16} />}
                >
                  {AUTH_STRINGS.portalAccess.submitBtn}
                </AuthSubmitButton>
              </div>
            </form>

            <AuthCardFooter>
              <span>{AUTH_STRINGS.portalAccess.alreadyHaveAccount} </span>
              <AuthLink href="/login" className="text-[12.5px]">
                {AUTH_STRINGS.portalAccess.signInLink}
              </AuthLink>
            </AuthCardFooter>
          </>
        )}
      </AuthCard>
    </AuthShell>
  );
};
