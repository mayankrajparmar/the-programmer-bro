import RUNS from "../../../../content/prompt-lab/examples.runs.json";
import { ANSWER_KEY, LABELS, type SupportLabel } from "./examples-key";
import { ranOnDate, type LabRuns } from "./prompt-runs";

/*
 * Prompt Engineering lesson 4's figures, from real replies the prompt lab saved
 * (content/prompt-lab/examples.runs.json), five runs of each prompt on Gemini:
 *   - sorting 20 made-up support messages, with no examples and with three, marked against
 *     an answer key committed before the runs (examples-key.ts);
 *   - menu descriptions written from one example and from three varied ones, counting how
 *     often the one example's opening and closing lines were copied.
 * Every number is worked out here from the saved text.
 */

export { RUNS as EXAMPLE_RUNS };

const runs: LabRuns = RUNS;

export const ranOn = ranOnDate(runs);

const repliesOf = (id: string) => {
  const found = runs.prompts.find((entry) => entry.id === id);
  if (!found) throw new Error(`The saved runs have no "${id}" prompt.`);
  return found.replies;
};

const LABEL_PATTERN = LABELS.map((label) => label.replace(/ /g, "\\s+")).join("|");
const HEADING = new RegExp(`^\\s*(?:#+\\s*)?\\*{0,2}(${LABEL_PATTERN})\\*{0,2}:?\\s*$`, "i");
const NUMBERED = /^\s*(?:[*-]\s+)?(\d{1,2})[.)]\s/;
const LABEL_LINE = new RegExp(`Label:?\\**:?\\s*\\**\\s*(${LABEL_PATTERN})`, "i");

const toLabel = (text: string) =>
  LABELS.find((label) => label.toLowerCase() === text.replace(/\s+/g, " ").toLowerCase());

export type Layout = "grouped" | "in order";

/**
 * Reads the label a reply gave each message, whichever way it was laid out: messages listed
 * under a heading for each label, or each message followed by a "Label:" line.
 */
export function readSorting(reply: string): {
  labels: (SupportLabel | null)[];
  layout: Layout;
  order: number[];
} {
  const labels: (SupportLabel | null)[] = ANSWER_KEY.map(() => null);
  const order: number[] = [];
  let heading: SupportLabel | undefined;
  let usedHeadings = false;
  let last: number | undefined;
  for (const line of reply.split("\n")) {
    const head = HEADING.exec(line);
    if (head) {
      heading = toLabel(head[1]!);
      usedHeadings = true;
      continue;
    }
    const numbered = NUMBERED.exec(line);
    if (numbered) {
      last = Number(numbered[1]);
      order.push(last);
      if (heading && last >= 1 && last <= labels.length) labels[last - 1] = heading;
    }
    const labelled = LABEL_LINE.exec(line);
    if (labelled && last && last >= 1 && last <= labels.length) {
      labels[last - 1] = toLabel(labelled[1]!) ?? null;
    }
  }
  return { labels, layout: usedHeadings ? "grouped" : "in order", order };
}

/** How each sorting reply did: right labels out of 20, its layout, and its message order. */
export function sortingResults(id: "sort-zero" | "sort-three") {
  return repliesOf(id).map((reply) => {
    const read = readSorting(reply);
    const right = read.labels.filter((label, index) => label === ANSWER_KEY[index]).length;
    const inOrder = read.order.every((number, index) => number === index + 1);
    return { ...read, right, inOrder, reply };
  });
}

/** How many times a phrase appears in a prompt's replies (three descriptions a reply). */
export const phraseCount = (id: "style-one" | "style-three", phrase: string) =>
  repliesOf(id).reduce((sum, reply) => sum + reply.split(phrase).length - 1, 0);

/** Descriptions written: three dishes in each of five replies. */
export const DESCRIPTIONS = 15;

/** The one example's habits, which the copying test looks for. */
export const HABITS = [
  { phrase: "Craving something", label: "Open with “Craving something…?”" },
  { phrase: "Order now", label: "Say “Order now”" },
  { phrase: "Order now and eat it hot!", label: "End “Order now and eat it hot!”" },
] as const;

const SORT_PANELS = [
  { id: "sort-zero", title: "No examples" },
  { id: "sort-three", title: "Three examples" },
] as const;

/** The first lines of a reply, to show its layout. */
const opening = (reply: string, lines: number) =>
  reply
    .split("\n")
    .filter((line) => line.trim())
    .slice(1, lines + 1)
    .map((line) => line.trimEnd())
    .join("\n");

const LAYOUT_TEXT: Record<Layout, string> = {
  grouped: "Grouped under a heading for each label",
  "in order": "One message at a time, in order, each with “Label:”",
};

/** One summary for a sorting prompt's five replies. */
export function sortingSummary(id: "sort-zero" | "sort-three") {
  const results = sortingResults(id);
  const layouts = new Set(results.map((result) => result.layout));
  return {
    right: results.map((result) => result.right),
    allRight: results.every((result) => result.right === ANSWER_KEY.length),
    layout: layouts.size === 1 ? [...layouts][0]! : null,
    inOrder: results.filter((result) => result.inOrder).length,
    firstReply: results[0]!.reply,
  };
}

/** Figure 1: the same 20 messages sorted with and without examples. */
export function SortingShapesDiagram() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {SORT_PANELS.map(({ id, title }) => {
        const summary = sortingSummary(id);
        return (
          <section
            key={id}
            aria-label={title}
            className="grid content-start gap-3 rounded-md border border-border bg-surface-raised p-4"
          >
            <h3 className="m-0 font-display text-label">{title}</h3>
            <p className="m-0 text-caption text-text-muted">The start of run 1, as it came back</p>
            <pre className="m-0 overflow-x-auto rounded-sm border border-border bg-surface px-3 py-2 font-mono text-code-small whitespace-pre-wrap">
              {opening(summary.firstReply, 6)}
              {"\n…"}
            </pre>
            <dl className="m-0 grid gap-y-1 border-t border-border pt-3 text-small">
              <div className="grid gap-1">
                <dt className="text-text-muted">Right labels, runs 1 to 5</dt>
                <dd className="m-0 font-mono text-code-small">
                  {summary.right.map((right) => `${right}/20`).join(" ")}
                </dd>
              </div>
              <div className="grid gap-1">
                <dt className="text-text-muted">Layout, all five runs</dt>
                <dd className="m-0 font-semibold">
                  {summary.layout ? LAYOUT_TEXT[summary.layout] : "Mixed"}
                </dd>
              </div>
            </dl>
          </section>
        );
      })}
    </div>
  );
}

const STYLE_PANELS = [
  { id: "style-one", title: "One example" },
  { id: "style-three", title: "Three varied examples" },
] as const;

/** Figure 2: how often the one example's habits turned up in fifteen new descriptions. */
export function CopyingDiagram() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {STYLE_PANELS.map(({ id, title }) => (
        <section
          key={id}
          aria-label={title}
          className="grid content-start gap-3 rounded-md border border-border bg-surface-raised p-4"
        >
          <h3 className="m-0 font-display text-label">{title}</h3>
          <p className="m-0 text-caption text-text-muted">
            Of {DESCRIPTIONS} new descriptions, how many…
          </p>
          <ol aria-label={`${title}: copied habits`} className="m-0 grid list-none gap-2 p-0">
            {HABITS.map((habit) => {
              const count = phraseCount(id, habit.phrase);
              return (
                <li key={habit.phrase} className="grid gap-1 text-small">
                  <span className="flex justify-between gap-3">
                    <span>{habit.label}</span>
                    <span className="font-mono text-code-small">
                      {count} of {DESCRIPTIONS}
                    </span>
                  </span>
                  <span aria-hidden="true" className="h-3 overflow-hidden rounded-pill bg-surface">
                    <span
                      className="block h-full rounded-pill bg-amber"
                      style={{ width: `${(count / DESCRIPTIONS) * 100}%` }}
                    />
                  </span>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}

/** Figure 1 as text, for the Markdown copy of the lesson (llms-full.txt). */
export const sortingShapesMarkdown = SORT_PANELS.map(({ id, title }) => {
  const summary = sortingSummary(id);
  return [
    `${title}:`,
    "",
    `- Right labels in runs 1 to 5: ${summary.right.map((right) => `${right} of 20`).join(", ")}`,
    `- Layout in all five runs: ${summary.layout ? LAYOUT_TEXT[summary.layout] : "mixed"}`,
  ].join("\n");
}).join("\n\n");

/** Figure 2 as text. */
export const copyingMarkdown = STYLE_PANELS.map(({ id, title }) =>
  [
    `${title}, of ${DESCRIPTIONS} new descriptions:`,
    "",
    ...HABITS.map(
      (habit) => `- ${habit.label}: ${phraseCount(id, habit.phrase)} of ${DESCRIPTIONS}`,
    ),
  ].join("\n"),
).join("\n\n");
