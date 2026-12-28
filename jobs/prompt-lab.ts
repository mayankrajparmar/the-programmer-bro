/**
 * The prompt lab: runs one lesson's prompts on a real model several times and saves every
 * reply, so Prompt Engineering lessons show real results that tests can recount.
 * GitHub Actions runs it when started by hand (.github/workflows/prompt-lab.yml).
 *
 *   node jobs/prompt-lab.ts say-what-you-want            run content/prompt-lab/say-what-you-want.json
 *                                                        and save say-what-you-want.runs.json
 *   node jobs/prompt-lab.ts say-what-you-want --dry-run  check the experiment and show the plan,
 *                                                        without calling a model or saving
 *
 * Environment: GEMINI_API_KEY, and optionally GEMINI_MODEL (default gemini-3.5-flash-lite).
 */
import { appendFileSync, writeFileSync } from "node:fs";
import { relative } from "node:path";
import { parseArgs } from "node:util";
import { DEFAULT_GEMINI_MODEL } from "./news/gemini.ts";
import { loadExperiment, runsPath } from "./prompt-lab/experiment.ts";
import { createGeminiGenerate } from "./prompt-lab/gemini.ts";
import { formatReport } from "./prompt-lab/report.ts";
import { runExperiment } from "./prompt-lab/run.ts";

const { values: args, positionals } = parseArgs({
  allowPositionals: true,
  options: { "dry-run": { type: "boolean", default: false } },
});

function stop(message: string): never {
  console.error(message);
  process.exit(1);
}

const name = positionals[0];
if (!name || positionals.length > 1)
  stop("Usage: node jobs/prompt-lab.ts <experiment> [--dry-run]");

let experiment;
try {
  experiment = loadExperiment(name);
} catch (error) {
  stop((error as Error).message);
}

const model = process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL;
const calls =
  experiment.runs *
  experiment.prompts.reduce((sum, prompt) => sum + 1 + (prompt.before?.length ?? 0), 0);
console.log(
  `${name}: ${experiment.prompts.length} prompts × ${experiment.runs} runs = ${calls} calls to ${model}.`,
);

if (args["dry-run"]) {
  for (const prompt of experiment.prompts) {
    console.log(`\n[${prompt.id}] ${prompt.label}`);
    for (const step of prompt.before ?? []) console.log(`\n(${step.id})\n${step.text}`);
    console.log(`\n${prompt.text}`);
  }
  console.log("\nDry run: no model was called and nothing was saved.");
  process.exit(0);
}

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) stop("Missing GEMINI_API_KEY. Add it as a GitHub Actions secret.");

try {
  const runs = await runExperiment({
    experiment,
    name,
    model,
    generate: createGeminiGenerate({ apiKey, model }),
    log: (line) => console.log(line),
  });
  const path = runsPath(name);
  writeFileSync(path, `${JSON.stringify(runs, null, 2)}\n`);
  const report = formatReport(runs);
  console.log(`\nSaved ${relative(process.cwd(), path)}.\n\n${report}`);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, report);
} catch (error) {
  // Nothing is saved after a failure, so a lesson never counts a half-finished run.
  stop(`Stopped, and saved nothing: ${(error as Error).message}`);
}
