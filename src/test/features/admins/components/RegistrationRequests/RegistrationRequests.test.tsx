import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent, within } from "@testing-library/react";
import { RegistrationRequests } from "@/features/admins/components/RegistrationRequests/RegistrationRequests";
import { registrationApi } from "@/features/auth/api/registrationApi";
import type { RegistrationRequest } from "@/features/auth/types/registration.types";
import { AUTH_STRINGS } from "@/constants/auth-strings";
import { OperixApiError } from "@/lib/api";
import { selectGlideOption } from "@/test/support/ui/glide-select";

const baseRequest = {
  publicId: undefined,
  selectedRole: null,
  selectedEmployeeId: null,
  selectedDesignation: null,
  selectedTeam: null,
  reviewer: null,
  rejectionReason: null,
  reviewedAt: null,
  approvedAt: null,
  passwordConfiguredAt: null,
  createdAt: "2026-09-01T00:00:00Z",
  updatedAt: "2026-09-01T00:00:00Z",
};

const pendingRequest: RegistrationRequest = {
  ...baseRequest,
  id: "req-1",
  name: "Dr. Sarah Rahman",
  email: "sarah.rahman@operix.com",
  status: "PENDING",
  selectedDesignation: "QA Officer",
  selectedEmployeeId: "EMP-101",
};

const approvedPendingSetup: RegistrationRequest = {
  ...baseRequest,
  id: "req-2",
  name: "Arnab Dey",
  email: "arnab@operix.com",
  status: "APPROVED",
  selectedRole: "MEMBER",
  selectedEmployeeId: "EMP-001",
  approvedAt: "2026-11-18T00:00:00Z",
};

const approvedCompletedSetup: RegistrationRequest = {
  ...baseRequest,
  id: "req-3",
  name: "Nusrat Jahan",
  email: "nusrat@operix.com",
  status: "APPROVED",
  selectedRole: "ADMIN",
  selectedEmployeeId: "EMP-002",
  approvedAt: "2026-11-10T00:00:00Z",
  passwordConfiguredAt: "2026-11-11T00:00:00Z",
};

const page = (data: RegistrationRequest[]) => ({
  data,
  meta: { page: 1, limit: 10, total: data.length, totalPages: 1 },
});

const openApprovedTab = () => {
  fireEvent.click(screen.getByRole("tab", { name: AUTH_STRINGS.adminApproval.approvedTabLabel }));
};

describe("RegistrationRequests", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(registrationApi, "getStatusCounts").mockResolvedValue({
      PENDING: 1,
      APPROVED: 2,
      REJECTED: 0,
    });
  });

  it("renders pending requests mapped from backend field names", async () => {
    vi.spyOn(registrationApi, "listRequests").mockResolvedValueOnce(page([pendingRequest]));

    render(<RegistrationRequests />);

    await waitFor(() => {
      expect(screen.getAllByText("Dr. Sarah Rahman").length).toBeGreaterThan(0);
      expect(screen.getAllByText("sarah.rahman@operix.com").length).toBeGreaterThan(0);
      expect(screen.getAllByText("EMP-101").length).toBeGreaterThan(0);
    });

    // The approved reference opens on the newest request with its review panel
    // expanded, so the designation is visible without an extra click.
    await waitFor(() => expect(screen.getByText("QA Officer")).toBeInTheDocument());
    expect(
      screen.getByRole("button", { name: /Approve Request: Dr\. Sarah Rahman/i }),
    ).toBeInTheDocument();
  });

  it("filters with GlideSelect controls and keeps no native select", async () => {
    const listSpy = vi
      .spyOn(registrationApi, "listRequests")
      .mockResolvedValueOnce(page([pendingRequest]))
      .mockResolvedValue(page([approvedPendingSetup]));

    const { container } = render(<RegistrationRequests />);
    await waitFor(() => {
      expect(screen.getAllByText("Dr. Sarah Rahman").length).toBeGreaterThan(0);
    });
    expect(container.querySelector("select")).toBeNull();

    const roleTrigger = screen.getByRole("combobox", { name: "Filter by requested role" });
    expect(roleTrigger).toHaveTextContent("Role: All");
    selectGlideOption(roleTrigger, "Role: Admin");
    expect(roleTrigger).toHaveTextContent("Role: Admin");
    expect(await screen.findByText("No matching registrations")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Reset" }));
    await waitFor(() => expect(roleTrigger).toHaveTextContent("Role: All"));
    expect(await screen.findByText("Dr. Sarah Rahman")).toBeInTheDocument();

    selectGlideOption(
      screen.getByRole("combobox", { name: "Filter by status" }),
      "Status: Approved",
    );
    await waitFor(() => {
      expect(listSpy).toHaveBeenCalledWith(
        { status: "APPROVED" },
        { signal: expect.any(AbortSignal) as AbortSignal },
      );
    });

    const dateTrigger = screen.getByRole("combobox", { name: "Filter by submission date" });
    selectGlideOption(dateTrigger, "Date: Last 7 days");
    expect(dateTrigger).toHaveTextContent("Date: Last 7 days");
  });

  it("queries the backend with the server-side status of the active tab", async () => {
    const listSpy = vi
      .spyOn(registrationApi, "listRequests")
      .mockResolvedValueOnce(page([pendingRequest]))
      .mockResolvedValueOnce(page([approvedPendingSetup]));

    render(<RegistrationRequests />);

    await waitFor(() => {
      expect(listSpy).toHaveBeenCalledWith(
        { status: "PENDING" },
        { signal: expect.any(AbortSignal) as AbortSignal },
      );
    });

    openApprovedTab();

    await waitFor(() => {
      expect(listSpy).toHaveBeenCalledWith(
        { status: "APPROVED" },
        { signal: expect.any(AbortSignal) as AbortSignal },
      );
    });
  });

  it("opens approval dialog when review button is clicked", async () => {
    vi.spyOn(registrationApi, "listRequests").mockResolvedValueOnce(page([pendingRequest]));

    render(<RegistrationRequests />);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /Approve Request: Dr\. Sarah Rahman/i }),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Approve Request: Dr\. Sarah Rahman/i }));

    expect(screen.getByText(/Assign Organization Role/i)).toBeInTheDocument();
  });

  it("shows password setup state and hides resend once setup is completed", async () => {
    vi.spyOn(registrationApi, "listRequests").mockResolvedValue(
      page([approvedPendingSetup, approvedCompletedSetup]),
    );

    render(<RegistrationRequests />);
    openApprovedTab();

    await waitFor(() => {
      expect(screen.getByText("Arnab Dey")).toBeInTheDocument();
    });

    const pendingRow = screen.getByText("Arnab Dey").closest("[data-registration-row]");
    const completedRow = screen.getByText("Nusrat Jahan").closest("[data-registration-row]");
    expect(pendingRow).not.toBeNull();
    expect(completedRow).not.toBeNull();
    expect(
      within(pendingRow as HTMLElement).getByText(AUTH_STRINGS.adminApproval.passwordSetupPending),
    ).toBeInTheDocument();
    expect(
      within(completedRow as HTMLElement).getByText(
        AUTH_STRINGS.adminApproval.passwordSetupCompleted,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getAllByRole("button", {
        name: AUTH_STRINGS.adminApproval.resendAction,
      }),
    ).toHaveLength(1);
  });

  it("reports accepted delivery and starts the cooldown for that row only", async () => {
    vi.spyOn(registrationApi, "listRequests").mockResolvedValue(
      page([approvedPendingSetup, { ...approvedCompletedSetup, passwordConfiguredAt: null }]),
    );
    const resendSpy = vi.spyOn(registrationApi, "resendSetup").mockResolvedValueOnce({
      message: "A new account setup link was requested.",
      setupEmail: { status: "ACCEPTED" },
    });

    render(<RegistrationRequests />);
    openApprovedTab();

    await waitFor(() => {
      expect(
        screen.getAllByRole("button", {
          name: AUTH_STRINGS.adminApproval.resendAction,
        }),
      ).toHaveLength(2);
    });

    const [firstResend] = screen.getAllByRole("button", {
      name: AUTH_STRINGS.adminApproval.resendAction,
    });
    fireEvent.click(firstResend);

    await waitFor(() => {
      expect(resendSpy).toHaveBeenCalledTimes(1);
      expect(screen.getByText("Resend available in 60s")).toBeInTheDocument();
    });
    expect(screen.getByText(AUTH_STRINGS.adminApproval.resendAccepted)).toBeInTheDocument();

    // The second employee is unaffected and can still be resent.
    expect(
      screen.getAllByRole("button", {
        name: AUTH_STRINGS.adminApproval.resendAction,
      }),
    ).toHaveLength(1);
  });

  it("surfaces a warning and keeps the action retryable when delivery fails", async () => {
    vi.spyOn(registrationApi, "listRequests").mockResolvedValue(page([approvedPendingSetup]));
    vi.spyOn(registrationApi, "resendSetup").mockResolvedValueOnce({
      message: "A new account setup link was requested.",
      setupEmail: { status: "FAILED" },
    });

    render(<RegistrationRequests />);
    openApprovedTab();

    await waitFor(() => {
      expect(
        screen.getByRole("button", {
          name: AUTH_STRINGS.adminApproval.resendAction,
        }),
      ).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: AUTH_STRINGS.adminApproval.resendAction,
      }),
    );

    await waitFor(() => {
      expect(screen.getAllByText(AUTH_STRINGS.adminApproval.resendFailed).length).toBeGreaterThan(
        0,
      );
    });
    expect(
      screen.getByRole("button", {
        name: AUTH_STRINGS.adminApproval.resendAction,
      }),
    ).toBeEnabled();
  });

  it("honours the server cooldown retry window on 429", async () => {
    vi.spyOn(registrationApi, "listRequests").mockResolvedValue(page([approvedPendingSetup]));
    vi.spyOn(registrationApi, "resendSetup").mockRejectedValueOnce(
      new OperixApiError("A setup email was requested recently.", {
        status: 429,
        code: "REGISTRATION_SETUP_RESEND_COOLDOWN",
        details: { retryAfterSeconds: 42 },
      }),
    );

    render(<RegistrationRequests />);
    openApprovedTab();

    await waitFor(() => {
      expect(
        screen.getByRole("button", {
          name: AUTH_STRINGS.adminApproval.resendAction,
        }),
      ).toBeInTheDocument();
    });

    fireEvent.click(
      screen.getByRole("button", {
        name: AUTH_STRINGS.adminApproval.resendAction,
      }),
    );

    await waitFor(() => {
      expect(screen.getAllByText("Resend available in 42s").length).toBeGreaterThan(0);
    });
  });

  it("describes a genuinely empty queue without claiming everything was processed", async () => {
    vi.mocked(registrationApi.getStatusCounts).mockResolvedValue({
      PENDING: 0,
      APPROVED: 0,
      REJECTED: 0,
    });
    vi.spyOn(registrationApi, "listRequests").mockResolvedValue(page([]));

    render(<RegistrationRequests />);

    await waitFor(() => expect(screen.getByText("No Pending Registrations")).toBeInTheDocument());
    expect(
      screen.getByText(AUTH_STRINGS.adminApproval.noPendingRequestsMessage),
    ).toBeInTheDocument();
    expect(screen.queryByText(/reviewed and processed/i)).not.toBeInTheDocument();
  });

  it("does not claim the queue is clear when a search returns nothing", async () => {
    vi.spyOn(registrationApi, "listRequests").mockResolvedValue(page([]));

    render(<RegistrationRequests />);

    fireEvent.change(
      screen.getByRole("searchbox", { name: /search applicants by name or email/i }),
      { target: { value: "nobody" } },
    );

    await waitFor(
      () => {
        expect(screen.getByText("No matching registrations")).toBeInTheDocument();
      },
      { timeout: 3000 },
    );
    expect(screen.getByText(/No pending registrations match/)).toBeInTheDocument();
    expect(screen.queryByText(/reviewed and processed/i)).not.toBeInTheDocument();
  });

  it("reports the truthful approval outcome instead of claiming delivery", async () => {
    vi.spyOn(registrationApi, "listRequests")
      .mockResolvedValueOnce(page([pendingRequest]))
      .mockResolvedValue(page([]));
    vi.spyOn(registrationApi, "approveRequest").mockResolvedValueOnce({
      ...pendingRequest,
      status: "APPROVED",
      setupEmail: { status: "FAILED" },
    });

    render(<RegistrationRequests />);

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: /Approve Request: Dr\. Sarah Rahman/i }),
      ).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: /Approve Request: Dr\. Sarah Rahman/i }));
    fireEvent.click(screen.getByRole("button", { name: /Approve & Send Password Setup Email/i }));

    await waitFor(() => {
      expect(screen.getByText(AUTH_STRINGS.adminApproval.approvalFailed)).toBeInTheDocument();
    });
    expect(screen.queryByText(AUTH_STRINGS.adminApproval.approvalAccepted)).not.toBeInTheDocument();
  });

  it("uses the approved reference column set and drops the redundant Status column", async () => {
    vi.spyOn(registrationApi, "listRequests").mockImplementation((params) =>
      Promise.resolve(
        page(params?.status === "APPROVED" ? [approvedCompletedSetup] : [pendingRequest]),
      ),
    );

    render(<RegistrationRequests />);
    await waitFor(() => expect(screen.getAllByText("Dr. Sarah Rahman").length).toBeGreaterThan(0));

    const pendingTable = screen
      .getByRole("list", { name: "Pending registration requests" })
      .closest("div");
    expect(pendingTable).not.toBeNull();
    const pendingHeader = (pendingTable as HTMLElement).firstElementChild as HTMLElement;
    expect(within(pendingHeader).getByText("Requested Role")).toBeInTheDocument();
    expect(within(pendingHeader).getByText("Status")).toBeInTheDocument();

    openApprovedTab();
    await waitFor(() => expect(screen.getByText("Nusrat Jahan")).toBeInTheDocument());

    const approvedTable = screen
      .getByRole("list", { name: "Approved registrations" })
      .closest("div");
    expect(approvedTable).not.toBeNull();
    const approvedHeader = (approvedTable as HTMLElement).firstElementChild as HTMLElement;
    expect(within(approvedHeader).getByText("Password Setup")).toBeInTheDocument();
    expect(within(approvedHeader).getByText("Approved")).toBeInTheDocument();
    // Every record in this view is approved, so the reference omits the column.
    expect(within(approvedHeader).queryByText("Status")).toBeNull();
  });

  it("renders approved dates without a time and password setup as a badge", async () => {
    vi.spyOn(registrationApi, "listRequests").mockResolvedValue(
      page([approvedCompletedSetup, approvedPendingSetup]),
    );

    render(<RegistrationRequests />);
    openApprovedTab();

    await waitFor(() => expect(screen.getByText("Nusrat Jahan")).toBeInTheDocument());

    const completedRow = screen.getByText("Nusrat Jahan").closest("[data-registration-row]");
    const pendingRow = screen.getByText("Arnab Dey").closest("[data-registration-row]");
    expect(completedRow).not.toBeNull();
    expect(pendingRow).not.toBeNull();

    const completedTime = (completedRow as HTMLElement).querySelector("time");
    expect(completedTime?.textContent).toMatch(/^\d{1,2} [A-Za-z]{3} \d{4}$/);
    expect(
      within(completedRow as HTMLElement).getByText(
        AUTH_STRINGS.adminApproval.passwordSetupCompleted,
      ),
    ).toBeInTheDocument();
    expect(
      within(pendingRow as HTMLElement).getByText(AUTH_STRINGS.adminApproval.passwordSetupPending),
    ).toBeInTheDocument();
  });

  it("confirms every approved admin is active only when setup is complete", async () => {
    vi.spyOn(registrationApi, "listRequests").mockResolvedValue(
      page([approvedCompletedSetup, approvedPendingSetup]),
    );

    render(<RegistrationRequests />);
    openApprovedTab();

    await waitFor(() => expect(screen.getByText("1 awaiting password setup")).toBeInTheDocument());
    expect(
      screen.queryByText("All approved admins on this page are active"),
    ).not.toBeInTheDocument();
  });

  it("states that all approved admins are active when the page has no pending setup", async () => {
    vi.spyOn(registrationApi, "listRequests").mockResolvedValue(page([approvedCompletedSetup]));

    render(<RegistrationRequests />);
    openApprovedTab();

    await waitFor(() =>
      expect(screen.getByText("All approved admins on this page are active")).toBeInTheDocument(),
    );
    expect(
      screen.getByText(/every approved registration on this page is onboarded/i),
    ).toBeInTheDocument();
  });
});
