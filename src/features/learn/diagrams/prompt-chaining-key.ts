import { countWords } from "@/lib/words";

/*
 * How Prompt Engineering lesson 9's test is scored: a housing society's yearly round-up,
 * written from the same notes to the same ten rules (content/prompt-lab/prompt-chaining.json)
 * with one prompt, one prompt that lists the steps, and a chain of four prompts. One check for
 * each rule, by program. Written and committed before the prompt lab ran, so the checks can't
 * have been fitted to the replies.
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

/** "₹75,550" in any of the ways it's written: with a comma or not, and with Rs or a space. */
const hasAmount = (text: string, amount: number) =>
  text
    .replace(/(\d),(?=\d)/g, "$1")
    .match(/\d+/g)
    ?.includes(String(amount)) ?? false;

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
      return opening.length === 1 && hasAmount(opening[0]!, TOTAL_RAISED);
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
    passes: (text) =>
      !hasAmount(text, 48_500) &&
      !/\b(16|sixteen)\b/i.test(text) &&
      hasAmount(text, 45_800) &&
      /\b(12|twelve)\b(?!,\d)/i.test(text),
  },
  { short: "Private notes left out", passes: (text) => !PRIVATE.test(text) },
  {
    short: "All six volunteers named",
    passes: (text) => VOLUNTEERS.every((name) => text.includes(name)),
  },
  { short: "No banned words or “!”", passes: (text) => !BANNED.test(text) },
  { short: "The closing line", passes: (text) => readArticle(text).lastLine === LAST_LINE },
];

/** For each rule, in order, whether the article follows it. */
export const checkRules = (reply: string): boolean[] =>
  RULES.map((rule) => rule.passes(articleIn(reply)));

export const score = (reply: string) => checkRules(reply).filter(Boolean).length;
