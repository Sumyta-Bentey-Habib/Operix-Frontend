import { afterEach, describe, expect, it, vi } from "vitest";
import { OperixApiError } from "@/lib/api";
import { parseUserProfile, profileApi } from "@/features/profile/api/profile.api";
import type { UserProfile } from "@/features/profile/types/profile.types";

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

const validProfile: UserProfile = {
  id: "8a1b2c3d-4e5f-4a6b-8c9d-0e1f2a3b4c5d",
  name: "Avijit Dey",
  email: "avijit.dey@operix.com",
  emailVerified: true,
  image: null,
  employeeId: "EMP-0001",
  designation: "Chief Operating Officer",
  role: "SUPER_ADMIN",
  status: "ACTIVE",
  passwordSetupRequired: false,
  team: {
    id: "0b0f1d2c-3a4b-4c5d-8e9f-001122334455",
    name: "HELLO TEAM",
  },
  administeredTeams: [],
  editableFields: ["name", "designation"],
  createdAt: "2026-12-09T00:00:00.000Z",
  updatedAt: "2026-12-11T09:30:00.000Z",
};

describe("profileApi", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("reads the viewer-scoped profile", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse(validProfile));

    await expect(profileApi.get()).resolves.toEqual(validProfile);

    expect(String(fetchMock.mock.calls[0]?.[0])).toBe("http://localhost:5000/api/v1/profile");
    expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
      credentials: "include",
    });
  });

  it("patches only the provided fields", async () => {
    const fetchMock = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(jsonResponse({ ...validProfile, name: "Renamed" }));

    await profileApi.update({ name: "Renamed" });

    const request = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(String(fetchMock.mock.calls[0]?.[0])).toBe("http://localhost:5000/api/v1/profile");
    expect(request.method).toBe("PATCH");
    expect(JSON.parse(String(request.body))).toEqual({ name: "Renamed" });
  });

  it("rejects a response with a missing or invalid field", () => {
    const invalidProfiles = [
      { ...validProfile, id: undefined },
      { ...validProfile, role: "OWNER" },
      { ...validProfile, status: "PENDING" },
      { ...validProfile, employeeId: 42 },
      { ...validProfile, team: { id: "team-1" } },
      { ...validProfile, administeredTeams: [{ id: "team-1" }] },
      { ...validProfile, editableFields: ["name", 7] },
    ];

    invalidProfiles.forEach((value) => {
      expect(() => parseUserProfile(value)).toThrow(OperixApiError);
    });
  });

  it("keeps known editable fields and ignores an additive unknown one", () => {
    expect(
      parseUserProfile({ ...validProfile, editableFields: ["name", "futureField"] }).editableFields,
    ).toEqual(["name"]);
  });

  it("accepts nullable employment and team values", () => {
    const parsed = parseUserProfile({
      ...validProfile,
      employeeId: null,
      designation: null,
      team: null,
      image: "https://cdn.example.com/avatar.png",
    });

    expect(parsed.employeeId).toBeNull();
    expect(parsed.designation).toBeNull();
    expect(parsed.team).toBeNull();
    expect(parsed.image).toBe("https://cdn.example.com/avatar.png");
  });

  it("surfaces an API error unchanged", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      jsonResponse(
        {
          success: false,
          message: "Profile is unavailable.",
          code: "INTERNAL_SERVER_ERROR",
          details: null,
        },
        500,
      ),
    );

    await expect(profileApi.get()).rejects.toMatchObject({
      status: 500,
      code: "INTERNAL_SERVER_ERROR",
      message: "Profile is unavailable.",
    });
  });
});
