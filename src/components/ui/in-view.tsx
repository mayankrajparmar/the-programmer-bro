"use client";

import { type ComponentProps, useEffect, useRef, useState } from "react";

/**
 * A div that sets `data-inview="true"` the first time it scrolls into view, so CSS can start
 * an animation at that moment (see the tpb-glyph classes). Without script it never sets it,
 * and its contents simply rest in their finished state.
 */
export function InView({ children, ...props }: ComponentProps<"div">) {
  const ref = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || typeof IntersectionObserver === "undefined") return;
    const views = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setSeen(true);
        views.disconnect();
      },
      { threshold: 0.25 },
    );
    views.observe(element);
    return () => views.disconnect();
  }, []);

  return (
    <div ref={ref} data-inview={seen ? "true" : undefined} {...props}>
      {children}
    </div>
  );
}
