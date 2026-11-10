import { describe, expect, it } from "vitest";
import { PROMPT_JOURNEY } from "./journey";

describe("the prompt journey shown on the home page", () => {
  it("has tokens that spell the prompt", () => {
    expect(PROMPT_JOURNEY.tokens.map((token) => token.text).join("")).toBe(PROMPT_JOURNEY.prompt);
  });

  it("lists the likeliest next tokens first, with chances that add up", () => {
    const percents = PROMPT_JOURNEY.next.map((candidate) => candidate.percent);
    expect(percents).toEqual([...percents].sort((a, b) => b - a));
    const total = percents.reduce((sum, percent) => sum + percent, PROMPT_JOURNEY.restPercent);
    expect(total).toBeGreaterThan(99.8);
    expect(total).toBeLessThan(100.2);
  });

  it("names the tokens without their leading space", () => {
    for (const candidate of PROMPT_JOURNEY.next) {
      expect(candidate.text).toBe(candidate.text.trim());
    }
  });
});
