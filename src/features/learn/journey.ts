import CAPSTONE from "./diagrams/capstone.json";
import GPT2 from "./diagrams/gpt2-attention.json";

/**
 * One real GPT-2 run, the one lesson 16 follows step by step: the prompt, its tokens and the
 * model's chances for the next token (scripts/lessons/capstone.py writes capstone.json).
 * The home page plays it back, so what a visitor sees first is true to the lessons.
 */
export interface PromptJourney {
  model: { name: string; layers: number };
  prompt: string;
  tokens: { id: number; text: string }[];
  /** The five likeliest next tokens at temperature 1, likeliest first. */
  next: { text: string; percent: number }[];
  /** The chance shared by every other token in the vocabulary. */
  restPercent: number;
}

export const PROMPT_JOURNEY: PromptJourney = {
  model: { name: "GPT-2", layers: GPT2.model.layers },
  prompt: CAPSTONE.prompt,
  tokens: CAPSTONE.tokens,
  next: CAPSTONE.next.map(({ text, percent }) => ({ text: text.trim(), percent: percent["1"] })),
  restPercent: CAPSTONE.restPercent["1"],
};
