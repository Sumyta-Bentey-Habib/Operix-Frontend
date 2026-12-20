import { describe, expect, it } from "vitest";
import {
  getOpenOpsErrorCode,
  getOpenOpsErrorMessage,
  getOpenOpsRetryAfterSeconds,
  isOpenOpsAccountError,
  isOpenOpsConversationNotFound,
} from "@/features/open-ops";
import { OperixApiError } from "@/lib/api";

const apiError = (code: string, status = 503, details: unknown = null) =>
  new OperixApiError("backend internals must not leak", { status, code, details });

describe("Open Ops error mapping", () => {
  it.each([
    ["ASSISTANT_CONVERSATION_NOT_FOUND", 404, /not available/i],
    ["AI_DISABLED", 503, /turned off/i],
    ["AI_TIMEOUT", 503, /took too long/i],
    ["AI_PROVIDER_UNAVAILABLE", 503, /temporarily unavailable/i],
    ["AI_GENERATION_FAILED", 502, /temporarily unavailable/i],
    ["AI_RESPONSE_INVALID", 502, /could not answer that reliably/i],
    ["AI_RATE_LIMITED", 429, /rate limited/i],
    ["RATE_LIMITED", 429, /message limit/i],
    ["VALIDATION_ERROR", 400, /not valid/i],
    ["ACCOUNT_INACTIVE", 403, /inactive/i],
    ["ACCOUNT_SUSPENDED", 403, /suspended/i],
    ["AUTH_REQUIRED", 401, /session has expired/i],
    ["NETWORK_ERROR", 0, /Unable to reach Operix/i],
  ])("maps %s to safe copy without backend detail", (code, status, pattern) => {
    const message = getOpenOpsErrorMessage(apiError(code, status));
    expect(message).toMatch(pattern);
    expect(message).not.toContain("backend internals");
    expect(message).not.toContain("stack");
  });

  it("uses details.retryAfter to explain throttling", () => {
    const error = apiError("RATE_LIMITED", 429, { retryAfter: 42 });
    expect(getOpenOpsRetryAfterSeconds(error)).toBe(42);
    expect(getOpenOpsErrorMessage(error)).toBe(
      "You have reached the Open Ops message limit. Try again in 42 seconds.",
    );

    const oneSecond = apiError("AI_RATE_LIMITED", 429, { retryAfter: 1 });
    expect(getOpenOpsErrorMessage(oneSecond)).toBe(
      "Open Ops is rate limited. Try again in 1 second.",
    );
  });

  it("never trusts malformed retryAfter values", () => {
    expect(getOpenOpsRetryAfterSeconds(null)).toBeNull();
    expect(getOpenOpsRetryAfterSeconds(new Error("nope"))).toBeNull();
    expect(
      getOpenOpsRetryAfterSeconds(apiError("RATE_LIMITED", 429, { retryAfter: 0 })),
    ).toBeNull();
    expect(
      getOpenOpsRetryAfterSeconds(apiError("RATE_LIMITED", 429, { retryAfter: "30" })),
    ).toBeNull();
    expect(getOpenOpsRetryAfterSeconds(apiError("RATE_LIMITED", 429, "30"))).toBeNull();
  });

  it("falls back to stable copy for unknown errors and non-API errors", () => {
    expect(getOpenOpsErrorMessage(apiError("UNEXPECTED", 500))).toBe(
      "Open Ops is temporarily unavailable. You can continue using Operix normally.",
    );
    expect(getOpenOpsErrorMessage(new Error("provider stack trace"))).not.toContain(
      "provider stack trace",
    );
    expect(getOpenOpsErrorMessage(null, "Safe fallback")).toBe("Safe fallback");
  });

  it("exposes code predicates for conversation and account failures", () => {
    expect(isOpenOpsConversationNotFound(apiError("ASSISTANT_CONVERSATION_NOT_FOUND", 404))).toBe(
      true,
    );
    expect(isOpenOpsConversationNotFound(apiError("AI_TIMEOUT"))).toBe(false);
    expect(isOpenOpsAccountError(apiError("ACCOUNT_SUSPENDED", 403))).toBe(true);
    expect(isOpenOpsAccountError(apiError("ACCOUNT_INACTIVE", 403))).toBe(true);
    expect(isOpenOpsAccountError(apiError("AI_DISABLED"))).toBe(false);
    expect(getOpenOpsErrorCode(apiError("VALIDATION_ERROR", 400))).toBe("VALIDATION_ERROR");
    expect(getOpenOpsErrorCode(new Error("nope"))).toBeNull();
  });
});
