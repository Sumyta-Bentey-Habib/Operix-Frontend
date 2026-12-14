import { describe, expect, it } from "vitest";
import { OperixApiError } from "@/lib/api";
import {
  getConnectErrorMessage,
  getRetryAfterSeconds,
  isConnectAuthenticationError,
} from "@/features/connect/utils/connect-errors";

const apiError = (code: string, status = 400, details: unknown = null) =>
  new OperixApiError("Server message", { status, code, details });

describe("connect error mapping", () => {
  it("maps stable backend codes to safe copy", () => {
    expect(getConnectErrorMessage(apiError("CONNECT_CHANNEL_OWNER_MUST_TRANSFER"))).toMatch(
      /Transfer ownership/,
    );
    expect(getConnectErrorMessage(apiError("CONNECT_SUMMARY_COOLDOWN"))).toMatch(/wait/i);
    expect(getConnectErrorMessage(apiError("AI_DISABLED"))).toMatch(/disabled/i);
  });

  it("falls back to the backend message for an unknown code", () => {
    expect(getConnectErrorMessage(apiError("SOMETHING_NEW"))).toBe("Server message");
  });

  it("treats 401 and inactive sessions as authentication failures", () => {
    expect(isConnectAuthenticationError(apiError("AUTH_REQUIRED", 401))).toBe(true);
    expect(isConnectAuthenticationError(apiError("ACCOUNT_INACTIVE", 403))).toBe(true);
    expect(isConnectAuthenticationError(apiError("CONNECT_REACTION_INVALID", 400))).toBe(false);
  });

  it("reads the cooldown delay from the error details", () => {
    expect(
      getRetryAfterSeconds(apiError("CONNECT_SUMMARY_COOLDOWN", 429, { retryAfter: 12 })),
    ).toBe(12);
    expect(getRetryAfterSeconds(apiError("CONNECT_SUMMARY_COOLDOWN", 429, null))).toBeNull();
    expect(getRetryAfterSeconds(new Error("boom"))).toBeNull();
  });
});
