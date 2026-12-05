import { describe, expect, it } from "vitest";
import { countBlanks, countWords, median, replyShape } from "./words";

describe("countWords", () => {
  it("counts words as a reader would, without markup", () => {
    expect(countWords("UPI is fast.")).toBe(3);
    expect(countWords("## What is UPI?\n\n- **Fast:** money moves in seconds")).toBe(8);
    expect(countWords("It costs ₹10,000 — or nothing at all.")).toBe(7);
    expect(countWords("1. Open the app\n2) Scan")).toBe(4);
    expect(countWords("")).toBe(0);
    expect(countWords("   \n  ")).toBe(0);
  });

  it("treats hyphenated words and apostrophes as one word", () => {
    expect(countWords("It's a real-time system")).toBe(4);
  });
});

describe("replyShape", () => {
  it("finds headings, list items and paragraphs", () => {
    const reply = [
      "## UPI",
      "",
      "UPI lets you pay from your phone.",
      "",
      "**Why people use it**",
      "",
      "- It's fast",
      "- It's free",
      "",
      "---",
      "",
      "That's the short version.",
    ].join("\n");
    expect(replyShape(reply)).toEqual({ headings: 2, listItems: 2, paragraphs: 2 });
  });

  it("calls plain prose one paragraph with no headings or lists", () => {
    expect(replyShape("One paragraph of plain text.")).toEqual({
      headings: 0,
      listItems: 0,
      paragraphs: 1,
    });
  });
});

describe("median", () => {
  it("takes the middle value, or the mean of the middle two", () => {
    expect(median([5, 1, 3])).toBe(3);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBeNaN();
  });
});

describe("countBlanks", () => {
  it("counts bracketed blanks, but not links", () => {
    expect(countBlanks("Hi [Manager's Name], from [Start Date] to [End Date].")).toBe(3);
    expect(countBlanks("See [the guide](https://example.com) for more.")).toBe(0);
    expect(countBlanks("No blanks here.")).toBe(0);
  });
});
