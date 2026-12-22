"use client";

import { Pause, Play } from "lucide-react";
import { useSyncExternalStore } from "react";
import { prefersReducedMotion, subscribeToReducedMotion } from "@/lib/reduced-motion";
import { isMotionPaused, setMotionPaused, subscribeToMotionPaused } from "../motion-pause";

/**
 * Pauses everything on the home page that moves by itself (the lesson map, the prompt
 * machine and the dot fields), wherever it's pressed. Not there with reduced motion, when
 * nothing moves.
 */
export function PauseButton() {
  const reduced = useSyncExternalStore(subscribeToReducedMotion, prefersReducedMotion, () => true);
  const paused = useSyncExternalStore(subscribeToMotionPaused, isMotionPaused, () => false);
  if (reduced) return null;
  const Icon = paused ? Play : Pause;
  return (
    <button
      type="button"
      onClick={() => setMotionPaused(!paused)}
      className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-transparent bg-transparent px-3 font-display text-label text-text hover:bg-surface-raised"
    >
      <Icon aria-hidden className="size-4" />
      {paused ? "Play" : "Pause"}
    </button>
  );
}
