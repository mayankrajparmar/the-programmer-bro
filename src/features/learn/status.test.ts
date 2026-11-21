import { describe, expect, it } from "vitest";
import { trackCountLine, trackStatus } from "./status";

const lessons = (published: number, total: number) =>
  Array.from({ length: total }, (_, index) => ({ published: index < published }));

describe("track status", () => {
  it("is a planned path until a lesson is published", () => {
    expect(trackStatus(lessons(0, 13))).toBe("planned");
    expect(trackCountLine(lessons(0, 13), 3)).toBe("13 lessons planned in 3 modules");
  });

  it("is in progress while some lessons are out", () => {
    expect(trackStatus(lessons(4, 13))).toBe("in-progress");
    expect(trackCountLine(lessons(4, 13), 3)).toBe("4 of 13 lessons out, in 3 modules");
  });

  it("is complete once every lesson is out, and promises nothing more", () => {
    expect(trackStatus(lessons(16, 16))).toBe("complete");
    expect(trackCountLine(lessons(16, 16), 4)).toBe("16 lessons in 4 modules");
  });
});
