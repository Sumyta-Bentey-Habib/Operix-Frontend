import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ParticleRays } from "@/features/home/components/ParticleRays/ParticleRays";

describe("ParticleRays lifecycle", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("keeps the canvas non-interactive, listens on the hero surface and cleans up resources", () => {
    const signals: AbortSignal[] = [];
    class TrackingAbortController extends AbortController {
      constructor() {
        super();
        signals.push(this.signal);
      }
    }
    vi.stubGlobal("AbortController", TrackingAbortController);

    const gl = {
      VERTEX_SHADER: 1,
      FRAGMENT_SHADER: 2,
      COMPILE_STATUS: 3,
      LINK_STATUS: 4,
      ACTIVE_UNIFORMS: 5,
      BLEND: 6,
      ONE: 7,
      ONE_MINUS_SRC_ALPHA: 8,
      POINTS: 9,
      TRIANGLES: 10,
      createProgram: vi.fn(() => ({})),
      createShader: vi.fn(() => ({})),
      shaderSource: vi.fn(),
      compileShader: vi.fn(),
      getShaderParameter: vi.fn(() => true),
      getShaderInfoLog: vi.fn(() => ""),
      attachShader: vi.fn(),
      deleteShader: vi.fn(),
      linkProgram: vi.fn(),
      getProgramParameter: vi.fn((_program: unknown, parameter: number) => parameter === 4),
      getProgramInfoLog: vi.fn(() => ""),
      getActiveUniform: vi.fn(),
      getUniformLocation: vi.fn(() => null),
      deleteProgram: vi.fn(),
      useProgram: vi.fn(),
      uniform1f: vi.fn(),
      uniform1i: vi.fn(),
      uniform2f: vi.fn(),
      uniform3fv: vi.fn(),
      uniform4f: vi.fn(),
      uniform4fv: vi.fn(),
      uniformMatrix2fv: vi.fn(),
      disable: vi.fn(),
      enable: vi.fn(),
      blendFunc: vi.fn(),
      viewport: vi.fn(),
      drawArrays: vi.fn(),
      drawArraysInstanced: vi.fn(),
    };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      gl as unknown as WebGL2RenderingContext,
    );
    const resizeDisconnect = vi.fn();
    const intersectionDisconnect = vi.fn();
    class MockResizeObserver {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = resizeDisconnect;
    }
    class MockIntersectionObserver {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = intersectionDisconnect;
      takeRecords = vi.fn(() => []);
      root = null;
      rootMargin = "";
      thresholds = [];
    }
    vi.stubGlobal("ResizeObserver", MockResizeObserver);
    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation((query: string) => ({
        matches: false,
        media: query,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );
    const cancelFrame = vi.spyOn(window, "cancelAnimationFrame");
    const requestFrame = vi.spyOn(window, "requestAnimationFrame").mockReturnValue(101);
    const windowAdd = vi.spyOn(window, "addEventListener");
    const onReady = vi.fn();

    const { unmount } = render(
      <div data-testid="surface" data-home-hero="true">
        <ParticleRays
          color="#ef4444"
          particleColor="#dc2626"
          particleCount={100}
          onReady={onReady}
        />
      </div>,
    );

    const canvas = document.querySelector<HTMLCanvasElement>("canvas[data-particle-rays]");
    expect(canvas).not.toBeNull();
    expect(canvas).toHaveClass("pointer-events-none");
    expect(canvas).toHaveAttribute("aria-hidden", "true");
    expect(onReady).toHaveBeenCalledTimes(1);
    expect(requestFrame).toHaveBeenCalled();

    const windowPointerListeners = windowAdd.mock.calls.filter(([type]) =>
      String(type).startsWith("pointer"),
    );
    expect(windowPointerListeners).toHaveLength(0);
    expect(signals.length).toBeGreaterThan(0);
    expect(signals.every((signal) => !signal.aborted)).toBe(true);

    unmount();

    expect(resizeDisconnect).toHaveBeenCalled();
    expect(intersectionDisconnect).toHaveBeenCalled();
    expect(cancelFrame).toHaveBeenCalledWith(101);
    expect(gl.deleteProgram).toHaveBeenCalledTimes(2);
    expect(signals.every((signal) => signal.aborted)).toBe(true);
  });

  it("renders the safe non-interactive canvas when WebGL2 is unavailable", () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    render(
      <div data-home-hero="true">
        <ParticleRays color="#ef4444" particleColor="#dc2626" onReady={vi.fn()} />
      </div>,
    );
    const canvas = document.querySelector<HTMLCanvasElement>("canvas[data-particle-rays]");
    expect(canvas).not.toBeNull();
    expect(canvas).toHaveClass("pointer-events-none");
  });
});
