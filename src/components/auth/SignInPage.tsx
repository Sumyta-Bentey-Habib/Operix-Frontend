"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { isOperixApiError } from "@/lib/api";
import { AUTH_STRINGS } from "@/constants/auth-strings";
import { ArrowRightIcon } from "@/components/icons";
import {
  AuthCard,
  AuthCardFooter,
  AuthCheckbox,
  AuthField,
  AuthHeading,
  AuthLink,
  AuthShell,
  AuthStatusMessage,
  AuthSubmitButton,
  PasswordField,
} from "@/features/auth/components/AuthExperience/AuthExperience";

export const SignInPage: React.FC = () => {
  const { signIn, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      router.replace("/dashboard");
    }
  }, [isLoading, isAuthenticated, router]);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const submittingRef = useRef(false);

  const handleFormSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      await signIn(email, password, { rememberMe });
      router.replace("/dashboard");
    } catch (error) {
      setErrorMessage(
        isOperixApiError(error)
          ? error.message
          : "Authentication failed. Please verify your credentials.",
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <AuthShell>
      <AuthCard className="max-w-[430px]">
        <AuthHeading title={AUTH_STRINGS.signIn.title} subtitle={AUTH_STRINGS.signIn.subtitle} />

        {errorMessage && (
          <div className="mt-5">
            <AuthStatusMessage id="signin-error">{errorMessage}</AuthStatusMessage>
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="mt-7 space-y-4">
          <AuthField
            id="email-input"
            name="email"
            label={AUTH_STRINGS.signIn.emailLabel}
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder={AUTH_STRINGS.signIn.emailPlaceholder}
            autoComplete="email"
            required
            ariaDescribedBy={errorMessage ? "signin-error" : undefined}
            ariaInvalid={Boolean(errorMessage)}
          />

          <PasswordField
            id="password-input"
            label={AUTH_STRINGS.signIn.passwordLabel}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            show={showPassword}
            onToggle={() => setShowPassword((previous) => !previous)}
            placeholder={AUTH_STRINGS.signIn.passwordPlaceholder}
            autoComplete="current-password"
            required
            ariaDescribedBy={errorMessage ? "signin-error" : undefined}
            ariaInvalid={Boolean(errorMessage)}
          />

          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 pt-0.5">
            <AuthCheckbox
              id="signin-remember"
              checked={rememberMe}
              onChange={(event) => setRememberMe(event.target.checked)}
              label={AUTH_STRINGS.signIn.rememberMe}
            />
            <AuthLink href="/forgot-password" className="text-[12.5px]">
              {AUTH_STRINGS.signIn.forgotPassword}
            </AuthLink>
          </div>

          <div className="pt-1.5">
            <AuthSubmitButton
              pending={isSubmitting}
              pendingLabel={AUTH_STRINGS.signIn.submittingBtn}
              icon={<ArrowRightIcon size={16} />}
            >
              {AUTH_STRINGS.signIn.submitBtn}
            </AuthSubmitButton>
          </div>
        </form>

        <AuthCardFooter>
          <span>{AUTH_STRINGS.signIn.needAccessPrompt} </span>
          <AuthLink href="/request-portal-access" className="text-[12.5px]">
            {AUTH_STRINGS.signIn.requestAccessLink}
          </AuthLink>
        </AuthCardFooter>
      </AuthCard>
    </AuthShell>
  );
};
