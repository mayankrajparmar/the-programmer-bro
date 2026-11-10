import type { PromptJourney } from "@/features/learn";

/*
 * The prompt machine in the home page's hero: one real GPT-2 run played back in five stages,
 * each one the subject of a lesson. This file holds what the stages are and what each one
 * says; prompt-machine.tsx draws them.
 */

export interface Stage {
  id: "prompt" | "tokens" | "numbers" | "model" | "next";
  label: string;
  /** The lesson that explains this stage. */
  lesson: string;
  /** How long the stage stays on screen while the machine plays. */
  ms: number;
}

export const STAGES: readonly Stage[] = [
  { id: "prompt", label: "Prompt", lesson: "capstone", ms: 2600 },
  { id: "tokens", label: "Tokens", lesson: "tokens", ms: 2400 },
  { id: "numbers", label: "Numbers", lesson: "embeddings", ms: 2400 },
  { id: "model", label: "Model", lesson: "transformer", ms: 2800 },
  { id: "next", label: "Next word", lesson: "next-word", ms: 4800 },
];

export type StageState = "pending" | "active" | "done";

/**
 * Where stage `index` stands when the machine shows stage `shown`. With nothing playing
 * (`shown` is null: before hydration, or with reduced motion) every stage is done, so the
 * machine rests on its finished picture.
 */
export function stageState(index: number, shown: number | null): StageState {
  if (shown === null || index < shown) return "done";
  return index === shown ? "active" : "pending";
}

export function nextStage(index: number): number {
  return (index + 1) % STAGES.length;
}

/** One sentence per stage, in plain words, with the run's own numbers. */
export function stageCaption(id: Stage["id"], journey: PromptJourney): string {
  const top = journey.next[0];
  switch (id) {
    case "prompt":
      return "You type a prompt. The model has one job: guess what comes next.";
    case "tokens":
      return `The text is cut into ${journey.tokens.length} tokens, common chunks of text.`;
    case "numbers":
      return "Each token becomes its ID number. Numbers are all the model ever reads.";
    case "model":
      return `${journey.model.layers} layers pass information between the tokens, one after another.`;
    case "next":
      return top
        ? `Every possible next token gets a chance. The model picks “${top.text}” at ${top.percent}%, adds it to the text and starts again.`
        : "Every possible next token gets a chance. The model picks one, adds it and starts again.";
  }
}

/** The whole run in one sentence, for screen readers in place of the moving picture. */
export function journeySummary(journey: PromptJourney): string {
  const chances = journey.next.map(({ text, percent }) => `${text} ${percent}%`).join(", ");
  return `${journey.model.name} reads the prompt “${journey.prompt}” as ${journey.tokens.length} tokens, turns them into numbers, passes them through ${journey.model.layers} layers and gives these chances for the next token: ${chances}. All other tokens share ${journey.restPercent}%.`;
}
