import type { Shape } from "@/features/scenes";

/*
 * The 3D object that opens a module's lessons: the same idea as its ModuleGlyph, in the
 * round. A module without one here gets a plain page hero, so a new track works from day one.
 */
const SHAPES: Record<string, Shape> = {
  "how-ai-works/A": "rings",
  "how-ai-works/B": "bars",
  "how-ai-works/C": "layers",
  "how-ai-works/D": "loop",
  "prompt-engineering/A": "prompt",
  "prompt-engineering/B": "panes",
  "prompt-engineering/C": "chain",
};

export const moduleShape = (track: string, module: string): Shape | undefined =>
  SHAPES[`${track}/${module}`];
