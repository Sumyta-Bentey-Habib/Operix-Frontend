import { describe, it, expect } from "vitest";
import nextConfig from "../../../next.config";

describe("legacy /signup route", () => {
  it("redirects to the canonical Request Portal Access route", async () => {
    expect(typeof nextConfig.redirects).toBe("function");
    const redirects = await nextConfig.redirects?.();
    expect(redirects).toContainEqual({
      source: "/signup",
      destination: "/request-portal-access",
      permanent: false,
    });
  });
});
