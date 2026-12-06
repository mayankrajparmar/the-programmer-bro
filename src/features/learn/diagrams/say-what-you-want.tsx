import { Fragment } from "react";
import { cn } from "@/lib/utils";
import {
  rangeText,
  ranOnDate,
  replyStats as sharedReplyStats,
  type RunFact,
  RunsPanel,
  runsPanelMarkdown,
  wordScale,
} from "./prompt-runs";
import RUNS from "../../../../content/prompt-lab/say-what-you-want.runs.json";

/*
 * Prompt Engineering lesson 2's figures, from real replies the prompt lab saved
 * (content/prompt-lab/say-what-you-want.runs.json): "Write about UPI." against a full brief,
 * five runs each on Gemini. Figure 1 labels the four parts of the brief; Figure 2 shows how
 * long each reply was and how it was laid out. Every number is worked out here from the saved
 * text, so the figures can't drift from the replies.
 */

export { RUNS as BRIEF_RUNS };

type PromptId = "vague" | "brief";

/** What every reply to one prompt looked like: its length and its layout. */
export const replyStats = (id: PromptId) => sharedReplyStats(RUNS, id);

export { rangeText };

/** The date the replies were made, as the lesson writes it: "29 November 2026". */
export const ranOn = ranOnDate(RUNS);

type Part = "task" | "reader" | "format" | "length";

/** The full brief, cut into the four things it says. Joined, the pieces are the prompt. */
export const BRIEF_PARTS: readonly { text: string; part: Part }[] = [
  { text: "Explain what UPI is", part: "task" },
  {
    text: " to my grandmother. She has a smartphone and uses WhatsApp, but she has never paid for anything with her phone.",
    part: "reader",
  },
  { text: " Write one paragraph", part: "format" },
  { text: " of about 100 words", part: "length" },
  {
    text: " in simple English, with no technical terms, and end with one safety tip.",
    part: "format",
  },
];

const PART_LABEL: Record<Part, string> = {
  task: "Task",
  reader: "Reader",
  format: "Format",
  length: "Length",
};

const PART_STYLE: Record<Part, string> = {
  task: "bg-amber-subtle",
  reader: "underline decoration-amber decoration-2 underline-offset-4",
  format: "border-b-2 border-dashed border-amber",
  length: "rounded-sm bg-amber px-1 text-on-amber",
};

/** Figure 1: the brief, with each of its four parts marked and named. */
export function BriefPartsDiagram() {
  return (
    <div className="grid gap-4 rounded-md border border-border bg-surface-raised p-4">
      <p className="m-0 font-mono text-code-small leading-loose">
        {BRIEF_PARTS.map((piece, index) => (
          // The space between parts stays unmarked, so each mark covers only its own words.
          <Fragment key={index}>
            {piece.text.startsWith(" ") ? " " : ""}
            <span className={PART_STYLE[piece.part]}>
              {piece.text.trimStart()}
              <span className="sr-only"> ({PART_LABEL[piece.part]})</span>
            </span>
          </Fragment>
        ))}
      </p>
      <ul aria-label="Key" className="m-0 flex list-none flex-wrap gap-x-4 gap-y-2 p-0 text-small">
        {(Object.keys(PART_LABEL) as Part[]).map((part) => (
          <li key={part} className="flex items-center gap-2">
            <span aria-hidden="true" className={cn("font-mono text-code-small", PART_STYLE[part])}>
              Abc
            </span>
            {PART_LABEL[part]}
          </li>
        ))}
      </ul>
    </div>
  );
}

const SCALE = wordScale(replyStats("vague").words, replyStats("brief").words);

const facts = (id: PromptId): RunFact[] => {
  const stats = replyStats(id);
  return [
    { label: "Median length", value: `${stats.medianWords} words` },
    { label: "Headings in a reply", value: rangeText(stats.headingRange) },
    { label: "Bullet points in a reply", value: rangeText(stats.listRange) },
  ];
};

function ResultPanel({ id, title }: { id: PromptId; title: string }) {
  const stats = replyStats(id);
  return (
    <RunsPanel
      title={title}
      prompt={stats.prompt}
      words={stats.words}
      scale={SCALE}
      facts={facts(id)}
    />
  );
}

/** Figure 2: five replies to each prompt, measured. */
export function BriefResultsDiagram() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <ResultPanel id="vague" title="Vague prompt" />
      <ResultPanel id="brief" title="Full brief" />
    </div>
  );
}

/** Figure 1 as text, for the Markdown copy of the lesson (llms-full.txt). */
export const briefPartsMarkdown = [
  "The full brief, with its four parts:",
  "",
  ...BRIEF_PARTS.map((piece) => `- ${PART_LABEL[piece.part]}: "${piece.text.trim()}"`),
].join("\n");

const resultMarkdown = (id: PromptId, title: string) => {
  const stats = replyStats(id);
  return runsPanelMarkdown(title, stats.prompt, stats.words, facts(id));
};

/** Figure 2 as text. */
export const briefResultsMarkdown = [
  resultMarkdown("vague", "Vague prompt"),
  resultMarkdown("brief", "Full brief"),
].join("\n\n");
