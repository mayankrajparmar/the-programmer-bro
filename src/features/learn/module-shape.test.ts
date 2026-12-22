import { describe, expect, it } from "vitest";
import { moduleShape } from "./module-shape";
import { getTracks } from "./server/content";

describe("moduleShape", () => {
  it("has a 3D object for every module with a lesson out", () => {
    for (const track of getTracks()) {
      for (const { id, lessons } of track.modules) {
        if (!lessons.some((lesson) => lesson.published)) continue;
        expect(moduleShape(track.slug, id), `${track.slug}/${id}`).toBeDefined();
      }
    }
  });

  it("has none for a module it doesn't know", () => {
    expect(moduleShape("ai-agents", "A")).toBeUndefined();
  });
});
