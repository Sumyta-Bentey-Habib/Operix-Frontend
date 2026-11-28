import { describe, expect, it } from "vitest";
import { resolveOverviewSectionState } from "@/features/dashboard/utils/dashboard-section-state";

const overview = (loading: boolean, error: unknown, hasData: boolean) => ({
  loading,
  error,
  hasData,
});

const trends = (loading: boolean, error: unknown) => ({ loading, error });

describe("resolveOverviewSectionState", () => {
  it("is loading while the overview request is in flight", () => {
    expect(
      resolveOverviewSectionState({
        overview: overview(true, null, false),
        trends: trends(true, null),
      }),
    ).toEqual({ status: "loading", trendFailed: false });
  });

  it("is an error only for the overview request", () => {
    expect(
      resolveOverviewSectionState({
        overview: overview(false, new Error("boom"), false),
        trends: trends(false, null),
      }),
    ).toEqual({ status: "error", trendFailed: false });
  });

  it("is empty when the overview responded without data", () => {
    expect(
      resolveOverviewSectionState({
        overview: overview(false, null, false),
        trends: trends(false, null),
      }),
    ).toEqual({ status: "empty", trendFailed: false });
  });

  it("is ready when the overview has data", () => {
    expect(
      resolveOverviewSectionState({
        overview: overview(false, null, true),
        trends: trends(false, null),
      }),
    ).toEqual({ status: "ready", trendFailed: false });
  });

  it("does not let a loading trend block the overview", () => {
    expect(
      resolveOverviewSectionState({
        overview: overview(false, null, true),
        trends: trends(true, null),
      }),
    ).toEqual({ status: "ready", trendFailed: false });
  });

  it("reports a trend failure without changing the section status", () => {
    expect(
      resolveOverviewSectionState({
        overview: overview(false, null, true),
        trends: trends(false, new Error("trends down")),
      }),
    ).toEqual({ status: "ready", trendFailed: true });
  });

  it("does not surface a trend notice when there is no overview content to protect", () => {
    for (const state of [
      { overview: overview(true, null, false), trends: trends(false, new Error("x")) },
      { overview: overview(false, new Error("x"), false), trends: trends(false, new Error("x")) },
      { overview: overview(false, null, false), trends: trends(false, new Error("x")) },
    ]) {
      expect(resolveOverviewSectionState(state).trendFailed).toBe(false);
    }
  });

  it("does not surface a trend notice while the trend request is retrying", () => {
    expect(
      resolveOverviewSectionState({
        overview: overview(false, null, true),
        trends: trends(true, new Error("retrying")),
      }).trendFailed,
    ).toBe(false);
  });
});
