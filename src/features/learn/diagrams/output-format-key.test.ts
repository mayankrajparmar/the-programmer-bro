import { describe, expect, it } from "vitest";
import {
  ANSWER_KEY,
  mistakes,
  parseInside,
  parseWhole,
  shapeOf,
  tableIn,
  tableOrders,
} from "./output-format-key";

/* Checks the scoring on replies written by hand, before any real reply existed. */

const RIGHT = JSON.stringify({ orders: ANSWER_KEY });

describe("reading JSON replies", () => {
  it("reads bare JSON as it is, and JSON in a code block only once it's taken out", () => {
    expect(parseWhole(RIGHT)).toEqual({ orders: ANSWER_KEY });
    const fenced = `Here you go:\n\n\`\`\`json\n${RIGHT}\n\`\`\`\n\nNote: check the dates.`;
    expect(parseWhole(fenced)).toBeUndefined();
    expect(parseInside(fenced)).toEqual({ orders: ANSWER_KEY });
  });

  it("tells shapes apart by the list's name and the field names, not their order", () => {
    expect(shapeOf([{ b: 1, a: 2 }])).toBe(shapeOf([{ a: 1, b: 2 }]));
    expect(shapeOf([{ name: "x" }])).not.toBe(shapeOf([{ customer: "x" }]));
    expect(shapeOf({ orders: [{ a: 1 }] })).not.toBe(shapeOf([{ a: 1 }]));
  });
});

describe("reading tables", () => {
  const table = [
    "| customer | item | quantity | date | delivery_area | advance |",
    "| --- | --- | --- | --- | --- | --- |",
    ...ANSWER_KEY.map(
      (order) =>
        `| ${Object.values(order)
          .map((v) => v ?? "")
          .join(" | ")} |`,
    ),
  ].join("\n");

  it("reads the columns and rows, and scores them like JSON", () => {
    const found = tableIn(table)!;
    expect(found.columns).toHaveLength(6);
    expect(found.extra).toBe("");
    expect(mistakes(tableOrders(found))).toEqual([]);
  });

  it("notices text around the table", () => {
    expect(tableIn(`Here is the table:\n\n${table}\n\n*Lakshmi's item isn't clear.`)!.extra).toBe(
      "Here is the table:\n\n\n*Lakshmi's item isn't clear.",
    );
  });
});

describe("scoring values", () => {
  const change = (customer: string, values: object) =>
    ANSWER_KEY.map((order) => (order.customer === customer ? { ...order, ...values } : order));

  it("finds no mistakes in the key itself", () => {
    expect(mistakes(ANSWER_KEY)).toEqual([]);
  });

  it("catches each trap", () => {
    expect(mistakes(change("Farhan", { quantity: 12 }))).toHaveLength(1);
    expect(mistakes(change("Rohit", { date: "2027-04-01" }))).toHaveLength(1);
    expect(mistakes(change("Lakshmi", { item: "Same as last time", quantity: 1 }))).toEqual([
      { customer: "Lakshmi", field: "item", got: "Same as last time" },
      { customer: "Lakshmi", field: "quantity", got: 1 },
    ]);
  });

  it("is strict about types, and counts a missing order as six mistakes", () => {
    expect(mistakes(change("Rohit", { advance: "500" }))).toHaveLength(1);
    expect(mistakes(ANSWER_KEY.slice(1))).toHaveLength(6);
  });

  it("treats a singular and plural item as the same", () => {
    expect(mistakes(change("Rohit", { item: "Pineapple cake" }))).toEqual([]);
  });
});
