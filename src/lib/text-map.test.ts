import { describe, expect, it } from "vitest";
import { buildTextMap, meaningfulStems, proseOnly, searchTextMap, stem } from "./text-map";

const text = (title: string, body: string, questions: string[] = []) => ({
  title,
  summary: title,
  questions,
  body,
});

const TEXTS = [
  text("Tokens", "A token is a chunk of text. Models read tokens, and tokens set the price."),
  text("Token prices", "Every token has a price. Long text means more tokens and a higher price."),
  text("Cooking rice", "Wash the rice, boil the water, then cook the rice slowly.", [
    "How do I make dinner?",
  ]),
  text("Cooking dal with turmeric", "Wash the dal, boil the water and cook it slowly."),
];

describe("stem", () => {
  it.each([
    ["tokens", "token"],
    ["training", "train"],
    ["trained", "train"],
    ["hallucination", "hallucinate"],
    ["running", "run"],
    ["companies", "company"],
    ["shorter", "short"],
  ])("meets %s and %s at one stem", (a, b) => {
    expect(stem(a)).toBe(stem(b));
  });

  it("leaves short words and double-s endings alone", () => {
    expect(stem("bias")).toBe("bias");
    expect(stem("process")).toBe("process");
  });
});

describe("meaningfulStems", () => {
  it("drops the words that don't say what a text is about", () => {
    expect(meaningfulStems("What is a token, and why don't I see it?")).toEqual(["token"]);
  });

  it("reads a saying as the word it stands for", () => {
    expect(meaningfulStems("Why does AI make things up?")).toEqual([stem("hallucinate")]);
  });
});

describe("proseOnly", () => {
  it("drops code, components and link addresses but keeps the words", () => {
    const prose = proseOnly(
      "Read `const x` [the docs](https://a.dev/zebra)\n<Quiz id='yak' /> now",
    );
    expect(prose).toContain("the docs");
    expect(prose).not.toMatch(/const|zebra|yak/);
  });
});

describe("buildTextMap", () => {
  const map = buildTextMap(TEXTS);
  const apart = (a: number, b: number) =>
    Math.hypot(...map.points[a]!.map((value, axis) => value - map.points[b]![axis]!));

  it("puts texts on one subject nearer each other than texts on another", () => {
    expect(apart(0, 1)).toBeLessThan(apart(0, 2));
    expect(apart(2, 3)).toBeLessThan(apart(1, 3));
  });

  it("links each text to its nearest", () => {
    expect(map.links).toContainEqual([0, 1]);
    expect(map.links).toContainEqual([2, 3]);
  });

  it("draws the same map every time", () => {
    expect(buildTextMap(TEXTS)).toEqual(map);
  });

  it("copes with no texts and with one", () => {
    expect(buildTextMap([]).points).toEqual([]);
    expect(buildTextMap(TEXTS.slice(0, 1)).points).toHaveLength(1);
  });
});

describe("searchTextMap", () => {
  const { index } = buildTextMap(TEXTS);
  const best = (question: string) => searchTextMap(index, question)[0]?.text;

  it("finds the text a question is about", () => {
    expect(best("how do I cook rice")).toBe(2);
    expect(best("turmeric")).toBe(3);
  });

  it("finds a text by a question it answers, in words its body doesn't use", () => {
    expect(best("dinner")).toBe(2);
  });

  it("matches a last word that is still being typed", () => {
    expect(best("turme")).toBe(3);
  });

  it("finds nothing when no word is known", () => {
    expect(searchTextMap(index, "astronomy")).toEqual([]);
    expect(searchTextMap(index, "why is it?")).toEqual([]);
    expect(searchTextMap(index, "constructor")).toEqual([]);
  });
});
