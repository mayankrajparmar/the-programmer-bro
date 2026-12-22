/*
 * What each 3D scene is given to draw. Plain data, so a page can work it out on the server
 * from the same content the page lists: a scene never shows anything the page doesn't.
 */

/** Something in a scene that opens a page or a card when it's pressed. */
export interface Pick {
  label: string;
  note?: string;
  /** A page, or "#id" for something further down this one. */
  href: string;
  /** Where to go instead when that something isn't there, because a filter has hidden it. */
  elsewhere?: string;
}

export interface SceneLesson extends Pick {
  key: string;
  state: "planned" | "out" | "next" | "done";
}

export interface SceneBook extends Pick {
  kind: "Course" | "Video course" | "Paper" | "Tool" | "Book";
}

export interface SceneStory extends Pick {
  topic: string;
  source: string;
}

export interface SceneData {
  /** A tower for each track, a slab for each lesson. */
  towers: { tracks: { title: string; modules: SceneLesson[][] }[] };
  /** A track as a neural network: a layer for each module, a neuron for each lesson. */
  network: { layers: SceneLesson[][] };
  /** The latest headlines on a turning ring. */
  headlines: { stories: SceneStory[] };
  /** Every resource as something on a shelf. */
  bookshelf: { shelves: SceneBook[][] };
  /** Keyboard keys to press, a row at a time. `tumble` drops them in at odd angles. */
  keys: { rows: string[][]; tumble?: boolean };
  /** One object that stands for what a page or module is about. */
  sculpture: { shape: Shape };
}

export const SHAPES = [
  "rings",
  "bars",
  "layers",
  "loop",
  "prompt",
  "panes",
  "chain",
  "plane",
  "padlock",
  "contract",
  "checked",
] as const;
export type Shape = (typeof SHAPES)[number];

export type SceneName = keyof SceneData;
