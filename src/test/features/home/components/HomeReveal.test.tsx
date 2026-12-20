import { act, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HomeReveal } from "@/features/home/components/HomeReveal/HomeReveal";

type ObserverCallback = (entries: Partial<IntersectionObserverEntry>[]) => void;

describe("HomeReveal", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("arms below-fold content, reveals it once on intersection, and disconnects", async () => {
    const callbacks: ObserverCallback[] = [];
    const disconnect = vi.fn();
    const observe = vi.fn();
    class MockIntersectionObserver {
      constructor(callback: ObserverCallback) {
        callbacks.push(callback);
      }
      observe = observe;
      disconnect = disconnect;
      unobserve = vi.fn();
      takeRecords = vi.fn(() => []);
      root = null;
      rootMargin = "";
      thresholds = [];
    }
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

    render(
      <HomeReveal>
        <p>Reveal target</p>
      </HomeReveal>,
    );
    const wrapper = screen.getByText("Reveal target").closest(".home-reveal");
    expect(wrapper).not.toBeNull();
    await waitFor(() => expect(wrapper).toHaveAttribute("data-reveal", "armed"));
    expect(observe).toHaveBeenCalledTimes(1);

    await act(async () => {
      callbacks[0]?.([{ isIntersecting: true }]);
    });
    expect(wrapper).toHaveAttribute("data-reveal", "shown");
    expect(disconnect).toHaveBeenCalled();
  });

  it("leaves content in its final state when reduced motion is requested", async () => {
    const observe = vi.fn();
    class MockIntersectionObserver {
      observe = observe;
      disconnect = vi.fn();
      unobserve = vi.fn();
      takeRecords = vi.fn(() => []);
      root = null;
      rootMargin = "";
      thresholds = [];
    }
    vi.stubGlobal("IntersectionObserver", MockIntersectionObserver);
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockImplementation((query: string) => ({
        matches: query.includes("prefers-reduced-motion"),
        media: query,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    );

    render(
      <HomeReveal kind="scale" delay={120}>
        <p>Reduced motion target</p>
      </HomeReveal>,
    );
    const wrapper = screen.getByText("Reduced motion target").closest(".home-reveal");
    await act(async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 25));
    });
    expect(wrapper).toHaveAttribute("data-reveal", "idle");
    expect(observe).not.toHaveBeenCalled();
  });
});
