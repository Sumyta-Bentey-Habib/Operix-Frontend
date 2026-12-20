import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { PublicHomePage } from "@/features/home";
import { HOME_STRINGS } from "@/constants/home-strings";

const mocks = vi.hoisted(() => ({
  replace: vi.fn(),
  isAuthenticated: false,
  isLoading: false,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: mocks.replace, push: vi.fn() }),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    isAuthenticated: mocks.isAuthenticated,
    isLoading: mocks.isLoading,
  }),
}));

const cleanupTasks: Array<() => void> = [];

const createRect = (top: number, height: number, width = 1000): DOMRect =>
  ({
    top,
    bottom: top + height,
    left: 0,
    right: width,
    width,
    height,
    x: 0,
    y: top,
    toJSON: () => ({}),
  }) as DOMRect;

const restoreWindowProperty = (
  key: "innerWidth" | "innerHeight" | "scrollY" | "scrollTo" | "matchMedia",
  descriptor: PropertyDescriptor | undefined,
) => {
  if (descriptor) {
    Object.defineProperty(window, key, descriptor);
  } else {
    delete (window as unknown as Record<string, unknown>)[key];
  }
};

const installWorkflowWindow = ({
  viewportWidth = 1672,
  viewportHeight = 941,
  initialScrollY = 0,
  reducedMotion = false,
}: {
  viewportWidth?: number;
  viewportHeight?: number;
  initialScrollY?: number;
  reducedMotion?: boolean;
} = {}) => {
  const descriptors = {
    innerWidth: Object.getOwnPropertyDescriptor(window, "innerWidth"),
    innerHeight: Object.getOwnPropertyDescriptor(window, "innerHeight"),
    scrollY: Object.getOwnPropertyDescriptor(window, "scrollY"),
    scrollTo: Object.getOwnPropertyDescriptor(window, "scrollTo"),
    matchMedia: Object.getOwnPropertyDescriptor(window, "matchMedia"),
  };
  let scrollY = initialScrollY;

  Object.defineProperty(window, "innerWidth", { configurable: true, value: viewportWidth });
  Object.defineProperty(window, "innerHeight", { configurable: true, value: viewportHeight });
  Object.defineProperty(window, "scrollY", { configurable: true, get: () => scrollY });

  const scrollTo = vi.fn((options?: ScrollToOptions | number, y?: number) => {
    const top = typeof options === "number" ? options : (options?.top ?? y ?? 0);
    scrollY = Math.max(0, top);
    window.dispatchEvent(new Event("scroll"));
  });
  Object.defineProperty(window, "scrollTo", {
    configurable: true,
    writable: true,
    value: scrollTo,
  });

  const matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query.includes("prefers-reduced-motion") ? reducedMotion : false,
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    writable: true,
    value: matchMedia,
  });

  cleanupTasks.push(() => {
    restoreWindowProperty("innerWidth", descriptors.innerWidth);
    restoreWindowProperty("innerHeight", descriptors.innerHeight);
    restoreWindowProperty("scrollY", descriptors.scrollY);
    restoreWindowProperty("scrollTo", descriptors.scrollTo);
    restoreWindowProperty("matchMedia", descriptors.matchMedia);
  });

  return {
    scrollTo,
    matchMedia,
    getScrollY: () => scrollY,
    setScrollY: (next: number) => {
      scrollY = next;
      window.dispatchEvent(new Event("scroll"));
    },
  };
};

const mockWorkflowRects = ({
  runwayTop = 5000,
  stageHeight = 941,
  travel = 1580,
  chapters,
}: {
  runwayTop?: number;
  stageHeight?: number;
  travel?: number;
  chapters?: Array<{ top: number; height: number }>;
} = {}) => {
  const original = HTMLElement.prototype.getBoundingClientRect;
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (
    this: HTMLElement,
  ) {
    if (this.matches("[data-workflow-runway]")) {
      return createRect(runwayTop - window.scrollY, stageHeight + travel, window.innerWidth);
    }
    if (this.matches("[data-workflow-stage]")) {
      return createRect(0, stageHeight, window.innerWidth);
    }
    if (chapters && this.matches("[data-workflow-chapter]")) {
      const index = Number(this.getAttribute("data-workflow-chapter-step") ?? "0");
      const chapter = chapters[index];
      if (chapter) {
        return createRect(chapter.top - window.scrollY, chapter.height, window.innerWidth);
      }
    }
    return original.call(this);
  });
};

const settleWorkflow = async () => {
  await act(async () => {
    await new Promise((resolve) => window.setTimeout(resolve, 30));
  });
};

describe("PublicHomePage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isAuthenticated = false;
    mocks.isLoading = false;
  });

  afterEach(() => {
    while (cleanupTasks.length > 0) cleanupTasks.pop()?.();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("renders the public homepage hierarchy, navigation, and truthful previews", () => {
    render(<PublicHomePage />);

    expect(
      screen.getByRole("heading", {
        level: 1,
        name: /turn work into\s+measurable progress\./i,
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: HOME_STRINGS.skipLink })).toHaveAttribute(
      "href",
      "#main-content",
    );

    const brandLinks = screen.getAllByRole("link", { name: HOME_STRINGS.brand.homeAriaLabel });
    expect(brandLinks.length).toBeGreaterThan(0);
    for (const brandLink of brandLinks) {
      expect(brandLink).toHaveAttribute("href", "/");
      // Canonical app logo: shared LogoIcon + capitalized wordmark + tagline.
      expect(brandLink.querySelector('svg[viewBox="0 0 32 32"]')).not.toBeNull();
      expect(brandLink.querySelector("svg circle")).toBeNull();
    }
    expect(screen.getAllByText(HOME_STRINGS.brand.wordmark).length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText(HOME_STRINGS.brand.tagline).length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText(HOME_STRINGS.brand.wordmark)[0]).not.toHaveClass("lowercase");

    const primaryNav = screen.getByRole("navigation", { name: HOME_STRINGS.nav.label });
    expect(
      within(primaryNav).getByRole("link", { name: HOME_STRINGS.nav.product }),
    ).toHaveAttribute("href", "#platform");
    expect(
      within(primaryNav).getByRole("link", { name: HOME_STRINGS.nav.features }),
    ).toHaveAttribute("href", "#features");
    expect(
      within(primaryNav).getByRole("link", { name: HOME_STRINGS.nav.howItWorks }),
    ).toHaveAttribute("href", "#how-it-works");

    const header = screen.getByRole("banner");
    const heroSection = document.querySelector("[data-home-hero]") as HTMLElement;
    const finalSection = document.querySelector("#get-started") as HTMLElement;
    const footer = screen.getByRole("contentinfo");

    // One Sign In navigation action lives in the global header; the hero,
    // final conversion and footer carry no duplicate Sign In links.
    const signInLinks = screen.getAllByRole("link", { name: HOME_STRINGS.nav.signIn });
    expect(signInLinks).toHaveLength(1);
    expect(signInLinks[0]).toHaveAttribute("href", "/login");
    expect(header).toContainElement(signInLinks[0]);
    expect(within(heroSection).queryByRole("link", { name: HOME_STRINGS.nav.signIn })).toBeNull();
    expect(within(finalSection).queryByRole("link", { name: HOME_STRINGS.nav.signIn })).toBeNull();
    expect(within(footer).queryByRole("link", { name: HOME_STRINGS.nav.signIn })).toBeNull();
    expect(within(footer).queryByRole("link", { name: /sign in/i })).toBeNull();

    const heroCtas = within(heroSection).getAllByRole("link");
    expect(heroCtas.map((link) => link.textContent?.trim())).toEqual([
      HOME_STRINGS.hero.primaryCta,
      HOME_STRINGS.hero.secondaryCta,
    ]);
    expect(heroCtas[0]).toHaveAttribute("href", "/request-portal-access");
    expect(heroCtas[1]).toHaveAttribute("href", "#platform");

    const finalCtas = within(finalSection).getAllByRole("link");
    expect(finalCtas).toHaveLength(1);
    expect(finalCtas[0]).toHaveAccessibleName(HOME_STRINGS.finalCta.primaryCta);
    expect(finalCtas[0]).toHaveAttribute("href", "/request-portal-access");

    const footerNav = within(footer).getByRole("navigation", {
      name: HOME_STRINGS.footer.navLabel,
    });
    expect(
      within(footerNav)
        .getAllByRole("link")
        .map((link) => link.textContent?.trim()),
    ).toEqual([
      HOME_STRINGS.footer.product,
      HOME_STRINGS.footer.features,
      HOME_STRINGS.footer.howItWorks,
    ]);
    expect(
      within(footerNav).getByRole("link", { name: HOME_STRINGS.footer.product }),
    ).toHaveAttribute("href", "#platform");
    expect(
      within(footerNav).getByRole("link", { name: HOME_STRINGS.footer.features }),
    ).toHaveAttribute("href", "#features");
    expect(
      within(footerNav).getByRole("link", { name: HOME_STRINGS.footer.howItWorks }),
    ).toHaveAttribute("href", "#how-it-works");
    expect(footer.querySelector('a[href="/login"]')).toBeNull();

    const desktopRequestAccess = within(header).getByRole("link", {
      name: HOME_STRINGS.nav.requestAccess,
    });
    expect(desktopRequestAccess).toHaveAttribute("href", "/request-portal-access");

    // Preserve the contextual Open Ops link as the only other /login destination.
    const loginDestinations = Array.from(
      document.querySelectorAll<HTMLAnchorElement>('a[href="/login"]'),
    );
    expect(loginDestinations).toHaveLength(2);
    expect(loginDestinations[0]).toHaveTextContent(HOME_STRINGS.nav.signIn);
    expect(loginDestinations[1]).toHaveTextContent(HOME_STRINGS.openOps.link);

    expect(
      screen.getByRole("heading", { level: 2, name: /one place\. every moving part\./i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: /clarity at every level\./i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", {
        level: 2,
        name: /everything your operations run on\. connected by design\./i,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: /from task\s+to outcome\./i }),
    ).toBeInTheDocument();
    const howItWorksSection = document.querySelector("#how-it-works") as HTMLElement;
    expect(
      within(howItWorksSection).getByText(HOME_STRINGS.howItWorks.eyebrow),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: /less searching\. more understanding\./i }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: /make progress\s+visible\./i }),
    ).toBeInTheDocument();

    for (const feature of HOME_STRINGS.features.items) {
      expect(screen.getByRole("heading", { level: 3, name: feature.title })).toBeInTheDocument();
    }
    expect(document.querySelectorAll('#features [data-feature-tier="featured"]')).toHaveLength(4);
    expect(document.querySelectorAll('#features [data-feature-tier="supporting"]')).toHaveLength(4);
    expect(screen.getByText(HOME_STRINGS.features.supportingLabel)).toBeInTheDocument();
    const connectPanel = document.querySelector("[data-home-connect-panel]");
    expect(connectPanel).not.toBeNull();
    expect(
      within(connectPanel as HTMLElement).getByText(HOME_STRINGS.openOps.connectName),
    ).toBeInTheDocument();
    expect(
      within(connectPanel as HTMLElement).getByText(HOME_STRINGS.openOps.connectBadge),
    ).toBeInTheDocument();
    expect(
      within(connectPanel as HTMLElement).getByText(HOME_STRINGS.openOps.connectIllustrationNote),
    ).toBeInTheDocument();
    const openOpsPreview = document.querySelector("[data-home-openops]");
    expect(openOpsPreview?.querySelector('[data-preview-name="open-ops"]')).not.toBeNull();
    expect(document.querySelector("[data-workflow-progress]")).toHaveAttribute(
      "data-workflow-progress",
      "0",
    );
    expect(document.querySelectorAll("#how-it-works [data-workflow-step]")).toHaveLength(4);

    expect(screen.getByRole("img", { name: HOME_STRINGS.hero.previewAlt })).toBeInTheDocument();
    expect(screen.getByRole("img", { name: HOME_STRINGS.platform.tasksAlt })).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: HOME_STRINGS.platform.performanceAlt }),
    ).toBeInTheDocument();
    const desktopWorkflowPreview = document.querySelector("#workflow-stage-preview") as HTMLElement;
    expect(
      within(desktopWorkflowPreview).getByRole("img", {
        name: HOME_STRINGS.howItWorks.steps[0].previewAlt,
      }),
    ).toBeInTheDocument();
    const mobileChapters = Array.from(
      document.querySelectorAll<HTMLElement>("[data-workflow-chapter]"),
    );
    expect(mobileChapters).toHaveLength(4);
    mobileChapters.forEach((chapter, index) => {
      const step = HOME_STRINGS.howItWorks.steps[index];
      expect(chapter).toHaveAttribute("data-workflow-chapter", step.id);
      expect(
        within(chapter).getByRole("heading", { level: 3, name: step.title }),
      ).toBeInTheDocument();
      const mobilePreview = chapter.querySelector(
        `#workflow-stage-preview-mobile-${step.id}`,
      ) as HTMLElement;
      expect(mobilePreview).toHaveAttribute("data-workflow-preview-variant", "single");
      expect(within(mobilePreview).getByRole("img", { name: step.previewAlt })).toBeInTheDocument();
      expect(mobilePreview.querySelectorAll("[data-workflow-scene]")).toHaveLength(1);
    });
    expect(screen.getByRole("img", { name: HOME_STRINGS.openOps.previewAlt })).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: HOME_STRINGS.openOps.connectPreviewAlt }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(HOME_STRINGS.hero.previewCaption).length).toBeGreaterThan(0);

    // R3 product previews use real application screenshots with both themes.
    const expectedPreviewNames = [
      "dashboard",
      "tasks",
      "assign-dialog",
      "performance",
      "workflow-create",
      "workflow-assign",
      "workflow-submit",
      "workflow-review",
      "open-ops",
      "connect",
      "feature-tasks",
      "feature-kpi",
      "feature-connect",
      "feature-open-ops",
      "feature-teams",
      "feature-reports",
      "feature-inventory",
      "feature-documents",
    ];
    for (const name of expectedPreviewNames) {
      for (const theme of ["light", "dark"]) {
        const image = document.querySelector(
          `img[data-preview-name="${name}"][data-preview-theme="${theme}"]`,
        );
        expect(image, `${name} (${theme})`).not.toBeNull();
        expect(image).toHaveAttribute("src", `/previews/${name}-${theme}.webp`);
      }
    }

    // The previous fabricated dashboard / task / KPI copy is gone.
    for (const retired of [
      "Active work",
      "On-time delivery",
      "Capacity utilization",
      "Open decisions",
      "Operational throughput",
      "Work by area",
      "Finalize project plan",
      "Completion over time",
    ]) {
      expect(screen.queryByText(retired)).not.toBeInTheDocument();
    }

    expect(document.querySelector('a[href="/signup"]')).toBeNull();
    expect(document.querySelector('a[href="/dashboard"]')).toBeNull();
    expect(document.querySelector("[data-home-particle-fallback]")).not.toBeNull();
  });

  it("supports accessible mobile navigation with Escape focus return", () => {
    render(<PublicHomePage />);

    const menuButton = screen.getByRole("button", { name: HOME_STRINGS.nav.openMenu });
    expect(menuButton).toHaveAttribute("aria-expanded", "false");
    expect(menuButton).toHaveAttribute("aria-controls", "mobile-navigation");

    fireEvent.click(menuButton);
    expect(menuButton).toHaveAttribute("aria-expanded", "true");
    const mobileNav = screen.getByRole("navigation", { name: HOME_STRINGS.nav.mobileLabel });
    expect(mobileNav).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(
      screen.queryByRole("navigation", { name: HOME_STRINGS.nav.mobileLabel }),
    ).not.toBeInTheDocument();
    expect(menuButton).toHaveFocus();
    expect(menuButton).toHaveAttribute("aria-expanded", "false");
  });

  it("keeps one responsive Sign In entry in the desktop header and mobile navigation", () => {
    render(<PublicHomePage />);

    // Desktop header Sign In exists once and is only shown from the lg breakpoint.
    const closedSignInLinks = screen.getAllByRole("link", { name: HOME_STRINGS.nav.signIn });
    expect(closedSignInLinks).toHaveLength(1);
    expect(closedSignInLinks[0]).toHaveAttribute("href", "/login");
    expect(closedSignInLinks[0].parentElement).toHaveClass("hidden", "lg:flex");
    expect(
      screen.queryByRole("navigation", { name: HOME_STRINGS.nav.mobileLabel }),
    ).not.toBeInTheDocument();

    // Opening the mobile menu reveals its single Sign In entry and Request Portal Access.
    fireEvent.click(screen.getByRole("button", { name: HOME_STRINGS.nav.openMenu }));
    const mobileNav = screen.getByRole("navigation", { name: HOME_STRINGS.nav.mobileLabel });
    const mobileMenu = mobileNav.parentElement as HTMLElement;
    expect(mobileMenu).toHaveAttribute("id", "mobile-navigation");
    expect(mobileMenu).toHaveClass("lg:hidden");

    const mobileSignInLinks = within(mobileMenu).getAllByRole("link", {
      name: HOME_STRINGS.nav.signIn,
    });
    expect(mobileSignInLinks).toHaveLength(1);
    expect(mobileSignInLinks[0]).toHaveAttribute("href", "/login");
    expect(
      within(mobileMenu).getByRole("link", { name: HOME_STRINGS.nav.requestAccess }),
    ).toHaveAttribute("href", "/request-portal-access");

    // Choosing Sign In closes the mobile menu.
    fireEvent.click(mobileSignInLinks[0]);
    expect(
      screen.queryByRole("navigation", { name: HOME_STRINGS.nav.mobileLabel }),
    ).not.toBeInTheDocument();
  });

  it("closes the mobile navigation when a destination is chosen", () => {
    render(<PublicHomePage />);

    fireEvent.click(screen.getByRole("button", { name: HOME_STRINGS.nav.openMenu }));
    const mobileNav = screen.getByRole("navigation", { name: HOME_STRINGS.nav.mobileLabel });
    fireEvent.click(within(mobileNav).getByRole("link", { name: HOME_STRINGS.nav.features }));

    expect(
      screen.queryByRole("navigation", { name: HOME_STRINGS.nav.mobileLabel }),
    ).not.toBeInTheDocument();
  });

  it("preserves the authenticated redirect from / to /dashboard", () => {
    mocks.isAuthenticated = true;
    render(<PublicHomePage />);
    expect(mocks.replace).toHaveBeenCalledWith("/dashboard");
  });

  it("does not redirect while authentication is still loading", () => {
    mocks.isAuthenticated = true;
    mocks.isLoading = true;
    render(<PublicHomePage />);
    expect(mocks.replace).not.toHaveBeenCalled();
  });

  it("drives How It Works stages from document scroll with stable thresholds", async () => {
    const win = installWorkflowWindow({ viewportWidth: 1672, viewportHeight: 941 });
    mockWorkflowRects({ runwayTop: 5000, stageHeight: 941, travel: 1580 });
    render(<PublicHomePage />);

    const progress = document.querySelector("[data-workflow-progress]") as HTMLElement;
    const preview = document.querySelector("#workflow-stage-preview") as HTMLElement;
    const stepButtons = Array.from(
      document.querySelectorAll<HTMLButtonElement>("#how-it-works [data-workflow-step]"),
    );
    const activeStage = document.querySelector("[data-workflow-active-stage]") as HTMLElement;
    const scene = (id: string) =>
      document.querySelector(`#workflow-stage-preview [data-workflow-scene="${id}"]`);
    const scrollToFraction = async (fraction: number) => {
      win.setScrollY(5000 + 1580 * fraction);
      await settleWorkflow();
    };

    // Before the section: Create is active and its real scene is the only visible one.
    await scrollToFraction(0);
    expect(progress).toHaveAttribute("data-workflow-progress", "0");
    expect(preview).toHaveAttribute("data-workflow-preview-step", "0");
    expect(preview).toHaveAttribute("data-workflow-preview", "create");
    expect(stepButtons[0]).toHaveAttribute("aria-current", "step");
    expect(stepButtons[0]).toHaveAttribute("data-workflow-step-state", "active");
    expect(stepButtons[1]).toHaveAttribute("data-workflow-step-state", "upcoming");
    expect(scene("create")).toHaveAttribute("data-active", "true");
    expect(scene("assign")).toHaveAttribute("data-active", "false");
    expect(activeStage).toHaveTextContent("Create");
    expect(
      within(preview).getByRole("img", { name: HOME_STRINGS.howItWorks.steps[0].previewAlt }),
    ).toBeInTheDocument();

    // Scrolling down advances one chapter at a time; boundaries include a small
    // hysteresis band so trackpad jitter does not flicker between stages.
    await scrollToFraction(0.24);
    expect(progress).toHaveAttribute("data-workflow-progress", "0");
    await scrollToFraction(0.27);
    expect(progress).toHaveAttribute("data-workflow-progress", "1");
    expect(preview).toHaveAttribute("data-workflow-preview-step", "1");
    expect(preview).toHaveAttribute("data-workflow-preview", "assign");
    expect(stepButtons[0]).toHaveAttribute("data-workflow-step-state", "complete");
    expect(stepButtons[1]).toHaveAttribute("aria-current", "step");
    expect(stepButtons[1]).toHaveAttribute("data-workflow-step-state", "active");
    expect(stepButtons[2]).toHaveAttribute("data-workflow-step-state", "upcoming");
    expect(scene("create")).toHaveAttribute("data-active", "false");
    expect(scene("assign")).toHaveAttribute("data-active", "true");
    expect(activeStage).toHaveTextContent("Assign or claim");
    expect(
      within(preview).getByRole("img", { name: HOME_STRINGS.howItWorks.steps[1].previewAlt }),
    ).toBeInTheDocument();

    await scrollToFraction(0.245);
    expect(progress).toHaveAttribute("data-workflow-progress", "1");
    await scrollToFraction(0.23);
    expect(progress).toHaveAttribute("data-workflow-progress", "0");
    expect(preview).toHaveAttribute("data-workflow-preview", "create");

    await scrollToFraction(0.52);
    expect(progress).toHaveAttribute("data-workflow-progress", "2");
    expect(preview).toHaveAttribute("data-workflow-preview", "submit");
    expect(scene("submit")).toHaveAttribute("data-active", "true");
    expect(activeStage).toHaveTextContent("Submit work");
    expect(
      within(preview).getByRole("img", { name: HOME_STRINGS.howItWorks.steps[2].previewAlt }),
    ).toBeInTheDocument();

    await scrollToFraction(0.77);
    expect(progress).toHaveAttribute("data-workflow-progress", "3");
    expect(preview).toHaveAttribute("data-workflow-preview", "review");
    expect(stepButtons[3]).toHaveAttribute("data-workflow-step-state", "active");
    expect(stepButtons[0]).toHaveAttribute("data-workflow-step-state", "complete");
    expect(scene("review")).toHaveAttribute("data-active", "true");
    expect(activeStage).toHaveTextContent("Review & complete");
    expect(
      within(preview).getByRole("img", { name: HOME_STRINGS.howItWorks.steps[3].previewAlt }),
    ).toBeInTheDocument();

    // Scrolling up reverses the sequence with the same stable boundaries.
    await scrollToFraction(0.74);
    expect(progress).toHaveAttribute("data-workflow-progress", "3");
    await scrollToFraction(0.73);
    expect(progress).toHaveAttribute("data-workflow-progress", "2");
    await scrollToFraction(0.48);
    expect(progress).toHaveAttribute("data-workflow-progress", "1");
    await scrollToFraction(0.23);
    expect(progress).toHaveAttribute("data-workflow-progress", "0");

    // Fast jumps resolve directly to the correct final stage.
    await scrollToFraction(0.95);
    expect(progress).toHaveAttribute("data-workflow-progress", "3");
    expect(preview).toHaveAttribute("data-workflow-preview", "review");
  });

  it("keeps click and keyboard shortcuts synced to scroll-derived stages", async () => {
    const win = installWorkflowWindow({ viewportWidth: 1672, viewportHeight: 941 });
    mockWorkflowRects({ runwayTop: 5000, stageHeight: 941, travel: 1580 });
    render(<PublicHomePage />);

    const stepButtons = Array.from(
      document.querySelectorAll<HTMLButtonElement>("#how-it-works [data-workflow-step]"),
    );
    expect(stepButtons).toHaveLength(4);
    expect(stepButtons.map((button) => button.getAttribute("aria-label"))).toEqual([
      "01 Create",
      "02 Assign or claim",
      "03 Submit work",
      "04 Review & complete",
    ]);
    expect(stepButtons[1]).toHaveAttribute("aria-describedby", "workflow-step-desc-assign");

    const progress = document.querySelector("[data-workflow-progress]") as HTMLElement;
    const preview = document.querySelector("#workflow-stage-preview") as HTMLElement;

    // Clicking Stage 03 from Stage 01 scrolls to that chapter's runway position.
    fireEvent.click(stepButtons[2]);
    expect(win.scrollTo).toHaveBeenLastCalledWith({
      top: 5000 + 1580 * 0.625,
      behavior: "smooth",
    });
    await settleWorkflow();
    expect(progress).toHaveAttribute("data-workflow-progress", "2");
    expect(preview).toHaveAttribute("data-workflow-preview", "submit");
    expect(stepButtons[2]).toHaveAttribute("aria-current", "step");
    expect(stepButtons[0]).toHaveAttribute("data-workflow-step-state", "complete");
    expect(stepButtons[1]).toHaveAttribute("data-workflow-step-state", "complete");
    expect(stepButtons[3]).toHaveAttribute("data-workflow-step-state", "upcoming");

    // No permanent manual override: scrolling afterward still drives the stage.
    win.setScrollY(5000 + 1580 * 0.375);
    await settleWorkflow();
    expect(progress).toHaveAttribute("data-workflow-progress", "1");
    expect(preview).toHaveAttribute("data-workflow-preview", "assign");

    // Keyboard: End selects Stage 04, moves focus and scrolls to its chapter.
    stepButtons[0].focus();
    fireEvent.keyDown(stepButtons[0], { key: "End" });
    expect(stepButtons[3]).toHaveFocus();
    expect(win.scrollTo).toHaveBeenLastCalledWith({
      top: 5000 + 1580 * 0.875,
      behavior: "smooth",
    });
    await settleWorkflow();
    expect(progress).toHaveAttribute("data-workflow-progress", "3");
    expect(preview).toHaveAttribute("data-workflow-preview", "review");
    expect(stepButtons[3]).toHaveAttribute("aria-current", "step");

    // Arrow keys move one chapter and keep focus with the active stage.
    fireEvent.keyDown(stepButtons[3], { key: "ArrowUp" });
    expect(stepButtons[2]).toHaveFocus();
    await settleWorkflow();
    expect(progress).toHaveAttribute("data-workflow-progress", "2");
    expect(preview).toHaveAttribute("data-workflow-preview", "submit");

    // Home returns to Create.
    fireEvent.keyDown(stepButtons[2], { key: "Home" });
    expect(stepButtons[0]).toHaveFocus();
    await settleWorkflow();
    expect(progress).toHaveAttribute("data-workflow-progress", "0");
    expect(preview).toHaveAttribute("data-workflow-preview", "create");

    // ArrowDown from Create advances to Assign.
    fireEvent.keyDown(stepButtons[0], { key: "ArrowDown" });
    expect(stepButtons[1]).toHaveFocus();
    await settleWorkflow();
    expect(progress).toHaveAttribute("data-workflow-progress", "1");
    expect(preview).toHaveAttribute("data-workflow-preview", "assign");

    // Scrolling after keyboard selection still updates both directions.
    win.setScrollY(5000 + 1580 * 0.77);
    await settleWorkflow();
    expect(progress).toHaveAttribute("data-workflow-progress", "3");
    win.setScrollY(5000 + 1580 * 0.52);
    await settleWorkflow();
    expect(progress).toHaveAttribute("data-workflow-progress", "2");
  });

  it("restores the scroll-derived stage when mounted mid-section", async () => {
    installWorkflowWindow({
      viewportWidth: 1672,
      viewportHeight: 941,
      initialScrollY: 5000 + 1580 * 0.625,
    });
    mockWorkflowRects({ runwayTop: 5000, stageHeight: 941, travel: 1580 });
    render(<PublicHomePage />);

    const progress = document.querySelector("[data-workflow-progress]") as HTMLElement;
    const preview = document.querySelector("#workflow-stage-preview") as HTMLElement;
    await settleWorkflow();
    expect(progress).toHaveAttribute("data-workflow-progress", "2");
    expect(preview).toHaveAttribute("data-workflow-preview", "submit");
  });

  it("jumps immediately without smooth scrolling under reduced motion", async () => {
    const win = installWorkflowWindow({
      viewportWidth: 1672,
      viewportHeight: 941,
      reducedMotion: true,
    });
    mockWorkflowRects({ runwayTop: 5000, stageHeight: 941, travel: 1580 });
    render(<PublicHomePage />);

    const stepButtons = Array.from(
      document.querySelectorAll<HTMLButtonElement>("#how-it-works [data-workflow-step]"),
    );
    const progress = document.querySelector("[data-workflow-progress]") as HTMLElement;

    fireEvent.click(stepButtons[2]);
    expect(win.scrollTo).toHaveBeenLastCalledWith({
      top: 5000 + 1580 * 0.625,
      behavior: "auto",
    });
    expect(progress).toHaveAttribute("data-workflow-progress", "2");
    expect(
      document.querySelector('#workflow-stage-preview [data-workflow-scene="submit"]'),
    ).toHaveClass("motion-reduce:transition-none");
    await settleWorkflow();
    expect(progress).toHaveAttribute("data-workflow-progress", "2");
  });

  it("tracks mobile chapters while scrolling and gives each chapter its own preview", async () => {
    const win = installWorkflowWindow({ viewportWidth: 390, viewportHeight: 844 });
    const chapters = [
      { top: 6000, height: 440 },
      { top: 6480, height: 440 },
      { top: 6960, height: 440 },
      { top: 7440, height: 440 },
    ];
    mockWorkflowRects({ runwayTop: 6000, stageHeight: 0, travel: 0, chapters });
    render(<PublicHomePage />);

    const chapterEls = Array.from(
      document.querySelectorAll<HTMLElement>("[data-workflow-chapter]"),
    );
    expect(chapterEls).toHaveLength(4);
    chapterEls.forEach((chapter, index) => {
      const step = HOME_STRINGS.howItWorks.steps[index];
      expect(chapter).toHaveAttribute("data-workflow-chapter", step.id);
      const mobilePreview = chapter.querySelector(
        `#workflow-stage-preview-mobile-${step.id}`,
      ) as HTMLElement;
      expect(mobilePreview).toHaveAttribute("data-workflow-preview-variant", "single");
      expect(mobilePreview.querySelectorAll("[data-workflow-scene]")).toHaveLength(1);
      expect(within(mobilePreview).getByRole("img", { name: step.previewAlt })).toBeInTheDocument();
    });

    const progress = document.querySelector("[data-workflow-progress]") as HTMLElement;
    const stepButtons = Array.from(
      document.querySelectorAll<HTMLButtonElement>("#how-it-works [data-workflow-step]"),
    );
    const readingLine = 844 * 0.45;
    const activateChapter = async (index: number) => {
      win.setScrollY(chapters[index].top - readingLine + 1);
      await settleWorkflow();
    };

    await activateChapter(0);
    expect(progress).toHaveAttribute("data-workflow-progress", "0");
    expect(chapterEls[0]).toHaveAttribute("data-workflow-chapter-state", "active");
    expect(chapterEls[1]).toHaveAttribute("data-workflow-chapter-state", "upcoming");

    await activateChapter(1);
    expect(progress).toHaveAttribute("data-workflow-progress", "1");
    expect(stepButtons[1]).toHaveAttribute("aria-current", "step");
    expect(chapterEls[0]).toHaveAttribute("data-workflow-chapter-state", "complete");
    expect(chapterEls[1]).toHaveAttribute("data-workflow-chapter-state", "active");

    await activateChapter(2);
    expect(progress).toHaveAttribute("data-workflow-progress", "2");
    expect(chapterEls[2]).toHaveAttribute("data-workflow-chapter-state", "active");

    await activateChapter(3);
    expect(progress).toHaveAttribute("data-workflow-progress", "3");
    expect(stepButtons[3]).toHaveAttribute("aria-current", "step");
    expect(chapterEls[3]).toHaveAttribute("data-workflow-chapter-state", "active");

    // Scrolling back up reverses the active chapter.
    await activateChapter(1);
    expect(progress).toHaveAttribute("data-workflow-progress", "1");
    expect(chapterEls[1]).toHaveAttribute("data-workflow-chapter-state", "active");

    // Clicking a step scrolls to that mobile chapter (no sticky / nested scroll).
    fireEvent.click(stepButtons[2]);
    expect(win.scrollTo).toHaveBeenLastCalledWith({
      top: chapters[2].top - Math.max(16, Math.min(80, 844 * 0.08)),
      behavior: "smooth",
    });
    await settleWorkflow();
    expect(progress).toHaveAttribute("data-workflow-progress", "2");
    expect(chapterEls[2]).toHaveAttribute("data-workflow-chapter-state", "active");
  });

  it("does not arm hidden reveal states under reduced motion", async () => {
    const matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes("prefers-reduced-motion"),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    vi.stubGlobal("matchMedia", matchMedia);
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

    render(<PublicHomePage />);
    await act(async () => {
      await new Promise((resolve) => window.setTimeout(resolve, 30));
    });

    expect(document.querySelectorAll('[data-reveal="armed"]')).toHaveLength(0);
    expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { level: 2, name: /make progress\s+visible\./i }),
    ).toBeInTheDocument();
  });
});
