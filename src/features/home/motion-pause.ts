/*
 * One switch for the home page's looping motion (the prompt machine and the sparks on the dot
 * field), so a single Pause button stops all of it. Kept in memory only: a new visit plays.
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
