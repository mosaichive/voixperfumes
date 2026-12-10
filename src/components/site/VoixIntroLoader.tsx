import { useEffect, useRef, useState, type ReactNode } from "react";
import { Monogram } from "./Chrome";

/** Lives in the document shell, outside the route outlet: one intro per hard load. */
export function VoixIntroLoader({ children }: { children: ReactNode }) {
  const [phase, setPhase] = useState<"intro" | "exit" | "complete">("intro");
  const overlay = useRef<HTMLDivElement>(null);
  const page = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timers: ReturnType<typeof setTimeout>[] = [];
    const delay = (ms: number) =>
      new Promise<void>((resolve) => {
        timers.push(setTimeout(resolve, ms));
      });
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    // CSS starts at first paint, including before hydration. Account for that time.
    const animation = overlay.current?.querySelector(".voix-intro__mark")?.getAnimations()[0];
    const elapsed = Number(animation?.currentTime ?? 0);
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });

    const images = Array.from(page.current?.querySelectorAll<HTMLImageElement>("img") ?? []).filter(
      (image) => {
        const rect = image.getBoundingClientRect();
        return rect.top < innerHeight && rect.bottom > 0 && getComputedStyle(image).opacity !== "0";
      },
    );
    const ready = Promise.allSettled([
      ...images.map((image) => image.decode()),
      document.fonts.load('300 16px "Jost"'),
      document.fonts.load('400 16px "Jost"'),
      document.fonts.load('300 76px "Cormorant Garamond"'),
    ]);
    void Promise.all([
      delay(Math.max(0, (reduced ? 450 : 1650) - elapsed)),
      Promise.race([ready, delay(Math.max(0, (reduced ? 650 : 3500) - elapsed))]),
    ]).then(() => {
      if (controller.signal.aborted) return;
      setPhase("exit");
      // Fallback for interrupted animation events, background tabs, or CSS overrides.
      timers.push(setTimeout(() => setPhase("complete"), reduced ? 150 : 680));
    });
    // Never let a stalled image/font request keep the storefront covered.
    timers.push(setTimeout(() => setPhase("complete"), 6000));
    return () => {
      controller.abort();
      timers.forEach(clearTimeout);
    };
  }, []);

  useEffect(() => {
    if (phase === "complete") return;
    const preventScroll = (event: Event) => event.preventDefault();
    window.addEventListener("wheel", preventScroll, { passive: false });
    window.addEventListener("touchmove", preventScroll, { passive: false });
    return () => {
      window.removeEventListener("wheel", preventScroll);
      window.removeEventListener("touchmove", preventScroll);
    };
  }, [phase]);

  return (
    <>
      <div ref={page} className="voix-intro-page" inert={phase !== "complete"}>
        {children}
      </div>
      {phase !== "complete" && (
        <div ref={overlay} className="voix-intro" data-phase={phase} aria-hidden="true">
          <div className="voix-intro__panel voix-intro__panel--left" />
          <div
            className="voix-intro__panel voix-intro__panel--right"
            onAnimationEnd={(event) => {
              if (event.animationName === "voix-curtain-right") setPhase("complete");
            }}
          />
          <div className="voix-intro__axis" />
          <div className="voix-intro__identity">
            <Monogram className="voix-intro__mark" />
            <span className="voix-intro__word">VOIX</span>
          </div>
        </div>
      )}
    </>
  );
}
