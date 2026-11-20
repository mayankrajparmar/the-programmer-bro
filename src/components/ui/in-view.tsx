"use client";

import { type HTMLAttributes, useEffect, useRef, useState } from "react";

type Tag = "div" | "section" | "ul" | "ol" | "li" | "header";

/**
 * An element that sets `data-inview="true"` the first time it scrolls into view, so CSS can
 * start an animation at that moment: the tpb-rise classes (sections and cards rising in) and
 * the tpb-glyph classes (module diagrams). Without script it never sets it, and everything
 * inside simply rests in its finished state; see `motionInitScript`.
 */
export function InView({
  as: Element = "div",
  children,
  ...props
}: HTMLAttributes<HTMLElement> & { as?: Tag }) {
  const ref = useRef<HTMLElement>(null);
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
      // Once its top is a little way up the screen, however tall it is.
      { rootMargin: "0px 0px -12% 0px" },
    );
    views.observe(element);
    return () => views.disconnect();
  }, []);

  return (
    <Element
      ref={ref as React.Ref<never>}
      data-inview-group=""
      data-inview={seen ? "true" : undefined}
      {...props}
    >
      {children}
    </Element>
  );
}
