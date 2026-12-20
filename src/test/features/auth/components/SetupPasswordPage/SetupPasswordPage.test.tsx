import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { SetupPasswordPage } from "@/features/auth/components/SetupPasswordPage/SetupPasswordPage";
import { registrationApi } from "@/features/auth/api/registrationApi";
import { OperixApiError } from "@/lib/api";
import { AUTH_STRINGS } from "@/constants/auth-strings";

const mockGet = vi.fn();

vi.mock("next/navigation", () => ({
  useSearchParams: () => ({
    get: mockGet,
  }),
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
  }),
}));

const withToken = (token = "valid-token-123") => {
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
    .getByRole("button", { name: AUTH_STRINGS.setupPassword.submitBtn })
    .closest("form");
  expect(form).not.toBeNull();
  if (form) fireEvent.submit(form);
};

describe("SetupPasswordPage", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockGet.mockReset();
  });

  it("displays invalid token message when no token is in URL", () => {
    mockGet.mockReturnValue(null);
    render(<SetupPasswordPage />);

    expect(
      screen.getByRole("heading", { name: AUTH_STRINGS.setupPassword.invalidTokenTitle }),
    ).toBeInTheDocument();
    expect(screen.getByText(AUTH_STRINGS.setupPassword.invalidTokenMessage)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: new RegExp(AUTH_STRINGS.setupPassword.backToSignIn, "i") }),
    ).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: AUTH_STRINGS.brand.homeLinkLabel })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.queryByRole("link", { name: /Request New Reset Link/i })).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/^New Password/i)).toBeNull();
  });

  it("renders the password form and live checklist when token is provided", () => {
    withToken();
    render(<SetupPasswordPage />);

    expect(
      screen.getByRole("heading", { level: 1, name: AUTH_STRINGS.setupPassword.title }),
    ).toBeInTheDocument();
    const newPassword = screen.getByLabelText(/^New Password/i);
    const confirmPassword = screen.getByLabelText(/^Confirm Password/i);
    expect(newPassword).toHaveAttribute("autocomplete", "new-password");
    expect(newPassword).toHaveAttribute("required");
    expect(confirmPassword).toHaveAttribute("autocomplete", "new-password");
    expect(confirmPassword).toHaveAttribute("required");
    expect(screen.getByText(AUTH_STRINGS.setupPassword.rulesTitle)).toBeInTheDocument();
    expect(screen.getByText(/At least 8 characters long/i)).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: AUTH_STRINGS.setupPassword.backToSignIn }),
    ).toHaveAttribute("href", "/login");
    expect(document.body.textContent).not.toContain("valid-token-123");
  });

  it("accepts the legacy code query parameter as an alternative token carrier", () => {
    mockGet.mockImplementation((key: string) => (key === "code" ? "setup-code-123" : null));

    render(<SetupPasswordPage />);

    expect(screen.getByLabelText(/^New Password/i)).toBeInTheDocument();
    expect(screen.queryByText(AUTH_STRINGS.setupPassword.invalidTokenTitle)).toBeNull();
  });

  it("toggles each password visibility control independently without submitting", () => {
    withToken();
    const spy = vi.spyOn(registrationApi, "setupPassword");

    render(<SetupPasswordPage />);
    const newPassword = screen.getByLabelText(/^New Password/i);
    const confirmPassword = screen.getByLabelText(/^Confirm Password/i);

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

  it("blocks weak and mismatched passwords without calling the API", () => {
    withToken();
    const spy = vi.spyOn(registrationApi, "setupPassword");

    render(<SetupPasswordPage />);
    typePasswords("weakpassword");
    expect(
      screen.getByRole("button", { name: AUTH_STRINGS.setupPassword.submitBtn }),
    ).toBeDisabled();

    typePasswords("CompliantPassword123!", "CompliantPassword321!");
    expect(
      screen.getByRole("button", { name: AUTH_STRINGS.setupPassword.submitBtn }),
    ).toBeDisabled();

    submitForm();
    expect(screen.getByRole("alert")).toHaveTextContent(
      AUTH_STRINGS.setupPassword.errors.passwordMismatch,
    );
    expect(spy).not.toHaveBeenCalled();
  });

  it("submits the compliant password through the registration setup API and shows success", async () => {
    withToken();
    const spy = vi.spyOn(registrationApi, "setupPassword").mockResolvedValueOnce({
      success: true,
      message: "Password set.",
    });

    render(<SetupPasswordPage />);
    typePasswords("CompliantPassword123!");

    const submitBtn = screen.getByRole("button", { name: /Activate Account & Set Password/i });
    expect(submitBtn).not.toBeDisabled();
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith({
        token: "valid-token-123",
        password: "CompliantPassword123!",
      });
    });
    expect(
      await screen.findByRole("heading", { name: AUTH_STRINGS.setupPassword.successTitle }),
    ).toBeInTheDocument();
    expect(screen.getByText(AUTH_STRINGS.setupPassword.successMessage)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Proceed to Sign In/i })).toHaveAttribute(
      "href",
      "/login",
    );
    expect(screen.queryByLabelText(/^New Password/i)).toBeNull();
    expect(document.body.textContent).not.toContain("valid-token-123");
  });

  it("shows pending feedback and prevents duplicate setup submissions", async () => {
    withToken();
    let resolveSetup: (() => void) | undefined;
    const spy = vi.spyOn(registrationApi, "setupPassword").mockReturnValueOnce(
      new Promise((resolve) => {
        resolveSetup = () => resolve({ success: true, message: "Password set." });
      }),
    );

    render(<SetupPasswordPage />);
    typePasswords("CompliantPassword123!");
    const submit = screen.getByRole("button", { name: AUTH_STRINGS.setupPassword.submitBtn });
    fireEvent.click(submit);
    fireEvent.click(submit);

    expect(spy).toHaveBeenCalledOnce();
    expect(
      screen.getByRole("button", { name: AUTH_STRINGS.setupPassword.submittingBtn }),
    ).toBeDisabled();

    await act(async () => {
      resolveSetup?.();
    });
    expect(
      await screen.findByRole("heading", { name: AUTH_STRINGS.setupPassword.successTitle }),
    ).toBeInTheDocument();
  });

  it("surfaces invalid token and account-status rejections without faking activation", async () => {
    withToken();
    vi.spyOn(registrationApi, "setupPassword").mockRejectedValueOnce(
      new OperixApiError("This account is not eligible for password setup.", {
        status: 400,
        code: "INVALID_TOKEN",
      }),
    );

    render(<SetupPasswordPage />);
    typePasswords("CompliantPassword123!");
    fireEvent.click(screen.getByRole("button", { name: AUTH_STRINGS.setupPassword.submitBtn }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("This account is not eligible for password setup.");
    expect(
      screen.queryByRole("heading", { name: AUTH_STRINGS.setupPassword.successTitle }),
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText(/^New Password/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/^New Password/i)).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByLabelText(/^New Password/i).getAttribute("aria-describedby")).toContain(
      "setup-password-error",
    );
    expect(screen.getByLabelText(/^New Password/i).getAttribute("aria-describedby")).toContain(
      "setup-password-requirements",
    );
  });

  it("keeps the form available for retry after a network failure", async () => {
    withToken();
    const spy = vi
      .spyOn(registrationApi, "setupPassword")
      .mockRejectedValueOnce(
        new OperixApiError("Unable to connect to the Operix API.", {
          status: 0,
          code: "NETWORK_ERROR",
        }),
      )
      .mockResolvedValueOnce({ success: true, message: "Password set." });

    render(<SetupPasswordPage />);
    typePasswords("CompliantPassword123!");
    fireEvent.click(screen.getByRole("button", { name: AUTH_STRINGS.setupPassword.submitBtn }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/Unable to connect/i);
    expect(
      screen.getByRole("button", { name: AUTH_STRINGS.setupPassword.submitBtn }),
    ).toBeEnabled();

    fireEvent.click(screen.getByRole("button", { name: AUTH_STRINGS.setupPassword.submitBtn }));
    expect(
      await screen.findByRole("heading", { name: AUTH_STRINGS.setupPassword.successTitle }),
    ).toBeInTheDocument();
    expect(spy).toHaveBeenCalledTimes(2);
  });
});
