import { describe, expect, it } from "vitest";
import { overlaps, project, questionPoint, yawFacing } from "./map-view";

const FLAT = { yaw: 0, pitch: 0 };

describe("project", () => {
  it("puts the middle of the map in the middle, at its true size", () => {
    expect(project([0, 0, 0], FLAT)).toEqual({ x: 0, y: -0, near: 0.5, scale: 1 });
  });

  it("draws near things bigger than far ones, and up as up", () => {
    const near = project([0.5, 0.5, 0.8], FLAT);
    const far = project([0.5, 0.5, -0.8], FLAT);
    expect(near.scale).toBeGreaterThan(far.scale);
    expect(near.near).toBeGreaterThan(far.near);
    expect(near.x).toBeGreaterThan(far.x);
    expect(near.y).toBeLessThan(0);
  });
});

describe("yawFacing", () => {
  it.each([[[1, 0, 0]], [[-1, 0.3, 0]], [[0.4, 0, -0.9]], [[-0.2, -0.5, 0.6]]] as [
    [number, number, number],
  ][])("turns %j to face the viewer", (point) => {
    const view = { yaw: yawFacing(point, 5), pitch: 0 };
    expect(project(point, view).x).toBeCloseTo(0);
    expect(project(point, view).near).toBeGreaterThan(0.5);
    expect(Math.abs(view.yaw - 5)).toBeLessThanOrEqual(Math.PI + 1e-9);
  });

  it("stays put for a point on the axis", () => {
    expect(yawFacing([0, 1, 0], 2)).toBe(2);
  });
});

describe("questionPoint", () => {
  const points = [
    [1, 0, 0],
    [-1, 0, 0],
  ] as const;

  it("lands nearest the best match", () => {
    const point = questionPoint(points, [
      { text: 0, score: 0.4 },
      { text: 1, score: 0.2 },
    ]);
    expect(point?.[0]).toBeCloseTo(0.6);
  });

  it("never covers a single match, and is nowhere without one", () => {
    expect(questionPoint(points, [{ text: 0, score: 0.4 }])).toEqual([1, 0.26, 0]);
    expect(questionPoint(points, [])).toBeNull();
  });
});

describe("overlaps", () => {
  it("tells touching labels from separate ones", () => {
    const box = { left: 0, top: 0, right: 10, bottom: 10 };
    expect(overlaps(box, { left: 5, top: 5, right: 15, bottom: 15 })).toBe(true);
    expect(overlaps(box, { left: 10, top: 0, right: 20, bottom: 10 })).toBe(false);
  });
});
