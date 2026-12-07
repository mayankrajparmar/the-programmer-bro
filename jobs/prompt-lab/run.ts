import { hashPrompt, type Experiment, type SavedRuns } from "./experiment.ts";

/*
 * Runs every prompt of an experiment the set number of times, one call at a time, each as a
 * fresh chat. The model client is passed in, so tests use a fake one and nothing here knows
 * about Gemini.
 */

export interface Reply {
  text: string;
  /** The exact model version that answered, if the API says. */
  modelVersion?: string;
}

/** Sends one prompt as a new chat, with its system prompt if it has one, and returns the reply. */
export type Generate = (prompt: string, system?: string) => Promise<Reply>;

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
  log = () => {},
}: RunOptions): Promise<SavedRuns> {
  let modelVersion: string | undefined;
  let calls = 0;

  const ask = async (text: string, system?: string): Promise<string> => {
    for (let attempt = 1; ; attempt++) {
      if (calls++ > 0) await wait(spacingMs);
      try {
        const reply = await generate(text, system);
        const answer = reply.text.trim();
        // An empty reply (a blocked answer, say) would quietly skew every count.
        if (!answer) throw new GenerateError("the model sent an empty reply", { retry: true });
        modelVersion ??= reply.modelVersion;
        return answer;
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
    for (let run = 1; run <= experiment.runs; run++) {
      log(`${prompt.id}: run ${run} of ${experiment.runs}`);
      replies.push(await ask(prompt.text, prompt.system));
    }
    prompts.push({ ...prompt, hash: hashPrompt(prompt.text), replies });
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
