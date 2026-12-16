import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ReportsPageContent } from "@/features/reports/components/ReportsPageContent/ReportsPageContent";
import {
  DEFAULT_MANAGEMENT_REPORT_FILTERS,
  type ManagementReportFilterState,
} from "@/features/reports/types/report.types";
import { selectGlideOption } from "@/test/support/ui/glide-select";

const mocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
  useReports: vi.fn(),
  useTeams: vi.fn(),
  useAdmins: vi.fn(),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: mocks.useAuth,
}));

vi.mock("@/features/reports/hooks/use-reports", () => ({
  useReports: mocks.useReports,
}));

vi.mock("@/features/teams/hooks/use-teams", () => ({
  useTeams: mocks.useTeams,
}));

vi.mock("@/features/admins/hooks/use-admins", () => ({
  useAdmins: mocks.useAdmins,
}));

vi.mock("@/features/reports/api/report.api", () => ({
  reportApi: {
    exportWorkbook: vi.fn(),
  },
}));

const viewer = {
  userId: "super-1",
  role: "SUPER_ADMIN" as const,
  status: "ACTIVE" as const,
  scope: { type: "GLOBAL" as const },
};

describe("ReportsPageContent filters", () => {
  const setDraftFilters = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useAuth.mockReturnValue({ viewer });
    mocks.useReports.mockReturnValue({
      reports: [],
      meta: { page: 1, limit: 20, total: 0, totalPages: 0 },
      loading: false,
      error: null,
      appliedFilters: DEFAULT_MANAGEMENT_REPORT_FILTERS,
      draftFilters: DEFAULT_MANAGEMENT_REPORT_FILTERS,
      setDraftFilters,
      setPage: vi.fn(),
      applyFilters: vi.fn(),
      resetFilters: vi.fn(),
      refresh: vi.fn(),
    });
    mocks.useTeams.mockReturnValue({
      teams: [{ id: "team-1", name: "Operations" }],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      loading: false,
      error: null,
      setPage: vi.fn(),
      refresh: vi.fn(),
    });
    mocks.useAdmins.mockReturnValue({
      admins: [{ id: "admin-1", name: "Nadia Karim" }],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
      loading: false,
      error: null,
      setPage: vi.fn(),
      refresh: vi.fn(),
    });
  });

  it("renders all report filters as GlideSelect controls with truthful option labels", () => {
    const { container } = render(<ReportsPageContent />);
    expect(container.querySelector("select")).toBeNull();

    const status = screen.getByRole("combobox", { name: "Status" });
    expect(status).toHaveTextContent("All Statuses");
    selectGlideOption(status, "DRAFT");
    expect(setDraftFilters).toHaveBeenCalledWith(
      expect.objectContaining<Partial<ManagementReportFilterState>>({ status: "DRAFT" }),
    );

    const team = screen.getByRole("combobox", { name: "Team" });
    expect(team).toHaveTextContent("All visible Teams");
    selectGlideOption(team, "Operations (team-1)");
    expect(setDraftFilters).toHaveBeenCalledWith(
      expect.objectContaining<Partial<ManagementReportFilterState>>({ teamId: "team-1" }),
    );

    const admin = screen.getByRole("combobox", { name: "Admin" });
    expect(admin).toHaveTextContent("All Admins");
    selectGlideOption(admin, "Nadia Karim (admin-1)");
    expect(setDraftFilters).toHaveBeenCalledWith(
      expect.objectContaining<Partial<ManagementReportFilterState>>({ adminId: "admin-1" }),
    );
  });
});
