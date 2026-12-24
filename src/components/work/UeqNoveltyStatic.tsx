"use client";

import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
} from "react";

const STIMULATION_FROM = 1.25;
const STIMULATION_TO = 1.42;
const NOVELTY_FROM = -0.13;
const NOVELTY_TO = 1.17;
const START_DELAY_MS = 1000;
const GROW_MS = 1400;
const LABEL_SLIDE_MS = 340;
const LONGEST_LABEL = "ABOVE AVERAGE";
const EASE = [0.22, 1, 0.36, 1] as const;

const COLOR_BAD = "#6e645b";
const COLOR_GOOD = "#c48a4a";

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function cubicBezier(
  t: number,
  p1: number,
  p2: number,
  p3: number,
  p4: number,
) {
  const cx = 3 * p1;
  const bx = 3 * (p3 - p1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * p2;
  const by = 3 * (p4 - p2) - cy;
  const ay = 1 - cy - by;

  const sampleX = (u: number) => ((ax * u + bx) * u + cx) * u;
  const sampleY = (u: number) => ((ay * u + by) * u + cy) * u;
  const sampleDX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;

  let x = t;
  for (let i = 0; i < 6; i += 1) {
    const z = sampleX(x) - t;
    if (Math.abs(z) < 1e-5) break;
    const d = sampleDX(x);
    if (Math.abs(d) < 1e-5) break;
    x -= z / d;
  }
  return sampleY(x);
}

function easeOut(t: number) {
  return cubicBezier(t, EASE[0], EASE[1], EASE[2], EASE[3]);
}

function formatUeq(value: number): string {
  const abs = Math.abs(value).toFixed(2);
  return value < 0 ? `\u2212${abs}` : abs;
}

type UeqNoveltyStaticProps = {
  active?: boolean;
};

/**
 * METRO Challenge — UEQ feeling scales (Stimulation + Novelty).
 * One second after the card is on screen, numbers ease from the before
 * scores to the after scores, then the rating labels slide up to the new
 * words inside pills sized to the longest label.
 */
export function UeqNoveltyStatic({ active = false }: UeqNoveltyStaticProps) {
  const descId = useId();
  const figureRef = useRef<HTMLElement | null>(null);
  const rafRef = useRef<number | null>(null);
  const slideRafRef = useRef<number | null>(null);
  const [stimulation, setStimulation] = useState(STIMULATION_FROM);
  const [novelty, setNovelty] = useState(NOVELTY_FROM);
  const [showAfter, setShowAfter] = useState(false);
  const [slide, setSlide] = useState(0);

  const clearTimers = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (slideRafRef.current !== null) {
      cancelAnimationFrame(slideRafRef.current);
      slideRafRef.current = null;
    }
  }, []);

  const play = useCallback(() => {
    clearTimers();
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    setStimulation(STIMULATION_FROM);
    setNovelty(NOVELTY_FROM);
    setShowAfter(false);
    setSlide(0);

    if (reduced) {
      setStimulation(STIMULATION_TO);
      setNovelty(NOVELTY_TO);
      setShowAfter(true);
      return;
    }

    const t0 = performance.now();

    const tick = (now: number) => {
      const u = Math.min(1, Math.max(0, (now - t0) / GROW_MS));
      const e = easeOut(u);
      setStimulation(lerp(STIMULATION_FROM, STIMULATION_TO, e));
      setNovelty(lerp(NOVELTY_FROM, NOVELTY_TO, e));
      if (u >= 1) {
        setStimulation(STIMULATION_TO);
        setNovelty(NOVELTY_TO);
        rafRef.current = null;
        const slideStart = performance.now();
        const slideTick = (slideNow: number) => {
          const t = Math.min(1, Math.max(0, (slideNow - slideStart) / LABEL_SLIDE_MS));
          setSlide(easeOut(t));
          if (t >= 1) {
            slideRafRef.current = null;
            setShowAfter(true);
            setSlide(0);
            return;
          }
          slideRafRef.current = requestAnimationFrame(slideTick);
        };
        setSlide(0.001);
        slideRafRef.current = requestAnimationFrame(slideTick);
        return;
      }
      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [clearTimers]);

  useEffect(() => {
    if (!active) {
      clearTimers();
      const resetId = window.setTimeout(() => {
        setStimulation(STIMULATION_FROM);
        setNovelty(NOVELTY_FROM);
        setShowAfter(false);
        setSlide(0);
      }, 0);
      return () => window.clearTimeout(resetId);
    }

    let startId: number | null = null;
    let watchId = 0;
    let lastLeft: number | null = null;
    let stableSince = 0;
    const arm = () => {
      if (startId !== null) return;
      if (watchId) cancelAnimationFrame(watchId);
      watchId = 0;
      startId = window.setTimeout(() => {
        startId = null;
        play();
      }, START_DELAY_MS);
    };

    const watch = (now: number) => {
      const node = figureRef.current;
      if (!node) {
        arm();
        return;
      }
      const rect = node.getBoundingClientRect();
      // The media panel is hidden below the md breakpoint, so the card
      // arrival is what starts the wait on those layouts.
      if (rect.width < 8 || rect.height < 8) {
        arm();
        return;
      }
      const visibleH =
        Math.min(rect.bottom, window.innerHeight) - Math.max(rect.top, 0);
      const visibleW =
        Math.min(rect.right, window.innerWidth) - Math.max(rect.left, 0);
      const onScreen =
        visibleH >= rect.height * 0.92 && visibleW >= rect.width * 0.92;
      const left = Math.round(rect.left);
      if (!onScreen) {
        lastLeft = null;
        stableSince = 0;
      } else if (lastLeft === null || Math.abs(left - lastLeft) > 1) {
        lastLeft = left;
        stableSince = now;
      } else if (now - stableSince >= 140) {
        arm();
        return;
      }
      watchId = requestAnimationFrame(watch);
    };

    watchId = requestAnimationFrame(watch);

    return () => {
      if (watchId) cancelAnimationFrame(watchId);
      if (startId !== null) window.clearTimeout(startId);
      clearTimers();
    };
  }, [active, play, clearTimers]);

  const scales = [
    {
      label: "Stimulation",
      value: stimulation,
      from: "ABOVE AVERAGE",
      to: "GOOD",
      color: COLOR_GOOD,
    },
    {
      label: "Novelty",
      value: novelty,
      from: "BAD",
      to: "ABOVE AVERAGE",
      color: showAfter || slide > 0 ? COLOR_GOOD : COLOR_BAD,
    },
  ] as const;

  return (
    <figure
      ref={figureRef}
      className="ueq-novelty-static relative flex h-full min-h-0 w-full shrink-0 flex-col overflow-hidden rounded-[1.1rem] border border-white/10"
      style={
        {
          containerType: "inline-size",
          background: "transparent",
          color: "var(--ink, #f4ede5)",
          fontFamily: "var(--font-poppins), system-ui, sans-serif",
        } as CSSProperties
      }
      role="img"
      aria-labelledby={descId}
    >
      <p id={descId} className="sr-only">
        UEQ feeling scales rise from Stimulation 1.25 (Above Average) and
        Novelty −0.13 (Bad) to Stimulation 1.42 (Good) and Novelty 1.17 (Above
        Average). Practical scales scored 1.75 to 1.92.
      </p>

      <p
        className="m-0 shrink-0 px-[4%] text-left font-semibold uppercase"
        style={{
          fontSize: "clamp(0.7rem, 2.4cqw, 0.95rem)",
          letterSpacing: "0.14em",
          color: "var(--ink-muted, #cdbfb0)",
          paddingTop: "20px",
        }}
      >
        UEQ — the two scales about feeling
      </p>

      <div className="relative flex min-h-0 flex-1 flex-col">
        <div className="flex min-h-0 flex-1 items-center justify-center px-[4%]">
          <div
            className="grid w-full max-w-[40rem] grid-cols-2"
            style={{
              gap: "clamp(1rem, 4cqw, 2.5rem)",
              transform: "translateY(0px)",
            }}
          >
            {scales.map((scale) => (
              <div
                key={scale.label}
                className="flex min-w-0 flex-col items-center text-center"
                style={{
                  gap: "calc(clamp(0.65rem, 2.2cqw, 1rem) + 4px)",
                  containerType: "inline-size",
                }}
              >
                <p
                  className="m-0 font-medium"
                  style={{
                    fontSize: "clamp(0.85rem, 2.6cqw, 1.05rem)",
                    color: "var(--ink, #f4ede5)",
                  }}
                >
                  {scale.label}
                </p>
                <p
                  className="m-0 font-bold leading-none tabular-nums"
                  style={{
                    fontSize: "clamp(2.75rem, 12cqw, 5.5rem)",
                    letterSpacing: "-0.04em",
                    color: "var(--ink, #f4ede5)",
                    opacity: 0.9,
                  }}
                >
                  {formatUeq(scale.value)}
                </p>
                <span
                  className="relative inline-flex items-center justify-center overflow-hidden rounded-full font-semibold uppercase tracking-wide whitespace-nowrap"
                  style={{
                    maxWidth: "100%",
                    height: "clamp(1.75rem, 5cqw, 2.25rem)",
                    paddingInline: "min(clamp(0.85rem, 2.2cqw, 1.25rem), 7cqw)",
                    fontSize: "min(clamp(0.7rem, 2cqw, 0.85rem), 8.6cqw)",
                    background: "transparent",
                    color: "color-mix(in srgb, var(--ink, #f4ede5) 90%, transparent)",
                    border: `1px solid ${scale.color}`,
                    transition: "border-color 340ms ease",
                  }}
                >
                  <span aria-hidden="true" className="invisible">
                    {LONGEST_LABEL}
                  </span>
                  <span className="absolute inset-0 overflow-hidden">
                    {slide > 0 ? (
                      <>
                        <span
                          className="absolute inset-0 flex items-center justify-center"
                          style={{ transform: `translateY(${-110 * slide}%)` }}
                        >
                          {scale.from}
                        </span>
                        <span
                          className="absolute inset-0 flex items-center justify-center"
                          style={{ transform: `translateY(${110 * (1 - slide)}%)` }}
                        >
                          {scale.to}
                        </span>
                      </>
                    ) : (
                      <span className="absolute inset-0 flex items-center justify-center">
                        {showAfter ? scale.to : scale.from}
                      </span>
                    )}
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>

        <p
          className="m-0 shrink-0 px-[4%] text-center"
          style={{
            fontSize: "clamp(0.65rem, 1.9cqw, 0.8rem)",
            color: "#9d9185",
            lineHeight: 1.9,
            paddingBottom: "calc(4% + 10px)",
          }}
        >
          Practical scales scored 1.75 to 1.92, good to excellent
          <br />
          UEQ scale from −3 to +3
        </p>
      </div>
    </figure>
  );
}
