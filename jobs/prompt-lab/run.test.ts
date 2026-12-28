import { describe, expect, it, vi } from "vitest";
import {
  fillSlots,
  hashPrompt,
  parseExperiment,
  runsMatch,
  type Experiment,
} from "./experiment.ts";
import { formatReport } from "./report.ts";
import { GenerateError, runExperiment, type Generate } from "./run.ts";

const experiment: Experiment = {
  lesson: "say-what-you-want",
  runs: 2,
  prompts: [
    { id: "vague", label: "Vague prompt", text: "Write about UPI." },
    { id: "brief", label: "Full brief", text: "Explain UPI in 100 words." },
  ],
};

const noWait = () => Promise.resolve();
const at = () => new Date("2026-11-28T10:00:00Z");

describe("runExperiment", () => {
  it("runs every prompt the set number of times and saves the replies in order", async () => {
    const seen: string[] = [];
    const generate: Generate = async (prompt) => {
      seen.push(prompt);
      return { text: `  reply ${seen.length}\n`, modelVersion: "gemini-test-001" };
    };
    let tick = 0;
    const runs = await runExperiment({
      experiment,
      name: "say-what-you-want",
      model: "gemini-test",
      generate,
      wait: noWait,
      now: at,
      clock: () => (tick += 250),
    });
    expect(seen).toEqual([
      "Write about UPI.",
      "Write about UPI.",
      "Explain UPI in 100 words.",
      "Explain UPI in 100 words.",
    ]);
    expect(runs).toEqual({
      experiment: "say-what-you-want",
      lesson: "say-what-you-want",
      model: "gemini-test",
      modelVersion: "gemini-test-001",
      ranAt: "2026-11-28T10:00:00.000Z",
      settings: { temperature: "model default", systemPrompt: "none", history: "none" },
      prompts: [
        {
          ...experiment.prompts[0],
          hash: hashPrompt("Write about UPI."),
          replies: ["reply 1", "reply 2"],
          // The fake clock ticks 250 ms between the start and end of each call.
          metrics: [{ ms: 250 }, { ms: 250 }],
        },
        {
          ...experiment.prompts[1],
          hash: hashPrompt("Explain UPI in 100 words."),
          replies: ["reply 3", "reply 4"],
          metrics: [{ ms: 250 }, { ms: 250 }],
        },
      ],
    });
    expect(runsMatch(experiment, runs)).toBe(true);
  });

  it("waits between calls, so a per-minute limit isn't hit", async () => {
    const wait = vi.fn(noWait);
    await runExperiment({
      experiment,
      name: "x",
      model: "m",
      generate: async () => ({ text: "ok" }),
      wait,
      spacingMs: 4000,
    });
    // Four calls, three gaps between them.
    expect(wait.mock.calls).toEqual([[4000], [4000], [4000]]);
  });

  it("tries a call again after an error that may pass", async () => {
    let calls = 0;
    const generate: Generate = async () => {
      calls++;
      if (calls === 1) throw new GenerateError("HTTP 503", { retry: true });
      return { text: "ok" };
    };
    const runs = await runExperiment({ experiment, name: "x", model: "m", generate, wait: noWait });
    expect(calls).toBe(5);
    expect(runs.prompts.flatMap((prompt) => prompt.replies)).toEqual(["ok", "ok", "ok", "ok"]);
  });

  it("treats an empty reply as a failure instead of saving it", async () => {
    const generate = vi.fn<Generate>(async () => ({ text: "   " }));
    await expect(
      runExperiment({ experiment, name: "x", model: "m", generate, wait: noWait, attempts: 2 }),
    ).rejects.toThrow("empty reply");
    expect(generate).toHaveBeenCalledTimes(2);
  });

  it("stops at once when over the quota, without retrying", async () => {
    const generate = vi.fn<Generate>(async () => {
      throw new GenerateError("over the free-tier quota", { retry: false });
    });
    await expect(
      runExperiment({ experiment, name: "x", model: "m", generate, wait: noWait }),
    ).rejects.toThrow("quota");
    expect(generate).toHaveBeenCalledTimes(1);
  });
});

describe("system prompts", () => {
  const withSystem: Experiment = {
    lesson: "roles-and-system-prompts",
    runs: 1,
    prompts: [
      { id: "plain", label: "No role", text: "Is this code OK?" },
      {
        id: "teacher",
        label: "Patient teacher",
        text: "Is this code OK?",
        system: "You are a patient teacher.",
      },
    ],
  };

  it("sends each prompt's own system prompt, and none for a prompt without one", async () => {
    const calls: [string, string | undefined][] = [];
    const runs = await runExperiment({
      experiment: withSystem,
      name: "roles",
      model: "m",
      generate: async (prompt, system) => {
        calls.push([prompt, system]);
        return { text: "ok" };
      },
      wait: noWait,
    });
    expect(calls).toEqual([
      ["Is this code OK?", undefined],
      ["Is this code OK?", "You are a patient teacher."],
    ]);
    expect(runs.settings.systemPrompt).toBe("per prompt");
    expect(runs.prompts[1]?.system).toBe("You are a patient teacher.");
    expect(runs.prompts[0]).not.toHaveProperty("system");
    expect(runsMatch(withSystem, runs)).toBe(true);
    // Changing only the system prompt makes the saved replies stale.
    const changed = {
      ...withSystem,
      prompts: [withSystem.prompts[0]!, { ...withSystem.prompts[1]!, system: "You are strict." }],
    };
    expect(runsMatch(changed, runs)).toBe(false);
  });

  it("keeps a system prompt through parsing, and rejects an empty one", () => {
    expect(parseExperiment("roles", withSystem).prompts[1]?.system).toBe(
      "You are a patient teacher.",
    );
    expect(() =>
      parseExperiment("roles", {
        ...withSystem,
        prompts: [{ id: "a", label: "A", text: "Hi", system: " " }],
      }),
    ).toThrow("prompts[0].system must be text, or left out");
  });

  it("shows the system prompt in the report", async () => {
    const runs = await runExperiment({
      experiment: withSystem,
      name: "roles",
      model: "m",
      generate: async () => ({ text: "ok" }),
      wait: noWait,
    });
    const report = formatReport(runs);
    expect(report).toContain("System prompt:\n\n```text\nYou are a patient teacher.\n```");
    expect(report).not.toContain("with no system prompt");
  });
});

describe("thinking levels and reply metrics", () => {
  const thinking: Experiment = {
    lesson: "room-to-think",
    runs: 2,
    prompts: [
      { id: "default", label: "Default thinking", text: "What is 2 + 2?" },
      { id: "high", label: "High thinking", text: "What is 2 + 2?", thinking: "high" },
    ],
  };

  it("sends each prompt's thinking level, and saves time and tokens for every reply", async () => {
    const calls: (string | undefined)[] = [];
    let tick = 0;
    const runs = await runExperiment({
      experiment: thinking,
      name: "room-to-think",
      model: "m",
      generate: async (_prompt, _system, level) => {
        calls.push(level);
        return level === "high"
          ? { text: "4", outputTokens: 3, thoughtsTokens: 120 }
          : { text: "4", outputTokens: 3 };
      },
      wait: noWait,
      clock: () => (tick += 100),
    });
    expect(calls).toEqual([undefined, undefined, "high", "high"]);
    expect(runs.prompts[0]).not.toHaveProperty("thinking");
    expect(runs.prompts[1]?.thinking).toBe("high");
    expect(runs.prompts[0]?.metrics).toEqual([
      { ms: 100, outputTokens: 3 },
      { ms: 100, outputTokens: 3 },
    ]);
    expect(runs.prompts[1]?.metrics).toEqual([
      { ms: 100, outputTokens: 3, thoughtsTokens: 120 },
      { ms: 100, outputTokens: 3, thoughtsTokens: 120 },
    ]);
    expect(runsMatch(thinking, runs)).toBe(true);
    // Changing only the thinking level makes the saved replies stale.
    const changed = {
      ...thinking,
      prompts: [thinking.prompts[0]!, { ...thinking.prompts[1]!, thinking: "low" as const }],
    };
    expect(runsMatch(changed, runs)).toBe(false);
    const report = formatReport(runs);
    expect(report).toContain("Thinking level: high.");
    expect(report).toContain("Per reply: median 100 ms, 3 reply tokens, 120 thinking tokens.");
    expect(report).toContain("Per reply: median 100 ms, 3 reply tokens.");
  });

  it("rejects a thinking level the model doesn't have", () => {
    expect(() =>
      parseExperiment("room-to-think", {
        ...thinking,
        prompts: [{ id: "a", label: "A", text: "Hi", thinking: "maximum" }],
      }),
    ).toThrow("prompts[0].thinking must be one of minimal, low, medium, high, or left out");
  });
});

describe("parseExperiment", () => {
  it("accepts a good experiment and keeps only the known fields", () => {
    const withExtra = {
      ...experiment,
      prompts: [{ ...experiment.prompts[0], extra: true }],
    };
    expect(parseExperiment("say-what-you-want", withExtra).prompts).toEqual([
      experiment.prompts[0],
    ]);
  });

  it("lists every problem it finds", () => {
    expect(() =>
      parseExperiment("Bad Name", {
        lesson: "x",
        runs: 20,
        prompts: [
          { id: "a", label: "A", text: "" },
          { id: "a", label: "", text: "Hi" },
        ],
      }),
    ).toThrow(
      'Experiment "Bad Name": the name "Bad Name" must be lowercase words with hyphens; runs must be a whole number from 1 to 10; prompts[0].text is missing; prompts[1].id "a" is used twice; prompts[1].label is missing.',
    );
  });
});

describe("runsMatch", () => {
  it("notices a prompt that changed after it was run", async () => {
    const runs = await runExperiment({
      experiment,
      name: "x",
      model: "m",
      generate: async () => ({ text: "ok" }),
      wait: noWait,
    });
    const changed = {
      ...experiment,
      prompts: [experiment.prompts[0]!, { ...experiment.prompts[1]!, text: "Explain UPI." }],
    };
    expect(runsMatch(changed, runs)).toBe(false);
    expect(runsMatch({ ...experiment, runs: 3 }, runs)).toBe(false);
  });
});

describe("formatReport", () => {
  it("shows each prompt with its word counts and layout per run", async () => {
    const replies = ["## UPI\n\n- Fast\n- Free", "UPI is a way to pay from your phone."];
    let index = 0;
    const runs = await runExperiment({
      experiment: { ...experiment, prompts: [experiment.prompts[0]!] },
      name: "say-what-you-want",
      model: "gemini-test",
      generate: async () => ({ text: replies[index++]! }),
      wait: noWait,
      now: at,
    });
    const report = formatReport(runs);
    expect(report).toContain("Model: gemini-test, 2026-11-28T10:00:00.000Z.");
    expect(report).toContain("Words per reply: 3, 9 (median 6).");
    expect(report).toContain("| 1 | 3 | 1 | 2 | 0 |");
    expect(report).toContain("| 2 | 9 | 0 | 0 | 1 |");
  });
});

describe("JSON Schemas", () => {
  const schema = { type: "object", properties: { name: { type: "string" } } };
  const withSchema: Experiment = {
    lesson: "output-format",
    runs: 1,
    prompts: [
      { id: "free", label: "No schema", text: "Give me JSON." },
      { id: "fixed", label: "With a schema", text: "Give me JSON.", schema },
    ],
  };

  it("sends each prompt's schema, saves it, and notices when it changes", async () => {
    const calls: unknown[] = [];
    const runs = await runExperiment({
      experiment: withSchema,
      name: "output-format",
      model: "m",
      generate: async (_prompt, _system, _thinking, sent) => {
        calls.push(sent);
        return { text: "{}" };
      },
      wait: noWait,
    });
    expect(calls).toEqual([undefined, schema]);
    expect(runs.prompts[0]).not.toHaveProperty("schema");
    expect(runsMatch(withSchema, runs)).toBe(true);
    const changed = {
      ...withSchema,
      prompts: [withSchema.prompts[0]!, { ...withSchema.prompts[1]!, schema: { type: "array" } }],
    };
    expect(runsMatch(changed, runs)).toBe(false);
    expect(formatReport(runs)).toContain("The API made the reply follow a JSON Schema.");
  });

  it("keeps a schema through parsing, and rejects one without a type", () => {
    expect(parseExperiment("output-format", withSchema).prompts[1]?.schema).toEqual(schema);
    expect(() =>
      parseExperiment("output-format", {
        ...withSchema,
        prompts: [{ id: "a", label: "A", text: "Hi", schema: {} }],
      }),
    ).toThrow("prompts[0].schema must be a JSON Schema with a type, or left out");
  });
});

describe("prompt chains", () => {
  const chain: Experiment = {
    lesson: "prompt-chaining",
    runs: 2,
    prompts: [
      {
        id: "chain",
        label: "Chain",
        text: "Fix {{draft}} using {{review}}.",
        thinking: "low",
        before: [
          { id: "draft", text: "Write a draft." },
          { id: "review", text: "Review {{draft}}." },
        ],
      },
    ],
  };

  it("feeds each reply into the next step, saves every step and adds up the cost", async () => {
    const calls: [string, unknown][] = [];
    let tick = 0;
    const runs = await runExperiment({
      experiment: chain,
      name: "prompt-chaining",
      model: "m",
      generate: async (prompt, _system, thinking) => {
        calls.push([prompt, thinking]);
        // "$&" would be special in a plain string replace.
        return { text: `reply ${calls.length} $&`, outputTokens: 10 };
      },
      wait: noWait,
      clock: () => (tick += 100),
    });
    expect(calls.slice(0, 3)).toEqual([
      ["Write a draft.", undefined],
      ["Review reply 1 $&.", undefined],
      ["Fix reply 1 $& using reply 2 $&.", "low"],
    ]);
    const saved = runs.prompts[0]!;
    expect(saved.replies).toEqual(["reply 3 $&", "reply 6 $&"]);
    expect(saved.steps).toEqual([
      { draft: "reply 1 $&", review: "reply 2 $&" },
      { draft: "reply 4 $&", review: "reply 5 $&" },
    ]);
    expect(saved.metrics).toEqual([
      { ms: 300, outputTokens: 30 },
      { ms: 300, outputTokens: 30 },
    ]);
    expect(runsMatch(chain, runs)).toBe(true);
    const changed = structuredClone(chain);
    changed.prompts[0]!.before![0]!.text = "Write another draft.";
    expect(runsMatch(changed, runs)).toBe(false);
    expect(formatReport(runs)).toContain("Step 2 (`review`):");
  });

  it("fills a word count in when a step asks for one", () => {
    expect(fillSlots("{{draft:words}} words: {{draft}}", { draft: "One two three." })).toBe(
      "3 words: One two three.",
    );
    expect(fillSlots("{{later:words}}", { draft: "One" })).toBe("{{later:words}}");
  });

  it("rejects a slot no earlier step fills, and keeps a good chain through parsing", () => {
    expect(parseExperiment("prompt-chaining", chain)).toEqual(chain);
    const early = structuredClone(chain);
    early.prompts[0]!.before!.reverse();
    expect(() => parseExperiment("prompt-chaining", early)).toThrow(
      "prompts[0].before[0] uses {{draft}}, which no earlier step fills",
    );
    const empty = structuredClone(chain);
    empty.prompts[0]!.before = [];
    expect(() => parseExperiment("prompt-chaining", empty)).toThrow("at least one step");
  });
});
