// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { PROGRESS_KEY } from "../progress/progress-store";
import { TrackCard, type TrackCardView } from "./track-card";

const lesson = (number: number, published: boolean) => ({
  key: `how-ai-works/lesson-${number}`,
  number,
  title: `Lesson title ${number}`,
  href: `/learn/how-ai-works/lesson-${number}`,
  published,
});

/** A track with two modules: the first lesson, then the rest. */
const track = (published: boolean[]): TrackCardView => {
  const lessons = published.map((out, index) => lesson(index + 1, out));
  return {
    slug: "how-ai-works",
    title: "How AI Works",
    description: "What happens inside.",
    level: "Beginner",
    href: "/learn/how-ai-works",
    countLine: `${lessons.length} lessons in 2 modules`,
    modules: [
      { id: "A", title: "Big picture", lessons: lessons.slice(0, 1) },
      { id: "B", title: "Inside", lessons: lessons.slice(1) },
    ],
  };
};

function finish(...numbers: number[]) {
  const lessons = Object.fromEntries(
    numbers.map((number) => [
      `how-ai-works/lesson-${number}`,
      { bestScore: 5, total: 6, attempts: 1, completedAt: "2026-10-28T10:00:00.000Z" },
    ]),
  );
  localStorage.setItem(PROGRESS_KEY, JSON.stringify({ version: 1, lessons }));
}

const href = (name: string | RegExp) => screen.getByRole("link", { name }).getAttribute("href");

afterEach(() => {
  cleanup();
  localStorage.clear();
});

describe("TrackCard", () => {
  it("starts a first visit at the first lesson", () => {
    render(<TrackCard track={track([true, true, false])} />);
    expect(href("Start lesson 1: Lesson title 1")).toBe("/learn/how-ai-works/lesson-1");
    expect(screen.getByRole("progressbar").getAttribute("aria-valuetext")).toBe(
      "0 of 3 lessons done",
    );
  });

  it("links each module and says how much of it is out", () => {
    render(<TrackCard track={track([true, true, false])} />);
    expect(href(/^Big picture ?1 lesson$/)).toBe("/learn/how-ai-works#module-a");
    expect(href(/^Inside ?2 lessons, 1 out$/)).toBe("/learn/how-ai-works#module-b");
    cleanup();
    render(<TrackCard track={track([true, false, false])} />);
    expect(href(/^Inside ?2 lessons, coming soon$/)).toBe("/learn/how-ai-works#module-b");
  });

  it("sends a returning learner to the next lesson", () => {
    finish(1);
    render(<TrackCard track={track([true, true, false])} />);
    expect(href("Continue with lesson 2: Lesson title 2")).toBe("/learn/how-ai-works/lesson-2");
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("1");
  });

  it("offers a review once every lesson that is out is done", () => {
    finish(1, 2);
    render(<TrackCard track={track([true, true, false])} />);
    expect(href("Review the track")).toBe("/learn/how-ai-works");
  });
});
