// @vitest-environment jsdom
import { Box3, Mesh } from "three";
import { describe, expect, it, vi } from "vitest";
import { createKit, readPalette, setTarget, spring, wrapText } from "./kit";
import { build as bookshelf } from "./scenes/bookshelf";
import { build as headlines } from "./scenes/headlines";
import { build as keys } from "./scenes/keys";
import { build as network } from "./scenes/network";
import { build as sculpture } from "./scenes/sculpture";
import { build as towers } from "./scenes/towers";
import type { Built } from "./stage";
import { type SceneLesson, SHAPES } from "./types";

/* Builds every scene without drawing it: jsdom has no canvas, so text textures stay blank. */
vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
const TOKENS = [
  "bg",
  "surface",
  "surface-raised",
  "border",
  "border-strong",
  "text",
  "text-muted",
  "amber",
  "on-amber",
  "amber-subtle",
];
for (const token of TOKENS) document.documentElement.style.setProperty(`--${token}`, "#808080");
const kit = createKit(readPalette(document.documentElement));

const lesson = (number: number, state: SceneLesson["state"]): SceneLesson => ({
  key: `track/${number}`,
  label: `Lesson ${number}`,
  href: `/learn/track/${number}`,
  state,
});
const modules = [
  [lesson(1, "done"), lesson(2, "next")],
  [lesson(3, "out")],
  [lesson(4, "planned"), lesson(5, "planned"), lesson(6, "planned")],
];

/** Runs a scene through its entrance and into play, and checks nothing breaks or runs away. */
function play(built: Built) {
  for (const [age, time] of [
    [0, 0],
    [0.4, 0.2],
    [2, 1.7],
    [60, 0],
    [60, 400],
  ] as const) {
    built.update?.({ age, time, step: 0.016, pointed: built.targets?.[0] ?? null });
  }
  built.root.updateMatrixWorld(true);
  const { min, max } = new Box3().setFromObject(built.root);
  for (const value of [...min.toArray(), ...max.toArray()])
    expect(Number.isFinite(value)).toBe(true);
  // What's drawn fits the room the camera leaves for it.
  expect(max.y - min.y).toBeLessThan(built.size.height * 1.25);
}

describe("scenes", () => {
  it.each(SHAPES)("builds and plays the %s sculpture", (shape) => {
    play(sculpture(kit, { shape }));
  });

  it("gives every lesson a slab and a neuron that opens it", () => {
    for (const built of [
      towers(kit, { tracks: [{ title: "A track", modules }] }),
      network(kit, { layers: modules }),
    ]) {
      expect(built.targets?.map((target) => target.userData.target.pick.href)).toEqual(
        modules.flat().map((item) => item.href),
      );
      play(built);
    }
  });

  it("copes with a track of one module and one lesson", () => {
    play(towers(kit, { tracks: [{ title: "New", modules: [[lesson(1, "planned")]] }] }));
    play(network(kit, { layers: [[lesson(1, "next")]] }));
  });

  it("puts every headline on the ring and every resource on a shelf", () => {
    const stories = Array.from({ length: 8 }, (_, index) => ({
      label: `Story ${index}`,
      href: `#story-${index}`,
      topic: "Models",
      source: "Example",
    }));
    const ring = headlines(kit, { stories });
    expect(ring.targets).toHaveLength(8);
    play(ring);

    const kinds = ["Course", "Video course", "Paper", "Tool", "Book"] as const;
    const shelf = bookshelf(kit, {
      shelves: [kinds, kinds].map((row, index) =>
        row.map((kind) => ({ kind, label: kind, href: `#resource-${kind}-${index}` })),
      ),
    });
    expect(shelf.targets).toHaveLength(10);
    play(shelf);
  });

  it("answers a press on a key by pushing it down", () => {
    const built = keys(kit, { rows: [["AI", "works"]] });
    play(built);
    const cap = built.targets![0]!;
    const frame = { age: 10, time: 0, step: 0.05, pointed: null };
    for (let i = 0; i < 40; i++) built.update?.(frame);
    const rest = cap.position.y;
    cap.userData.target.press();
    built.update?.({ ...frame, age: 10.05 });
    expect(cap.position.y).toBeLessThan(rest);
  });
});

describe("kit", () => {
  const measure = (text: string) => text.length;

  it("wraps text to the width and marks what it cuts", () => {
    expect(wrapText(measure, "one two three", 7, 3)).toEqual(["one two", "three"]);
    expect(wrapText(measure, "one two three four five", 7, 2)).toEqual(["one two", "three…"]);
  });

  it("starts a spring at nothing and ends it at rest", () => {
    expect(spring(0)).toBeCloseTo(0);
    expect(spring(1)).toBe(1);
    expect(spring(4)).toBe(1);
  });

  it("marks an object with what it does", () => {
    const target = { press: () => {} };
    expect(setTarget(new Mesh(), target).userData.target).toBe(target);
  });
});
