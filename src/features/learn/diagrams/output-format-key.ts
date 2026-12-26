/*
 * How Prompt Engineering lesson 8's test is scored: five made-up WhatsApp messages to a home
 * baker (content/prompt-lab/output-format.json), turned into JSON or a table. The answer key
 * and every measure here were written and committed before the prompt lab ran, so they can't
 * have been fitted to the replies.
 *
 * Decided before the run, for every reply:
 *   1. Can a program read it as it is? (JSON.parse on the whole reply; for a table, nothing
 *      but the table.)
 *   2. Do the ten replies share one shape? (The same field names, or the same columns.)
 *   3. For the prompts that fix the fields: how many of the 24 values match the key?
 * The traps: Farhan corrects 12 to 24, Rohit writes 4 January as "4/1", and Lakshmi never says
 * what she wants, so the right answer there is "not said".
 */

export const FIELDS = ["customer", "item", "quantity", "date", "delivery_area", "advance"] as const;
export type Field = (typeof FIELDS)[number];
export type Order = Record<Field, string | number | null>;

export const ANSWER_KEY: readonly Order[] = [
  {
    customer: "Meera",
    item: "chocolate truffle cake",
    quantity: 1,
    date: "2027-01-03",
    delivery_area: null, // picking it up
    advance: null,
  },
  {
    customer: "Farhan",
    item: "vanilla cupcakes",
    quantity: 24, // corrected from 12
    date: "2027-01-05",
    delivery_area: "HSR Layout",
    advance: null,
  },
  {
    customer: "Rohit",
    item: "pineapple cakes",
    quantity: 2,
    date: "2027-01-04", // "4/1", day first
    delivery_area: "Indiranagar",
    advance: 500,
  },
  {
    customer: "Lakshmi",
    item: null, // "same as last time"
    quantity: null,
    date: "2027-01-06",
    delivery_area: "Koramangala",
    advance: null,
  },
];

export const VALUES = ANSWER_KEY.length * FIELDS.length;

/** The reply as a program would read it, or undefined when it isn't JSON as it stands. */
export function parseWhole(reply: string): unknown {
  try {
    return JSON.parse(reply);
  } catch {
    return undefined;
  }
}

/** The JSON in a reply, taking it out of a ``` block if that's where it is. */
export function parseInside(reply: string): unknown {
  const block = /```(?:json)?\s*\n([\s\S]*?)\n\s*```/.exec(reply)?.[1];
  return parseWhole(block ?? reply);
}

/** The list of orders in a reply, whatever the reply calls it. */
export function ordersIn(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) return value as Record<string, unknown>[];
  if (value && typeof value === "object") {
    const list = Object.values(value).find(Array.isArray);
    if (list) return list as Record<string, unknown>[];
  }
  return [];
}

/** Where the list sits and the field names of its orders: the same text means the same shape. */
export function shapeOf(value: unknown): string {
  const wrapper = Array.isArray(value)
    ? "list"
    : Object.entries((value ?? {}) as object).find(([, item]) => Array.isArray(item))?.[0];
  const names = new Set(ordersIn(value).flatMap((order) => Object.keys(order)));
  return `${wrapper}: ${[...names].sort().join(", ")}`;
}

export interface ReplyTable {
  columns: string[];
  rows: string[][];
  /** Text before or after the table. */
  extra: string;
}

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split("|")
    .map((cell) => cell.replace(/\*\*/g, "").trim());

/** The first Markdown table in a reply, and whatever is written around it. */
export function tableIn(reply: string): ReplyTable | null {
  const lines = reply.split("\n");
  const start = lines.findIndex((line) => line.trim().startsWith("|"));
  if (start < 0) return null;
  let end = start;
  while (lines[end]?.trim().startsWith("|")) end += 1;
  const [header, , ...rows] = lines.slice(start, end);
  return {
    columns: cells(header!),
    rows: rows.map(cells),
    extra: [...lines.slice(0, start), ...lines.slice(end)].join("\n").trim(),
  };
}

/** A table's rows as orders, for scoring: an empty cell is "not said", digits are a number. */
export const tableOrders = ({ columns, rows }: ReplyTable) =>
  rows.map((row) =>
    Object.fromEntries(
      columns.map((column, index) => {
        const cell = row[index] ?? "";
        return [column, cell === "" ? null : /^\d+$/.test(cell) ? Number(cell) : cell];
      }),
    ),
  );

const same = (field: Field, got: unknown, want: Order[Field]) => {
  if (want === null || typeof want === "number") return got === want;
  if (typeof got !== "string") return false;
  const [a, b] = [got, want].map((text) => text.trim().toLowerCase());
  // "pineapple cake" and "pineapple cakes" are the same order; nothing else is loosened.
  return field === "item" ? a!.replace(/s$/, "") === b!.replace(/s$/, "") : a === b;
};

/** Every value that differs from the key, like { customer: "Rohit", field: "date", got: … }. */
export function mistakes(orders: readonly Record<string, unknown>[]) {
  return ANSWER_KEY.flatMap((want) => {
    const order = orders.find((item) => item.customer === want.customer);
    return FIELDS.filter((field) => !order || !same(field, order[field], want[field])).map(
      (field) => ({ customer: String(want.customer), field, got: order?.[field] }),
    );
  });
}
