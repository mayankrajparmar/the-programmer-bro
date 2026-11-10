"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/reduced-motion";
import { buttonVariants } from "./button";

/** How long the row must rest before a visitor counts as having stopped scrolling. */
const SETTLE_MS = 140;

/**
 * One slide in focus at a time, with a neighbour peeking in on each side, going round
 * without an end. It moves only when the visitor moves it: the arrow buttons, a swipe, the
 * trackpad, or the arrow keys once the row has focus.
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
  className,
}: {
  slides: { key: string; content: React.ReactNode }[];
  /** What one slide is, in lower case, for the labels: "quote" gives "Next quote". */
  noun: string;
  /** Sits to the left of the arrows, usually the section's heading. */
  header?: React.ReactNode;
  className?: string;
}) {
  const rowRef = useRef<HTMLUListElement>(null);
  /** The slide in focus, counted across all copies. */
  const nearestRef = useRef(0);
  const [active, setActive] = useState(0);
  const count = slides.length;
  const loops = count > 1;
  const copies = loops ? [0, 1, 2] : [1];

  /** Where the row must scroll to for the slide at `index` (across all copies) to sit in the middle. */
  const offsetOf = (row: HTMLElement, index: number) => {
    const slide = row.children[index] as HTMLElement | undefined;
    return slide ? slide.offsetLeft - (row.clientWidth - slide.offsetWidth) / 2 : 0;
  };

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

  const step = (by: number) => {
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
  };

  const arrow = buttonVariants({ variant: "secondary" }, "size-11 bg-bg p-0");

  return (
    <div className={className}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">{header}</div>
        {loops && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={`Previous ${noun}`}
              onClick={() => step(-1)}
              className={arrow}
            >
              <ChevronLeft aria-hidden className="size-5" />
            </button>
            <p
              aria-live="polite"
              className="m-0 min-w-12 text-center font-display text-label tabular-nums"
            >
              <span aria-hidden="true">
                {active + 1} / {count}
              </span>
              <span className="sr-only">
                {noun.charAt(0).toUpperCase() + noun.slice(1)} {active + 1} of {count}
              </span>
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
        className="tpb-carousel relative m-0 list-none p-0 py-1 [--slide:86%] sm:[--slide:68%] lg:[--slide:52%]"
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
