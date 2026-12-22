"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useSyncExternalStore } from "react";
import type { LessonMap as LessonMapData } from "@/features/learn";
import type { TextMatch } from "@/lib/text-map";
import { prefersReducedMotion, subscribeToReducedMotion } from "@/lib/reduced-motion";
import { type Box, overlaps, project, questionPoint, yawFacing } from "../map-view";
import { isMotionPaused, subscribeToMotionPaused } from "@/lib/motion-pause";

const PITCH = 0.32;
const TURN = 0.00009; // radians a millisecond: once round in about 70 seconds
const EASE = 0.07; // how quickly the view settles, a frame at 60 a second
const REACH = 26; // px from a dot that still counts as pointing at it
const SIGNAL_EVERY = 900; // ms between signals running along the lines
const SIGNAL_MS = 1500;
const LABELS = 8; // lesson names shown at once, nearest first

export interface Asked {
  question: string;
  matches: TextMatch[];
}

/** Follows a value towards its target, the same at any frame rate. */
const ease = (from: number, to: number, elapsed: number) =>
  from + (to - from) * (1 - (1 - EASE) ** (elapsed / 16.7));

/** Draws the map on a canvas and keeps it moving; returns ways to change it and stop it. */
function startMap(
  canvas: HTMLCanvasElement,
  { lessons, words, links }: LessonMapData,
  open: (href: string) => void,
) {
  const context = canvas.getContext("2d");
  if (!context) return null;
  const points = lessons.map((lesson) => lesson.point);

  let width = 0;
  let height = 0;
  let frame = 0;
  let last = 0;
  let onScreen = false;
  let yaw = 0.5;
  let playing = false;
  let still = true;
  let asked: Asked | null = null;
  let question = null as ReturnType<typeof questionPoint>;
  let answered = 0; // 0 to 1: how far the question's dot and lines have grown
  let pointed = -1;
  let drag: { x: number; yaw: number; moved: boolean } | null = null;
  let lastSignal = 0;
  let signals: { link: number; back: boolean; born: number }[] = [];
  const shown = new Map<string, number>(); // each label's strength, so labels fade in and out
  let colours = { amber: "", text: "", muted: "", line: "", bg: "", accent: "" };
  let fonts = { display: "", mono: "" };

  const readTheme = () => {
    const style = getComputedStyle(canvas);
    const read = (name: string) => style.getPropertyValue(name).trim();
    colours = {
      amber: read("--amber"),
      text: read("--text"),
      muted: read("--text-muted"),
      line: read("--border-strong"),
      bg: read("--bg"),
      accent: read("--accent-text"),
    };
    fonts = {
      display: `600 13px ${read("--font-montserrat") || "system-ui"}, system-ui, sans-serif`,
      mono: `400 12px ${read("--font-jetbrains-mono") || "monospace"}, ui-monospace, monospace`,
    };
    request();
  };

  const place = () => {
    // Labels run to the right of their dots, so the map sits a little left of the middle.
    const radius = Math.min(width * 0.4, height * 0.46);
    return { radius, left: width * 0.45, top: height * 0.5 };
  };

  const at = (point: readonly [number, number, number]) => {
    const { radius, left, top } = place();
    const spot = project(point, { yaw, pitch: PITCH });
    return { ...spot, left: left + spot.x * radius, top: top + spot.y * radius };
  };

  const line = (
    from: { left: number; top: number },
    to: { left: number; top: number },
    grown = 1,
  ) => {
    context.beginPath();
    context.moveTo(from.left, from.top);
    context.lineTo(
      from.left + (to.left - from.left) * grown,
      from.top + (to.top - from.top) * grown,
    );
    context.stroke();
  };

  const circle = (left: number, top: number, radius: number) => {
    context.beginPath();
    context.arc(left, top, radius, 0, Math.PI * 2);
  };

  const draw = (now: number) => {
    frame = 0;
    const elapsed = Math.min(64, now - (last || now));
    last = now;

    // Turn: round to the question, or slowly on; dragging sets it directly.
    if (!drag?.moved) {
      if (question)
        yaw = still ? yawFacing(question, yaw) : ease(yaw, yawFacing(question, yaw), elapsed);
      else if (playing && pointed < 0) yaw += TURN * elapsed;
    }
    answered = question ? (still ? 1 : ease(answered, 1, elapsed)) : 0;

    context.clearRect(0, 0, width, height);
    context.lineCap = "round";
    const spots = points.map(at);
    const found = new Map(asked?.matches.map(({ text }, rank) => [text, rank]));
    const taken: Box[] = [];

    // The lines between lessons that share the most words.
    context.lineWidth = 1;
    context.strokeStyle = colours.line;
    for (const [a, b] of links) {
      const [from, to] = [spots[a]!, spots[b]!];
      const lit = pointed === a || pointed === b;
      context.globalAlpha = (0.2 + 0.7 * ((from.near + to.near) / 2)) * (question ? 0.4 : 1);
      if (lit) context.globalAlpha = 0.9;
      context.strokeStyle = lit ? colours.amber : colours.line;
      line(from, to);
    }

    // Now and then a signal runs from one lesson to the next.
    if (playing && !question && now - lastSignal > SIGNAL_EVERY && links.length > 0) {
      lastSignal = now;
      signals.push({
        link: Math.floor(Math.random() * links.length),
        back: Math.random() < 0.5,
        born: now,
      });
    }
    signals = playing ? signals.filter(({ born }) => now - born < SIGNAL_MS) : [];
    context.fillStyle = colours.amber;
    for (const { link, back, born } of signals) {
      const [a, b] = links[link]!;
      const [from, to] = back ? [spots[b]!, spots[a]!] : [spots[a]!, spots[b]!];
      for (let tail = 0; tail < 7; tail++) {
        const along = (now - born) / SIGNAL_MS - tail * 0.022;
        if (along < 0) continue;
        context.globalAlpha = (1 - tail / 7) * (0.35 + 0.65 * from.near);
        circle(
          from.left + (to.left - from.left) * along,
          from.top + (to.top - from.top) * along,
          2.2 - tail * 0.22,
        );
        context.fill();
      }
    }

    // The question, and its lines to the lessons that answer it.
    const spot = question ? at(question) : null;
    if (spot) {
      context.strokeStyle = colours.amber;
      for (const [lesson, rank] of found) {
        context.globalAlpha = rank === 0 ? 1 : 0.6;
        context.lineWidth = rank === 0 ? 2.5 : 1.5;
        line(spot, spots[lesson]!, answered);
      }
    }

    // The lessons, back to front: filled dots for the first track, rings for the second.
    const order = spots.map((_, index) => index).sort((a, b) => spots[a]!.near - spots[b]!.near);
    for (const index of order) {
      const { left, top, near, scale } = spots[index]!;
      const rank = found.get(index);
      const lit = rank !== undefined || pointed === index;
      const radius = (lit ? 7.5 : 5) * scale;
      const strength = lit ? 1 : (0.45 + 0.55 * near) * (question ? 0.45 : 1);
      if (lit || near > 0.62) {
        const glow = context.createRadialGradient(left, top, 0, left, top, radius * 4.5);
        glow.addColorStop(0, colours.amber);
        glow.addColorStop(1, `${colours.amber}00`); // clear amber: "transparent" is clear black, a grey rim on white
        context.globalAlpha = lit ? 0.34 : 0.14 * strength;
        context.fillStyle = glow;
        circle(left, top, radius * 4.5);
        context.fill();
      }
      const ring = lessons[index]!.track % 2 === 1;
      // Clear what is behind first, so lines never show through a faint dot or a ring.
      context.globalAlpha = 1;
      context.fillStyle = colours.bg;
      circle(left, top, radius);
      context.fill();
      context.globalAlpha = strength;
      if (ring) {
        context.lineWidth = 2.5 * scale;
        context.strokeStyle = colours.amber;
        circle(left, top, radius - context.lineWidth / 2);
        context.stroke();
      } else {
        context.fillStyle = colours.amber;
        context.fill();
      }
      taken.push({
        left: left - radius,
        right: left + radius,
        top: top - radius,
        bottom: top + radius,
      });
    }

    if (spot) {
      context.globalAlpha = 1;
      context.fillStyle = colours.text;
      const size = 6 * Math.min(1, answered * 1.4);
      context.save();
      context.translate(spot.left, spot.top);
      context.rotate(Math.PI / 4);
      context.fillRect(-size, -size, size * 2, size * 2);
      context.restore();
    }

    // Names, the ones that matter first; one that would cover another waits its turn.
    const label = (
      key: string,
      text: string,
      where: { left: number; top: number },
      options: { font: string; colour: string; strength: number; gap: number; must?: boolean },
    ) => {
      context.font = options.font;
      const long = context.measureText(text).width;
      // To the right of the dot if there's room, or else to its left; a name that must show may
      // also sit a line above or below.
      const boxAt = (left: number, down = 0): Box => ({
        left: left - 4,
        right: left + long + 4,
        top: where.top + down - 10,
        bottom: where.top + down + 10,
      });
      const sides = (options.must ? [0, 21, -21] : [0])
        .flatMap((down) => [
          boxAt(where.left + options.gap, down),
          boxAt(where.left - options.gap - long, down),
        ])
        .filter((side) => side.left >= 0 && side.right <= width);
      const clear = sides.find((side) => !taken.some((other) => overlaps(side, other)));
      const box = clear ?? (options.must ? sides[0] : undefined) ?? boxAt(where.left + options.gap);
      const left = box.left + 4;
      const free = Boolean(clear || (options.must && sides[0]));
      const goal = free ? options.strength : 0;
      const before = shown.get(key) ?? 0;
      const strength = still ? goal : ease(before, goal, elapsed * 1.6);
      shown.set(key, strength);
      if (goal > 0) taken.push(box);
      if (strength < 0.02) return;
      context.globalAlpha = strength;
      context.lineJoin = "round";
      context.lineWidth = 4;
      context.strokeStyle = colours.bg;
      const top = (box.top + box.bottom) / 2;
      context.strokeText(text, left, top);
      context.fillStyle = options.colour;
      context.fillText(text, left, top);
    };
    context.textBaseline = "middle";

    if (spot) {
      label("question", "Your question", spot, {
        font: fonts.display,
        colour: colours.accent,
        strength: answered,
        gap: 14,
        must: true,
      });
    }
    const named = [...order].reverse();
    const first = [...found.keys(), ...(pointed >= 0 ? [pointed] : [])];
    for (const index of new Set([...first, ...named.slice(0, LABELS)])) {
      const lit = first.includes(index);
      const { near } = spots[index]!;
      label(`lesson-${index}`, lessons[index]!.title, spots[index]!, {
        font: fonts.display,
        colour: colours.text,
        strength: lit ? 1 : question ? 0 : 0.5 + 0.5 * near,
        gap: 15,
        must: lit,
      });
    }
    for (const index of named.slice(LABELS))
      if (!first.includes(index)) shown.delete(`lesson-${index}`);

    for (const { text, point } of words) {
      const where = at(point);
      label(`word-${text}`, text, where, {
        font: fonts.mono,
        colour: colours.muted,
        strength: (0.25 + 0.75 * where.near ** 1.5) * (question ? 0.35 : 1),
        gap: 0,
      });
    }
    context.globalAlpha = 1;

    const settling =
      !still &&
      ((question && (answered < 0.995 || Math.abs(yawFacing(question, yaw) - yaw) > 0.002)) ||
        now - changed < 900);
    if (playing || settling) request();
  };

  let changed = 0;
  /** Draws the next frame, if there is anyone to see it. */
  function request() {
    if (!frame && onScreen && !document.hidden && width > 0) frame = requestAnimationFrame(draw);
  }
  /** Something changed: keep drawing long enough for labels and dots to settle. */
  const wake = () => {
    changed = performance.now();
    if (!frame) last = 0;
    request();
  };

  const resize = () => {
    const scale = window.devicePixelRatio || 1;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    // Redraw at once: setting a canvas's size clears it, and a wait would show as a flash.
    wake();
  };

  const nearest = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    let best = -1;
    let distance = REACH;
    points.forEach((point, index) => {
      const { left, top } = at(point);
      const away = Math.hypot(event.clientX - box.left - left, event.clientY - box.top - top);
      if (away < distance) [best, distance] = [index, away];
    });
    return best;
  };
  const point = (index: number) => {
    if (index === pointed) return;
    pointed = index;
    canvas.style.cursor = index >= 0 ? "pointer" : "";
    wake();
  };
  const onMove = (event: PointerEvent) => {
    if (drag) {
      const across = event.clientX - drag.x;
      if (Math.abs(across) > 6) drag.moved = true;
      if (drag.moved) {
        yaw = drag.yaw + across / Math.max(120, place().radius);
        wake();
      }
      return;
    }
    if (event.pointerType !== "touch") point(nearest(event));
  };
  const onDown = (event: PointerEvent) => {
    if (event.button !== 0) return;
    drag = { x: event.clientX, yaw, moved: false };
    canvas.setPointerCapture(event.pointerId);
  };
  const onUp = (event: PointerEvent) => {
    const tapped = drag && !drag.moved ? nearest(event) : -1;
    drag = null;
    if (tapped >= 0) open(lessons[tapped]!.href);
    else wake();
  };
  const onCancel = () => {
    drag = null;
    wake();
  };
  const onLeave = () => point(-1);

  const sizes = new ResizeObserver(resize);
  const themes = new MutationObserver(readTheme);
  const views = new IntersectionObserver(([entry]) => {
    onScreen = Boolean(entry?.isIntersecting);
    last = 0;
    request();
  });
  readTheme();
  sizes.observe(canvas);
  views.observe(canvas);
  themes.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  void document.fonts?.ready.then(wake); // measured and drawn again in the site's own fonts
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onCancel);
  canvas.addEventListener("pointerleave", onLeave);
  document.addEventListener("visibilitychange", wake);

  return {
    setPlaying(value: boolean, reduced: boolean) {
      playing = value;
      still = reduced;
      wake();
    },
    ask(next: Asked | null) {
      const point = next ? questionPoint(points, next.matches) : null;
      if (JSON.stringify(point) !== JSON.stringify(question)) answered = 0;
      asked = point ? next : null;
      question = point;
      wake();
    },
    stop() {
      cancelAnimationFrame(frame);
      onScreen = false;
      sizes.disconnect();
      views.disconnect();
      themes.disconnect();
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerdown", onDown);
      canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointercancel", onCancel);
      canvas.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", wake);
    },
  };
}

/**
 * Every lesson as a dot in a slowly turning cloud, placed by the words it uses, with lines
 * between lessons that share the most. A question lands among them and lines run to the
 * lessons that answer it. Point at a dot for its name, press it to open the lesson, drag to
 * turn. It's a picture: everything it does is also there as links and text beside it.
 */
export function LessonMap({ map, asked }: { map: LessonMapData; asked: Asked | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ReturnType<typeof startMap>>(null);
  const router = useRouter();
  const reduced = useSyncExternalStore(subscribeToReducedMotion, prefersReducedMotion, () => true);
  const paused = useSyncExternalStore(subscribeToMotionPaused, isMotionPaused, () => false);

  useEffect(() => {
    if (!canvasRef.current) return;
    engine.current = startMap(canvasRef.current, map, (href) => router.push(href));
    return () => engine.current?.stop();
  }, [map, router]);

  useEffect(() => {
    engine.current?.setPlaying(!reduced && !paused, reduced);
  }, [map, reduced, paused]);

  useEffect(() => {
    engine.current?.ask(asked);
  }, [map, asked]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="absolute inset-0 size-full touch-pan-y select-none"
    />
  );
}
