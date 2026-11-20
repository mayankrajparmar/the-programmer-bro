// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { motionInitScript } from "./reduced-motion";

const run = (motionAllowed: boolean) => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: query === "(prefers-reduced-motion: no-preference)" && motionAllowed,
    })),
  );
  new Function(motionInitScript)();
};

describe("motionInitScript", () => {
  afterEach(() => {
    delete document.documentElement.dataset.motion;
    vi.unstubAllGlobals();
  });

  it("allows content to rise in when motion isn't reduced", () => {
    run(true);
    expect(document.documentElement.dataset.motion).toBe("on");
  });

  it("leaves everything in place when the visitor asks for reduced motion", () => {
    run(false);
    expect(document.documentElement.dataset.motion).toBeUndefined();
  });
});
