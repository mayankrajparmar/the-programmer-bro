import { describe, expect, it } from "vitest";
import { PROMPT_JOURNEY } from "@/features/learn";
import { journeySummary, nextStage, stageCaption, STAGES, stageState } from "./machine";

describe("the prompt machine's stages", () => {
  it("rests with every stage done when nothing is playing", () => {
    expect(STAGES.map((_, index) => stageState(index, null))).toEqual(STAGES.map(() => "done"));
  });

  it("marks stages before, at and after the one on show", () => {
    expect(STAGES.map((_, index) => stageState(index, 2))).toEqual([
      "done",
      "done",
      "active",
      "pending",
      "pending",
    ]);
  });

  it("loops back to the first stage after the last", () => {
    expect(nextStage(0)).toBe(1);
    expect(nextStage(STAGES.length - 1)).toBe(0);
  });

  it("gives each stage a different lesson and a caption in a full sentence", () => {
    expect(new Set(STAGES.map((stage) => stage.lesson)).size).toBe(STAGES.length);
    for (const stage of STAGES) {
      expect(stageCaption(stage.id, PROMPT_JOURNEY)).toMatch(/^[A-Z0-9].*\.$/);
    }
  });

  it("quotes the run's own numbers", () => {
    const top = PROMPT_JOURNEY.next[0];
    expect(stageCaption("tokens", PROMPT_JOURNEY)).toContain(
      `${PROMPT_JOURNEY.tokens.length} tokens`,
    );
    expect(stageCaption("model", PROMPT_JOURNEY)).toContain(
      `${PROMPT_JOURNEY.model.layers} layers`,
    );
    expect(stageCaption("next", PROMPT_JOURNEY)).toContain(`“${top?.text}” at ${top?.percent}%`);
    const summary = journeySummary(PROMPT_JOURNEY);
    for (const { text, percent } of PROMPT_JOURNEY.next) {
      expect(summary).toContain(`${text} ${percent}%`);
    }
  });
});
