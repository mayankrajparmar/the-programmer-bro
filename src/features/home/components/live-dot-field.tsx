"use client";

import { useSyncExternalStore } from "react";
import { DotField } from "@/components/brand/dot-field";
import { isMotionPaused, subscribeToMotionPaused } from "@/lib/motion-pause";

/** The dot field, stopped by the same Pause button as the prompt machine. */
export function LiveDotField() {
  const paused = useSyncExternalStore(subscribeToMotionPaused, isMotionPaused, () => false);
  return <DotField paused={paused} />;
}
