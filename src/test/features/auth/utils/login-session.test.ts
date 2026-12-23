import { beforeEach, describe, expect, it } from "vitest";
import {
  clearLoginSessionId,
  getOrCreateLoginSessionId,
  rotateLoginSessionId,
} from "@/features/auth/utils/login-session";

describe("login session identity", () => {
  beforeEach(() => {
    window.sessionStorage.clear();
  });

  it("keeps one identity across reloads and rotates on a later login", () => {
    const first = getOrCreateLoginSessionId();
    expect(getOrCreateLoginSessionId()).toBe(first);

    const second = rotateLoginSessionId();
    expect(second).not.toBe(first);
    expect(getOrCreateLoginSessionId()).toBe(second);

    clearLoginSessionId();
    expect(getOrCreateLoginSessionId()).not.toBe(second);
  });
});
