import { cn } from "@/lib/utils";
import RESULTS from "./prompts-for-coding.json";

/*
 * Prompt Engineering lesson 10's figures: what the code in the prompt lab's saved replies does.
 * scripts/lessons/prompts-for-coding.ts runs the code and writes prompts-for-coding.json, and
 * its test runs it all again, so the site shows the results without running a model's code.
 */

export { RESULTS };

type FixId = "fix-it" | "what-happened" | "what-i-expect" | "limits" | "plan-first";

const FIX_ROWS: readonly { id: FixId; label: string; detail: string }[] = [
  { id: "fix-it", label: "1. The code", detail: "“It doesn't work properly. Fix it.”" },
  { id: "what-happened", label: "2. + what went wrong", detail: "What we ran, and what came out" },
  { id: "what-i-expect", label: "3. + what we expected", detail: "Our rule, with an example" },
  { id: "limits", label: "4. + our limits", detail: "What to leave alone, and what to tell us" },
  { id: "plan-first", label: "5. + a plan first", detail: "The plan, then the code" },
];

export const fixResult = (id: string) => {
  const found = RESULTS.fixes.find((row) => row.id === id);
  if (!found) throw new Error(`There are no results for "${id}".`);
  return found;
};

export const testResult = (id: string) => {
  const found = RESULTS.tests.find((row) => row.id === id);
  if (!found) throw new Error(`There are no results for "${id}".`);
  return found;
};

interface Count {
  name: string;
  count: number;
  of: number;
}

const fixCounts = (id: FixId): Count[] => {
  const row = fixResult(id);
  return [
    { name: "Fixed our bug", count: row.asWanted, of: row.replies },
    { name: "Left other code alone", count: row.othersUntouched, of: row.replies },
    { name: "Reported the other bug", count: row.reportsOther, of: row.replies },
  ];
};

/** A name, one mark for each reply, filled if it did it, and the count in words. */
function CountRow({ name, count, of }: Count) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 sm:grid-cols-[1fr_auto_4rem]">
      <dt className="text-small">{name}</dt>
      <dd className="m-0 font-mono text-code-small sm:order-last sm:text-right">
        {count} of {of}
      </dd>
      <dd aria-hidden="true" className="col-span-2 m-0 flex gap-1 sm:col-span-1">
        {Array.from({ length: of }, (_, index) => (
          <span
            key={index}
            className={cn(
              "size-3 rounded-sm border",
              index < count ? "border-amber bg-amber" : "border-border-strong",
            )}
          />
        ))}
      </dd>
    </div>
  );
}

/** Figure 1: what the fixes did, prompt by prompt. */
export function FixResultsDiagram() {
  return (
    <ol aria-label="Five ways to ask for the fix" className="m-0 grid list-none gap-3 p-0">
      {FIX_ROWS.map(({ id, label, detail }) => (
        <li
          key={id}
          className="grid gap-3 rounded-md border border-border bg-surface-raised p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] sm:gap-6"
        >
          <div className="grid content-start gap-0.5">
            <h3 className="m-0 font-display text-label">{label}</h3>
            <p className="m-0 text-small text-text-muted">{detail}</p>
          </div>
          <dl className="m-0 grid gap-2">
            {fixCounts(id).map((row) => (
              <CountRow key={row.name} {...row} />
            ))}
          </dl>
        </li>
      ))}
    </ol>
  );
}

/** Figure 2's cards. The example lines are in a real reply of each kind (a test checks). */
export const TEST_CARDS = [
  {
    id: "tests-from-code",
    title: "From the code",
    prompt: "Write tests for splitBill.",
    bill: "₹100.00",
    expects: [33.33, 33.33, 33.33],
    adds: "That's ₹99.99. The bug, written down as correct.",
  },
  {
    id: "tests-from-rules",
    title: "From our rules",
    prompt: "…don't copy what it does now. These are the rules it should follow: …",
    bill: "₹1,000.00",
    expects: [333.34, 333.33, 333.33],
    adds: "That's ₹1,000 exactly.",
  },
] as const;

const testCounts = (id: string): Count[] => {
  const row = testResult(id);
  return [
    { name: "Catch the bug", count: row.catchesBug, of: row.replies },
    { name: "Pass on correct code", count: row.passesFixed, of: row.replies },
  ];
};

/** Figure 2: what tests expect when they're written from the code, and from the rules. */
export function TestResultsDiagram() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {TEST_CARDS.map(({ id, title, prompt, bill, expects, adds }) => (
        <section
          key={id}
          aria-label={`Tests written ${title.toLowerCase()}`}
          className="grid content-start gap-3 rounded-md border border-border bg-surface-raised p-4"
        >
          <h3 className="m-0 font-display text-label">{title}</h3>
          <p className="m-0 rounded-sm border border-border bg-surface px-3 py-2 font-mono text-code-small">
            {prompt}
          </p>
          <div className="grid gap-1 text-small">
            <p className="m-0">{bill} between three should give:</p>
            <p className="m-0 font-mono text-code-small">{expects.join(" + ")}</p>
            <p className="m-0 text-text-muted">{adds}</p>
          </div>
          <dl className="m-0 grid gap-2 border-t border-border pt-3">
            {testCounts(id).map(({ name, count, of }) => (
              <div key={name} className="flex items-baseline justify-between gap-4">
                <dt className="text-small">{name}</dt>
                <dd className="m-0 font-mono text-code-small">
                  {count} of {of}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

/** The figures as text, for the Markdown copy of the lesson (llms-full.txt). */
export const fixResultsMarkdown = [
  `| Prompt | ${fixCounts("fix-it")
    .map(({ name }) => name)
    .join(" | ")} |`,
  "| --- | ---: | ---: | ---: |",
  ...FIX_ROWS.map(
    ({ id, label, detail }) =>
      `| ${label} (${detail}) | ${fixCounts(id)
        .map(({ count, of }) => `${count} of ${of}`)
        .join(" | ")} |`,
  ),
].join("\n");

export const testResultsMarkdown = TEST_CARDS.map(({ id, title, prompt, bill, expects, adds }) =>
  [
    `${title}: "${prompt}"`,
    "",
    `- ${bill} between three should give ${expects.join(" + ")}. ${adds}`,
    ...testCounts(id).map(({ name, count, of }) => `- ${name}: ${count} of ${of}`),
  ].join("\n"),
).join("\n\n");
