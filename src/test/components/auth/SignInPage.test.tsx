import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { SignInPage } from "@/components/auth/SignInPage";
import { AUTH_STRINGS } from "@/constants/auth-strings";
import { OperixApiError } from "@/lib/api";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  signIn: vi.fn(),
  isAuthenticated: false,
  isLoading: false,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, push: vi.fn() }),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    signIn: mocks.signIn,
    isAuthenticated: mocks.isAuthenticated,
    isLoading: mocks.isLoading,
  }),
}));

describe("SignInPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isAuthenticated = false;
    mocks.isLoading = false;
    mocks.signIn.mockResolvedValue(undefined);
  });

  it("links password recovery and the single supported registration route", () => {
    render(<SignInPage />);

    expect(screen.getByRole("link", { name: AUTH_STRINGS.signIn.forgotPassword })).toHaveAttribute(
      "href",
      "/forgot-password",
    );
    expect(
      screen.getByRole("link", { name: AUTH_STRINGS.signIn.requestAccessLink }),
    ).toHaveAttribute("href", "/request-portal-access");
    expect(screen.queryByRole("link", { name: /create account/i })).toBeNull();
    expect(document.querySelector('a[href="/signup"]')).toBeNull();
    expect(screen.queryByText(/contact your Operix IT Administrator/i)).not.toBeInTheDocument();
  });

  it("links the brand logo to the public homepage without submitting sign-in", () => {
    render(<SignInPage />);

    const brand = screen.getByRole("link", { name: AUTH_STRINGS.brand.homeLinkLabel });
    expect(brand).toHaveAttribute("href", "/");
    expect(brand.closest("form")).toBeNull();

    fireEvent.click(brand);
    expect(mocks.signIn).not.toHaveBeenCalled();
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("toggles password visibility without submitting the form", () => {
    render(<SignInPage />);
    const password = screen.getByLabelText(AUTH_STRINGS.signIn.passwordLabel);

    expect(password).toHaveAttribute("type", "password");
    fireEvent.click(screen.getByRole("button", { name: "Show password" }));
    expect(password).toHaveAttribute("type", "text");
    fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(password).toHaveAttribute("type", "password");
    expect(mocks.signIn).not.toHaveBeenCalled();
  });

  it("submits credentials with remember me and redirects to the dashboard", async () => {
    render(<SignInPage />);
    fireEvent.change(screen.getByLabelText(AUTH_STRINGS.signIn.emailLabel), {
      target: { value: "admin@operix.test" },
    });
    fireEvent.change(screen.getByLabelText(AUTH_STRINGS.signIn.passwordLabel), {
      target: { value: "CorrectPassword123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: AUTH_STRINGS.signIn.submitBtn }));

    await waitFor(() =>
      expect(mocks.signIn).toHaveBeenCalledWith("admin@operix.test", "CorrectPassword123!", {
        rememberMe: true,
      }),
    );
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/dashboard"));
  });

  it("passes remember me as false when unchecked", async () => {
    render(<SignInPage />);
    fireEvent.change(screen.getByLabelText(AUTH_STRINGS.signIn.emailLabel), {
      target: { value: "admin@operix.test" },
    });
    fireEvent.change(screen.getByLabelText(AUTH_STRINGS.signIn.passwordLabel), {
      target: { value: "CorrectPassword123!" },
    });
    fireEvent.click(screen.getByLabelText(AUTH_STRINGS.signIn.rememberMe));
    fireEvent.click(screen.getByRole("button", { name: AUTH_STRINGS.signIn.submitBtn }));

    await waitFor(() =>
      expect(mocks.signIn).toHaveBeenCalledWith("admin@operix.test", "CorrectPassword123!", {
        rememberMe: false,
      }),
    );
  });

  it("surfaces server errors and re-enables the form", async () => {
    mocks.signIn.mockRejectedValueOnce(
      new OperixApiError("This account is suspended.", {
        status: 403,
        code: "ACCOUNT_SUSPENDED",
      }),
    );

    render(<SignInPage />);
    fireEvent.change(screen.getByLabelText(AUTH_STRINGS.signIn.emailLabel), {
      target: { value: "suspended@operix.test" },
    });
    fireEvent.change(screen.getByLabelText(AUTH_STRINGS.signIn.passwordLabel), {
      target: { value: "CorrectPassword123!" },
    });
    fireEvent.click(screen.getByRole("button", { name: AUTH_STRINGS.signIn.submitBtn }));

    expect(await screen.findByRole("alert")).toHaveTextContent("This account is suspended.");
    expect(mocks.replace).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: AUTH_STRINGS.signIn.submitBtn })).toBeEnabled();
  });

  it("shows pending feedback and prevents duplicate submissions", async () => {
    let resolveSignIn: (() => void) | undefined;
    mocks.signIn.mockReturnValueOnce(
      new Promise<void>((resolve) => {
        resolveSignIn = resolve;
      }),
    );

    render(<SignInPage />);
    fireEvent.change(screen.getByLabelText(AUTH_STRINGS.signIn.emailLabel), {
      target: { value: "admin@operix.test" },
    });
    fireEvent.change(screen.getByLabelText(AUTH_STRINGS.signIn.passwordLabel), {
      target: { value: "CorrectPassword123!" },
    });

    const submit = screen.getByRole("button", { name: AUTH_STRINGS.signIn.submitBtn });
    fireEvent.click(submit);
    fireEvent.click(submit);

    expect(mocks.signIn).toHaveBeenCalledOnce();
    expect(screen.getByRole("button", { name: AUTH_STRINGS.signIn.submittingBtn })).toBeDisabled();

    await act(async () => {
      resolveSignIn?.();
    });
    await waitFor(() => expect(mocks.replace).toHaveBeenCalledWith("/dashboard"));
  });

  it("redirects an already-authenticated viewer away from the sign-in page", () => {
    mocks.isAuthenticated = true;
    render(<SignInPage />);
    expect(mocks.replace).toHaveBeenCalledWith("/dashboard");
  });
});
