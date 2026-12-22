/*
 * One switch for everything that moves by itself: the 3D scenes, and the home page's lesson
 * map, prompt machine and dot field sparks. Any Pause button stops all of it, on every page
 * until it's pressed again. Kept in memory only: a new visit plays.
 */

let paused = false;
const listeners = new Set<() => void>();

export function isMotionPaused(): boolean {
  return paused;
}

export function setMotionPaused(value: boolean): void {
  if (paused === value) return;
  paused = value;
  for (const listener of listeners) listener();
}

export function subscribeToMotionPaused(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
