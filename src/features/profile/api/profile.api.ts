import { apiRequest, OperixApiError } from "@/lib/api";
import type { UserRole, UserStatus } from "@/types/auth";
import type {
  EditableProfileField,
  ProfileTeam,
  UpdateProfileInput,
  UserProfile,
} from "../types/profile.types";

const USER_ROLES: UserRole[] = ["SUPER_ADMIN", "ADMIN", "MEMBER"];
const USER_STATUSES: UserStatus[] = ["ACTIVE", "INACTIVE", "SUSPENDED"];
const EDITABLE_FIELDS: EditableProfileField[] = ["name", "designation"];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);

const isString = (value: unknown): value is string => typeof value === "string";

const isNullableString = (value: unknown): value is string | null =>
  value === null || typeof value === "string";

const isRole = (value: unknown): value is UserRole =>
  typeof value === "string" && USER_ROLES.includes(value as UserRole);

const isStatus = (value: unknown): value is UserStatus =>
  typeof value === "string" && USER_STATUSES.includes(value as UserStatus);

const toTeam = (value: unknown): ProfileTeam | null => {
  if (!isRecord(value) || !isString(value.id) || !isString(value.name)) return null;
  return { id: value.id, name: value.name };
};

const toTeams = (value: unknown): ProfileTeam[] | null => {
  if (!Array.isArray(value)) return null;
  const teams: ProfileTeam[] = [];
  for (const item of value) {
    const team = toTeam(item);
    if (!team) return null;
    teams.push(team);
  }
  return teams;
};

/**
 * Reads the backend allowlist defensively.
 *
 * A future additive field must not break this page, so unknown strings are
 * ignored. A non-string entry is still a contract violation and rejects the
 * whole response.
 */
const toEditableFields = (value: unknown): EditableProfileField[] | null => {
  if (!Array.isArray(value)) return null;
  const fields: EditableProfileField[] = [];
  for (const item of value) {
    if (!isString(item)) return null;
    if (EDITABLE_FIELDS.includes(item as EditableProfileField)) {
      fields.push(item as EditableProfileField);
    }
  }
  return [...new Set(fields)];
};

export const parseUserProfile = (value: unknown): UserProfile => {
  if (!isRecord(value)) throw invalidProfileResponse(value);

  const id = value.id;
  const name = value.name;
  const email = value.email;
  const emailVerified = value.emailVerified;
  const image = value.image;
  const employeeId = value.employeeId;
  const designation = value.designation;
  const role = value.role;
  const status = value.status;
  const passwordSetupRequired = value.passwordSetupRequired;
  const createdAt = value.createdAt;
  const updatedAt = value.updatedAt;

  const team = value.team === null || value.team === undefined ? null : toTeam(value.team);
  const administeredTeams = toTeams(value.administeredTeams);
  const editableFields = toEditableFields(value.editableFields);

  if (
    !isString(id) ||
    !isString(name) ||
    !isString(email) ||
    typeof emailVerified !== "boolean" ||
    !isNullableString(image) ||
    !isNullableString(employeeId) ||
    !isNullableString(designation) ||
    !isRole(role) ||
    !isStatus(status) ||
    typeof passwordSetupRequired !== "boolean" ||
    (value.team !== null && value.team !== undefined && team === null) ||
    administeredTeams === null ||
    editableFields === null ||
    !isString(createdAt) ||
    !isString(updatedAt)
  ) {
    throw invalidProfileResponse(value);
  }

  return {
    id,
    name,
    email,
    emailVerified,
    image,
    employeeId,
    designation,
    role,
    status,
    passwordSetupRequired,
    team,
    administeredTeams,
    editableFields,
    createdAt,
    updatedAt,
  };
};

function invalidProfileResponse(details: unknown): OperixApiError {
  return new OperixApiError("The profile response was invalid.", {
    status: 200,
    code: "INVALID_RESPONSE",
    details,
  });
}

export const profileApi = {
  get: async (options?: { signal?: AbortSignal }): Promise<UserProfile> => {
    const response = await apiRequest<unknown>("/profile", {
      signal: options?.signal,
    });
    return parseUserProfile(response);
  },

  update: async (
    input: UpdateProfileInput,
    options?: { signal?: AbortSignal },
  ): Promise<UserProfile> => {
    const response = await apiRequest<unknown>("/profile", {
      method: "PATCH",
      json: input,
      signal: options?.signal,
    });
    return parseUserProfile(response);
  },
};
