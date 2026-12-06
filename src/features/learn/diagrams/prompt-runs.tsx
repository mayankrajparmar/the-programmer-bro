import { countBlanks, countWords, median, replyShape } from "@/lib/words";

/*
 * Shared pieces for Prompt Engineering lessons built on prompt-lab runs
 * (content/prompt-lab/<name>.runs.json): the numbers worked out from the saved replies, and a
 * panel that shows one prompt's replies, measured. Each lesson's figure file picks the prompts
 * and the facts to show; every number comes from the saved text, so figures can't drift.
 */

/** The part of a saved run file the figures read. */
export interface LabRuns {
  model: string;
  ranAt: string;
  prompts: { id: string; label: string; text: string; replies: string[] }[];
}

type Range = readonly [number, number];

const rangeOf = (values: readonly number[]): Range => [Math.min(...values), Math.max(...values)];

/** One prompt's replies, measured: length, layout and blanks left to fill in. */
export function replyStats(runs: LabRuns, id: string) {
  const found = runs.prompts.find((entry) => entry.id === id);
  if (!found) throw new Error(`The saved runs have no "${id}" prompt.`);
  const words = found.replies.map(countWords);
  const shapes = found.replies.map(replyShape);
  const blanks = found.replies.map(countBlanks);
  return {
    prompt: found.text,
    replies: found.replies,
    words,
    medianWords: median(words),
    wordRange: rangeOf(words),
    headingRange: rangeOf(shapes.map((shape) => shape.headings)),
    listRange: rangeOf(shapes.map((shape) => shape.listItems)),
    paragraphs: shapes.map((shape) => shape.paragraphs),
    blanks,
    blankRange: rangeOf(blanks),
  };
}

/** "5 to 7", or just "0" when every reply had the same. */
export const rangeText = ([low, high]: Range) => (low === high ? `${low}` : `${low} to ${high}`);

/** The date the replies were made, as lessons write it: "29 November 2026". */
export const ranOnDate = (runs: LabRuns) =>
  new Date(runs.ranAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

/** A shared bar scale: the longest reply, rounded up to a round hundred. */
export const wordScale = (...wordLists: readonly number[][]) =>
  Math.ceil(Math.max(...wordLists.flat()) / 100) * 100;

export interface RunFact {
  label: string;
  value: string;
}

/** One prompt and its replies: a bar for each reply's length, then a few facts about them. */
export function RunsPanel({
  title,
  prompt,
  words,
  scale,
  facts,
}: {
  title: string;
  prompt: string;
  words: readonly number[];
  scale: number;
  facts: readonly RunFact[];
}) {
  return (
    <section
      aria-label={title}
      className="grid content-start gap-3 rounded-md border border-border bg-surface-raised p-4"
    >
      <h3 className="m-0 font-display text-label">{title}</h3>
      <p className="m-0 rounded-sm border border-border bg-surface px-3 py-2 font-mono text-code-small">
        {/* Clamped inside the padding, so no half-cut line shows below the last one. */}
        <span className="line-clamp-2">{prompt}</span>
      </p>
      <ol aria-label="Words in each reply" className="m-0 grid list-none gap-1.5 p-0">
        {words.map((count, index) => (
          <li
            key={index}
            className="grid grid-cols-[3.5rem_1fr_3rem] items-center gap-2 text-small"
          >
            <span className="text-text-muted">Run {index + 1}</span>
            <span aria-hidden="true" className="h-3 overflow-hidden rounded-pill bg-surface">
              <span
                className="block h-full rounded-pill bg-amber"
                style={{ width: `${(count / scale) * 100}%` }}
              />
            </span>
            <span className="text-right font-mono text-code-small">{count}</span>
          </li>
        ))}
      </ol>
      <dl className="m-0 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-t border-border pt-3 text-small">
        {facts.map((fact) => (
          <div key={fact.label} className="contents">
            <dt className="text-text-muted">{fact.label}</dt>
            <dd className="m-0 text-right font-mono text-code-small">{fact.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** A RunsPanel as text, for the Markdown copy of a lesson (llms-full.txt). */
export const runsPanelMarkdown = (
  title: string,
  prompt: string,
  words: readonly number[],
  facts: readonly RunFact[],
) =>
  [
    `${title}: "${prompt}"`,
    "",
    `- Words in each of the ${words.length} replies: ${words.join(", ")}`,
    ...facts.map((fact) => `- ${fact.label}: ${fact.value}`),
  ].join("\n");
