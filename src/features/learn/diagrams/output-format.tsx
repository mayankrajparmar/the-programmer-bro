import RUNS from "../../../../content/prompt-lab/output-format.runs.json";
import {
  mistakes,
  ordersIn,
  parseInside,
  parseWhole,
  shapeOf,
  tableIn,
  tableOrders,
  VALUES,
} from "./output-format-key";
import { ranOnDate } from "./prompt-runs";

/*
 * Prompt Engineering lesson 8's figures, from real replies the prompt lab saved
 * (content/prompt-lab/output-format.runs.json): five WhatsApp orders turned into JSON or a
 * table, ten runs of each prompt. The scoring is in output-format-key.ts, written before the
 * run. Every number is worked out here from the saved text.
 */

export { RUNS as FORMAT_RUNS };

export const ranOn = ranOnDate(RUNS);

export type FormatId = "json-named" | "json-shown" | "json-schema" | "table-named" | "table-shown";

export const formatRun = (id: FormatId) => {
  const found = RUNS.prompts.find((entry) => entry.id === id);
  if (!found) throw new Error(`The saved runs have no "${id}" prompt.`);
  return found;
};

/** One reply's orders, with whatever names the model gave the fields. */
export const replyOrders = (id: FormatId, reply: string): Record<string, unknown>[] => {
  if (id.startsWith("json")) return ordersIn(parseInside(reply));
  const table = tableIn(reply);
  return table ? tableOrders(table) : [];
};

/** Everything Figure 2 says about one prompt's ten replies. */
export function formatStats(id: FormatId) {
  const { replies } = formatRun(id);
  const json = id.startsWith("json");
  const shapes = replies.map((reply) =>
    json ? shapeOf(parseInside(reply)) : (tableIn(reply)?.columns.join(" | ") ?? "no table"),
  );
  return {
    runs: replies.length,
    ready: replies.filter((reply) =>
      json ? parseWhole(reply) !== undefined : tableIn(reply)?.extra === "",
    ).length,
    shapes: new Set(shapes).size,
    /**
     * The fewest right values in any reply. Undefined where the model named the fields, since
     * the key can't be matched to names it chose.
     */
    lowestScore: id.endsWith("named")
      ? undefined
      : Math.min(...replies.map((reply) => VALUES - mistakes(replyOrders(id, reply)).length)),
  };
}

/** What each field is for, the names Gemini gave it, and the name our prompt showed. */
export const FIELD_NAMES = [
  { meaning: "Who ordered", names: ["customer", "customer_name"], shown: "customer" },
  {
    meaning: "What, and how many",
    names: ["item + quantity", "order", "order_details", "order_items"],
    shown: "item + quantity",
  },
  { meaning: "Which day", names: ["date", "delivery_date"], shown: "date" },
  {
    meaning: "Pick-up or delivery",
    names: ["fulfillment_type", "delivery_type"],
    shown: "not used",
  },
  { meaning: "Where", names: ["address", "location"], shown: "delivery_area" },
  { meaning: "Paid already", names: ["advance_paid"], shown: "advance" },
  { meaning: "Anything else", names: ["notes"], shown: "not used" },
] as const;

/** How many of the ten "JSON" replies used a field name, or all of a pair like "a + b". */
export const nameCount = (name: string) =>
  formatRun("json-named").replies.filter((reply) => {
    const used = new Set(replyOrders("json-named", reply).flatMap((order) => Object.keys(order)));
    return name.split(" + ").every((part) => used.has(part));
  }).length;

const ROW = "grid gap-x-4 gap-y-2 p-3 sm:grid-cols-[8.5rem_1fr_9.5rem] sm:items-start";

/**
 * Figure 1: the names Gemini chose for each field, and the ones we showed it. Three columns
 * on a wide screen, stacked on a phone, so nothing is cut off or has to be scrolled sideways.
 */
export function FieldNamesDiagram() {
  return (
    <div className="rounded-md border border-border bg-surface-raised text-small">
      <div
        aria-hidden="true"
        className={`${ROW} border-b border-border font-semibold max-sm:hidden`}
      >
        <span>What it holds</span>
        <span>Asked for “JSON”: names used</span>
        <span>Shape shown: all ten</span>
      </div>
      <ul aria-label="Field names in ten replies to “JSON”" className="m-0 list-none p-0">
        {FIELD_NAMES.map((field) => (
          <li key={field.meaning} className={`${ROW} border-b border-border last:border-b-0`}>
            <span className="max-sm:font-semibold">{field.meaning}</span>
            <ul aria-label="Names Gemini used" className="m-0 flex list-none flex-wrap gap-1.5 p-0">
              {field.names.map((name) => (
                <li
                  key={name}
                  className="inline-flex items-center gap-2 rounded-sm border border-border bg-surface px-2 py-1 whitespace-nowrap"
                >
                  <span className="font-mono text-code-small">{name}</span>
                  <span className="text-caption text-text-muted">
                    <span aria-hidden="true">× {nameCount(name)}</span>
                    <span className="sr-only">, {nameCount(name)} of 10</span>
                  </span>
                </li>
              ))}
            </ul>
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-text-muted sm:sr-only">Shape shown:</span>
              {field.shown === "not used" ? (
                <span className="text-text-muted">not used</span>
              ) : (
                <span className="rounded-sm border border-amber bg-amber-subtle px-2 py-1 font-mono text-code-small">
                  {field.shown}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const ROWS: readonly { id: FormatId; label: string }[] = [
  { id: "json-named", label: "“JSON”, only named" },
  { id: "json-shown", label: "JSON, shape shown" },
  { id: "json-schema", label: "“JSON”, schema attached" },
  { id: "table-named", label: "“Table”, only named" },
  { id: "table-shown", label: "Table, columns shown" },
];

const scoreText = (score: number | undefined) =>
  score === undefined ? "Not scored*" : `${score} of ${VALUES}`;

const NOTE =
  "* The model chose its own field names, so these can't be matched to the answer key by a program. That's the problem with them.";

/** Figure 2: how each prompt's ten replies did. */
export function FormatResultsDiagram() {
  return (
    <div className="grid gap-2">
      <div className="overflow-x-auto rounded-md border border-border bg-surface-raised">
        <table className="w-full border-collapse text-small">
          <caption className="sr-only">Ten replies to each prompt</caption>
          <thead>
            <tr className="border-b border-border text-left">
              <th scope="col" className="p-3 font-semibold">
                Prompt
              </th>
              <th scope="col" className="p-3 text-right font-semibold">
                Ready to use
              </th>
              <th scope="col" className="p-3 text-right font-semibold">
                Different shapes
              </th>
              <th scope="col" className="p-3 text-right font-semibold">
                Values right in every reply
              </th>
            </tr>
          </thead>
          <tbody>
            {ROWS.map(({ id, label }) => {
              const stats = formatStats(id);
              return (
                <tr key={id} className="border-b border-border last:border-b-0">
                  <th scope="row" className="p-3 text-left font-normal">
                    {label}
                  </th>
                  <td className="p-3 text-right font-mono text-code-small">
                    {stats.ready} of {stats.runs}
                  </td>
                  <td className="p-3 text-right font-mono text-code-small">{stats.shapes}</td>
                  <td className="p-3 text-right font-mono text-code-small">
                    {scoreText(stats.lowestScore)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="m-0 text-caption text-text-muted">{NOTE}</p>
    </div>
  );
}

/** Figure 1 as text, for the Markdown copy of the lesson (llms-full.txt). */
export const fieldNamesMarkdown = [
  "| What it holds | Asked for “JSON”: names used in ten replies | Shape shown: all ten |",
  "| --- | --- | --- |",
  ...FIELD_NAMES.map(
    (field) =>
      `| ${field.meaning} | ${field.names.map((name) => `\`${name}\` (${nameCount(name)})`).join(", ")} | ${field.shown === "not used" ? "Not used" : `\`${field.shown}\``} |`,
  ),
].join("\n");

/** Figure 2 as text. */
export const formatResultsMarkdown = [
  "| Prompt | Ready to use | Different shapes | Values right in every reply |",
  "| --- | ---: | ---: | ---: |",
  ...ROWS.map(({ id, label }) => {
    const stats = formatStats(id);
    return `| ${label} | ${stats.ready} of ${stats.runs} | ${stats.shapes} | ${scoreText(stats.lowestScore).replace("*", "\\*")} |`;
  }),
  "",
  NOTE.replace("*", "\\*"),
].join("\n");
