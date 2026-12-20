import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { ResetPasswordPage } from "@/features/auth/components/ResetPasswordPage/ResetPasswordPage";
import { authApi } from "@/features/auth/api/authApi";
import { OperixApiError } from "@/lib/api";
import { AUTH_STRINGS } from "@/constants/auth-strings";

const mockGet = vi.fn();

vi.mock("next/navigation", () => ({
  useSearchParams: () => ({
    get: mockGet,
  }),
}));

const withToken = (token = "reset-token-123") => {
  mockGet.mockImplementation((key: string) => (key === "token" ? token : null));
};

const typePasswords = (password: string, confirmPassword = password) => {
  fireEvent.change(screen.getByLabelText(/^New Password/i), {
    target: { value: password },
  });
  fireEvent.change(screen.getByLabelText(/^Confirm Password/i), {
    target: { value: confirmPassword },
  });
};

const submitForm = () => {
  const form = screen
    .getByRole("button", { name: AUTH_STRINGS.resetPassword.submitBtn })
    .closest("form");
  expect(form).not.toBeNull();
  if (form) fireEvent.submit(form);
};

describe("ResetPasswordPage", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockGet.mockReset();
  });

  it("offers self-service recovery when the link carries no token", () => {
    mockGet.mockReturnValue(null);

    render(<ResetPasswordPage />);

    expect(
      screen.getByRole("heading", { name: AUTH_STRINGS.resetPassword.invalidTokenTitle }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: new RegExp(AUTH_STRINGS.resetPassword.requestNewLink, "i"),
      }),
    ).toHaveAttribute("href", "/forgot-password");
    expect(
      screen.getByRole("link", { name: AUTH_STRINGS.resetPassword.backToSignIn }),
    ).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: AUTH_STRINGS.brand.homeLinkLabel })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.queryByLabelText(/^New Password/i)).toBeNull();
    // Never redirect setup-pending users to the administrator flow here.
    expect(screen.queryByText(/contact your administrator/i)).not.toBeInTheDocument();
  });

  it("renders the reset form and live password checklist when a token is present", () => {
    withToken();

    render(<ResetPasswordPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: AUTH_STRINGS.resetPassword.title }),
    ).toBeInTheDocument();
    const newPassword = screen.getByLabelText(/^New Password/i);
    const confirmPassword = screen.getByLabelText(/^Confirm Password/i);
    expect(newPassword).toHaveAttribute("autocomplete", "new-password");
    expect(newPassword).toHaveAttribute("required");
    expect(confirmPassword).toHaveAttribute("autocomplete", "new-password");
    expect(screen.getByText(AUTH_STRINGS.resetPassword.rulesTitle)).toBeInTheDocument();
    expect(screen.getByText(AUTH_STRINGS.resetPassword.rules.minLength)).toBeInTheDocument();
    expect(document.body.textContent).not.toContain("reset-token-123");
    expect(
      screen.getByRole("link", { name: AUTH_STRINGS.resetPassword.backToSignIn }),
    ).toHaveAttribute("href", "/login");
  });

  it("accepts the legacy code query parameter as an alternative token carrier", () => {
    mockGet.mockImplementation((key: string) => (key === "code" ? "code-token-123" : null));

    render(<ResetPasswordPage />);

    expect(screen.getByLabelText(/^New Password/i)).toBeInTheDocument();
    expect(screen.queryByText(AUTH_STRINGS.resetPassword.invalidTokenTitle)).toBeNull();
  });

  it("toggles each password visibility control independently without submitting", () => {
    withToken();
    const spy = vi.spyOn(authApi, "resetPassword");

    render(<ResetPasswordPage />);
    const newPassword = screen.getByLabelText(/^New Password/i);
    const confirmPassword = screen.getByLabelText(/^Confirm Password/i);

    expect(newPassword).toHaveAttribute("type", "password");
    expect(confirmPassword).toHaveAttribute("type", "password");
    expect(screen.getAllByRole("button", { name: "Show password" })).toHaveLength(2);

    fireEvent.click(screen.getAllByRole("button", { name: "Show password" })[0]);
    expect(newPassword).toHaveAttribute("type", "text");
    expect(confirmPassword).toHaveAttribute("type", "password");
    expect(screen.getByRole("button", { name: "Hide password" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );

    fireEvent.click(screen.getByRole("button", { name: "Hide password" }));
    expect(newPassword).toHaveAttribute("type", "password");
    expect(spy).not.toHaveBeenCalled();
  });

  it("blocks mismatched passwords on the client", () => {
    withToken();
    const spy = vi.spyOn(authApi, "resetPassword");

    render(<ResetPasswordPage />);
    typePasswords("CompliantPassword123!", "CompliantPassword321!");
    fireEvent.click(screen.getByRole("button", { name: AUTH_STRINGS.resetPassword.submitBtn }));

    expect(spy).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: AUTH_STRINGS.resetPassword.submitBtn }),
    ).toBeDisabled();
  });

  it("blocks passwords that fail the policy", () => {
    withToken();
    const spy = vi.spyOn(authApi, "resetPassword");

    render(<ResetPasswordPage />);
    typePasswords("weakpassword");
    fireEvent.click(screen.getByRole("button", { name: AUTH_STRINGS.resetPassword.submitBtn }));

    expect(spy).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: AUTH_STRINGS.resetPassword.submitBtn }),
    ).toBeDisabled();
  });

  it("keeps the existing mismatch and policy error mapping on guarded submission", () => {
    withToken();
    const spy = vi.spyOn(authApi, "resetPassword");

    render(<ResetPasswordPage />);
    typePasswords("CompliantPassword123!", "CompliantPassword321!");
    submitForm();
    expect(screen.getByRole("alert")).toHaveTextContent(
      AUTH_STRINGS.resetPassword.errors.passwordMismatch,
    );

    typePasswords("weakpassword");
    submitForm();
    expect(screen.getByRole("alert")).toHaveTextContent(
      AUTH_STRINGS.resetPassword.errors.policyUnmet,
    );
    expect(spy).not.toHaveBeenCalled();
  });

  it("resets the password and shows a sign-in-only success state", async () => {
    withToken();
    const spy = vi.spyOn(authApi, "resetPassword").mockResolvedValue({ status: true });

    render(<ResetPasswordPage />);
    typePasswords("CompliantPassword123!");
    fireEvent.click(screen.getByRole("button", { name: AUTH_STRINGS.resetPassword.submitBtn }));

    await waitFor(() =>
      expect(spy).toHaveBeenCalledWith({
        token: "reset-token-123",
        password: "CompliantPassword123!",
      }),
    );
    expect(
      await screen.findByRole("heading", { name: AUTH_STRINGS.resetPassword.successTitle }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: new RegExp(AUTH_STRINGS.resetPassword.backToSignIn, "i") }),
    ).toHaveAttribute("href", "/login");
    expect(screen.queryByLabelText(/^New Password/i)).toBeNull();
    expect(document.body.textContent).not.toContain("reset-token-123");
    expect(screen.queryByText(/account is now fully active/i)).not.toBeInTheDocument();
  });

  it("treats an expired token as recoverable instead of a dead end", async () => {
    withToken("expired-token");
    vi.spyOn(authApi, "resetPassword").mockRejectedValue(
      new OperixApiError("invalid token", {
        status: 400,
        code: "INVALID_TOKEN",
      }),
    );

    render(<ResetPasswordPage />);
    typePasswords("CompliantPassword123!");
    fireEvent.click(screen.getByRole("button", { name: AUTH_STRINGS.resetPassword.submitBtn }));

    expect(
      await screen.findByRole("heading", { name: AUTH_STRINGS.resetPassword.invalidTokenTitle }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", {
        name: new RegExp(AUTH_STRINGS.resetPassword.requestNewLink, "i"),
      }),
    ).toHaveAttribute("href", "/forgot-password");
    expect(screen.queryByLabelText(/^New Password/i)).toBeNull();
    expect(document.body.textContent).not.toContain("expired-token");
  });

  it("treats an already-used INVALID_TOKEN response as recoverable", async () => {
    withToken("used-token");
    vi.spyOn(authApi, "resetPassword").mockRejectedValue(
      new OperixApiError("Token already used", {
        status: 401,
        code: "INVALID_TOKEN",
      }),
    );

    render(<ResetPasswordPage />);
    typePasswords("CompliantPassword123!");
    fireEvent.click(screen.getByRole("button", { name: AUTH_STRINGS.resetPassword.submitBtn }));

    expect(
      await screen.findByRole("heading", { name: AUTH_STRINGS.resetPassword.invalidTokenTitle }),
    ).toBeInTheDocument();
  });

  it("keeps the form available when the reset fails for another reason", async () => {
    withToken();
    const spy = vi
      .spyOn(authApi, "resetPassword")
      .mockRejectedValueOnce(
        new OperixApiError("server unavailable", {
          status: 503,
          code: "SERVICE_UNAVAILABLE",
        }),
      )
      .mockResolvedValueOnce({ status: true });

    render(<ResetPasswordPage />);
    typePasswords("CompliantPassword123!");
    fireEvent.click(screen.getByRole("button", { name: AUTH_STRINGS.resetPassword.submitBtn }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/server unavailable/i);
    expect(alert).toHaveAttribute("id", "reset-password-error");
    expect(screen.getByLabelText(/^New Password/i)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText(/^New Password/i).getAttribute("aria-describedby")).toContain(
      "reset-password-error",
    );
    expect(screen.getByLabelText(/^New Password/i).getAttribute("aria-describedby")).toContain(
      "reset-password-requirements",
    );
    expect(
      screen.queryByRole("heading", { name: AUTH_STRINGS.resetPassword.successTitle }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: AUTH_STRINGS.resetPassword.submitBtn }),
    ).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: AUTH_STRINGS.resetPassword.submitBtn }));
    expect(
      await screen.findByRole("heading", { name: AUTH_STRINGS.resetPassword.successTitle }),
    ).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(2);
  });

  it("shows pending feedback and prevents duplicate reset submissions", async () => {
    withToken();
    let resolveReset: (() => void) | undefined;
    const spy = vi.spyOn(authApi, "resetPassword").mockReturnValueOnce(
      new Promise<unknown>((resolve) => {
        resolveReset = () => resolve({ status: true });
      }),
    );

    render(<ResetPasswordPage />);
    typePasswords("CompliantPassword123!");
    const submit = screen.getByRole("button", { name: AUTH_STRINGS.resetPassword.submitBtn });
    fireEvent.click(submit);
    fireEvent.click(submit);

    expect(spy).toHaveBeenCalledOnce();
    expect(
      screen.getByRole("button", { name: AUTH_STRINGS.resetPassword.submittingBtn }),
    ).toBeDisabled();

    await act(async () => {
      resolveReset?.();
    });
    expect(
      await screen.findByRole("heading", { name: AUTH_STRINGS.resetPassword.successTitle }),
    ).toBeInTheDocument();
  });
});
