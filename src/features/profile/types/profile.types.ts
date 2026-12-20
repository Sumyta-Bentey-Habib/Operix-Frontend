import type { UserRole, UserStatus } from "@/types/auth";

/**
 * USER-PROFILE-F1.
 *
 * Frontend mirror of the committed USER-PROFILE-B1 contract. Only fields the
 * backend actually returns are represented; phone, time zone, task counts and
 * other unsupported reference values are deliberately absent.
 */

export type EditableProfileField = "name" | "designation";

export interface ProfileTeam {
  id: string;
  name: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  emailVerified: boolean;
  image: string | null;
  employeeId: string | null;
  designation: string | null;
  role: UserRole;
  status: UserStatus;
  passwordSetupRequired: boolean;
  team: ProfileTeam | null;
  administeredTeams: ProfileTeam[];
  editableFields: EditableProfileField[];
  createdAt: string;
  updatedAt: string;
}

export interface UpdateProfileInput {
  name?: string;
  designation?: string | null;
}
