import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { VoixIntroLoader } from "./VoixIntroLoader";

vi.mock("./Chrome", () => ({
  Monogram: ({ className }: { className: string }) => <svg className={className} />,
}));

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
    top: 0,
    bottom: 400,
  } as DOMRect);
  Object.defineProperty(Element.prototype, "getAnimations", {
    configurable: true,
    value: () => [],
  });
  Object.defineProperty(document, "fonts", {
    configurable: true,
    value: { load: vi.fn().mockResolvedValue([]) },
  });
  Object.defineProperty(HTMLImageElement.prototype, "decode", {
    configurable: true,
    value: vi.fn().mockResolvedValue(undefined),
  });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});
const advance = async (ms: number) => {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
};
const loader = () => document.querySelector(".voix-intro");

describe("initial VOIX intro lifecycle", () => {
  it("keeps the real page mounted, blocks input, completes once, and restores scroll input", async () => {
    const { rerender } = render(
      <VoixIntroLoader>
        <button>Page action</button>
      </VoixIntroLoader>,
    );
    expect(screen.getByText("Page action").parentElement).toHaveAttribute("inert");
    const blocked = new Event("wheel", { cancelable: true });
    window.dispatchEvent(blocked);
    expect(blocked.defaultPrevented).toBe(true);
    await advance(1649);
    expect(loader()).toHaveAttribute("data-phase", "intro");
    await advance(1);
    expect(loader()).toHaveAttribute("data-phase", "exit");
    await advance(680);
    expect(loader()).toBeNull();
    expect(screen.getByText("Page action").parentElement).not.toHaveAttribute("inert");
    const scroll = new Event("wheel", { cancelable: true });
    window.dispatchEvent(scroll);
    expect(scroll.defaultPrevented).toBe(false);
    rerender(
      <VoixIntroLoader>
        <button>New route</button>
      </VoixIntroLoader>,
    );
    expect(loader()).toBeNull();
  });

  it("holds for a slow above-the-fold image, then reveals when it decodes", async () => {
    let resolve!: () => void;
    vi.spyOn(HTMLImageElement.prototype, "decode").mockReturnValue(
      new Promise<void>((done) => {
        resolve = done;
      }),
    );
    render(
      <VoixIntroLoader>
        <img src="hero.jpg" alt="Hero" />
      </VoixIntroLoader>,
    );
    await advance(2000);
    expect(loader()).toHaveAttribute("data-phase", "intro");
    await act(async () => {
      resolve();
    });
    expect(loader()).toHaveAttribute("data-phase", "exit");
  });

  it("bounds the wait when assets never finish", async () => {
    vi.spyOn(document.fonts, "load").mockReturnValue(new Promise(() => {}));
    render(
      <VoixIntroLoader>
        <main />
      </VoixIntroLoader>,
    );
    await advance(3499);
    expect(loader()).toHaveAttribute("data-phase", "intro");
    await advance(681);
    expect(loader()).toBeNull();
  });

  it("uses the short reduced-motion sequence", async () => {
    vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
    render(
      <VoixIntroLoader>
        <main />
      </VoixIntroLoader>,
    );
    await advance(600);
    expect(loader()).toBeNull();
  });

  it("cleans timers and scroll blockers if unmounted early", () => {
    const { unmount } = render(
      <VoixIntroLoader>
        <main />
      </VoixIntroLoader>,
    );
    unmount();
    expect(vi.getTimerCount()).toBe(0);
    const scroll = new Event("touchmove", { cancelable: true });
    window.dispatchEvent(scroll);
    expect(scroll.defaultPrevented).toBe(false);
  });
});
