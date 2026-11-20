"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import {
  type FocusEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { prefersReducedMotion, subscribeToReducedMotion } from "@/lib/reduced-motion";
import { cn } from "@/lib/utils";
import { buttonVariants } from "./button";

/** How long the row must rest before a visitor counts as having stopped scrolling. */
const SETTLE_MS = 140;

/** Where `row` must scroll to for its slide at `index` (across all copies) to sit in the middle. */
function offsetOf(row: HTMLElement, index: number): number {
  const slide = row.children[index] as HTMLElement | undefined;
  return slide ? slide.offsetLeft - (row.clientWidth - slide.offsetWidth) / 2 : 0;
}

/**
 * One slide in focus at a time, with a neighbour peeking in on each side, going round
 * without an end. The visitor moves it with the arrow buttons, a swipe, the trackpad, or the
 * arrow keys once the row has focus.
 *
 * With `autoPlayMs` it also moves on by itself. It waits while the pointer is over it or the
 * keyboard is in it, while it is off screen or the tab is hidden, and for good once its Pause
 * button is pressed. With reduced motion it never moves by itself.
 *
 * The loop is three copies of the slides in a row. The row rests in the middle copy; when a
 * scroll comes to rest in an outer copy, it jumps to the same slide in the middle one, which
 * looks identical, so there is always a neighbour on both sides. The outer copies are hidden
 * from screen readers and can't take focus, so each slide is read once.
 */
export function Carousel({
  slides,
  noun,
  header,
  autoPlayMs,
  className,
  rowClassName,
}: {
  slides: { key: string; content: React.ReactNode }[];
  /** What one slide is, in lower case, for the labels: "quote" gives "Next quote". */
  noun: string;
  /** Sits to the left of the arrows, usually the section's heading. */
  header?: React.ReactNode;
  /** Move to the next slide after this long. Leave out for a carousel that only moves when asked. */
  autoPlayMs?: number;
  className?: string;
  /** Extra classes for the row of slides, e.g. an entrance animation. */
  rowClassName?: string;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const rowRef = useRef<HTMLUListElement>(null);
  /** The slide in focus, counted across all copies. */
  const nearestRef = useRef(0);
  const [active, setActive] = useState(0);
  const count = slides.length;
  const loops = count > 1;
  const copies = loops ? [0, 1, 2] : [1];

  const reduced = useSyncExternalStore(subscribeToReducedMotion, prefersReducedMotion, () => true);
  const [playing, setPlaying] = useState(true);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [inView, setInView] = useState(false);
  const [tabShown, setTabShown] = useState(true);
  /** Whether this carousel moves by itself at all, and so shows a Pause button. */
  const auto = Boolean(autoPlayMs) && loops && !reduced;
  const running = auto && playing && !hovered && !focused && inView && tabShown;

  // Start on the first slide of the middle copy, before the first paint.
  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row || !loops) return;
    nearestRef.current = count;
    row.scrollTo({ left: offsetOf(row, count), behavior: "instant" });
  }, [count, loops]);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    let frame = 0;
    let settle = 0;

    // The slide nearest the middle of the row is the one in focus.
    const measure = () => {
      frame = 0;
      const middle = row.scrollLeft + row.clientWidth / 2;
      let nearest = 0;
      let smallest = Infinity;
      Array.from(row.children).forEach((child, index) => {
        const slide = child as HTMLElement;
        const distance = Math.abs(slide.offsetLeft + slide.offsetWidth / 2 - middle);
        if (distance < smallest) {
          smallest = distance;
          nearest = index;
        }
      });
      nearestRef.current = nearest;
      setActive(nearest % count);
    };

    // Once the row rests in an outer copy, move to the same slide in the middle one.
    const recentre = () => {
      const nearest = nearestRef.current;
      if (!loops || (nearest >= count && nearest < count * 2)) return;
      const home = count + (nearest % count);
      nearestRef.current = home;
      row.scrollTo({ left: offsetOf(row, home), behavior: "instant" });
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
      window.clearTimeout(settle);
      settle = window.setTimeout(recentre, SETTLE_MS);
    };
    row.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      row.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
      window.clearTimeout(settle);
    };
  }, [count, loops]);

  const step = useCallback(
    (by: number) => {
      const row = rowRef.current;
      if (!row) return;
      let target = nearestRef.current + by;
      // About to leave the middle copy (quick presses can outrun the rest above): move the row
      // by exactly one copy's width first. The picture doesn't change, and the glide carries on.
      if (loops && (target < count || target >= count * 2)) {
        const first = row.children[0] as HTMLElement;
        const repeat = row.children[count] as HTMLElement;
        const shift = (repeat.offsetLeft - first.offsetLeft) * (target < count ? 1 : -1);
        row.scrollTo({ left: row.scrollLeft + shift, behavior: "instant" });
        target += target < count ? count : -count;
      }
      target = Math.min(Math.max(target, 0), row.children.length - 1);
      nearestRef.current = target;
      row.scrollTo({
        left: offsetOf(row, target),
        behavior: prefersReducedMotion() ? "instant" : "smooth",
      });
    },
    [count, loops],
  );

  // Auto-play: one step each time the wait runs out. A step changes `active`, which starts
  // the next wait; so does a step the visitor takes, which gives them the full time to read.
  useEffect(() => {
    if (!running || !autoPlayMs) return;
    const timer = window.setTimeout(() => step(1), autoPlayMs);
    return () => window.clearTimeout(timer);
  }, [running, autoPlayMs, active, step]);

  // It only plays while it can be seen.
  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap || !auto || typeof IntersectionObserver === "undefined") return;
    const views = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)), {
      threshold: 0.5,
    });
    const onVisibility = () => setTabShown(!document.hidden);
    views.observe(wrap);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      views.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [auto]);

  // Keyboard focus holds it still; a mouse click on a button doesn't, or it would never start again.
  const onFocus = (event: FocusEvent<HTMLDivElement>) => {
    if (event.target.matches(":focus-visible")) setFocused(true);
  };
  const onBlur = (event: FocusEvent<HTMLDivElement>) => {
    if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
  };

  const arrow = buttonVariants({ variant: "secondary" }, "size-11 bg-bg p-0");

  return (
    <div
      ref={wrapRef}
      className={className}
      onPointerEnter={(event) => event.pointerType !== "touch" && setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={onFocus}
      onBlur={onBlur}
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">{header}</div>
        {loops && (
          <div className="flex items-center gap-2">
            {auto && (
              <button
                type="button"
                aria-label={playing ? "Pause sliding" : "Resume sliding"}
                onClick={() => setPlaying(!playing)}
                className={arrow}
              >
                {playing ? (
                  <Pause aria-hidden className="size-4" />
                ) : (
                  <Play aria-hidden className="size-4" />
                )}
              </button>
            )}
            <button
              type="button"
              aria-label={`Previous ${noun}`}
              onClick={() => step(-1)}
              className={arrow}
            >
              <ChevronLeft aria-hidden className="size-5" />
            </button>
            <p
              aria-live={running ? "off" : "polite"}
              className="relative m-0 min-w-12 text-center font-display text-label tabular-nums"
            >
              <span aria-hidden="true">
                {active + 1} / {count}
              </span>
              <span className="sr-only">
                {noun.charAt(0).toUpperCase() + noun.slice(1)} {active + 1} of {count}
              </span>
              {/* Fills over the wait before the next slide; starts again with each wait. */}
              {running && (
                <span
                  key={active}
                  aria-hidden="true"
                  className="tpb-autoplay-bar"
                  style={{ animationDuration: `${autoPlayMs}ms` }}
                />
              )}
            </p>
            <button
              type="button"
              aria-label={`Next ${noun}`}
              onClick={() => step(1)}
              className={arrow}
            >
              <ChevronRight aria-hidden className="size-5" />
            </button>
          </div>
        )}
      </div>

      <ul
        ref={rowRef}
        tabIndex={0}
        aria-label={`${noun}s`}
        className={cn(
          "tpb-carousel relative m-0 list-none p-0 py-1 [--slide:86%] sm:[--slide:68%] lg:[--slide:52%]",
          rowClassName,
        )}
      >
        {copies.flatMap((copy) =>
          slides.map((slide, index) => (
            <li
              key={`${copy}-${slide.key}`}
              // Every copy of the slide in focus is full size, so the jump between copies can't be seen.
              data-active={index === active}
              aria-hidden={copy === 1 ? undefined : true}
              inert={copy !== 1}
              className="tpb-slide grid min-w-0"
            >
              {slide.content}
            </li>
          )),
        )}
      </ul>
    </div>
  );
}
