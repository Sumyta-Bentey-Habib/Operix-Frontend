import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { RequestPortalAccessPage } from "@/features/auth/components/RequestPortalAccessPage/RequestPortalAccessPage";
import { registrationApi } from "@/features/auth/api/registrationApi";
import { AUTH_STRINGS } from "@/constants/auth-strings";

describe("RequestPortalAccessPage", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("renders only the supported access-request fields and truthful approval copy", () => {
    render(<RequestPortalAccessPage />);

    expect(
      screen.getByRole("heading", { name: AUTH_STRINGS.portalAccess.title }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Work Email/i)).toBeInTheDocument();
    expect(screen.queryByLabelText(/Requested Designation/i)).toBeNull();
    expect(screen.queryByLabelText(/Employee ID/i)).toBeNull();
    expect(screen.queryByLabelText(/Organization/i)).toBeNull();
    expect(screen.queryByLabelText(/Reason for Access/i)).toBeNull();
    expect(screen.queryByLabelText(/^Password/i)).toBeNull();
    expect(screen.getByText(AUTH_STRINGS.portalAccess.approvalNote)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Submit Access Request/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Sign In$/i })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: AUTH_STRINGS.brand.homeLinkLabel })).toHaveAttribute(
      "href",
      "/",
    );
    expect(document.querySelector('a[href="/signup"]')).toBeNull();
  });

  it("does not call the API for empty or invalid submissions", async () => {
    const spy = vi.spyOn(registrationApi, "submitSignupRequest");
    render(<RequestPortalAccessPage />);

    fireEvent.click(screen.getByRole("button", { name: /Submit Access Request/i }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      AUTH_STRINGS.portalAccess.errors.nameRequired,
    );
    expect(spy).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText(/Full Name/i), {
      target: { value: "Dr. Sarah Rahman" },
    });
    fireEvent.change(screen.getByLabelText(/Work Email/i), { target: { value: "not-an-email" } });
    fireEvent.click(screen.getByRole("button", { name: /Submit Access Request/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/valid work email/i);
    expect(spy).not.toHaveBeenCalled();
  });

  it("submits only name and email and shows the pending approval confirmation", async () => {
    const spy = vi
      .spyOn(registrationApi, "submitSignupRequest")
      .mockResolvedValueOnce({ message: "If your request can be processed." });

    render(<RequestPortalAccessPage />);
    fireEvent.change(screen.getByLabelText(/Full Name/i), {
      target: { value: "  Dr. Sarah Rahman  " },
    });
    fireEvent.change(screen.getByLabelText(/Work Email/i), {
      target: { value: " sarah@operix.com " },
    });
    fireEvent.click(screen.getByRole("button", { name: /Submit Access Request/i }));

    await waitFor(() => expect(spy).toHaveBeenCalledOnce());
    const payload = spy.mock.calls[0]?.[0];
    expect(payload).toEqual({
      name: "Dr. Sarah Rahman",
      email: "sarah@operix.com",
    });
    expect(Object.keys(payload ?? {}).sort()).toEqual(["email", "name"]);
    expect(
      await screen.findByRole("heading", { name: AUTH_STRINGS.portalAccess.successTitle }),
    ).toBeInTheDocument();
    expect(screen.getByText("Dr. Sarah Rahman")).toBeInTheDocument();
    expect(screen.getByText("sarah@operix.com")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Return to Sign In/i })).toHaveAttribute(
      "href",
      "/login",
    );
  });

  it("shows pending feedback and prevents duplicate submissions", async () => {
    let resolveRequest: ((value: { message: string }) => void) | undefined;
    const spy = vi.spyOn(registrationApi, "submitSignupRequest").mockReturnValueOnce(
      new Promise<{ message: string }>((resolve) => {
        resolveRequest = resolve;
      }),
    );

    render(<RequestPortalAccessPage />);
    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: "Dr. Sarah" } });
    fireEvent.change(screen.getByLabelText(/Work Email/i), {
      target: { value: "sarah@operix.com" },
    });
    const submit = screen.getByRole("button", { name: /Submit Access Request/i });
    fireEvent.click(submit);
    fireEvent.click(submit);

    expect(spy).toHaveBeenCalledOnce();
    expect(
      screen.getByRole("button", { name: AUTH_STRINGS.portalAccess.submittingBtn }),
    ).toBeDisabled();

    await act(async () => {
      resolveRequest?.({ message: "Accepted" });
    });
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: AUTH_STRINGS.portalAccess.successTitle }),
      ).toBeInTheDocument(),
    );
  });

  it("shows API errors without a fabricated success state and keeps the form available", async () => {
    const spy = vi
      .spyOn(registrationApi, "submitSignupRequest")
      .mockRejectedValueOnce(new Error("Too many registration requests."));

    render(<RequestPortalAccessPage />);
    fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: "Dr. Sarah" } });
    fireEvent.change(screen.getByLabelText(/Work Email/i), {
      target: { value: "sarah@operix.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Submit Access Request/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Too many registration requests.");
    expect(screen.queryByText(/Access Request Submitted/i)).toBeNull();
    expect(screen.getByRole("button", { name: /Submit Access Request/i })).toBeEnabled();
    expect(spy).toHaveBeenCalledOnce();
  });
});
