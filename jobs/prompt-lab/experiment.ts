import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { countWords } from "../../src/lib/words.ts";

/*
 * A prompt-lab experiment: the prompts one lesson compares, and how many times to run each.
 * Experiments are files in content/prompt-lab/<name>.json, and their saved replies go in
 * content/prompt-lab/<name>.runs.json, which the lesson's tests read.
 */

export const LAB_DIR = join(import.meta.dirname, "../../content/prompt-lab");

/** Lowercase words joined by hyphens, like "say-what-you-want". Also keeps paths safe. */
export const NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;
/** Most lessons use 10. More tells two close results apart; the workflow fits about 80 calls. */
export const MAX_RUNS = 30;

/** How much a Gemini 3 model may think before it answers, from least to most. */
export const THINKING_LEVELS = ["minimal", "low", "medium", "high"] as const;
export type ThinkingLevel = (typeof THINKING_LEVELS)[number];

/** One earlier step of a prompt chain. */
export interface LabStep {
  /** Short and stable, like "outline". Later steps put its reply in with {{outline}}. */
  id: string;
  text: string;
}

export interface LabPrompt {
  /** Short and stable, like "vague": the lesson and its tests find the prompt by it. */
  id: string;
  /** What the lesson calls this prompt, like "Vague prompt". */
  label: string;
  /** Exactly what is sent to the model, as the user's message. */
  text: string;
  /**
   * A system prompt to send with it, for lessons about system prompts. Most experiments
   * leave it out, so the model gets the prompt alone, with no system prompt at all.
   */
  system?: string;
  /**
   * How much the model may think before answering, for lessons about reasoning. Left out,
   * the model uses its own default (minimal, for Gemini 3.5 Flash-Lite).
   */
  thinking?: ThinkingLevel;
  /**
   * A JSON Schema the API makes the reply follow (Gemini's "structured output"), for lessons
   * about formats. Left out, the reply is free text, as in a chat.
   */
  schema?: Record<string, unknown>;
  /**
   * Prompts sent first, in order, for lessons about chaining. Each is its own fresh chat, and
   * its reply fills in {{id}} wherever a later step, or `text`, asks for it, and its word
   * count fills in {{id:words}}. The system
   * prompt, thinking level and schema belong to the last step, `text`.
   */
  before?: LabStep[];
}

/**
 * What one reply cost: how long it took, and the tokens it used, when the API says. For a
 * chain, the sum of every step.
 */
export interface ReplyMetrics {
  /** Milliseconds from sending the prompt to getting the whole reply. */
  ms: number;
  /** Tokens in the reply itself. */
  outputTokens?: number;
  /** Tokens the model spent thinking before it replied, which you don't see. */
  thoughtsTokens?: number;
}

export interface Experiment {
  /** The lesson's slug, like "say-what-you-want". */
  lesson: string;
  /** Times each prompt is run, 1 to MAX_RUNS. */
  runs: number;
  prompts: LabPrompt[];
}

export interface SavedPrompt extends LabPrompt {
  /** sha256 of the text, so a test can tell when a prompt changed after it was run. */
  hash: string;
  replies: string[];
  /** One for each reply, in the same order. Runs saved before this was added don't have it. */
  metrics?: ReplyMetrics[];
  /** For a chain, the replies of the steps before the last one, by step id, for each run. */
  steps?: Record<string, string>[];
}

export interface SavedRuns {
  experiment: string;
  lesson: string;
  /** The model asked for, like "gemini-3.5-flash-lite". */
  model: string;
  /** The exact version the API says answered, when it says. */
  modelVersion?: string;
  /** When the runs finished, as an ISO date and time (UTC). */
  ranAt: string;
  /**
   * How the model was called: a fresh chat each time, with the model's default settings, and
   * either no system prompt or the one each prompt names.
   */
  settings: { temperature: "model default"; systemPrompt: "none" | "per prompt"; history: "none" };
  prompts: SavedPrompt[];
}

export const hashPrompt = (text: string) => createHash("sha256").update(text).digest("hex");

export const experimentPath = (name: string, dir = LAB_DIR) => join(dir, `${name}.json`);
export const runsPath = (name: string, dir = LAB_DIR) => join(dir, `${name}.runs.json`);

const SLOT = /\{\{([a-z0-9-]+)(:words)?\}\}/g;

/**
 * Puts earlier replies into a step's text, in place of each {{id}}. {{id:words}} puts in the
 * reply's word count instead, counted here: the kind of check a program does between steps.
 */
export const fillSlots = (text: string, replies: Readonly<Record<string, string>>) =>
  text.replace(SLOT, (slot, id: string, words?: string) => {
    const reply = replies[id];
    if (reply === undefined) return slot;
    return words ? String(countWords(reply)) : reply;
  });

/** What's wrong with a chain: bad steps, or a {{slot}} that no earlier step fills. */
function chainProblems(where: string, prompt: Partial<LabPrompt>): string[] {
  const { before, text } = prompt;
  if (before === undefined) return [];
  if (!Array.isArray(before) || before.length === 0) {
    return [`${where}.before must list at least one step, or be left out`];
  }
  const problems: string[] = [];
  const known = new Set<string>();
  const checkSlots = (place: string, content: string) => {
    for (const [, id] of content.matchAll(SLOT)) {
      if (!known.has(id!)) problems.push(`${place} uses {{${id}}}, which no earlier step fills`);
    }
  };
  before.forEach((step, index) => {
    const place = `${where}.before[${index}]`;
    if (typeof step?.id !== "string" || !NAME.test(step.id)) {
      problems.push(`${place}.id must be lowercase words with hyphens`);
    } else if (known.has(step.id)) {
      problems.push(`${place}.id "${step.id}" is used twice`);
    }
    if (typeof step?.text !== "string" || !step.text.trim())
      problems.push(`${place}.text is missing`);
    else checkSlots(place, step.text);
    if (typeof step?.id === "string") known.add(step.id);
  });
  if (typeof text === "string") checkSlots(`${where}.text`, text);
  return problems;
}

/** Checks an experiment's shape and returns it, or throws with every problem found. */
export function parseExperiment(name: string, value: unknown): Experiment {
  const problems: string[] = [];
  if (!NAME.test(name)) problems.push(`the name "${name}" must be lowercase words with hyphens`);
  const data = (value ?? {}) as Partial<Experiment>;
  if (typeof data.lesson !== "string" || !NAME.test(data.lesson)) {
    problems.push("lesson must be the lesson's slug");
  }
  if (!Number.isInteger(data.runs) || data.runs! < 1 || data.runs! > MAX_RUNS) {
    problems.push(`runs must be a whole number from 1 to ${MAX_RUNS}`);
  }
  if (!Array.isArray(data.prompts) || data.prompts.length === 0) {
    problems.push("prompts must list at least one prompt");
  } else {
    const ids = new Set<string>();
    data.prompts.forEach((prompt, index) => {
      const where = `prompts[${index}]`;
      if (typeof prompt?.id !== "string" || !NAME.test(prompt.id)) {
        problems.push(`${where}.id must be lowercase words with hyphens`);
      } else if (ids.has(prompt.id)) {
        problems.push(`${where}.id "${prompt.id}" is used twice`);
      } else {
        ids.add(prompt.id);
      }
      if (typeof prompt?.label !== "string" || !prompt.label.trim()) {
        problems.push(`${where}.label is missing`);
      }
      if (typeof prompt?.text !== "string" || !prompt.text.trim()) {
        problems.push(`${where}.text is missing`);
      }
      if (
        prompt?.system !== undefined &&
        (typeof prompt.system !== "string" || !prompt.system.trim())
      ) {
        problems.push(`${where}.system must be text, or left out`);
      }
      if (
        prompt?.thinking !== undefined &&
        !(THINKING_LEVELS as readonly string[]).includes(prompt.thinking)
      ) {
        problems.push(
          `${where}.thinking must be one of ${THINKING_LEVELS.join(", ")}, or left out`,
        );
      }
      if (
        prompt?.schema !== undefined &&
        (typeof prompt.schema !== "object" ||
          prompt.schema === null ||
          typeof prompt.schema.type !== "string")
      ) {
        problems.push(`${where}.schema must be a JSON Schema with a type, or left out`);
      }
      problems.push(...chainProblems(where, prompt ?? {}));
    });
  }
  if (problems.length) throw new Error(`Experiment "${name}": ${problems.join("; ")}.`);
  return {
    lesson: data.lesson!,
    runs: data.runs!,
    prompts: data.prompts!.map(({ id, label, text, system, thinking, schema, before }) => ({
      id,
      label,
      text,
      ...(system === undefined ? {} : { system }),
      ...(thinking === undefined ? {} : { thinking }),
      ...(schema === undefined ? {} : { schema }),
      ...(before === undefined
        ? {}
        : { before: before.map((step) => ({ id: step.id, text: step.text })) }),
    })),
  };
}

export function loadExperiment(name: string, dir = LAB_DIR): Experiment {
  if (!NAME.test(name)) throw new Error(`"${name}" isn't an experiment name.`);
  let raw: string;
  try {
    raw = readFileSync(experimentPath(name, dir), "utf8");
  } catch {
    throw new Error(`There's no experiment called "${name}" in content/prompt-lab/.`);
  }
  return parseExperiment(name, JSON.parse(raw));
}

/** Whether saved runs still match the experiment: same prompts, same text, enough replies. */
export function runsMatch(experiment: Experiment, saved: SavedRuns): boolean {
  return (
    saved.lesson === experiment.lesson &&
    saved.prompts.length === experiment.prompts.length &&
    experiment.prompts.every((prompt, index) => {
      const run = saved.prompts[index];
      return (
        run?.id === prompt.id &&
        run.text === prompt.text &&
        run.system === prompt.system &&
        run.thinking === prompt.thinking &&
        JSON.stringify(run.schema) === JSON.stringify(prompt.schema) &&
        JSON.stringify(run.before) === JSON.stringify(prompt.before) &&
        run.hash === hashPrompt(prompt.text) &&
        run.replies.length === experiment.runs
      );
    })
  );
}
