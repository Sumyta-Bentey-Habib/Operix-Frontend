import { describe, expect, it } from "vitest";
import {
  resolveWorkflowStage,
  WORKFLOW_STAGE_HYSTERESIS,
} from "@/features/home/hooks/useHomeMotion";

describe("resolveWorkflowStage", () => {
  it("maps scroll progress quarters to the four workflow stages", () => {
    expect(resolveWorkflowStage(0, 0)).toBe(0);
    expect(resolveWorkflowStage(0.2, 0)).toBe(0);
    expect(resolveWorkflowStage(0.3, 0)).toBe(1);
    expect(resolveWorkflowStage(0.55, 1)).toBe(2);
    expect(resolveWorkflowStage(0.8, 2)).toBe(3);
    expect(resolveWorkflowStage(1, 3)).toBe(3);
  });

  it("adds a small hysteresis band around boundaries for adjacent stages", () => {
    const downBoundary = 0.25 + WORKFLOW_STAGE_HYSTERESIS;
    const upBoundary = 0.25 - WORKFLOW_STAGE_HYSTERESIS;

    expect(resolveWorkflowStage(downBoundary - 0.001, 0)).toBe(0);
    expect(resolveWorkflowStage(downBoundary, 0)).toBe(1);
    expect(resolveWorkflowStage(upBoundary + 0.001, 1)).toBe(1);
    expect(resolveWorkflowStage(upBoundary, 1)).toBe(0);
  });

  it("resolves fast multi-stage jumps directly to the raw stage", () => {
    expect(resolveWorkflowStage(0.95, 0)).toBe(3);
    expect(resolveWorkflowStage(0.05, 3)).toBe(0);
    expect(resolveWorkflowStage(0.6, 0)).toBe(2);
  });

  it("clamps out-of-range and invalid input", () => {
    expect(resolveWorkflowStage(-2, 0)).toBe(0);
    expect(resolveWorkflowStage(4, 3)).toBe(3);
    expect(resolveWorkflowStage(Number.NaN, 0)).toBe(0);
    expect(resolveWorkflowStage(0.8, 99)).toBe(3);
    expect(resolveWorkflowStage(0.8, -5)).toBe(3);
    expect(resolveWorkflowStage(0.5, 0, 1)).toBe(0);
  });
});
