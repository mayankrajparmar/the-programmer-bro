import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { LAB_DIR, loadExperiment, runsMatch, runsPath, type SavedRuns } from "./experiment.ts";

/*
 * Every experiment in content/prompt-lab/ must be valid and belong to a lesson, and its saved
 * replies, once run, must still match its prompts. If a prompt is edited after it was run,
 * this fails until the prompt lab is run again, so a lesson never quotes stale replies.
 */

const files = existsSync(LAB_DIR) ? readdirSync(LAB_DIR) : [];
const names = files
  .filter((file) => file.endsWith(".json") && !file.endsWith(".runs.json"))
  .map((file) => file.replace(/\.json$/, ""));

const lessonSlugs = (() => {
  const learn = join(import.meta.dirname, "../../content/learn");
  return readdirSync(learn).flatMap((track) => {
    const plan = join(learn, track, "track.json");
    if (!existsSync(plan)) return [];
    const { modules } = JSON.parse(readFileSync(plan, "utf8")) as {
      modules: { lessons: { slug: string }[] }[];
    };
    return modules.flatMap((module) => module.lessons.map((lesson) => lesson.slug));
  });
})();

describe("saved prompt-lab runs", () => {
  it("has no saved runs without an experiment", () => {
    for (const file of files.filter((name) => name.endsWith(".runs.json"))) {
      expect(names, file).toContain(file.replace(/\.runs\.json$/, ""));
    }
  });

  it.each(names.length ? names : ["(none yet)"])("keeps %s valid and up to date", (name) => {
    if (name === "(none yet)") return;
    const experiment = loadExperiment(name);
    expect(lessonSlugs, `lesson of ${name}`).toContain(experiment.lesson);
    if (!existsSync(runsPath(name))) return; // not run yet
    const saved = JSON.parse(readFileSync(runsPath(name), "utf8")) as SavedRuns;
    expect(saved.experiment).toBe(name);
    expect(runsMatch(experiment, saved), `${name}: run the prompt lab again`).toBe(true);
    expect(saved.prompts.flatMap((prompt) => prompt.replies).every((reply) => reply.trim())).toBe(
      true,
    );
  });
});
