"use client";

import type { ComponentProps, PointerEvent } from "react";

/**
 * A wrapper that makes a soft light follow the pointer across the cards inside it: put
 * `<Card spot>` cards in it. This sets where the light sits on each card (--spot-x,
 * --spot-y) and the tpb-spot classes in globals.css draw it. Decorative: with a
 * touch screen or without script the cards simply look as they always do.
 */
export function Spotlight({ children, ...props }: ComponentProps<"div">) {
  const follow = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === "touch" || !(event.target instanceof Element)) return;
    // Only the card under the pointer shows its light, so only that one needs to know where.
    const card = event.target.closest<HTMLElement>("[data-spot]");
    if (!card) return;
    const box = card.getBoundingClientRect();
    card.style.setProperty("--spot-x", `${event.clientX - box.left}px`);
    card.style.setProperty("--spot-y", `${event.clientY - box.top}px`);
  };

  return (
    <div onPointerMove={follow} {...props}>
      {children}
    </div>
  );
}
