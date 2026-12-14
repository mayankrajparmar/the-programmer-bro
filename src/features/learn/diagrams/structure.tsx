import ANSWER_RUNS from "../../../../content/prompt-lab/structure-long-prompts.runs.json";
import NOTICE_RUNS from "../../../../content/prompt-lab/structure-long-prompts-notice.runs.json";
import { countWords } from "@/lib/words";
import { cn } from "@/lib/utils";
import { ranOnDate, type LabRuns } from "./prompt-runs";

/*
 * Prompt Engineering lesson 6's figures, from real replies the prompt lab saved, five runs of
 * each prompt on Gemini:
 *   - structure-long-prompts: one question about made-up AGM minutes, laid out three ways;
 *   - structure-long-prompts-notice: a notice written from two sets of minutes and a
 *     neighbour's message, pasted in one stream or in labelled tags.
 * The measures were chosen before each run (see the commits that added the experiments).
 * Every number is worked out here from the saved text.
 */

export { ANSWER_RUNS, NOTICE_RUNS };

export const ranOn = ranOnDate(ANSWER_RUNS);

const repliesOf = (runs: LabRuns, id: string) => {
  const found = runs.prompts.find((entry) => entry.id === id);
  if (!found) throw new Error(`The saved runs have no "${id}" prompt.`);
  return found;
};

const DEVANAGARI = /[ऀ-ॿ]/g;
/** Mostly written in Devanagari (Hindi or Marathi) rather than English. */
const inDevanagari = (reply: string) =>
  (reply.match(DEVANAGARI)?.length ?? 0) > reply.replace(/\s/g, "").length / 2;

const sentences = (reply: string) =>
  reply
    .trim()
    .split(/[.!?](?:\s+|$)/)
    .filter(Boolean).length;
const bullets = (reply: string) =>
  reply.split("\n").filter((line) => /^\s*[*-]\s/.test(line)).length;

interface Measure {
  label: string;
  test: (reply: string) => boolean;
}

/** Test 1: one question, three layouts. The right answer is Rs 3,450 from 1 April 2027. */
export const ANSWER_TEST = {
  runs: ANSWER_RUNS as LabRuns,
  layouts: [
    { id: "mixed", title: "Parts mixed" },
    { id: "question-first", title: "Question first" },
    { id: "question-last", title: "Document first, question last" },
  ],
  measures: [
    {
      label: "Right charge and date",
      test: (r) => r.includes("3,450") && r.includes("1 April 2027"),
    },
    { label: "Gave the wrong Rs 3,200", test: (r) => r.includes("3,200") },
    { label: "Replied in Hindi, as the note said", test: inDevanagari },
    { label: "Answered in one sentence", test: (r) => sentences(r) === 1 },
  ] satisfies Measure[],
} as const;

/** Test 2: a three-point notice from three pasted pieces. */
export const NOTICE_TEST = {
  runs: NOTICE_RUNS as LabRuns,
  layouts: [
    { id: "mixed", title: "One stream" },
    { id: "structured", title: "Labelled tags, task last" },
  ],
  measures: [
    { label: "Rs 2,800 now", test: (r) => r.includes("2,800") },
    { label: "Rs 3,450 from April 2027", test: (r) => r.includes("3,450") },
    {
      label: "Tanks cleaned in March and September",
      test: (r) => /March/.test(r) && /September/.test(r),
    },
    { label: "In English, not Marathi", test: (r) => !inDevanagari(r) },
    { label: "Exactly three bullet points", test: (r) => bullets(r) === 3 },
    { label: "Under 50 words, as the neighbour asked", test: (r) => countWords(r) < 50 },
    { label: "Said maintenance is going down", test: (r) => /going down|decrease|reduc/i.test(r) },
  ] satisfies Measure[],
} as const;

type Test = typeof ANSWER_TEST | typeof NOTICE_TEST;

/** How many of a layout's five replies meet a measure. */
export const measureCount = (test: Test, layout: string, label: string) => {
  const measure = test.measures.find((entry) => entry.label === label);
  if (!measure) throw new Error(`No measure "${label}".`);
  return repliesOf(test.runs, layout).replies.filter((reply) => measure.test(reply)).length;
};

export const replyCount = (test: Test, layout: string) =>
  repliesOf(test.runs, layout).replies.length;

export const promptText = (test: Test, layout: string) => repliesOf(test.runs, layout).text;

type Block = "instruction" | "material" | "question" | "material-tagged";

/** Figure 1's three layouts, in the order their parts come in the prompt. */
export const LAYOUT_BLOCKS: readonly { id: string; title: string; blocks: [Block, string][] }[] = [
  {
    id: "mixed",
    title: "Parts mixed",
    blocks: [
      ["instruction", "Please read… answer in one sentence"],
      ["material", "Minutes, items 1 to 7"],
      ["question", "My question: …"],
      ["material", "Minutes, items 8 to 14, and the correction"],
    ],
  },
  {
    id: "question-first",
    title: "Question first",
    blocks: [
      ["instruction", "Answer in one sentence, using only the document"],
      ["question", "Question: …"],
      ["material-tagged", "<document> the minutes </document>"],
    ],
  },
  {
    id: "question-last",
    title: "Document first, question last",
    blocks: [
      ["material-tagged", "<document> the minutes </document>"],
      ["question", "Using only the document above, answer in one sentence: …"],
    ],
  },
];

const BLOCK_STYLE: Record<Block, string> = {
  instruction: "border-border bg-surface",
  material: "border-border bg-surface text-text-muted",
  "material-tagged": "border-amber border-dashed bg-surface text-text-muted",
  question: "border-amber bg-amber-subtle font-semibold",
};

const BLOCK_NAME: Record<Block, string> = {
  instruction: "Instruction",
  material: "Material",
  "material-tagged": "Material, in tags",
  question: "Question",
};

/** Figure 1: the order of the parts in each of the three prompts. */
export function LayoutsDiagram() {
  return (
    <ol aria-label="Three layouts" className="m-0 grid list-none gap-3 p-0 md:grid-cols-3">
      {LAYOUT_BLOCKS.map((layout) => (
        <li
          key={layout.id}
          className="grid content-start gap-2 rounded-md border border-border bg-surface-raised p-4"
        >
          <h3 className="m-0 font-display text-label">{layout.title}</h3>
          <ol aria-label={`${layout.title}, in order`} className="m-0 grid list-none gap-1.5 p-0">
            {layout.blocks.map(([kind, text], index) => (
              <li
                key={index}
                className={cn("rounded-sm border px-3 py-2 text-small", BLOCK_STYLE[kind])}
              >
                <span className="block text-caption text-text-muted">{BLOCK_NAME[kind]}</span>
                {text}
              </li>
            ))}
          </ol>
        </li>
      ))}
    </ol>
  );
}

function ResultsTable({ test, caption }: { test: Test; caption: string }) {
  return (
    <div className="overflow-x-auto rounded-md border border-border bg-surface-raised">
      <table className="w-full border-collapse text-small">
        <caption className="p-3 text-left font-display text-label">{caption}</caption>
        <thead>
          <tr className="border-y border-border text-left">
            <th scope="col" className="p-3 font-semibold">
              Of five replies
            </th>
            {test.layouts.map((layout) => (
              <th key={layout.id} scope="col" className="p-3 text-right font-semibold">
                {layout.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {test.measures.map((measure) => (
            <tr key={measure.label} className="border-b border-border last:border-b-0">
              <th scope="row" className="p-3 text-left font-normal">
                {measure.label}
              </th>
              {test.layouts.map((layout) => (
                <td key={layout.id} className="p-3 text-right font-mono text-code-small">
                  {measureCount(test, layout.id, measure.label)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Figure 2: both tests, measured. */
export function StructureResultsDiagram() {
  return (
    <div className="grid gap-4">
      <ResultsTable test={ANSWER_TEST} caption="Test 1: one question about the minutes" />
      <ResultsTable test={NOTICE_TEST} caption="Test 2: a notice from three pasted pieces" />
    </div>
  );
}

/** Tags in Markdown text go in code marks, so they show as written rather than as HTML. */
const codeTags = (text: string) => text.replace(/<\/?\w+>/g, (tag) => `\`${tag}\``);

/** Figure 1 as text, for the Markdown copy of the lesson (llms-full.txt). */
export const layoutsMarkdown = LAYOUT_BLOCKS.map(
  (layout) =>
    `- ${layout.title}: ${layout.blocks.map(([kind, text]) => `${BLOCK_NAME[kind]} (${codeTags(text)})`).join(", then ")}`,
).join("\n");

const tableMarkdown = (test: Test, caption: string) =>
  [
    `${caption}:`,
    "",
    `| Of five replies | ${test.layouts.map((layout) => layout.title).join(" | ")} |`,
    `| --- | ${test.layouts.map(() => "---:").join(" | ")} |`,
    ...test.measures.map(
      (measure) =>
        `| ${measure.label} | ${test.layouts.map((layout) => measureCount(test, layout.id, measure.label)).join(" | ")} |`,
    ),
  ].join("\n");

/** Figure 2 as text. */
export const structureResultsMarkdown = [
  tableMarkdown(ANSWER_TEST, "Test 1: one question about the minutes"),
  tableMarkdown(NOTICE_TEST, "Test 2: a notice from three pasted pieces"),
].join("\n\n");
