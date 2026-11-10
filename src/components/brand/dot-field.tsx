"use client";

import { useEffect, useRef } from "react";
import { prefersReducedMotion } from "@/lib/reduced-motion";
import { DotGrid } from "./dot-grid";

/*
 * The dotted backdrop, brought to life: dots near the pointer light up amber, and now and
 * then a signal runs along a grid line, like activity passing through a network. A canvas
 * laid over the static DotGrid draws only the lit dots, so it costs little, and with reduced
 * motion (or no script) the plain grid is all there is. Decorative only.
 */

const GRID = 24; // the DotGrid's spacing, dot centres at 2px
const INSET = 2;
const REACH = 180; // how far the pointer's light spreads, in px
const SPARK_EVERY = 1100; // ms between new signals
const SPARK_STEP = 70; // ms per dot
const SPARK_LENGTH = 16; // dots travelled
const SPARK_TAIL = 5; // dots still glowing behind the head
const MAX_SPARKS = 4;

interface Spark {
  col: number;
  row: number;
  dx: number;
  dy: number;
  born: number;
}

export function DotField({
  paused = false,
  signals = true,
}: {
  /** Stops the signals; the pointer's light stays, since the visitor causes it. */
  paused?: boolean;
  /** Set false for a field that only answers the pointer, where there is no Pause button. */
  signals?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused || !signals);
  const wakeRef = useRef<() => void>(() => {});

  useEffect(() => {
    pausedRef.current = paused || !signals;
    wakeRef.current(); // a resting field starts drawing again when play is pressed
  }, [paused, signals]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const host = canvas?.parentElement;
    const context = canvas?.getContext("2d");
    if (!canvas || !host || !context || prefersReducedMotion()) return;

    let width = 0;
    let height = 0;
    let colour = "";
    let frame = 0;
    let onScreen = false;
    let lastSpark = 0;
    let sparks: Spark[] = [];
    const pointer = { x: 0, y: 0, inside: false };
    const light = { x: 0, y: 0, strength: 0 };

    const readColour = () => {
      colour = getComputedStyle(host).getPropertyValue("--amber").trim();
    };

    const resize = () => {
      const scale = window.devicePixelRatio || 1;
      width = host.clientWidth;
      height = host.clientHeight;
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      context.setTransform(scale, 0, 0, scale, 0, 0);
    };

    const dot = (col: number, row: number, glow: number) => {
      if (glow <= 0.01) return;
      context.globalAlpha = Math.min(glow, 1);
      context.beginPath();
      context.arc(INSET + col * GRID, INSET + row * GRID, 1.25 + 2 * glow, 0, Math.PI * 2);
      context.fill();
    };

    const draw = (now: number) => {
      frame = 0;
      context.clearRect(0, 0, width, height);
      context.fillStyle = colour;

      // The pointer's light eases after the pointer, and fades when it leaves.
      light.strength += ((pointer.inside ? 1 : 0) - light.strength) * 0.12;
      light.x += (pointer.x - light.x) * 0.2;
      light.y += (pointer.y - light.y) * 0.2;
      if (light.strength > 0.01) {
        // A soft pool of light under the pointer, then the dots it catches.
        const pool = context.createRadialGradient(
          light.x,
          light.y,
          0,
          light.x,
          light.y,
          REACH * 1.6,
        );
        pool.addColorStop(0, colour);
        pool.addColorStop(1, "transparent");
        context.globalAlpha = 0.07 * light.strength;
        context.fillStyle = pool;
        context.fillRect(light.x - REACH * 1.6, light.y - REACH * 1.6, REACH * 3.2, REACH * 3.2);
        context.fillStyle = colour;
        const firstCol = Math.max(0, Math.floor((light.x - REACH) / GRID));
        const lastCol = Math.min(Math.floor(width / GRID), Math.ceil((light.x + REACH) / GRID));
        const firstRow = Math.max(0, Math.floor((light.y - REACH) / GRID));
        const lastRow = Math.min(Math.floor(height / GRID), Math.ceil((light.y + REACH) / GRID));
        for (let col = firstCol; col <= lastCol; col++) {
          for (let row = firstRow; row <= lastRow; row++) {
            const distance = Math.hypot(INSET + col * GRID - light.x, INSET + row * GRID - light.y);
            if (distance < REACH) dot(col, row, (1 - distance / REACH) ** 2 * light.strength);
          }
        }
      }

      // Signals: a head moving one dot at a time, with a fading tail.
      if (!pausedRef.current && sparks.length < MAX_SPARKS && now - lastSpark > SPARK_EVERY) {
        lastSpark = now;
        const horizontal = Math.random() < 0.5;
        const forward = Math.random() < 0.5 ? 1 : -1;
        sparks.push({
          col: Math.floor((Math.random() * width) / GRID),
          row: Math.floor((Math.random() * height) / GRID),
          dx: horizontal ? forward : 0,
          dy: horizontal ? 0 : forward,
          born: now,
        });
      }
      sparks = sparks.filter(
        (spark) => now - spark.born < (SPARK_LENGTH + SPARK_TAIL) * SPARK_STEP,
      );
      for (const spark of sparks) {
        const head = (now - spark.born) / SPARK_STEP;
        for (let behind = 0; behind < SPARK_TAIL; behind++) {
          const step = Math.floor(head) - behind;
          if (step < 0 || step > SPARK_LENGTH) continue;
          dot(
            spark.col + spark.dx * step,
            spark.row + spark.dy * step,
            0.9 * (1 - behind / SPARK_TAIL),
          );
        }
      }
      context.globalAlpha = 1;

      schedule();
    };

    /** Keeps drawing only while there is something to see. */
    const schedule = () => {
      const busy =
        pointer.inside || light.strength > 0.01 || sparks.length > 0 || !pausedRef.current;
      if (!frame && onScreen && !document.hidden && busy) frame = requestAnimationFrame(draw);
    };

    const onPointerMove = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const box = host.getBoundingClientRect();
      pointer.x = event.clientX - box.left;
      pointer.y = event.clientY - box.top;
      pointer.inside =
        pointer.x >= 0 && pointer.y >= 0 && pointer.x <= box.width && pointer.y <= box.height;
      if (light.strength < 0.01) {
        light.x = pointer.x;
        light.y = pointer.y;
      }
      schedule();
    };

    const sizes = new ResizeObserver(resize);
    const themes = new MutationObserver(readColour);
    const views = new IntersectionObserver(([entry]) => {
      onScreen = Boolean(entry?.isIntersecting);
      schedule();
    });

    readColour();
    resize();
    sizes.observe(host);
    themes.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    views.observe(host);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.addEventListener("visibilitychange", schedule);
    wakeRef.current = schedule;

    return () => {
      cancelAnimationFrame(frame);
      wakeRef.current = () => {};
      sizes.disconnect();
      themes.disconnect();
      views.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, []);

  return (
    <>
      <DotGrid />
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 size-full"
      />
    </>
  );
}
