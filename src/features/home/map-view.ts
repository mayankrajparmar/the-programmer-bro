import type { Point, TextMatch } from "@/lib/text-map";

/*
 * The geometry of the hero's lesson map: turning it, flattening it onto the screen, and
 * where a question lands on it. Pure, so it's tested without a canvas.
 */

export interface View {
  /** Turn about the upright axis, in radians. */
  yaw: number;
  /** Tilt towards the viewer, in radians. */
  pitch: number;
}

export interface Projected {
  /** Across and down from the map's middle; 1 is the map's radius at middle depth. */
  x: number;
  y: number;
  /** 0 at the back of the map to 1 at the front. */
  near: number;
  /** How much bigger things look at this depth: 1 in the middle. */
  scale: number;
}

/** How far the eye is from the map's middle, in map radii. Smaller is more dramatic. */
const EYE = 3.1;

export function project([x, y, z]: Point, { yaw, pitch }: View): Projected {
  const across = x * Math.cos(yaw) + z * Math.sin(yaw);
  const depth = z * Math.cos(yaw) - x * Math.sin(yaw);
  const up = y * Math.cos(pitch) - depth * Math.sin(pitch);
  const towards = y * Math.sin(pitch) + depth * Math.cos(pitch);
  const scale = EYE / (EYE - towards);
  return {
    x: across * scale,
    y: -up * scale,
    near: Math.min(1, Math.max(0, (towards + 1) / 2)),
    scale,
  };
}

/**
 * Where a question sits: among the lessons it matches, nearest the best, and lifted a little
 * off the best one so the two dots never overlap. Null when nothing matches.
 */
export function questionPoint(points: readonly Point[], matches: readonly TextMatch[]) {
  const total = matches.reduce((sum, { score }) => sum + score ** 2, 0);
  const best = matches[0] && points[matches[0].text];
  if (!best || total === 0) return null;
  const middle = [0, 0, 0];
  for (const { text, score } of matches) {
    points[text]?.forEach((value, axis) => {
      middle[axis] = middle[axis]! + (value * score ** 2) / total;
    });
  }
  const gap = Math.hypot(...middle.map((value, axis) => value - best[axis]!));
  if (gap < 0.22) middle[1] = middle[1]! + 0.26;
  return middle as unknown as Point;
}

/** The turn that brings a point round to face the viewer, by the shorter way from `from`. */
export function yawFacing([x, , z]: Point, from: number): number {
  if (Math.hypot(x, z) < 0.05) return from; // on the axis: every turn faces it
  const target = Math.atan2(-x, z);
  const turn = (target - from) % (Math.PI * 2);
  if (turn > Math.PI) return from + turn - Math.PI * 2;
  if (turn < -Math.PI) return from + turn + Math.PI * 2;
  return from + turn;
}

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export const overlaps = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
