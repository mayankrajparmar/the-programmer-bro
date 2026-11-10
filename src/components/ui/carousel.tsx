"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/reduced-motion";
import { buttonVariants } from "./button";

/**
 * One slide in focus at a time, with its neighbours peeking in from the sides. It moves only
 * when the visitor moves it: the arrow buttons, a swipe, the trackpad, or the arrow keys once
 * the row has focus. It is a plain list underneath, so every slide stays readable to screen
 * readers and when script is off (the row simply scrolls sideways).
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
  const [active, setActive] = useState(0);
  const count = slides.length;

  // The slide nearest the middle of the row is the one in focus.
  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    let frame = 0;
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
      setActive(nearest);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    row.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      row.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, []);

  const go = (index: number) => {
    const row = rowRef.current;
    const slide = row?.children[index] as HTMLElement | undefined;
    if (!row || !slide) return;
    row.scrollTo({
      left: slide.offsetLeft - (row.clientWidth - slide.offsetWidth) / 2,
      behavior: prefersReducedMotion() ? "auto" : "smooth",
    });
  };

  const arrow = buttonVariants({ variant: "secondary" }, "size-11 bg-bg p-0");

  return (
    <div className={className}>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">{header}</div>
        {count > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={`Previous ${noun}`}
              disabled={active === 0}
              onClick={() => go(active - 1)}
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
              disabled={active === count - 1}
              onClick={() => go(active + 1)}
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
        {slides.map((slide, index) => (
          <li key={slide.key} data-active={index === active} className="tpb-slide grid min-w-0">
            {slide.content}
          </li>
        ))}
      </ul>
    </div>
  );
}
