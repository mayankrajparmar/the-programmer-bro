import FIRST_RUNS from "../../../../content/prompt-lab/prompt-chaining.runs.json";
import FIXED_RUNS from "../../../../content/prompt-lab/prompt-chaining-fixed.runs.json";
import { countWords, median } from "@/lib/words";
import { cn } from "@/lib/utils";
import { Flow, flowMarkdown, type FlowStage } from "./flow";
import { articleIn, checkRules, RULES, score, WORDS } from "./prompt-chaining-key";
import { ranOnDate } from "./prompt-runs";
import { secondsText } from "./room-to-think";

/*
 * Prompt Engineering lesson 9's figures, from real articles the prompt lab saved: a housing
 * society's newsletter written with one prompt, one prompt that lists the steps and a chain
 * (prompt-chaining.runs.json), then with a shorter chain and a repaired one
 * (prompt-chaining-fixed.runs.json), ten runs each. The ten checks are in
 * prompt-chaining-key.ts. Every number is worked out here from the saved text.
 */

export { FIRST_RUNS, FIXED_RUNS };

export const ranOn = ranOnDate(FIRST_RUNS);

export type ChainId = "one" | "steps-in-one" | "chain" | "draft-then-fix" | "chain-fixed";

interface SavedChainPrompt {
  id: string;
  text: string;
  before?: { id: string; text: string }[];
  replies: string[];
  metrics: { ms: number }[];
  steps?: Record<string, string>[];
}

export const chainRun = (id: ChainId): SavedChainPrompt => {
  const found = ([...FIRST_RUNS.prompts, ...FIXED_RUNS.prompts] as SavedChainPrompt[]).find(
    (entry) => entry.id === id,
  );
  if (!found) throw new Error(`The saved runs have no "${id}" prompt.`);
  return found;
};

/** One earlier step's ten replies, like the chain's drafts. */
export const stepReplies = (id: ChainId, step: string): string[] =>
  (chainRun(id).steps ?? []).map((steps) => {
    const reply = steps[step];
    if (!reply) throw new Error(`"${id}" has no "${step}" step.`);
    return reply;
  });

export const articleWords = (reply: string) => countWords(articleIn(reply));

const ruleIndex = (short: string) => RULES.findIndex((rule) => rule.short.startsWith(short));
const LENGTH = ruleIndex("300 to 340");
const PEOPLE = ruleIndex("All six volunteers");

/** Everything Figure 3 says about ten articles, whether final ones or drafts. */
export function articleStats(replies: readonly string[]) {
  const checks = replies.map(checkRules);
  const passing = (rule: number) => checks.filter((check) => check[rule]).length;
  return {
    runs: replies.length,
    averageRules: replies.reduce((sum, reply) => sum + score(reply), 0) / replies.length,
    rightPeople: passing(PEOPLE),
    rightLength: passing(LENGTH),
    /** For each of the ten rules, how many of the articles follow it. */
    byRule: RULES.map((_, rule) => passing(rule)),
    medianWords: Math.round(median(replies.map(articleWords))),
  };
}

export const medianSeconds = (id: ChainId) =>
  median(chainRun(id).metrics.map((metric) => metric.ms)) / 1000;

/** Figure 1: what goes into each step of the chain, and what comes out. */
export const CHAIN_STAGES: readonly FlowStage[] = [
  {
    name: "Outline",
    detail: "Give it your notes and rules, and ask for a plan, not the article.",
    result: "Which facts go in which section. Correct it before you go on.",
  },
  {
    name: "Draft",
    detail: "Give it the notes, the rules and the outline, and ask for the article.",
    result: "A first version.",
  },
  {
    name: "Review",
    detail:
      "Give it the notes, the rules and the draft, and ask what breaks a rule. Say not to rewrite it yet.",
    result: "A list of problems. Check it, and add anything it missed.",
  },
  {
    name: "Fix",
    detail:
      "Give it the notes, the rules, the draft and the review, and ask it to fix only those problems.",
    result: "The final article.",
  },
];

export function ChainStepsDiagram() {
  return <Flow label="A chain of four prompts" stages={CHAIN_STAGES} />;
}

/** The word count a review gave for a draft: the last "N words" in what it says on rule 1. */
export function claimedWords(review: string): number {
  const rule = review.split(/\n(?=\W*(?:\*\*)?(?:Rule\s+)?2\b)/i)[0]!;
  const claims = [...rule.matchAll(/(\d{3})\s+words(?!\s+minimum)/gi)]
    .map((match) => Number(match[1]))
    // The rule itself, "300 to 340 words", isn't a count.
    .filter((words) => words !== WORDS.least && words !== WORDS.most);
  const last = claims.at(-1);
  if (last === undefined) throw new Error(`No word count in: ${rule}`);
  return last;
}

/** Figure 2's rows: each draft's real length and the one the review step gave. */
export const REVIEW_COUNTS = stepReplies("chain", "draft").map((draft, index) => ({
  run: index + 1,
  really: countWords(draft),
  said: claimedWords(stepReplies("chain", "review")[index]!),
}));

const SCALE = { from: 100, to: 350 };
const along = (words: number) => `${((words - SCALE.from) / (SCALE.to - SCALE.from)) * 100}%`;

/** Figure 2: a line from each draft's real word count to the count its review gave. */
export function ReviewCountsDiagram() {
  return (
    <div className="grid gap-3 rounded-md border border-border bg-surface-raised p-4 text-small">
      <ul aria-label="Key" className="m-0 flex list-none flex-wrap gap-x-5 gap-y-1 p-0">
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="size-3 rounded-pill bg-amber" />
          Really
        </li>
        <li className="flex items-center gap-2">
          <span aria-hidden="true" className="size-3 rounded-pill border-2 border-text" />
          The review said
        </li>
        <li className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="h-3 w-5 rounded-sm border border-border-strong bg-surface"
          />
          What the rule asked for
        </li>
      </ul>
      <ol aria-label="Word counts, draft by draft" className="m-0 grid list-none gap-1 p-0">
        {REVIEW_COUNTS.map(({ run, really, said }) => (
          <li key={run} className="grid grid-cols-[1fr_auto] items-center gap-x-4">
            <span aria-hidden="true" className="relative mx-2 h-7">
              <span
                className="absolute inset-y-0 border-x border-border-strong bg-surface"
                style={{
                  left: along(WORDS.least),
                  width: `calc(${along(WORDS.most)} - ${along(WORDS.least)})`,
                }}
              />
              <span className="absolute inset-x-0 top-1/2 h-px bg-border" />
              <span
                className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-amber"
                style={{
                  left: along(Math.min(really, said)),
                  width: `calc(${along(Math.max(really, said))} - ${along(Math.min(really, said))})`,
                }}
              />
              <span
                className="absolute top-1/2 size-3 -translate-1/2 rounded-pill bg-amber"
                style={{ left: along(really) }}
              />
              <span
                className="absolute top-1/2 size-3 -translate-1/2 rounded-pill border-2 border-text bg-surface-raised"
                style={{ left: along(said) }}
              />
            </span>
            <span className="font-mono text-code-small">
              <span className="sr-only">Draft {run}: really </span>
              {really}
              <span aria-hidden="true"> → </span>
              <span className="sr-only"> words, the review said </span>
              {said}
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

const WAYS: readonly { id: ChainId; label: string; detail: string; highlight?: boolean }[] = [
  { id: "one", label: "One prompt", detail: "Notes, rules, “write it”" },
  {
    id: "steps-in-one",
    label: "One prompt, listing the steps",
    detail: "All four steps in one reply",
  },
  { id: "chain", label: "First chain", detail: "Outline, draft, review, fix" },
  {
    id: "draft-then-fix",
    label: "Short chain",
    detail: "Draft, then check and fix, with the notes and a real word count",
  },
  {
    id: "chain-fixed",
    label: "Repaired chain",
    detail: "All four steps, with the notes and a real word count",
    highlight: true,
  },
];

const wayStats = (id: ChainId) => {
  const stats = articleStats(chainRun(id).replies);
  return [
    { name: "Rules followed", value: `${stats.averageRules.toFixed(1)} of ${RULES.length}` },
    { name: "Right people", value: `${stats.rightPeople} of ${stats.runs}` },
    { name: "Right length", value: `${stats.rightLength} of ${stats.runs}` },
    { name: "Median time", value: secondsText(medianSeconds(id)) },
  ];
};

/** Figure 3: how the articles from each of the five ways did. */
export function ChainResultsDiagram() {
  return (
    <ul aria-label="Five ways to get the article" className="m-0 grid list-none gap-3 p-0">
      {WAYS.map(({ id, label, detail, highlight }) => (
        <li
          key={id}
          className={cn(
            "grid gap-3 rounded-md border bg-surface-raised p-4",
            highlight ? "border-amber" : "border-border",
          )}
        >
          <div className="grid gap-0.5">
            <h3 className="m-0 font-display text-label">{label}</h3>
            <p className="m-0 text-small text-text-muted">{detail}</p>
          </div>
          <dl className="m-0 grid grid-cols-2 gap-x-4 gap-y-2 text-small sm:grid-cols-4">
            {wayStats(id).map(({ name, value }) => (
              <div key={name} className="grid gap-0.5">
                <dt className="text-caption text-text-muted">{name}</dt>
                <dd className="m-0 font-mono text-code-small">{value}</dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ul>
  );
}

/** The figures as text, for the Markdown copy of the lesson (llms-full.txt). */
export const chainStepsMarkdown = flowMarkdown(CHAIN_STAGES);

export const reviewCountsMarkdown = [
  "| Draft | Words, really | Words, the review said |",
  "| ---: | ---: | ---: |",
  ...REVIEW_COUNTS.map(({ run, really, said }) => `| ${run} | ${really} | ${said} |`),
].join("\n");

export const chainResultsMarkdown = [
  `| Way | ${wayStats("one")
    .map(({ name }) => name)
    .join(" | ")} |`,
  "| --- | ---: | ---: | ---: | ---: |",
  ...WAYS.map(
    ({ id, label, detail }) =>
      `| ${label} (${detail.charAt(0).toLowerCase()}${detail.slice(1)}) | ${wayStats(id)
        .map(({ value }) => value)
        .join(" | ")} |`,
  ),
].join("\n");
