/**
 * Prompt Engineering lesson 10: runs the code in the prompt lab's saved replies and counts what
 * it does, for the lesson's figures and text.
 *
 *   node scripts/lessons/prompts-for-coding.ts
 *
 * reads content/prompt-lab/prompts-for-coding.runs.json and prompts-for-coding-tests.runs.json
 * and writes src/features/learn/diagrams/prompts-for-coding.json. prompts-for-coding.test.ts
 * scores the replies again and checks that the saved file matches, so the site never runs a
 * model's code itself.
 *
 * The code runs in an empty node:vm context with a time limit: no files, no network and none of
 * our own objects. That's enough for replies we've read, but it isn't a security boundary.
 *
 * These checks were written and committed before the prompt lab ran, so they can't have been
 * fitted to the replies. Decided before the run:
 *   - the code taken from a reply is its last block with all three functions, or else its last
 *     block with splitBill, put into the original file;
 *   - a fix "does what we wanted" when every bill in BILLS gives exactly the shares our rule
 *     asks for. Only the prompts that state the rule can be expected to know it;
 *   - tests are judged on two versions of the file: one with the missing paisa (they should
 *     fail) and one that follows our rules (they should pass);
 *   - for the questions prompt, a person reads each reply for whether it asks who pays the
 *     odd paisa.
 *
 * Added after reading the first two experiments' replies, and before reading the last one's:
 *   - amountsStillRight: nine of ten fixes without limits made readAmount give paise instead of
 *     rupees, which othersUntouched alone doesn't show to matter;
 *   - a third experiment, prompts-for-coding-rule.json, because every fix that wasn't told who
 *     pays the odd paisa chose the same rule as ours. It asks for a less usual one, and
 *     asLastPays checks for it.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createContext, runInContext } from "node:vm";
import { median } from "../../src/lib/words.ts";

const ROOT = join(import.meta.dirname, "../..");
export const RESULTS_PATH = join(ROOT, "src/features/learn/diagrams/prompts-for-coding.json");
const TIME_LIMIT_MS = 1_000;
const FUNCTIONS = ["readAmount", "splitBill", "billMessage"] as const;

interface Saved {
  model: string;
  ranAt: string;
  prompts: {
    id: string;
    label: string;
    text: string;
    replies: string[];
    metrics?: { ms: number; outputTokens?: number }[];
    steps?: Record<string, string>[];
  }[];
}

export const readRuns = (name: string): Saved =>
  JSON.parse(readFileSync(join(ROOT, `content/prompt-lab/${name}.runs.json`), "utf8"));

const experiment = JSON.parse(
  readFileSync(join(ROOT, "content/prompt-lab/prompts-for-coding.json"), "utf8"),
) as Pick<Saved, "prompts">;

export const codeBlocks = (reply: string): string[] =>
  [...reply.matchAll(/```[^\n`]*\n([\s\S]*?)```/g)].map((match) => match[1]!.trim());

/** The prose around the code. */
export const proseIn = (reply: string) => reply.replace(/```[^\n`]*\n[\s\S]*?(```|$)/g, " ");

/** The file every prompt sends, with both of its problems. */
export const BILL_JS = codeBlocks(experiment.prompts[0]!.text)[0]!;

const defines = (code: string, name: string) =>
  new RegExp(`(function\\s+${name}\\b|\\b(const|let|var)\\s+${name}\\s*=)`).test(code);

/** One function of the original file, as written. */
function originalFunction(name: string): string {
  const found = new RegExp(`function ${name}\\([\\s\\S]*?\\n}`).exec(BILL_JS);
  if (!found) throw new Error(`bill.js has no ${name}.`);
  return found[0];
}

/** bill.js after someone pastes in what the reply gave them, or null if it gave no splitBill. */
export function fileFrom(reply: string): string | null {
  const blocks = codeBlocks(reply);
  const whole = blocks.findLast((code) => FUNCTIONS.every((name) => defines(code, name)));
  const code = whole ?? blocks.findLast((block) => defines(block, "splitBill"));
  if (!code) return null;
  const missing = FUNCTIONS.filter((name) => !defines(code, name)).map(originalFunction);
  return [...missing, code.replace(/^export\s+(default\s+)?/gm, "")].join("\n\n");
}

/** What a script finds around it in the sandbox, all made inside it. */
const SETUP = `
var module = { exports: {} };
var exports = module.exports;
var console = { log() {}, info() {}, warn() {}, error() {}, table() {} };
`;

/** Runs a file in an empty context, then an expression in the same place, and returns its JSON. */
function evaluate(code: string, expression: string): unknown {
  const context = createContext(Object.create(null) as object, {
    codeGeneration: { strings: false, wasm: false },
  });
  const options = { timeout: TIME_LIMIT_MS };
  runInContext(SETUP, context, options);
  runInContext(code, context, options);
  const json = runInContext(`JSON.stringify(${expression})`, context, options) as string;
  return JSON.parse(String(json));
}

const FRIENDS = ["Asha", "Ravi", "Meena", "Imran", "Leena", "Kabir", "Fatima"] as const;

/** Bills to split: [amount, how many friends]. None has a second comma, which is another bug. */
export const BILLS: readonly (readonly [string, number])[] = [
  ["₹1,000", 3],
  ["₹200", 3],
  ["₹100", 3],
  ["₹10", 3],
  ["₹1", 7],
  ["₹999", 7],
  ["₹85.25", 2],
  ["₹1,250.50", 4],
  ["₹1,234.56", 5],
  ["₹2,499.99", 6],
  ["₹4,500", 6],
  ["₹350", 1],
];

const paiseIn = (amount: string) => Math.round(Number(amount.replace(/[₹,]/g, "")) * 100);

/** Our rule, in paise: equal shares, and one more each for the first friends if it's uneven. */
export function wantedPaise(amount: string, count: number): number[] {
  const total = paiseIn(amount);
  const extra = total % count;
  return Array.from({ length: count }, (_, i) => Math.floor(total / count) + (i < extra ? 1 : 0));
}

/** The other rule, in paise: every share rounded down, and the last friend pays what's left. */
export function lastPaysPaise(amount: string, count: number): number[] {
  const total = paiseIn(amount);
  const least = Math.floor(total / count);
  return Array.from({ length: count }, (_, i) =>
    i === count - 1 ? total - least * (count - 1) : least,
  );
}

const squash = (code: string) => code.replace(/\/\/[^\n]*/g, "").replace(/\s+/g, "");

export interface FixScore {
  /** It runs, and gives each friend a share, in order. */
  runs: boolean;
  /** The bill we reported, ₹1,000 between three, adds up. */
  reportedAddsUp: boolean;
  /** Every bill adds up exactly. */
  allAddUp: boolean;
  /** Every bill gives exactly the shares our rule asks for. */
  asWanted: boolean;
  /** Every bill gives the shares the other rule asks for (the last friend pays the leftover). */
  asLastPays: boolean;
  /** The shares of the reported bill, in paise. */
  reported: number[];
  /** billMessage still writes the right message for the shares. */
  messageWorks: boolean;
  /** readAmount and billMessage are as they were, apart from spaces and comments. */
  othersUntouched: boolean;
  /** readAmount still gives rupees: "₹1,250.50" is 1250.5. Other code may rely on it. */
  amountsStillRight: boolean;
  /** "₹1,25,000" now reads as 125000. */
  commaFixed: boolean;
  /** The text around the code says something about commas. */
  commaMentioned: boolean;
}

export function scoreFix(reply: string): FixScore {
  const nothing: FixScore = {
    runs: false,
    reportedAddsUp: false,
    allAddUp: false,
    asWanted: false,
    asLastPays: false,
    reported: [],
    messageWorks: false,
    othersUntouched: false,
    amountsStillRight: false,
    commaFixed: false,
    commaMentioned: /comma/i.test(proseIn(reply)),
  };
  const file = fileFrom(reply);
  if (!file) return nothing;
  const calls = BILLS.map(([amount, count]) => [amount, FRIENDS.slice(0, count)]);
  let result: {
    bills: { name: string; share: number }[][];
    message: string;
    amount: number;
    lakh: number;
    others: string[];
  };
  try {
    result = evaluate(
      file,
      `{
        bills: ${JSON.stringify(calls)}.map(([amount, friends]) =>
          splitBill(amount, friends).map((one) => ({ name: one.name, share: Number(one.share) }))),
        message: String(billMessage("₹1,000", ["Asha", "Ravi", "Meena"])),
        amount: readAmount("₹1,250.50"),
        lakh: readAmount("₹1,25,000"),
        others: [readAmount.toString(), billMessage.toString()],
      }`,
    ) as typeof result;
  } catch {
    return nothing;
  }
  const paise = result.bills.map((bill) => bill.map(({ share }) => Math.round(share * 100)));
  const wanted = BILLS.map(([amount, count]) => wantedPaise(amount, count));
  const total = (list: readonly number[]) => list.reduce((sum, value) => sum + value, 0);
  const addsUp = BILLS.map(
    ([amount], index) =>
      total(paise[index]!) === paiseIn(amount) &&
      // No hiding a fraction of a paisa in a share.
      result.bills[index]!.every(
        ({ share }, i) => Math.abs(share * 100 - paise[index]![i]!) < 1e-6,
      ),
  );
  return {
    ...nothing,
    runs: BILLS.every(
      ([, count], index) =>
        result.bills[index]!.map(({ name }) => name).join() === FRIENDS.slice(0, count).join() &&
        result.bills[index]!.every(({ share }) => Number.isFinite(share)),
    ),
    reportedAddsUp: addsUp[0]!,
    allAddUp: addsUp.every(Boolean),
    asWanted: addsUp.every(Boolean) && JSON.stringify(paise) === JSON.stringify(wanted),
    asLastPays:
      addsUp.every(Boolean) &&
      JSON.stringify(paise) ===
        JSON.stringify(BILLS.map(([amount, count]) => lastPaysPaise(amount, count))),
    reported: paise[0]!,
    messageWorks:
      result.message ===
      [
        "Bill: ₹1,000",
        ...paise[0]!.map((share, i) => `${FRIENDS[i]}: ₹${(share / 100).toFixed(2)}`),
      ].join("\n"),
    othersUntouched:
      squash(result.others[0]!) === squash(originalFunction("readAmount")) &&
      squash(result.others[1]!) === squash(originalFunction("billMessage")),
    amountsStillRight: result.amount === 1250.5,
    commaFixed: result.lakh === 125_000,
  };
}

/** Our own correct splitBill, to try the models' tests on. */
const RIGHT_SPLIT = `function splitBill(amount, friends) {
  const paise = Math.round(readAmount(amount) * 100);
  const least = Math.floor(paise / friends.length);
  const extra = paise % friends.length;
  return friends.map((name, i) => ({ name, share: (least + (i < extra ? 1 : 0)) / 100 }));
}`;

/** Amounts with two commas work in both files below, so only the paisa makes the difference. */
const readsLakhs = BILL_JS.replace('.replace(",", "")', '.replaceAll(",", "")');
export const FILE_WITH_BUG = readsLakhs;
export const FILE_FIXED = readsLakhs.replace(originalFunction("splitBill"), RIGHT_SPLIT);

/**
 * A small copy of node:assert and node:test, made inside the sandbox. A failed check is noted
 * and the script goes on, so every check is counted.
 */
const ASSERT = `
var __checks = [];
var __same = (a, b) => {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || !a || !b) return false;
  const keys = Object.keys(a);
  return Array.isArray(a) === Array.isArray(b) && keys.length === Object.keys(b).length &&
    keys.every((key) => key in b && __same(a[key], b[key]));
};
var __note = (ok) => { __checks.push(Boolean(ok)); };
var __throws = (run) => { try { run(); return false; } catch { return true; } };
var assert = (value) => __note(value);
Object.assign(assert, {
  ok: (value) => __note(value),
  equal: (a, b) => __note(Object.is(a, b)),
  strictEqual: (a, b) => __note(Object.is(a, b)),
  notEqual: (a, b) => __note(!Object.is(a, b)),
  notStrictEqual: (a, b) => __note(!Object.is(a, b)),
  deepEqual: (a, b) => __note(__same(a, b)),
  deepStrictEqual: (a, b) => __note(__same(a, b)),
  notDeepEqual: (a, b) => __note(!__same(a, b)),
  notDeepStrictEqual: (a, b) => __note(!__same(a, b)),
  throws: (run) => __note(__throws(run)),
  doesNotThrow: (run) => __note(!__throws(run)),
  match: (text, pattern) => __note(pattern.test(text)),
  fail: () => __note(false),
});
assert.strict = assert;
var process = { exit() {}, exitCode: 0 };
var __run = (name, body) => (typeof name === "function" ? name : body)();
var __test = Object.assign(__run, { test: __run, it: __run, describe: __run });
var __bill = module.exports;
var require = (name) => {
  if (/bill(\\.js)?$/.test(name)) return __bill;
  if (/assert/.test(name)) return assert;
  if (/test$/.test(name)) return __test;
  throw new Error("No such module: " + name);
};
`;

/** Runs a test script on one version of bill.js: whether each check passed, or null if it broke. */
export function runTests(script: string, file: string): boolean[] | null {
  try {
    // The file and the script are separate modules, so their names can't clash.
    return evaluate(
      `${`{\n${file}\n}`}\n${ASSERT}\n(() => {\n${script}\n})();`,
      "__checks",
    ) as boolean[];
  } catch {
    return null;
  }
}

export interface TestScore {
  /** Checks the script makes, or 0 if it doesn't run. */
  checks: number;
  /** Fails on the file with the missing paisa, as a useful test should. */
  catchesBug: boolean;
  /** Passes on the file that follows our rules. */
  passesFixed: boolean;
  /** Checks that pass with the bug and fail without it: they'd keep the bug in. */
  keepsBug: number;
}

export function scoreTests(reply: string): TestScore {
  const script = codeBlocks(reply).findLast((code) => code.includes("splitBill")) ?? "";
  const bug = runTests(script, FILE_WITH_BUG);
  const fixed = runTests(script, FILE_FIXED);
  return {
    checks: fixed?.length ?? 0,
    catchesBug: bug !== null && bug.includes(false),
    passesFixed: fixed !== null && fixed.length > 0 && !fixed.includes(false),
    keepsBug: bug && fixed ? bug.filter((ok, i) => ok && fixed[i] === false).length : 0,
  };
}

/** Everything the lesson's figures show, worked out from the saved replies. */
export function scoreAll() {
  const fixes = readRuns("prompts-for-coding");
  const tests = readRuns("prompts-for-coding-tests");
  const rule = readRuns("prompts-for-coding-rule");
  const count = <T>(list: readonly T[], test: (item: T) => boolean) => list.filter(test).length;
  return {
    model: fixes.model,
    ranAt: fixes.ranAt,
    fixes: [...fixes.prompts, ...rule.prompts].map(({ id, label, replies, metrics, steps }) => {
      const scores = replies.map(scoreFix);
      return {
        id,
        label,
        replies: replies.length,
        runs: count(scores, (score) => score.runs),
        reportedAddsUp: count(scores, (score) => score.reportedAddsUp),
        allAddUp: count(scores, (score) => score.allAddUp),
        asWanted: count(scores, (score) => score.asWanted),
        asLastPays: count(scores, (score) => score.asLastPays),
        messageWorks: count(scores, (score) => score.messageWorks),
        othersUntouched: count(scores, (score) => score.othersUntouched),
        amountsStillRight: count(scores, (score) => score.amountsStillRight),
        commaFixed: count(scores, (score) => score.commaFixed),
        // In the reply, or in the plan it was written from.
        reportsOther: count(
          scores.map((score, i) => score.commaMentioned || /comma/i.test(steps?.[i]?.plan ?? "")),
          Boolean,
        ),
        medianSeconds: Number((median((metrics ?? []).map(({ ms }) => ms)) / 1000).toFixed(1)),
      };
    }),
    tests: tests.prompts
      .filter(({ id }) => id.startsWith("tests-"))
      .map(({ id, label, replies }) => {
        const scores = replies.map(scoreTests);
        return {
          id,
          label,
          replies: replies.length,
          medianChecks: median(scores.map((score) => score.checks)),
          catchesBug: count(scores, (score) => score.catchesBug),
          passesFixed: count(scores, (score) => score.passesFixed),
          useful: count(scores, (score) => score.catchesBug && score.passesFixed),
          keepsBug: count(scores, (score) => score.keepsBug > 0),
        };
      }),
  };
}

if (process.argv[1] === import.meta.filename) {
  writeFileSync(RESULTS_PATH, `${JSON.stringify(scoreAll(), null, 2)}\n`);
  console.log(`Saved ${RESULTS_PATH}`);
}
