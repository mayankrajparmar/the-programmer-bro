import { Fragment } from "react";
import { countWords, median, replyShape } from "@/lib/words";
import { cn } from "@/lib/utils";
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

const prompt = (id: PromptId) => {
  const found = RUNS.prompts.find((entry) => entry.id === id);
  if (!found) throw new Error(`The saved runs have no "${id}" prompt.`);
  return found;
};

/** What every reply to one prompt looked like: its length and its layout. */
export function replyStats(id: PromptId) {
  const { text, replies } = prompt(id);
  const words = replies.map(countWords);
  const shapes = replies.map(replyShape);
  const range = (values: number[]) => [Math.min(...values), Math.max(...values)] as const;
  return {
    prompt: text,
    replies,
    words,
    medianWords: median(words),
    wordRange: range(words),
    headingRange: range(shapes.map((shape) => shape.headings)),
    listRange: range(shapes.map((shape) => shape.listItems)),
    paragraphs: shapes.map((shape) => shape.paragraphs),
  };
}

/** "5 to 7", or just "0" when every reply had the same. */
export const rangeText = ([low, high]: readonly [number, number]) =>
  low === high ? `${low}` : `${low} to ${high}`;

/** The date the replies were made, as the lesson writes it: "29 November 2026". */
export const ranOn = new Date(RUNS.ranAt).toLocaleDateString("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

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

/** The widest reply sets the scale, rounded up to a round hundred. */
const SCALE = Math.ceil(Math.max(...replyStats("vague").words) / 100) * 100;

function ResultPanel({ id, title }: { id: PromptId; title: string }) {
  const stats = replyStats(id);
  return (
    <section
      aria-label={title}
      className="grid content-start gap-3 rounded-md border border-border bg-surface-raised p-4"
    >
      <h3 className="m-0 font-display text-label">{title}</h3>
      <p className="m-0 rounded-sm border border-border bg-surface px-3 py-2 font-mono text-code-small">
        {/* Clamped inside the padding, so no half-cut line shows below the last one. */}
        <span className="line-clamp-2">{stats.prompt}</span>
      </p>
      <ol aria-label="Words in each reply" className="m-0 grid list-none gap-1.5 p-0">
        {stats.words.map((words, index) => (
          <li
            key={index}
            className="grid grid-cols-[3.5rem_1fr_3rem] items-center gap-2 text-small"
          >
            <span className="text-text-muted">Run {index + 1}</span>
            <span aria-hidden="true" className="h-3 overflow-hidden rounded-pill bg-surface">
              <span
                className="block h-full rounded-pill bg-amber"
                style={{ width: `${(words / SCALE) * 100}%` }}
              />
            </span>
            <span className="text-right font-mono text-code-small">{words}</span>
          </li>
        ))}
      </ol>
      <dl className="m-0 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-t border-border pt-3 text-small">
        <dt className="text-text-muted">Median length</dt>
        <dd className="m-0 text-right font-mono text-code-small">{stats.medianWords} words</dd>
        <dt className="text-text-muted">Headings in a reply</dt>
        <dd className="m-0 text-right font-mono text-code-small">
          {rangeText(stats.headingRange)}
        </dd>
        <dt className="text-text-muted">Bullet points in a reply</dt>
        <dd className="m-0 text-right font-mono text-code-small">{rangeText(stats.listRange)}</dd>
      </dl>
    </section>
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
  return [
    `${title}: "${stats.prompt}"`,
    "",
    `- Words in each of the five replies: ${stats.words.join(", ")} (median ${stats.medianWords})`,
    `- Headings in a reply: ${rangeText(stats.headingRange)}`,
    `- Bullet points in a reply: ${rangeText(stats.listRange)}`,
  ].join("\n");
};

/** Figure 2 as text. */
export const briefResultsMarkdown = [
  resultMarkdown("vague", "Vague prompt"),
  resultMarkdown("brief", "Full brief"),
].join("\n\n");
