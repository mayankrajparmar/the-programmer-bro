import type { Kit } from "../kit";
import type { Built } from "../stage";
import type { SceneData, Shape } from "../types";
import { bars, chain, layers, loop, panes, prompt, rings } from "./sculptures/modules";
import { checked, contract, padlock, plane } from "./sculptures/pages";

const SCULPTURES: Record<Shape, (kit: Kit) => Built> = {
  rings,
  bars,
  layers,
  loop,
  prompt,
  panes,
  chain,
  plane,
  padlock,
  contract,
  checked,
};

/** One object, for a page or a module. */
export const build = (kit: Kit, { shape }: SceneData["sculpture"]): Built => SCULPTURES[shape](kit);
