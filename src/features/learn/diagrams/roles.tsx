import RUNS from "../../../../content/prompt-lab/roles-and-system-prompts.runs.json";
import { countWords, median } from "@/lib/words";
import { ranOnDate, type LabRuns } from "./prompt-runs";

/*
 * Prompt Engineering lesson 5's figures, from real replies the prompt lab saved
 * (content/prompt-lab/roles-and-system-prompts.runs.json): one code question asked with no
 * system prompt, as a patient teacher and as a strict reviewer, five runs each on Gemini.
 * The first four measures were chosen before the run (see the commit that added the
 * experiment); the last two are things noticed while reading the replies, and the lesson
 * says so. Every number is worked out here from the saved text.
 */

export { RUNS as ROLE_RUNS };

const runs: LabRuns & { prompts: { system?: string }[] } = RUNS;

export const ranOn = ranOnDate(runs);

export type RoleId = "no-role" | "teacher" | "reviewer";

export const ROLES: readonly { id: RoleId; title: string }[] = [
  { id: "no-role", title: "No system prompt" },
  { id: "teacher", title: "Patient teacher" },
  { id: "reviewer", title: "Strict reviewer" },
];

export const roleRun = (id: RoleId) => {
  const found = runs.prompts.find((entry) => entry.id === id);
  if (!found) throw new Error(`The saved runs have no "${id}" prompt.`);
  return found as { text: string; system?: string; replies: string[] };
};

/** The bug is the loop's `<=`, which makes it read one item too many and return NaN. */
export const MEASURES = [
  {
    id: "bug",
    label: "Found the <= bug",
    planned: true,
    test: (reply: string) => reply.includes("<=") && /NaN|undefined/.test(reply),
  },
  {
    id: "money",
    label: "Raised rounding for money",
    planned: true,
    test: (reply: string) => /floating|rounding|paise/i.test(reply),
  },
  {
    id: "encouraged",
    label: "Opened with “You are so close!”",
    planned: true,
    test: (reply: string) => reply.startsWith("You are *so* close!"),
  },
  {
    id: "validation",
    label: "Asked for input checks",
    planned: false,
    test: (reply: string) => /validation/i.test(reply),
  },
  {
    id: "typeerror",
    label: "Wrongly called it a TypeError",
    planned: false,
    // In a heading or a bold list item, where the reply names the bug.
    test: (reply: string) => /^(#+|\d+\.\s+\*\*|\*\*)[^\n]*TypeError/m.test(reply),
  },
] as const;

export type MeasureId = (typeof MEASURES)[number]["id"];

/** How many of a role's five replies meet a measure. */
export const measureCount = (role: RoleId, measure: MeasureId) => {
  const { test } = MEASURES.find((entry) => entry.id === measure)!;
  return roleRun(role).replies.filter((reply) => test(reply)).length;
};

export const medianWords = (role: RoleId) => median(roleRun(role).replies.map(countWords));

/** The first line of a reply, with Markdown emphasis and code marks taken out. */
export const openingLine = (reply: string) => reply.split("\n")[0]!.replace(/[*`]+/g, "").trim();

/** Figure 1: the opening line of the first reply in each role. */
export function RoleOpeningsDiagram() {
  return (
    <ol aria-label="How each reply began" className="m-0 grid list-none gap-3 p-0 md:grid-cols-3">
      {ROLES.map(({ id, title }) => {
        const run = roleRun(id);
        return (
          <li
            key={id}
            className="grid content-start gap-2 rounded-md border border-border bg-surface-raised p-4"
          >
            <h3 className="m-0 font-display text-label">{title}</h3>
            <p className="m-0 font-mono text-code-small text-text-muted">
              {run.system ? `System prompt: “${run.system}”` : "No system prompt"}
            </p>
            <p className="m-0 border-t border-border pt-2 text-body">
              “{openingLine(run.replies[0]!)}”
            </p>
          </li>
        );
      })}
    </ol>
  );
}

/** Figure 2: what the fifteen replies did, by role. */
export function RoleResultsDiagram() {
  return (
    <div className="overflow-x-auto rounded-md border border-border bg-surface-raised">
      <table className="w-full border-collapse text-small">
        <caption className="sr-only">
          How many of five replies in each role did each thing, and their median length
        </caption>
        <thead>
          <tr className="border-b border-border text-left">
            <th scope="col" className="p-3 font-semibold">
              Of five replies
            </th>
            {ROLES.map((role) => (
              <th key={role.id} scope="col" className="p-3 text-right font-semibold">
                {role.title}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {MEASURES.map((measure) => (
            <tr key={measure.id} className="border-b border-border">
              <th scope="row" className="p-3 text-left font-normal">
                {measure.label}
                {measure.planned ? "" : " *"}
              </th>
              {ROLES.map((role) => (
                <td key={role.id} className="p-3 text-right font-mono text-code-small">
                  {measureCount(role.id, measure.id)}
                </td>
              ))}
            </tr>
          ))}
          <tr className="last:border-b-0">
            <th scope="row" className="p-3 text-left font-normal">
              Median length, in words
            </th>
            {ROLES.map((role) => (
              <td key={role.id} className="p-3 text-right font-mono text-code-small">
                {medianWords(role.id)}
              </td>
            ))}
          </tr>
        </tbody>
      </table>
    </div>
  );
}

/** Figure 1 as text, for the Markdown copy of the lesson (llms-full.txt). */
export const roleOpeningsMarkdown = ROLES.map(({ id, title }) => {
  const run = roleRun(id);
  return `- ${title} (${run.system ? `system prompt: "${run.system}"` : "no system prompt"}): "${openingLine(run.replies[0]!)}"`;
}).join("\n");

/** Figure 2 as text. */
export const roleResultsMarkdown = [
  `| Of five replies | ${ROLES.map((role) => role.title).join(" | ")} |`,
  `| --- | ${ROLES.map(() => "---:").join(" | ")} |`,
  ...MEASURES.map(
    (measure) =>
      `| ${measure.label}${measure.planned ? "" : " (noticed while reading)"} | ${ROLES.map((role) => measureCount(role.id, measure.id)).join(" | ")} |`,
  ),
  `| Median length, in words | ${ROLES.map((role) => medianWords(role.id)).join(" | ")} |`,
].join("\n");
