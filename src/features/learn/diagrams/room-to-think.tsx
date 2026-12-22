import RUNS from "../../../../content/prompt-lab/room-to-think.runs.json";
import { countWords, median } from "@/lib/words";
import { cn } from "@/lib/utils";
import { ranOnDate } from "./prompt-runs";

/*
 * Prompt Engineering lesson 7's figures, from real replies the prompt lab saved
 * (content/prompt-lab/room-to-think.runs.json): one GST bill asked for the total only or
 * step by step, at Gemini 3.5 Flash-Lite's default (minimal) thinking and at high thinking,
 * ten runs each. The right total is Rs 2,358. The measures were chosen before the run (see
 * the commit that added the experiment). Every number is worked out here from the saved data.
 */

export { RUNS as THINK_RUNS };

export const ranOn = ranOnDate(RUNS);

/** The right total: rice 252.00 + cooker 1,964.70 + biscuits 141.60 = 2,358.30, rounded. */
export const RIGHT_TOTAL = Math.round(2 * 120 * 1.05 + 1850 * 0.9 * 1.18 + 3 * 40 * 1.18);

export type ThinkId = "direct-minimal" | "steps-minimal" | "direct-high" | "steps-high";

interface SavedThinkPrompt {
  id: string;
  text: string;
  thinking?: string;
  replies: string[];
  metrics: { ms: number; outputTokens?: number; thoughtsTokens?: number }[];
}

export const thinkRun = (id: ThinkId) => {
  const found = (RUNS.prompts as SavedThinkPrompt[]).find((entry) => entry.id === id);
  if (!found) throw new Error(`The saved runs have no "${id}" prompt.`);
  return found;
};

/** The last "Total: ₹…" amount in a reply, rounded to the nearest rupee. */
export const finalTotal = (reply: string) => {
  const match = [...reply.matchAll(/Total:\**\s*₹\s?([\d,]+(?:\.\d+)?)/g)].at(-1);
  return match ? Math.round(Number(match[1]!.replace(/,/g, ""))) : null;
};

/** Everything the figures say about one way of asking. */
export function thinkStats(id: ThinkId) {
  const run = thinkRun(id);
  const totals = run.replies.map(finalTotal);
  const thoughts = run.metrics
    .map((metric) => metric.thoughtsTokens)
    .filter((value): value is number => value !== undefined);
  return {
    runs: run.replies.length,
    totals,
    right: totals.filter((total) => total === RIGHT_TOTAL).length,
    medianSeconds: median(run.metrics.map((metric) => metric.ms)) / 1000,
    medianWords: Math.round(median(run.replies.map(countWords))),
    /** Undefined when the API reported no thinking tokens at all. */
    medianThoughts: thoughts.length ? median(thoughts) : undefined,
  };
}

/** Seconds as the lesson writes them: one decimal place. */
export const secondsText = (seconds: number) => `${seconds.toFixed(1)} s`;

/** "1,063", or "none reported". */
export const thoughtsText = (tokens: number | undefined) =>
  tokens === undefined ? "none reported" : Math.round(tokens).toLocaleString("en-IN");

const GRID: readonly { thinking: string; cells: readonly { id: ThinkId; ask: string }[] }[] = [
  {
    thinking: "Minimal thinking (the default)",
    cells: [
      { id: "direct-minimal", ask: "Total only" },
      { id: "steps-minimal", ask: "Step by step" },
    ],
  },
  {
    thinking: "High thinking",
    cells: [
      { id: "direct-high", ask: "Total only" },
      { id: "steps-high", ask: "Step by step" },
    ],
  },
];

/** Figure 1: right answers, time and thinking for the four ways of asking. */
export function ThinkGridDiagram() {
  return (
    <div className="grid gap-4">
      {GRID.map((row) => (
        <section key={row.thinking} aria-label={row.thinking} className="grid gap-2">
          <h3 className="m-0 font-display text-label">{row.thinking}</h3>
          <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2">
            {row.cells.map((cell) => {
              const stats = thinkStats(cell.id);
              const allRight = stats.right === stats.runs;
              return (
                <li
                  key={cell.id}
                  className={cn(
                    "grid content-start gap-2 rounded-md border bg-surface-raised p-4",
                    allRight ? "border-border" : "border-amber",
                  )}
                >
                  <p className="m-0 text-small text-text-muted">{cell.ask}</p>
                  <p className="m-0 font-display text-h3">
                    {stats.right} of {stats.runs} right
                  </p>
                  <dl className="m-0 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 border-t border-border pt-2 text-small">
                    <dt className="text-text-muted">Median time</dt>
                    <dd className="m-0 text-right font-mono text-code-small">
                      {secondsText(stats.medianSeconds)}
                    </dd>
                    <dt className="text-text-muted">Median thinking tokens</dt>
                    <dd className="m-0 text-right font-mono text-code-small">
                      {thoughtsText(stats.medianThoughts)}
                    </dd>
                    <dt className="text-text-muted">Median reply length</dt>
                    <dd className="m-0 text-right font-mono text-code-small">
                      {stats.medianWords} words
                    </dd>
                  </dl>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}

/** The ten wrong totals, grouped: [total, how many times], smallest first. */
export const wrongTotals = () => {
  const counts = new Map<number, number>();
  for (const total of thinkStats("direct-minimal").totals) {
    if (total !== null && total !== RIGHT_TOTAL) counts.set(total, (counts.get(total) ?? 0) + 1);
  }
  return [...counts].sort(([a], [b]) => a - b);
};

const rupees = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

/** Figure 2: the ten totals given without working, against the right one. */
export function WrongTotalsDiagram() {
  return (
    <div className="grid gap-3 rounded-md border border-border bg-surface-raised p-4">
      <p className="m-0 text-small">
        Right total: <span className="font-mono font-semibold">{rupees(RIGHT_TOTAL)}</span>
      </p>
      <ol aria-label="Totals given without working" className="m-0 grid list-none gap-2 p-0">
        {wrongTotals().map(([total, times]) => (
          <li key={total} className="grid grid-cols-[5.5rem_1fr] items-center gap-3 text-small">
            <span className="font-mono">{rupees(total)}</span>
            <span className="flex items-center gap-2">
              <span aria-hidden="true" className="flex gap-1">
                {Array.from({ length: times }, (_, index) => (
                  <span key={index} className="size-3 rounded-pill bg-amber" />
                ))}
              </span>
              <span className="text-text-muted">
                {times} {times === 1 ? "time" : "times"}, {total > RIGHT_TOTAL ? "+" : "−"}
                {rupees(Math.abs(total - RIGHT_TOTAL))}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Figure 1 as text, for the Markdown copy of the lesson (llms-full.txt). */
export const thinkGridMarkdown = [
  "| Thinking | Asked for | Right | Median time | Median thinking tokens | Median words |",
  "| --- | --- | ---: | ---: | ---: | ---: |",
  ...GRID.flatMap((row) =>
    row.cells.map((cell) => {
      const stats = thinkStats(cell.id);
      return `| ${row.thinking} | ${cell.ask} | ${stats.right} of ${stats.runs} | ${secondsText(stats.medianSeconds)} | ${thoughtsText(stats.medianThoughts)} | ${stats.medianWords} |`;
    }),
  ),
].join("\n");

/** Figure 2 as text. */
export const wrongTotalsMarkdown = [
  `Right total: ${rupees(RIGHT_TOTAL)}. Totals given without working, at minimal thinking:`,
  "",
  ...wrongTotals().map(
    ([total, times]) => `- ${rupees(total)}: ${times} ${times === 1 ? "time" : "times"}`,
  ),
].join("\n");
