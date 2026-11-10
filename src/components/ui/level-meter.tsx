import type { CSSProperties } from "react";
import { cn } from "@/lib/utils";

const STEPS: Record<string, number> = { Beginner: 1, Intermediate: 2, Advanced: 3, Expert: 4 };
const HEIGHTS = ["h-2", "h-3", "h-4", "h-5"];

/**
 * Four rising bars that show how hard a track is, lit up to its level; a track for every
 * level lights them all in the neutral colour. Decorative: always show the level in words
 * beside it. Inside an <InView> the bars light one after another.
 */
export function LevelMeter({ level, className }: { level: string; className?: string }) {
  const lit = STEPS[level] ?? HEIGHTS.length;
  const every = !(level in STEPS);
  return (
    <span aria-hidden="true" className={cn("inline-flex items-end gap-1", className)}>
      {HEIGHTS.map((height, index) => (
        <span
          key={height}
          className={cn(
            "tpb-glyph-part w-1.5 rounded-pill",
            height,
            index >= lit ? "bg-border" : every ? "bg-border-strong" : "bg-amber",
          )}
          style={{ "--i": index } as CSSProperties}
        />
      ))}
    </span>
  );
}
