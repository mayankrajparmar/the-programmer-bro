import {
  hashPrompt,
  type Experiment,
  type LabPrompt,
  type ReplyMetrics,
  type SavedRuns,
  type ThinkingLevel,
} from "./experiment.ts";

/*
 * Runs every prompt of an experiment the set number of times, one call at a time, each as a
 * fresh chat. The model client is passed in, so tests use a fake one and nothing here knows
 * about Gemini.
 */

export interface Reply {
  text: string;
  /** The exact model version that answered, if the API says. */
  modelVersion?: string;
  /** Tokens in the reply, and tokens spent thinking first, if the API says. */
  outputTokens?: number;
  thoughtsTokens?: number;
}

/**
 * Sends one prompt as a new chat, with its system prompt, thinking level and JSON Schema if it
 * has them, and returns the reply.
 */
export type Generate = (
  prompt: string,
  system?: string,
  thinking?: ThinkingLevel,
  schema?: LabPrompt["schema"],
) => Promise<Reply>;

export class GenerateError extends Error {
  readonly retry: boolean;
  constructor(message: string, { retry }: { retry: boolean }) {
    super(message);
    this.name = "GenerateError";
    this.retry = retry;
  }
}

export interface RunOptions {
  experiment: Experiment;
  name: string;
  model: string;
  generate: Generate;
  /** Pause between calls, so a free tier's per-minute limit isn't hit. */
  spacingMs?: number;
  /** Tries per call, for errors that may pass (a busy server, a timeout). */
  attempts?: number;
  retryDelayMs?: number;
  wait?: (ms: number) => Promise<void>;
  now?: () => Date;
  /** Milliseconds, for timing each reply. */
  clock?: () => number;
  log?: (line: string) => void;
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export async function runExperiment({
  experiment,
  name,
  model,
  generate,
  spacingMs = 5_000,
  attempts = 3,
  retryDelayMs = 15_000,
  wait = sleep,
  now = () => new Date(),
  clock = () => performance.now(),
  log = () => {},
}: RunOptions): Promise<SavedRuns> {
  let modelVersion: string | undefined;
  let calls = 0;

  const ask = async ({
    text,
    system,
    thinking,
    schema,
  }: LabPrompt): Promise<{ answer: string; metrics: ReplyMetrics }> => {
    for (let attempt = 1; ; attempt++) {
      if (calls++ > 0) await wait(spacingMs);
      try {
        const started = clock();
        const reply = await generate(text, system, thinking, schema);
        const ms = Math.round(clock() - started);
        const answer = reply.text.trim();
        // An empty reply (a blocked answer, say) would quietly skew every count.
        if (!answer) throw new GenerateError("the model sent an empty reply", { retry: true });
        modelVersion ??= reply.modelVersion;
        return {
          answer,
          metrics: {
            ms,
            ...(reply.outputTokens === undefined ? {} : { outputTokens: reply.outputTokens }),
            ...(reply.thoughtsTokens === undefined ? {} : { thoughtsTokens: reply.thoughtsTokens }),
          },
        };
      } catch (error) {
        const retry = error instanceof GenerateError ? error.retry : true;
        if (!retry || attempt >= attempts) throw error;
        log(`  call failed (${(error as Error).message}); trying again`);
        await wait(retryDelayMs);
      }
    }
  };

  const prompts: SavedRuns["prompts"] = [];
  for (const prompt of experiment.prompts) {
    const replies: string[] = [];
    const metrics: ReplyMetrics[] = [];
    for (let run = 1; run <= experiment.runs; run++) {
      log(`${prompt.id}: run ${run} of ${experiment.runs}`);
      const result = await ask(prompt);
      replies.push(result.answer);
      metrics.push(result.metrics);
    }
    prompts.push({ ...prompt, hash: hashPrompt(prompt.text), replies, metrics });
  }

  return {
    experiment: name,
    lesson: experiment.lesson,
    model,
    ...(modelVersion ? { modelVersion } : {}),
    ranAt: now().toISOString(),
    settings: {
      temperature: "model default",
      systemPrompt: experiment.prompts.some((prompt) => prompt.system) ? "per prompt" : "none",
      history: "none",
    },
    prompts,
  };
}
