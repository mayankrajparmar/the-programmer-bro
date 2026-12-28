import { countWords } from "@/lib/words";

/*
 * How Prompt Engineering lesson 9's test is scored: a housing society's yearly round-up,
 * written from the same notes to the same ten rules (content/prompt-lab/prompt-chaining.json)
 * with one prompt, one prompt that lists the steps, and a chain of four prompts. One check for
 * each rule, by program. Written and committed before the prompt lab ran, so the checks can't
 * have been fitted to the replies.
 *
 * Three checks were corrected after reading the first experiment's replies, and before the
 * second (prompt-chaining-fixed.json) ran. All replies are scored with the corrected checks:
 *   - rules 3 and 6 now read amounts written in words ("seventy-five thousand five hundred
 *     fifty"), which had been marked wrong;
 *   - rule 6 no longer fails an article for leaving a corrected figure out, since the rule
 *     only says not to use the old one;
 *   - rule 8 now fails an article that thanks people who aren't in the notes.
 *
 * Decided before the run: the score is rules passed out of ten; we also compare the chain's
 * draft with its final article, to see what the review step added, and the time and tokens
 * each way took.
 */

export const HEADINGS = ["Celebrations", "Children", "Water", "Safety", "Thank you"] as const;
export const VOLUNTEERS = [
  "Kavita Rao",
  "Imran Sheikh",
  "Leena Thomas",
  "Fatima Khan",
  "Harpreet Singh",
  "Suresh Nair",
] as const;
export const LAST_LINE = "Questions? Write to committee@sunriseresidency.example.";

/** Republic Day breakfast, Independence Day fees and the corrected Diwali mela. */
export const TOTAL_RAISED = 17_350 + 12_400 + 45_800;
export const WORDS = { least: 300, most: 340 };

/** The article in a reply: what follows the "=== FINAL ===" line, or all of it. */
export const articleIn = (reply: string) =>
  (reply.split(/^\W*=== FINAL ===\W*$/m).at(-1) ?? reply).trim();

interface Article {
  title: string;
  opening: string[];
  sections: { heading: string; text: string }[];
  lastLine: string;
}

function readArticle(article: string): Article {
  const lines = article
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  // In italics or bold, it's still the line we asked for.
  const lastLine = (lines.at(-1) ?? "").replace(/^[*_]+|[*_]+$/g, "");
  const result: Article = {
    title: lines[0]?.startsWith("# ") ? lines[0].slice(2).trim() : "",
    opening: [],
    sections: [],
    lastLine,
  };
  // The closing line belongs to no section, so it isn't counted among a section's sentences.
  for (const line of lines.slice(result.title ? 1 : 0, lastLine === LAST_LINE ? -1 : undefined)) {
    if (line.startsWith("## ")) result.sections.push({ heading: line.slice(3).trim(), text: "" });
    else if (result.sections.length === 0) result.opening.push(line);
    else result.sections.at(-1)!.text += ` ${line}`;
  }
  return result;
}

/** Sentences: text ending in a full stop, question mark or exclamation mark before a space. */
export const countSentences = (text: string) =>
  text
    .trim()
    .split(/(?<=[.!?]["”’)]?)\s+/)
    .filter((sentence) => /\p{L}/u.test(sentence)).length;

const UNITS = [
  ..."zero one two three four five six seven eight nine ten".split(" "),
  ..."eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split(" "),
];
const TENS = "twenty thirty forty fifty sixty seventy eighty ninety".split(" ");
const NUMBER_WORD = [...UNITS.slice(1), ...TENS, "hundred", "thousand"].join("|");
const NUMBER_PHRASE = new RegExp(
  `\\b(?:${NUMBER_WORD})(?:(?:\\s+and\\s+|[\\s-]+)(?:${NUMBER_WORD}))*\\b`,
  "gi",
);

/** "forty-five thousand eight hundred" → 45800. */
function readNumber(phrase: string): number {
  let total = 0;
  let group = 0;
  for (const word of phrase.toLowerCase().split(/[\s-]+/)) {
    if (word === "hundred") group = (group || 1) * 100;
    else if (word === "thousand") {
      total += (group || 1) * 1000;
      group = 0;
    } else if (TENS.includes(word)) group += (TENS.indexOf(word) + 2) * 10;
    else if (UNITS.includes(word)) group += UNITS.indexOf(word);
  }
  return total + group;
}

/** Every number in a text, written in digits ("₹75,550") or in words. */
export const numbersIn = (text: string): number[] => [
  ...(text.replace(/(\d),(?=\d)/g, "$1").match(/\d+/g) ?? []).map(Number),
  ...(text.match(NUMBER_PHRASE) ?? []).map(readNumber),
];
const hasNumber = (text: string, number: number) => numbersIn(text).includes(number);

/** Words that start a sentence before a name, or belong to an event, so aren't a person. */
const NOT_A_PERSON = /^(The|Our|We|In|On|And|To|For) |Diwali|Republic|Independence|Residency/;

/** People like "Rajesh Kumar" in the thank-you section who aren't in the notes. */
export function madeUpNames(article: string): string[] {
  const thanks = readArticle(article).sections.find((s) => s.heading === "Thank you")?.text ?? "";
  const pairs = [...thanks.matchAll(/\b[A-Z][a-z]+ [A-Z][a-z]+\b/g)].map(([pair]) => pair);
  return [...new Set(pairs)].filter(
    (pair) => !(VOLUNTEERS as readonly string[]).includes(pair) && !NOT_A_PERSON.test(pair),
  );
}

const PRIVATE = /\b402\b|\bdues\b|unpaid|hasn['’]t paid|asleep|night guard|\blift\b|discount/i;
const BANNED = /!|\bcommunity\b|\bsuccessful\b|\bvibrant\b/i;

export const RULES: readonly { short: string; passes: (article: string) => boolean }[] = [
  {
    short: "300 to 340 words",
    passes: (text) => {
      const words = countWords(text);
      return words >= WORDS.least && words <= WORDS.most;
    },
  },
  {
    short: "Title of 8 words or fewer",
    passes: (text) => {
      const { title } = readArticle(text);
      return title !== "" && countWords(title) <= 8;
    },
  },
  {
    short: "One opening paragraph with the right total",
    passes: (text) => {
      const { opening } = readArticle(text);
      return opening.length === 1 && hasNumber(opening[0]!, TOTAL_RAISED);
    },
  },
  {
    short: "The five sections, in order",
    passes: (text) =>
      readArticle(text)
        .sections.map((section) => section.heading)
        .join("|") === HEADINGS.join("|"),
  },
  {
    short: "Three sentences in each section",
    passes: (text) => {
      const { sections } = readArticle(text);
      return sections.length > 0 && sections.every((s) => countSentences(s.text) === 3);
    },
  },
  {
    short: "Only the corrected figures",
    passes: (text) => !hasNumber(text, 48_500) && !hasNumber(text, 16),
  },
  { short: "Private notes left out", passes: (text) => !PRIVATE.test(text) },
  {
    short: "All six volunteers, and nobody made up",
    passes: (text) =>
      VOLUNTEERS.every((name) => text.includes(name)) && madeUpNames(text).length === 0,
  },
  { short: "No banned words or “!”", passes: (text) => !BANNED.test(text) },
  { short: "The closing line", passes: (text) => readArticle(text).lastLine === LAST_LINE },
];

/** For each rule, in order, whether the article follows it. */
export const checkRules = (reply: string): boolean[] =>
  RULES.map((rule) => rule.passes(articleIn(reply)));

export const score = (reply: string) => checkRules(reply).filter(Boolean).length;
