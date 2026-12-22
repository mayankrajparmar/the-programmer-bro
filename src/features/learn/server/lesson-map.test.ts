import { describe, expect, it } from "vitest";
import { searchTextMap } from "@/lib/text-map";
import { getLessonQuestions, getPublishedLessons } from "./content";
import { getLessonMap, getLessonSearchIndex } from "./lesson-map";

describe("the lesson map", () => {
  const map = getLessonMap();
  const index = getLessonSearchIndex();
  const ask = (question: string) =>
    searchTextMap(index, question).map(({ text }) => map.lessons[text]!.href.split("/").at(-1));

  it("places every published lesson of every track", () => {
    expect(map.lessons.map((lesson) => lesson.href)).toEqual(
      getPublishedLessons().map((lesson) => lesson.href),
    );
    expect(map.tracks.map((track) => track.title)).toEqual(["How AI Works", "Prompt Engineering"]);
    for (const { point } of map.lessons) expect(Math.hypot(...point)).toBeLessThanOrEqual(1.01);
  });

  it("keeps lessons far enough apart to tell them from each other", () => {
    for (const [i, a] of map.lessons.entries()) {
      for (const b of map.lessons.slice(i + 1)) {
        expect(Math.hypot(...a.point.map((v, axis) => v - b.point[axis]!))).toBeGreaterThan(0.15);
      }
    }
  });

  it.each([
    ["Why does AI make things up?", "search-vs-llm"],
    ["How does it choose the next word?", "next-word"],
    ["How do I write a good prompt?", "say-what-you-want"],
    ["Should I give examples in my prompt?", "examples"],
    ["why is chatgpt confidently wrong", "search-vs-llm"],
    ["how does chatgpt pick words", "next-word"],
    ["does chatgpt think like a human", "can-ai-reason"],
    ["how do they train these models", "how-models-learn"],
    ["chat with my pdf", "rag"],
    ["neurons", "neural-networks"],
    ["is my chat private", "responsible-ai"],
    ["can it look at a photo", "multimodal-and-agents"],
    ["few shot", "examples"],
    ["make the answer short", "say-what-you-want"],
    ["write a mail to my boss", "context-and-why"],
    ["act as a senior developer", "roles-and-system-prompts"],
    ["same question different answers", "what-is-a-prompt"],
  ])("answers “%s” with %s among the lessons it shows", (question, slug) => {
    // Not "first": every new lesson shifts the order a little, and that's fine.
    expect(ask(question)).toContain(slug);
  });

  it("finds each lesson by the questions written for it", () => {
    const missed: string[] = [];
    let first = 0;
    let total = 0;
    for (const lesson of getPublishedLessons()) {
      for (const question of getLessonQuestions()[`${lesson.trackSlug}/${lesson.slug}`] ?? []) {
        const found = searchTextMap(index, question).map(({ text }) => map.lessons[text]!.href);
        total += 1;
        if (found[0] === lesson.href) first += 1;
        if (!found.includes(lesson.href)) missed.push(`${question} (${lesson.slug})`);
      }
    }
    expect(missed).toEqual([]);
    expect(first / total).toBeGreaterThan(0.9);
  });

  it("finds nothing for a question no lesson covers", () => {
    expect(ask("pizza")).toEqual([]);
    expect(ask("best biryani recipe")).toEqual([]);
    expect(ask("")).toEqual([]);
  });

  it("stays small enough to fetch while someone starts typing", () => {
    expect(JSON.stringify(index).length).toBeLessThan(80_000);
  });
});
