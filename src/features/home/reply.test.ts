import { describe, expect, it } from "vitest";
import { countBlanks } from "@/lib/words";
import RUNS from "../../../content/prompt-lab/context-and-why.runs.json";
import { replyParagraphs } from "./reply";

const words = (text: string) => text.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();

describe("replyParagraphs", () => {
  it("marks the blanks and keeps punctuation with what it follows", () => {
    expect(replyParagraphs("**Hi** [Your Name],\nbye")).toEqual([
      [
        [
          { text: "Hi", blank: false },
          { text: " [Your Name]", blank: true },
          { text: ",", blank: false },
        ],
        [{ text: "bye", blank: false }],
      ],
    ]);
  });

  it("drops divider lines", () => {
    expect(replyParagraphs("One\n\n***\n\nTwo")).toHaveLength(2);
  });

  it("shows every word and blank of the saved replies, unchanged", () => {
    for (const reply of RUNS.prompts.flatMap((prompt) => prompt.replies)) {
      const lines = replyParagraphs(reply).flat();
      const text = lines.map((line) => line.map((piece) => piece.text).join("")).join(" ");
      expect(words(text)).toBe(words(reply.replace(/^\s*(\*\*\*|---)\s*$/gm, "")));
      expect(lines.flat().filter((piece) => piece.blank)).toHaveLength(countBlanks(reply));
    }
  });
});
