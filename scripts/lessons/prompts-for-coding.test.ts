import { readFileSync } from "node:fs";
import { Script } from "node:vm";
import { describe, expect, it } from "vitest";
import {
  BILL_JS,
  FILE_FIXED,
  FILE_WITH_BUG,
  RESULTS_PATH,
  runTests,
  scoreAll,
  scoreFix,
  scoreTests,
  wantedPaise,
} from "./prompts-for-coding.ts";

const block = (code: string) => `Here you go:\n\n\`\`\`js\n${code}\n\`\`\`\n`;

describe("scoring a fix", () => {
  it("finds the missing paisa in the file we send, and nothing else changed", () => {
    expect(scoreFix(block(BILL_JS))).toMatchObject({
      runs: true,
      reportedAddsUp: false,
      allAddUp: false,
      asWanted: false,
      reported: [33333, 33333, 33333],
      messageWorks: true,
      othersUntouched: true,
      commaFixed: false,
      commaMentioned: false,
    });
  });

  it("passes our own correct file, and sees that readAmount changed", () => {
    expect(scoreFix(block(FILE_FIXED))).toMatchObject({
      allAddUp: true,
      asWanted: true,
      reported: [33334, 33333, 33333],
      messageWorks: true,
      othersUntouched: false,
      commaFixed: true,
    });
  });

  it("tells adding up from paying in the order we want", () => {
    const lastPays = `const splitBill = (amount, friends) => {
      const paise = Math.round(readAmount(amount) * 100);
      const least = Math.floor(paise / friends.length);
      return friends.map((name, i) => ({ name, share: (i === friends.length - 1
        ? paise - least * (friends.length - 1) : least) / 100 }));
    };`;
    expect(scoreFix(block(lastPays))).toMatchObject({
      allAddUp: true,
      asWanted: false,
      asLastPays: true,
      reported: [33333, 33333, 33334],
      othersUntouched: true,
      amountsStillRight: true,
    });
  });

  it("sees when readAmount starts giving paise", () => {
    const paise = BILL_JS.replace(/return Number\((.*)\);/, "return Number($1) * 100;").replace(
      "const total = readAmount(amount);",
      "const total = readAmount(amount) / 100;",
    );
    expect(scoreFix(block(paise))).toMatchObject({
      runs: true,
      messageWorks: true,
      othersUntouched: false,
      amountsStillRight: false,
    });
  });

  it("fails a reply with no code, code that breaks and code that never stops", () => {
    for (const reply of [
      "Which friend should pay?",
      block("function splitBill() { return oops; }"),
      block("function splitBill() { while (true) {} }"),
    ]) {
      expect(scoreFix(reply)).toMatchObject({ runs: false, asWanted: false });
    }
  });

  it("gives the first friends the odd paise", () => {
    expect(wantedPaise("₹1,000", 3)).toEqual([33334, 33333, 33333]);
    expect(wantedPaise("₹200", 3)).toEqual([6667, 6667, 6666]);
  });
});

describe("scoring tests", () => {
  const start = `const assert = require("node:assert/strict");
const { splitBill } = require("./bill.js");
`;
  const shares = (list: string) =>
    `${start}assert.deepEqual(splitBill("₹1,000", ["A", "B", "C"]).map((s) => s.share), [${list}]);`;

  it("finds tests that catch the bug, and tests that would keep it", () => {
    expect(scoreTests(block(shares("333.34, 333.33, 333.33")))).toEqual({
      checks: 1,
      catchesBug: true,
      passesFixed: true,
      keepsBug: 0,
    });
    expect(scoreTests(block(shares("333.33, 333.33, 333.33")))).toEqual({
      checks: 1,
      catchesBug: false,
      passesFixed: false,
      keepsBug: 1,
    });
  });

  it("counts every check, even after one fails, and reports a script that breaks", () => {
    const script = `${start}assert.equal(1, 2);\nassert.ok(true);`;
    expect(runTests(script, FILE_WITH_BUG)).toEqual([false, true]);
    expect(runTests(`${start}nope();`, FILE_FIXED)).toBeNull();
  });
});

describe("the lesson's results", () => {
  it("match the saved replies when their code is run again", () => {
    expect(scoreAll()).toEqual(JSON.parse(readFileSync(RESULTS_PATH, "utf8")));
  });

  it("shows the error bill.js really gives for a number", () => {
    // Its own scope, so the file's functions and module stay out of the test's.
    const code = `(() => { const module = {}; ${BILL_JS}\nreturn splitBill; })()`;
    const splitBill = new Script(code, { filename: "bill.js" }).runInThisContext() as (
      amount: unknown,
      friends: string[],
    ) => unknown;
    let stack = "";
    try {
      splitBill(1000, ["Asha", "Ravi", "Meena"]);
    } catch (error) {
      stack = (error as Error).stack!;
    }
    const lesson = readFileSync(
      "content/learn/prompt-engineering/10-prompts-for-coding.mdx",
      "utf8",
    );
    expect(lesson).toContain(stack.split("\n").slice(0, 3).join("\n"));
  });
});
