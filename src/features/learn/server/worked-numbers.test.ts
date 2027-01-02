import { readFileSync } from "node:fs";
import path from "node:path";
import * as cl100k from "gpt-tokenizer/encoding/cl100k_base";
import * as o200k from "gpt-tokenizer/encoding/o200k_base";
import * as r50k from "gpt-tokenizer/encoding/r50k_base";
import { describe, expect, it } from "vitest";
import CAPSTONE_QUIZ from "../../../../content/quizzes/capstone.json";
import CAN_AI_REASON_QUIZ from "../../../../content/quizzes/can-ai-reason.json";
import HOW_MODELS_LEARN_QUIZ from "../../../../content/quizzes/how-models-learn.json";
import MULTIMODAL_QUIZ from "../../../../content/quizzes/multimodal-and-agents.json";
import RESPONSIBLE_QUIZ from "../../../../content/quizzes/responsible-ai.json";
import NEURAL_NETWORKS_QUIZ from "../../../../content/quizzes/neural-networks.json";
import { DIGIT_NETWORK, outputPercent } from "../diagrams/digit-network";
import { BASE, TRAINING_STAGES } from "../diagrams/base-model";
import { GPT2, targetShare } from "../diagrams/gpt2-attention";
import { CAPSTONE, JOURNEY, journeyMarkdown, MODEL, REPLY_TEXT } from "../diagrams/capstone";
import { LEARN, samosaLoss } from "../diagrams/how-models-learn";
import {
  AGENT_RUN,
  CHEAPEST,
  IMAGE,
  inSamosa,
  PATCH_COUNT,
  PATCHES_PER_SIDE,
  TRAINS,
  VOICE_LATENCY,
  voiceMarkdown,
} from "../diagrams/multimodal-agents";
import { AIME, BILL, BILL_ANSWER, BILL_STEPS } from "../diagrams/reasoning";
import { BLOCK_ORDER, BLOCK_PARTS } from "../diagrams/transformer-block";
import GLOVE_SAMPLE from "../diagrams/glove-sample.json";
import { BIAS, biasMarkdown, leanText } from "../diagrams/responsible-ai";
import {
  CHAT,
  CHAT_TEXT,
  CONTEXT_TEST,
  chanceRows,
  CUE,
  PARTS,
} from "../diagrams/what-is-a-prompt";
import PROMPT_QUIZ from "../../../../content/quizzes/what-is-a-prompt.json";
import BRIEF_QUIZ from "../../../../content/quizzes/say-what-you-want.json";
import LEAVE_QUIZ from "../../../../content/quizzes/context-and-why.json";
import EXAMPLES_QUIZ from "../../../../content/quizzes/examples.json";
import {
  DESCRIPTIONS,
  EXAMPLE_RUNS,
  phraseCount,
  ranOn as examplesRanOn,
  sortingResults,
  sortingSummary,
} from "../diagrams/examples";
import { ANSWER_KEY, LABELS } from "../diagrams/examples-key";
import ROLES_QUIZ from "../../../../content/quizzes/roles-and-system-prompts.json";
import STRUCTURE_QUIZ from "../../../../content/quizzes/structure-long-prompts.json";
import FORMAT_QUIZ from "../../../../content/quizzes/output-format.json";
import CHAIN_QUIZ from "../../../../content/quizzes/prompt-chaining.json";
import CODING_RUNS from "../../../../content/prompt-lab/prompts-for-coding.runs.json";
import CODING_TEST_RUNS from "../../../../content/prompt-lab/prompts-for-coding-tests.runs.json";
import CODING_RULE_RUNS from "../../../../content/prompt-lab/prompts-for-coding-rule.runs.json";
import THINK_QUIZ from "../../../../content/quizzes/room-to-think.json";
import {
  finalTotal,
  RIGHT_TOTAL,
  ranOn as thinkRanOn,
  THINK_RUNS,
  thinkRun,
  thinkStats,
  wrongTotals,
} from "../diagrams/room-to-think";
import {
  ANSWER_TEST,
  measureCount as structureCount,
  NOTICE_TEST,
  promptText,
  ranOn as structureRanOn,
  replyCount,
} from "../diagrams/structure";
import {
  measureCount,
  medianWords,
  openingLine,
  ROLE_RUNS,
  roleRun,
  ROLES,
  ranOn as rolesRanOn,
} from "../diagrams/roles";
import {
  LEAVE_RUNS,
  NEEDS,
  ranOn as leaveRanOn,
  repliesWith,
  replyStats as leaveStats,
} from "../diagrams/context-and-why";
import { countWords, replyShape } from "@/lib/words";
import {
  BRIEF_PARTS,
  BRIEF_RUNS,
  rangeText,
  ranOn,
  replyStats,
} from "../diagrams/say-what-you-want";
import { MEANING_MAP } from "../diagrams/meaning-map";
import {
  FIELD_NAMES,
  FORMAT_RUNS,
  formatRun,
  formatStats,
  nameCount,
  ranOn as formatRanOn,
  replyOrders,
} from "../diagrams/output-format";
import {
  articleStats,
  articleWords,
  chainRun,
  FIRST_RUNS,
  FIXED_RUNS,
  medianSeconds,
  ranOn as chainRanOn,
  REVIEW_COUNTS,
  stepReplies,
} from "../diagrams/prompt-chaining";
import { fixResult, TEST_CARDS, testResult } from "../diagrams/prompts-for-coding";
import {
  FACT_RUNS,
  factCounts,
  INJECTION_AGAIN_RUNS,
  INJECTION_RUNS,
  NOTES_RUNS,
  notesCounts,
  ranOn as honestRanOn,
  repliesTo,
  RULES_RUNS,
  summariesFrom,
  SUMMARY_CARDS,
  summaryCounts,
} from "../diagrams/honest-answers";
import { answersIn, checkRuleAnswers, PLANTED } from "../diagrams/honest-answers-key";
import { ranOnDate } from "../diagrams/prompt-runs";
import { checkRules, madeUpNames, score, VOLUNTEERS } from "../diagrams/prompt-chaining-key";
import { buysChai, CHAI_EXAMPLE, chaiTotal, signed } from "../diagrams/neuron";
import { NEXT_WORD_CHOICES } from "../diagrams/next-token";
import {
  ENGLISH_SENTENCE,
  ENGLISH_TOKENS,
  HINDI_SENTENCE,
  HINDI_TOKENS,
  TOKEN_COUNTS,
} from "../diagrams/token-data";
import { getLesson } from "./content";

interface Encoder {
  encode: (text: string) => number[];
  decode: (ids: number[]) => string;
}

/*
 * Lessons that show worked numbers get a test that redoes the maths, so a figure
 * and the table built from it can't drift apart. Lesson 5's token splits are checked
 * against the real tokenizers (the gpt-tokenizer package, a dev dependency). Lesson 7's
 * numbers are checked against a sample of real GloVe vectors, written by
 * scripts/lessons/glove-embeddings.py, which also checks the parts that need all
 * 400,000 words (nearest neighbours, and which words GloVe doesn't have). Lesson 9's
 * network numbers come from scripts/lessons/digit-network.py, via digit-network.json, and
 * lesson 10's GPT-2 numbers from scripts/lessons/gpt2-attention.py, via gpt2-attention.json,
 * lesson 11's training runs from scripts/lessons/how-models-learn.py, and lesson 12's GPT-2
 * outputs from scripts/lessons/base-model.py. Lesson 13 quotes published results, so its
 * test checks the sums built from them and that the text quotes them consistently.
 */

/** Temperature scaling: each probability to the power 1/T, then rescaled to add up to 100. */
function withTemperature(percents: readonly number[], temperature: number): number[] {
  const weights = percents.map((percent) => (percent / 100) ** (1 / temperature));
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  return weights.map((weight) => (weight / total) * 100);
}

/** Whole percents that still add up to 100 (largest remainder first). */
function roundTo100(values: readonly number[]): number[] {
  const floors = values.map(Math.floor);
  const order = values
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder);
  let left = 100 - floors.reduce((sum, value) => sum + value, 0);
  for (const { index } of order) {
    if (left-- <= 0) break;
    floors[index] = (floors[index] ?? 0) + 1;
  }
  return floors;
}

const cell = (percent: number) => (percent === 0 ? "under 1%" : `${percent}%`);

describe("worked numbers in lesson 4", () => {
  const lesson = getLesson("how-ai-works", "next-word");
  const percents = NEXT_WORD_CHOICES.map((choice) => choice.percent);

  it("starts from probabilities that add up to 100%", () => {
    expect(percents.reduce((sum, percent) => sum + percent, 0)).toBe(100);
  });

  it("shows the right numbers in the temperature table", () => {
    if (!lesson) throw new Error("lesson 4 is missing");
    const rows = lesson.body
      .split("\n")
      .filter(
        (line) => line.startsWith("| ") && !line.includes("---") && !line.includes("Next word"),
      )
      .map((line) =>
        line
          .split("|")
          .slice(1, -1)
          .map((part) => part.trim()),
      );
    const columns = [0.5, 1, 1.5].map((t) => roundTo100(withTemperature(percents, t)));

    expect(rows.map((row) => row[0])).toEqual(NEXT_WORD_CHOICES.map((choice) => choice.word));
    rows.forEach((row, i) => {
      expect(row.slice(1), String(row[0])).toEqual(columns.map((column) => cell(column[i] ?? -1)));
    });
  });

  it("gets the odds of at least one ice cream in 10 tries right", () => {
    const iceCream = (t: number) => (withTemperature(percents, t).at(-1) ?? 0) / 100;
    const atLeastOnce = (t: number) => 1 - (1 - iceCream(t)) ** 10;
    expect(atLeastOnce(1)).toBeCloseTo(0.1, 1); // "about 1 in 10"
    expect(atLeastOnce(1.5)).toBeCloseTo(0.25, 1); // "about 1 in 4"
    expect(lesson?.body).toContain("about 1 in 10");
    expect(lesson?.body).toContain("about 1 in 4");
  });
});

describe("worked numbers in lesson 5", () => {
  const lesson = getLesson("how-ai-works", "tokens");
  const pieces = (encoder: Encoder, text: string) =>
    encoder.encode(text).map((id) => encoder.decode([id]));

  it("shows GPT-4o's real split of the English sentence, with IDs", () => {
    const ids = o200k.encode(ENGLISH_SENTENCE);
    expect(ENGLISH_TOKENS.map((token) => token.id)).toEqual(ids);
    expect(ENGLISH_TOKENS.map((token) => token.text)).toEqual(pieces(o200k, ENGLISH_SENTENCE));
  });

  it("shows GPT-4o's real split of the Hindi sentence", () => {
    expect(HINDI_TOKENS).toEqual(pieces(o200k, HINDI_SENTENCE));
  });

  it("counts both sentences correctly with each tokenizer, in the data and the table", () => {
    const encoders: Record<string, Encoder> = {
      r50k_base: r50k,
      cl100k_base: cl100k,
      o200k_base: o200k,
    };
    for (const row of TOKEN_COUNTS) {
      const encoder = encoders[row.encoding];
      if (!encoder) throw new Error(row.encoding);
      expect(encoder.encode(ENGLISH_SENTENCE), row.tokenizer).toHaveLength(row.english);
      expect(encoder.encode(HINDI_SENTENCE), row.tokenizer).toHaveLength(row.hindi);
      expect(lesson?.body).toMatch(
        new RegExp(
          `\\| ${row.tokenizer.replace(/[()]/g, "\\$&")} +\\| ${row.english} +\\| ${row.hindi} +\\|`,
        ),
      );
    }
    expect(lesson?.body).toContain("cuts the sentence into 7 pieces");
    expect(lesson?.body).toContain("you get 23 pieces");
  });

  it("gets the example words right", () => {
    expect(pieces(o200k, " unbelievable")).toEqual([" unbelievable"]);
    expect(pieces(o200k, "Bengaluru")).toEqual(["B", "eng", "al", "uru"]);
    expect(pieces(o200k, "strawberry")).toEqual(["st", "raw", "berry"]);
    expect(o200k.encode("Hello")).toEqual([13225]);
    expect(o200k.encode(" hello")).toEqual([40617]);
    expect(pieces(o200k, "HELLO")).toEqual(["HEL", "LO"]);
  });

  it("puts GPT-4o's vocabulary at about 200,000 tokens", () => {
    expect(() => o200k.decode([199_999])).not.toThrow();
    expect(() => o200k.decode([201_000])).toThrow();
  });

  it("converts context windows to words and pages correctly", () => {
    const words = (tokens: number) => tokens * 0.75; // OpenAI's rule of thumb
    expect(words(1024) / 300).toBeCloseTo(2.5, 0); // "about two and a half pages"
    expect(words(128_000) / 300).toBeGreaterThan(300); // "roughly a 300-page book"
    expect(words(128_000) / 300).toBeLessThan(350);
  });
});

describe("worked numbers in lesson 7", () => {
  const lesson = getLesson("how-ai-works", "embeddings");
  const body = lesson?.body ?? "";
  const glove: Record<string, number[]> = GLOVE_SAMPLE;

  const vector = (word: string) => {
    const found = glove[word];
    if (!found) throw new Error(`${word} is missing from glove-sample.json`);
    return found;
  };
  const dot = (a: readonly number[], b: readonly number[]) =>
    a.reduce((sum, value, i) => sum + value * (b[i] ?? 0), 0);
  const unit = (word: string) => {
    const v = vector(word);
    const length = Math.sqrt(dot(v, v));
    return v.map((value) => value / length);
  };
  const similarity = (a: string, b: string) => dot(unit(a), unit(b));
  /** Two decimals, with a proper minus sign, as the lesson writes them. */
  const shown = (value: number) => value.toFixed(2).replace("-", "−");

  it("starts dosa's embedding with the numbers the lesson shows", () => {
    const first = vector("dosa")
      .slice(0, 6)
      .map((value) => (Math.abs(value) < 0.005 ? "0.00" : shown(value)));
    expect(body).toContain(`"Dosa" starts ${first.join(", ")} and carries on for another 94`);
    expect(vector("dosa")).toHaveLength(100);
  });

  it("shows the real cosine similarities in the table", () => {
    const rows = body.match(/^\| [a-z]+ and [a-z]+ +\| −?\d\.\d\d +\|$/gm) ?? [];
    expect(rows).toHaveLength(6);
    for (const row of rows) {
      const [, a = "", b = "", score] = /^\| ([a-z]+) and ([a-z]+) +\| (\S+)/.exec(row) ?? [];
      expect(shown(similarity(a, b)), `${a} and ${b}`).toBe(score);
    }
  });

  it("gets the cheap, expensive and budget scores right", () => {
    expect(body).toContain(
      `"cheap" scores ${shown(similarity("cheap", "expensive"))} with "expensive" but only ${shown(similarity("cheap", "budget"))} with "budget"`,
    );
  });

  it("finds queen and Tokyo with word sums", () => {
    const closest = (from: string, minus: string, plus: string) => {
      const target = unit(from).map(
        (value, i) => value - (unit(minus)[i] ?? 0) + (unit(plus)[i] ?? 0),
      );
      const others = Object.keys(glove).filter((word) => ![from, minus, plus].includes(word));
      return others.sort((a, b) => dot(unit(b), target) - dot(unit(a), target))[0];
    };
    expect(closest("king", "man", "woman")).toBe("queen");
    expect(closest("delhi", "india", "japan")).toBe("tokyo");
  });

  it("puts kabaddi nearer kho-kho than cricket, and UPI near Newsweek", () => {
    expect(similarity("kabaddi", "kho-kho")).toBeGreaterThan(similarity("kabaddi", "cricket"));
    expect(similarity("kabaddi", "cricket")).toBeLessThan(similarity("cricket", "football"));
    const others = Object.keys(glove).filter((word) => !["upi", "newsweek"].includes(word));
    for (const word of others) {
      expect(similarity("upi", "newsweek"), word).toBeGreaterThan(similarity("upi", word));
    }
  });

  it("draws the map from the real two-dimensional squash (PCA)", () => {
    // Centre the twelve unit vectors, then find the two directions with the most spread
    // through the 12×12 Gram matrix, by power iteration with deflation.
    const rows = MEANING_MAP.map((point) => unit(point.word));
    const mean =
      rows[0]?.map((_, i) => rows.reduce((sum, row) => sum + (row[i] ?? 0), 0) / rows.length) ?? [];
    const centred = rows.map((row) => row.map((value, i) => value - (mean[i] ?? 0)));
    const gram = centred.map((a) => centred.map((b) => dot(a, b)));
    const total = gram.reduce((sum, row, i) => sum + (row[i] ?? 0), 0);

    const components: { values: number[]; size: number }[] = [];
    for (let k = 0; k < 2; k++) {
      let u = gram.map((_, i) => 1 + i / 10);
      let size = 0;
      for (let step = 0; step < 2000; step++) {
        const next = gram.map((row) => dot(row, u));
        size = Math.sqrt(dot(next, next));
        u = next.map((value) => value / size);
      }
      components.push({ values: u.map((value) => value * Math.sqrt(size)), size });
      for (let i = 0; i < gram.length; i++) {
        for (let j = 0; j < gram.length; j++) {
          (gram[i] as number[])[j] = (gram[i]?.[j] ?? 0) - size * (u[i] ?? 0) * (u[j] ?? 0);
        }
      }
    }

    const [x = [], y = []] = components.map((component) => component.values);
    const average = (values: number[], from: number) =>
      values.slice(from, from + 4).reduce((sum, value) => sum + value, 0) / 4;
    // Food on the left and sport at the top, as the script orients them.
    const xs = average(x, 0) > 0 ? x.map((value) => -value) : x;
    const ys = average(y, 4) < 0 ? y.map((value) => -value) : y;
    const scale = (values: number[]) => {
      const low = Math.min(...values);
      const high = Math.max(...values);
      return values.map((value) => ((value - low) / (high - low)) * 100);
    };
    const [sx, sy] = [scale(xs), scale(ys)];
    MEANING_MAP.forEach((point, i) => {
      expect(point.x, point.word).toBeCloseTo(sx[i] ?? -1, 0);
      expect(point.y, point.word).toBeCloseTo(sy[i] ?? -1, 0);
    });

    const kept = ((components[0]?.size ?? 0) + (components[1]?.size ?? 0)) / total;
    expect(Math.round(kept * 100)).toBe(60);
    expect(body).toContain("keeps only about 60% of the differences");
  });
});

describe("worked numbers in lesson 8", () => {
  const body = getLesson("how-ai-works", "rag")?.body ?? "";
  // Lesson 5's rules of thumb: a token is about three-quarters of a word, a page about 300 words.
  const words = (tokens: number) => tokens * 0.75;
  const pages = (tokens: number) => words(tokens) / 300;

  it("converts OpenAI's 800-token chunks to words and pages", () => {
    expect(words(800)).toBe(600);
    expect(pages(800)).toBe(2);
    expect(body).toContain("up to 800 tokens by default, which is about 600 words, or two pages");
    expect(body).toContain("overlaps the one before it by 400 tokens");
  });

  it("agrees with Anthropic that 200,000 tokens is about 500 pages", () => {
    expect(pages(200_000)).toBe(500);
    expect(body).toContain("under 200,000 tokens, about 500 pages");
  });

  it("rounds the paper's Wikipedia swap results fairly", () => {
    // Lewis et al. (2020), section 4.5: right-year index 70% and 68%, wrong-year 12% and 4%.
    const rightYear = [70, 68];
    const wrongYear = [12, 4];
    for (const score of rightYear) expect(Math.round(score / 10) * 10).toBe(70);
    expect(Math.max(...wrongYear)).toBe(12);
    expect(body).toContain("named about 70% of them correctly");
    expect(body).toContain("it managed 12% or fewer");
  });
});

describe("worked numbers in lesson 9", () => {
  const body = getLesson("how-ai-works", "neural-networks")?.body ?? "";
  const net = DIGIT_NETWORK;
  /** Weights and biases in a fully connected network with these layer sizes. */
  const parameters = (layers: readonly number[]) =>
    layers.slice(1).reduce((sum, size, i) => sum + (layers[i] ?? 0) * size + size, 0);
  const grouped = (value: number) => value.toLocaleString("en-US");

  it("adds up every row of the chai table", () => {
    const rows = body.match(/^\| [01], [01], [01] +\|.*\|$/gm) ?? [];
    expect(rows).toHaveLength(4);
    for (const row of rows) {
      const cells = row
        .split("|")
        .slice(1, -1)
        .map((cell) => cell.trim());
      const values = (cells[0] ?? "").split(", ").map(Number);
      const total = chaiTotal(values);
      expect(cells[1], row).toMatch(new RegExp(`= ${signed(total)}$`));
      // The written sum: each input times its weight, then the bias.
      const terms = cells[1]
        ?.split(" = ")[0]
        ?.replaceAll("−", "-")
        .split(/ (?=[+-] )/);
      const written = terms?.reduce((sum, term) => sum + Number(term.replace(/\s/g, "")), 0);
      expect(written, row).toBe(total);
      expect(cells[2], row).toBe(buysChai(values) ? "Yes" : "No");
    }
    expect(body).toContain(`The total, ${chaiTotal(CHAI_EXAMPLE)}, is above 0`);
  });

  it("counts the parameters in our network, 3Blue1Brown's and Llama 3.1's comparison", () => {
    expect(net.parameters).toBe(parameters([net.inputs, net.hidden, net.outputs]));
    expect(net.parameters).toBe(64 * 16 + 16 + 16 * 10 + 10);
    expect(body).toContain(`That's ${grouped(net.parameters)} numbers`);
    expect(28 * 28).toBe(784);
    expect(parameters([784, 16, 16, 10])).toBe(13_002);
    expect(body).toContain("has 13,002 weights and biases");
    expect(Math.round(405e9 / net.parameters / 1e6)).toBe(335);
    expect(body).toContain("about 335 million times as many as ours");
  });

  it("reports the training run as the script recorded it", () => {
    expect(net.trainImages + net.testImages).toBe(net.images);
    expect(net.updates).toBe(net.passes * Math.ceil(net.trainImages / net.batch));
    const [before, ...rest] = net.accuracy;
    const after = rest.at(-1) ?? 0;
    expect(rest).toHaveLength(net.passes);
    expect(Math.round(((net.testImages - net.wrong) / net.testImages) * 1000) / 10).toBe(after);
    for (const text of [
      `${grouped(net.images)} handwritten digits`,
      `${net.testImages} images aside`,
      `read ${before}% of the test images correctly`,
      `After ${net.passes} passes`,
      `other ${grouped(net.trainImages)} images`,
      `${net.updates} rounds of nudging`,
      `read ${after}% correctly`,
      `only ${net.wrong} of the ${net.testImages} wrong`,
      `from ${before}% to ${after}% correct`,
    ]) {
      expect(body).toContain(text);
    }
  });

  it("shows the example image's real pixels and outputs", () => {
    const grid = net.example.pixels
      .map((row) => row.map((value) => String(value).padStart(2)).join(" "))
      .join("\n");
    expect(body).toContain(grid);
    const top = (percents: number[]) => percents.indexOf(Math.max(...percents));
    expect(top(net.example.before)).not.toBe(net.example.digit);
    expect(top(net.example.after)).toBe(net.example.digit);
    expect(body).toContain(`its top guess is ${top(net.example.before)}`);
    expect(body).toContain(
      `it's ${outputPercent(net.example.after[net.example.digit] ?? 0)} sure the image is a ${net.example.digit}`,
    );
    for (const percents of [net.example.before, net.example.after]) {
      const total = percents.reduce((sum, value) => sum + value, 0);
      expect(Math.abs(total - 100)).toBeLessThan(0.3); // each value rounded to 0.1
    }
  });

  it("gets the quiz's parameter count right", () => {
    const question = NEURAL_NETWORKS_QUIZ.questions.find((q) => q.id === "count-parameters");
    expect(question?.options[question.answer]).toBe(String(parameters([4, 3, 2])));
  });
});

describe("worked numbers in lesson 10", () => {
  const body = getLesson("how-ai-works", "transformer")?.body ?? "";
  const { model } = GPT2;
  const grouped = (value: number) => value.toLocaleString("en-US");
  // GPT-2's weights, from its design: Q, K and V together, the attention output, the
  // feed-forward network's two layers, and two normalisation steps.
  const attention =
    model.width * 3 * model.width + 3 * model.width + model.width ** 2 + model.width;
  const feedForward = model.width * model.mlp + model.mlp + model.mlp * model.width + model.width;
  const perBlock = attention + feedForward + 2 * 2 * model.width;

  it("adds up GPT-2's parameters from its design", () => {
    const embeddings = model.vocab * model.width + model.context * model.width;
    expect(embeddings + model.layers * perBlock + 2 * model.width).toBe(model.parameters);
    expect(Math.round(model.parameters / 1e6)).toBe(124);
    expect(body).toContain("with about 124 million parameters");
    expect(feedForward / perBlock).toBeCloseTo(2 / 3, 1);
    expect(body).toContain("hold about two-thirds of the parameters in each GPT-2 block");
    expect(body).toContain(
      `${model.width} numbers go in, through a hidden layer of ${grouped(model.mlp)} neurons`,
    );
  });

  it("counts the attention heads", () => {
    expect(model.layers * model.heads).toBe(144);
    expect(body).toContain(
      `GPT-2 has ${model.heads} heads in each of its ${model.layers} blocks, 144 in total`,
    );
    expect(126 * 128).toBe(16_128); // Llama 3.1 405B: 126 layers, 128 heads each
    expect(body).toContain("128 heads in each of its 126 layers: 16,128 heads");
    expect(body).toContain(`${GPT2.firstTokenTop} of GPT-2's 144 heads`);
  });

  it("shows the head's real attention, on GPT-2's real tokens", () => {
    for (const sentence of Object.values(GPT2.sentences)) {
      const tokens = r50k.encode(sentence.text).map((id) => r50k.decode([id]));
      expect(sentence.tokens).toEqual(tokens.slice(0, sentence.tokens.length));
      const total = sentence.percent.reduce((sum, value) => sum + value, 0);
      expect(Math.abs(total - 100)).toBeLessThan(0.3); // each value rounded to 0.1
    }
    const it = targetShare("it").toFixed(1);
    const she = targetShare("she").toFixed(1);
    const head = `layer ${GPT2.head.layer}, head ${GPT2.head.head}`;
    expect(body).toContain(
      `real attention from GPT-2 (${head}). The same head sends ${it}% of the attention from “it” to “suitcase”, and ${she}% of the attention from “she” to “Riya”`,
    );
    expect(body).toContain(`In a real GPT-2 head, "it" looks mostly at "suitcase"`);
    // "Mostly", leaving aside the first token (the attention sink).
    const itSentence = GPT2.sentences.it;
    const rest = itSentence.percent.slice(1);
    expect(itSentence.tokens[1 + rest.indexOf(Math.max(...rest))]).toBe(" suitcase");
  });

  it("shows GPT-2's real next-token probabilities", () => {
    expect(body).toContain(`We gave GPT-2 "${GPT2.next.prompt}"`);
    const rows = body.match(/^\| [a-z]+ +\| \d+\.\d% +\|$/gm) ?? [];
    expect(rows).toEqual(
      GPT2.next.tokens.map((token) =>
        expect.stringMatching(
          new RegExp(`^\\| ${token.text.trim()} +\\| ${token.percent.toFixed(1)}% +\\|$`),
        ),
      ),
    );
  });

  it("draws the block in the order GPT-2's own graph runs it", () => {
    // Read from the model by the script: normalise, attention, add, normalise, feed-forward, add.
    expect(BLOCK_ORDER).toEqual(GPT2.blockOrder);
    expect(BLOCK_ORDER).toEqual([
      "normalise",
      "attention",
      "add",
      "normalise",
      "feed-forward",
      "add",
    ]);
    expect(BLOCK_PARTS.attention.detail).toBe(`${model.heads} heads side by side`);
    expect(BLOCK_PARTS["feed-forward"].detail).toBe(
      `${model.width} → ${grouped(model.mlp)} → ${model.width}`,
    );
    expect(body).toContain(`GPT-2 stacks ${model.layers} of these, one after another`);
  });

  it("counts attention's comparisons for longer prompts", () => {
    // Each token compares itself with itself and every earlier token.
    const comparisons = (tokens: number) => (tokens * (tokens + 1)) / 2;
    expect(comparisons(1000)).toBe(500_500);
    expect(comparisons(2000)).toBe(2_001_000);
    expect(Math.round(comparisons(2000) / comparisons(1000))).toBe(4);
    expect(body).toContain(
      "1,000 tokens make 500,500 comparisons in each head, and 2,000 tokens make 2,001,000, about four times as many",
    );
  });
});

describe("worked numbers in lesson 11", () => {
  const body = getLesson("how-ai-works", "how-models-learn")?.body ?? "";
  const tableRows = (firstCell: RegExp) =>
    body
      .split("\n")
      .filter((line) => line.startsWith("| ") && firstCell.test(line.split("|")[1]?.trim() ?? ""))
      .map((line) =>
        line
          .split("|")
          .slice(1, -1)
          .map((cell) => cell.trim()),
      );
  /** Rupees as the lesson writes them: two decimals, a proper minus sign before the ₹. */
  const rupees = (value: number) => `${value < 0 ? "−" : ""}₹${Math.abs(value).toFixed(2)}`;
  const crossEntropy = (percent: number) => -Math.log(percent / 100);

  it("turns a real sentence into next-token practice questions with GPT-2's tokenizer", () => {
    const sentence = "Mumbai gets heavy rain every monsoon.";
    const tokens = r50k.encode(sentence).map((id) => r50k.decode([id]));
    const rows = tableRows(/^M/);
    expect(rows).toHaveLength(tokens.length - 1);
    rows.forEach(([seen, next], i) => {
      expect(seen).toBe(tokens.slice(0, i + 1).join(""));
      expect(next).toBe((tokens[i + 1] ?? "").replace(/^ /, "·"));
    });
    expect(body).toContain(
      `A sentence of ${tokens.length} tokens gives ${tokens.length - 1} practice questions`,
    );
  });

  it("works out the cross-entropy loss for GPT-2's real chances", () => {
    const rows = tableRows(/^(heavy|big|cold)$/);
    expect(rows).toHaveLength(3);
    for (const [word, given, loss] of rows) {
      const token = GPT2.next.tokens.find((t) => t.text.trim() === word);
      expect(given).toBe(`${token?.percent.toFixed(1)}%`);
      expect(loss).toBe(crossEntropy(token?.percent ?? 0).toFixed(2));
    }
    expect(crossEntropy(100)).toBeCloseTo(0);
    const start = LEARN.network.testLoss[0] ?? 0;
    expect(start).toBeGreaterThan(Math.log(10));
    expect(body).toContain(`started with a loss of ${start.toFixed(2)} on its test images`);
    expect(body).toContain(`which scores ${Math.log(10).toFixed(2)}`);
  });

  it("matches lesson 9's run, and counts its rounds of nudging", () => {
    const { network } = LEARN;
    expect(network.testAccuracy).toEqual(DIGIT_NETWORK.accuracy);
    expect(network.trainImages).toBe(DIGIT_NETWORK.trainImages);
    const perPass = Math.ceil(network.trainImages / DIGIT_NETWORK.batch);
    expect(network.updates).toBe(perPass * network.passes);
    expect(body).toContain(
      `${perPass} nudges per pass through its ${network.trainImages.toLocaleString("en-US")} images, and ${network.updates} over ${network.passes} passes`,
    );
    expect(body).toContain(
      `real loss of our handwriting network on ${network.testImages} test images`,
    );
  });

  it("runs gradient descent on the samosa price, as the table shows", () => {
    const { receipts, start, steps, runs } = LEARN.samosa;
    expect(receipts).toEqual([
      [1, 15],
      [2, 30],
      [3, 45],
      [5, 75],
    ]);
    const slope = (price: number) =>
      receipts.reduce((sum, [n = 0, bill = 0]) => sum + 2 * (price * n - bill) * n, 0) /
      receipts.length;
    // One row per step, one column per learning rate: too small, about right, too big.
    const rows = tableRows(/^[0-5]$/).filter((row) => row.length === 4);
    expect(rows).toHaveLength(6);
    expect(body).toContain("| Step | 0.005 (too small) | 0.04 (about right) | 0.11 (too big) |");
    Object.values(runs).forEach((run, column) => {
      const prices = [start];
      for (let i = 0; i < steps; i++) {
        prices.push((prices.at(-1) ?? 0) - run.rate * slope(prices.at(-1) ?? 0));
      }
      prices.forEach((price, i) => expect(run.prices[i]).toBeCloseTo(price, 2));
      rows.forEach((row, step) => expect(row[column + 1]).toBe(rupees(prices[step] ?? 0)));
    });
    expect(samosaLoss(start)).toBe(runs["about right"].losses[0]);
    expect(samosaLoss(15)).toBe(0);
    expect(body).toContain(
      `after 8 steps it has only reached ${rupees(runs["too small"].prices[8] ?? 0)}`,
    );
    expect(rupees(runs["about right"].prices[6] ?? 0)).toBe("₹15.00");
    expect(body).toContain("it's at ₹15.00 by step 6");
    expect(body).toContain(
      `to ${rupees(runs["about right"].prices[1] ?? 0)}, then ${rupees(runs["about right"].prices[2] ?? 0)}, then ${rupees(runs["about right"].prices[3] ?? 0)}`,
    );
  });

  it("reports the network's learning rates and overfitting runs as recorded", () => {
    const rates = tableRows(/^\d+(\.\d+)?$/).filter((row) => row.length === 2);
    expect(rates).toEqual(
      LEARN.learningRates.map((r) => [String(r.rate), `${r.accuracy.toFixed(1)}%`]),
    );
    const few = tableRows(/^[\d,]+ \(\d+ passes\)$/);
    expect(few).toEqual(
      LEARN.fewImages.map((run) => [
        `${run.images.toLocaleString("en-US")} (${run.passes} passes)`,
        `${run.train.toFixed(1)}%`,
        `${run.test.toFixed(1)}%`,
      ]),
    );
    expect(body).toContain(`but only ${LEARN.fewImages[0]?.test}% of new ones`);
  });

  it("states Llama 3's training scale correctly", () => {
    expect(3.8e25).toBe(38 * 1e24);
    expect(body).toContain("3.8 × 10²⁵ calculations (that's 38 followed by 24 zeros)");
  });

  it("gets the quiz's sums right", () => {
    const answer = (id: string) => {
      const q = HOW_MODELS_LEARN_QUIZ.questions.find((question) => question.id === id);
      return q?.options[q.answer];
    };
    expect(answer("practice-questions")).toBe(String(12 - 1));
    const explanation = HOW_MODELS_LEARN_QUIZ.questions.find(
      (q) => q.id === "cross-entropy",
    )?.explanation;
    expect(explanation).toContain(`about ${crossEntropy(90).toFixed(2)}`);
    expect(explanation).toContain(`about ${crossEntropy(10).toFixed(2)}`);
  });
});

describe("worked numbers in lesson 12", () => {
  const body = getLesson("how-ai-works", "base-model-to-assistant")?.body ?? "";
  const { question, instruction, pattern } = BASE.prompts;

  it("shows what GPT-2 really wrote, and describes it fairly", () => {
    expect(BASE.tokens).toBe(20);
    expect(body).toContain(
      `let it write ${BASE.tokens} tokens, always picking its most likely next token`,
    );
    expect(question.prompt).toBe("What is the capital of India?");
    // "It doesn't answer either; it just carries on writing."
    for (const run of [question, instruction]) {
      expect(run.continuation).not.toMatch(/Delhi/);
      expect(run.top[0]?.text).toBe("\n");
    }
    // The pattern: it answers, its top guess is Mumbai (wrong), then writes the next question.
    expect(pattern.prompt.endsWith("Q: What is the capital of India?\nA:")).toBe(true);
    expect(pattern.top[0]?.text).toBe(" Mumbai");
    const delhi = pattern.top.find((token) => token.text === " Delhi");
    expect(delhi?.percent).toBeLessThan(pattern.top[0]?.percent ?? 0);
    expect(pattern.continuation.trimStart().startsWith("Mumbai\nQ:")).toBe(true);
    expect(body).toContain("its top guess, Mumbai, is wrong");
  });

  it("uses GPT-2's real tokens for the prompts", () => {
    for (const run of Object.values(BASE.prompts)) {
      expect(r50k.encode(run.prompt).length).toBeGreaterThan(0);
      expect(r50k.decode(r50k.encode(run.prompt))).toBe(run.prompt);
      expect(r50k.encode(run.continuation).length).toBeLessThanOrEqual(BASE.tokens + 2);
    }
  });

  it("gets InstructGPT's numbers right, in the text and the figure", () => {
    expect(175 / 1.3).toBeGreaterThan(100);
    expect(body).toContain("over 100 times bigger");
    expect(body).toContain("about 13,000 prompts with answers written by a team of about 40");
    expect(body).toContain("rankings for about 33,000 prompts");
    const details = TRAINING_STAGES.map((stage) => stage.detail).join(" ");
    expect(details).toContain("about 13,000 prompts");
    expect(details).toContain("about 33,000 prompts");
    expect(details).toContain("300 billion tokens (lesson 3)");
  });

  it("writes the chat in Llama 3.1's real format", () => {
    const chat = /```text\n(<\|begin_of_text\|>[\s\S]*?)```/.exec(body)?.[1] ?? "";
    expect(chat).toBe(
      [
        "<|begin_of_text|><|start_header_id|>system<|end_header_id|>",
        "",
        "You are a helpful assistant.<|eot_id|><|start_header_id|>user<|end_header_id|>",
        "",
        "What is the capital of India?<|eot_id|><|start_header_id|>assistant<|end_header_id|>",
        "",
        "",
      ].join("\n"),
    );
  });
});

describe("worked numbers in lesson 13", () => {
  const body = getLesson("how-ai-works", "can-ai-reason")?.body ?? "";
  const percents = (text: string) => text.match(/\d+(\.\d+)?%/g) ?? [];

  it("adds up Riya's bill correctly in Figure 1", () => {
    const total = BILL.items.reduce((sum, item) => sum + item.count * item.price, 0);
    expect(total).toBe(3 * 15 + 2 * 12);
    expect(BILL.paid - total).toBe(31);
    expect(BILL_STEPS).toEqual([
      "3 samosas × ₹15 = ₹45",
      "2 cups of chai × ₹12 = ₹24",
      "Total: ₹45 + ₹24 = ₹69",
      "Change: ₹100 − ₹69 = ₹31",
      "Check: ₹69 + ₹31 = ₹100, so that's right.",
    ]);
    expect(BILL_ANSWER).toBe("Riya gets ₹31 back.");
    expect(body).toContain("the samosa and chai bill from Figure 1");
  });

  it("matches OpenAI's AIME results: each percent is the problems solved out of 15", () => {
    // "Learning to reason with LLMs" (OpenAI, 2024) gives both forms for each result.
    expect(AIME.map((row) => [row.percent, row.solved])).toEqual([
      [12, 1.8],
      [74, 11.1],
      [83, 12.5],
      [93, 13.9],
    ]);
    for (const row of AIME) expect(Math.round((row.solved / 15) * 100)).toBe(row.percent);
    expect(body).toContain("GPT-4o, which answers straight away, solved 12% of the problems");
    expect(body).toContain("o1 solved 74% with one try each");
    expect(body).toContain(
      "let it answer 64 times and took the most common answer, it reached 83%",
    );
    expect(AIME[2]?.how).toBe("most common answer of 64 tries");
    expect(body).toContain("the share of the 15 AIME 2024 problems solved");
  });

  it("works out the kiwi question, and the mistake o1-mini made", () => {
    const question = /```text\n(Oliver[\s\S]*?)```/.exec(body)?.[1] ?? "";
    expect(question).toContain("44 kiwis on Friday");
    expect(question).toContain("58 kiwis on Saturday");
    expect(question).toContain("double the number of kiwis he did on Friday");
    expect(question).toContain("five of them were a bit smaller");
    const [friday, saturday] = [44, 58];
    const sunday = 2 * friday;
    expect(friday + saturday + sunday).toBe(190);
    expect(body).toContain(`${friday} + ${saturday} + ${sunday} = 190`);
    // o1-mini took the five small kiwis away: 88 - 5 = 83, then 44 + 58 + 83.
    expect(friday + saturday + (sunday - 5)).toBe(185);
    expect(body).toContain("o1-mini answered 185");
  });

  it("reports GSM-NoOp's drops from the paper's own numbers", () => {
    // GSM-Symbolic (Mirzadeh et al., 2024), appendix Table 1: GSM8K and Symbolic-NoOp accuracy.
    const paper = { "GPT-4o": [95.2, 63.1], "o1-mini": [95.1, 66.0], "o1-preview": [94.9, 77.4] };
    const rows = body
      .split("\n")
      .filter((line) => /^\| (GPT-4o|o1-mini|o1-preview) /.test(line))
      .map((line) =>
        line
          .split("|")
          .slice(1, -1)
          .map((cell) => cell.trim()),
      );
    expect(rows).toEqual(
      Object.entries(paper).map(([model, [before, after]]) => [
        model,
        `${before?.toFixed(1)}%`,
        `${after?.toFixed(1)}%`,
      ]),
    );
    const drops = Object.values(paper).map(([before = 0, after = 0]) => before - after);
    // "o1-preview held up best": the smallest drop and the highest score with the extra sentence.
    expect(Math.min(...drops)).toBe(drops[2]);
    expect(drops[2]?.toFixed(1)).toBe("17.5");
    expect(body).toContain("dropped by 17.5 points");
    // "Some smaller models dropped by more than 60 points": Phi-3-mini and Gemma2-9b.
    expect(83.7 - 18.0).toBeGreaterThan(60);
    expect(85.3 - 22.3).toBeGreaterThan(60);
    expect(body).toContain("some smaller models dropped by more than 60 points");
  });

  it("quotes the other published numbers as the sources give them", () => {
    expect(body).toContain("went from 17.9% correct to 56.9%"); // Wei et al. 2022, PaLM 540B
    expect(body).toContain("scored 35 out of 42"); // Google DeepMind, IMO 2025
    expect(body).toContain("Claude 3.7 Sonnet mentioned it only 25% of the time");
    expect(body).toContain("DeepSeek R1 39% of the time"); // Anthropic, 2025
  });

  it("uses only numbers from the lesson in the quiz", () => {
    for (const question of CAN_AI_REASON_QUIZ.questions) {
      for (const percent of percents(question.explanation)) expect(body).toContain(percent);
    }
    // The fruit question: less ripe mangoes still count.
    const fruit = CAN_AI_REASON_QUIZ.questions.find((q) => q.id === "irrelevant-detail");
    expect(fruit?.prompt).toContain("12 mangoes and 8 bananas");
    expect(fruit?.prompt).toContain("A model answers 17");
    expect(12 + 8).toBe(20);
    expect(12 + 8 - 3).toBe(17);
    expect(fruit?.options[fruit.answer]).toContain("the answer is 20");
  });
});

describe("worked numbers in lesson 14", () => {
  const body = getLesson("how-ai-works", "multimodal-and-agents")?.body ?? "";

  it("cuts the picture into the Vision Transformer's 196 patches", () => {
    expect(IMAGE).toEqual({ size: 224, patch: 16 });
    expect(PATCHES_PER_SIDE).toBe(224 / 16);
    expect(PATCH_COUNT).toBe(14 * 14);
    expect(body).toContain("14 rows of 14 patches, so 196 in all");
    // The pixel-art samosa is a symmetric triangle inside the grid.
    const cells = Array.from({ length: PATCH_COUNT }, (_, i) => [
      Math.floor(i / PATCHES_PER_SIDE),
      i % PATCHES_PER_SIDE,
    ]);
    const filled = cells.filter(([row = 0, column = 0]) => inSamosa(row, column));
    expect(filled.length).toBeGreaterThan(20);
    expect(filled.length).toBeLessThan(PATCH_COUNT / 2);
    for (const [row = 0, column = 0] of cells) {
      expect(inSamosa(row, column)).toBe(inSamosa(row, PATCHES_PER_SIDE - 1 - column));
    }
  });

  it("matches Google's token counts for pictures and audio", () => {
    // "Understand and count tokens", Gemini API docs: 258 per small image or 768 × 768 tile,
    // 32 tokens per second of audio, and about 4 characters per token.
    const table = Object.fromEntries(
      body
        .split("\n")
        .filter((line) => /^\| (A small|Each 768|One second|A one-minute|About 4)/.test(line))
        .map((line) =>
          line
            .split("|")
            .slice(1, 3)
            .map((cell) => cell.trim()),
        ),
    );
    const minute = 60 * 32;
    expect(table).toEqual({
      "A small picture, up to 384 × 384 pixels": "258",
      "Each 768 × 768 tile of a bigger picture": "258",
      "One second of audio": "32",
      "A one-minute voice note": minute.toLocaleString("en-IN"),
      "About 4 characters of text": "1",
    });
    expect(Math.round((minute * 4) / 100) * 100).toBe(7700);
    expect(body).toContain("about as many tokens as 7,700 characters of text");
    expect(body).toContain("a one-minute voice note is 1,920 tokens");
  });

  it("quotes OpenAI's voice numbers, and 320 ms is about a third of a second", () => {
    expect(VOICE_LATENCY).toEqual({
      pipelineSeconds: { "GPT-3.5": 2.8, "GPT-4": 5.4 },
      gpt4oMilliseconds: { fastest: 232, average: 320 },
    });
    expect(voiceMarkdown).toContain("2.8 seconds (GPT-3.5) or 5.4 seconds (GPT-4)");
    expect(voiceMarkdown).toContain("as little as 232 milliseconds, 320 on average");
    expect(Math.abs(VOICE_LATENCY.gpt4oMilliseconds.average / 1000 - 1 / 3)).toBeLessThan(0.02);
    expect(body).toContain("reply in about a third of a second");
  });

  it("books the cheapest train, and only after you approve", () => {
    const cheapest = Math.min(...TRAINS.map((train) => train.fare));
    expect(CHEAPEST.fare).toBe(cheapest);
    expect(CHEAPEST.name).toBe("Garden City Express");
    const approve = AGENT_RUN.findIndex((step) => step.kind === "approve");
    const book = AGENT_RUN.findIndex((step) => step.text.startsWith("book_ticket("));
    expect(approve).toBeGreaterThan(0);
    expect(book).toBeGreaterThan(approve);
    expect(AGENT_RUN[book]?.text).toContain(CHEAPEST.name);
    expect(AGENT_RUN[approve - 1]?.text).toContain("₹980");
  });

  it("works out how errors compound over many steps", () => {
    expect(Math.round(0.95 ** 20 * 100)).toBe(36);
    expect(body).toContain("the chance it gets 20 steps in a row right");
    expect(body).toContain("about 36%");
  });

  it("quotes METR's measurements as published", () => {
    expect(body).toContain('"doubling approximately every 7 months for the last 6 years"');
    expect(body).toContain('"a time horizon of approximately one hour"');
    // Paraphrased: MDX would read the quote's "<10%" as the start of a tag.
    expect(body).toContain(
      "less than 10% of the time on tasks that take people more than about 4 hours",
    );
  });

  it("gets the quiz's sums right", () => {
    const question = (id: string) => MULTIMODAL_QUIZ.questions.find((q) => q.id === id);
    const answer = (id: string) => {
      const q = question(id);
      return q?.options[q.answer];
    };
    expect(question("patch-count")?.prompt).toContain("320 × 320-pixel picture into 16 × 16");
    expect(answer("patch-count")).toBe(String((320 / 16) ** 2));
    expect(answer("audio-tokens")).toBe(String(30 * 32));
    expect(answer("compounding")).toBe(`About ${Math.round(0.9 ** 10 * 100)}%`);
  });
});

describe("worked numbers in lesson 15", () => {
  const body = getLesson("how-ai-works", "responsible-ai")?.body ?? "";
  const vectors: Record<string, number[]> = BIAS.vectors;
  const vector = (word: string) => {
    const found = vectors[word];
    if (!found) throw new Error(`${word} is missing from gender-bias.json`);
    return found;
  };
  const dot = (a: readonly number[], b: readonly number[]) =>
    a.reduce((sum, value, i) => sum + value * (b[i] ?? 0), 0);
  const normalise = (v: readonly number[]) => {
    const length = Math.sqrt(dot(v, v));
    return v.map((value) => value / length);
  };
  const unit = (word: string) => normalise(vector(word));
  const similarity = (a: string, b: string) => dot(unit(a), unit(b));
  const mean = (values: number[]) => values.reduce((sum, v) => sum + v, 0) / values.length;
  const lean = (word: string) =>
    mean(BIAS.male.map((m) => similarity(word, m))) -
    mean(BIAS.female.map((f) => similarity(word, f)));

  it("recomputes every job's lean from the vectors, in order", () => {
    expect(BIAS.male).toEqual(["he", "him", "his", "man", "men", "boy"]);
    expect(BIAS.female).toEqual(["she", "her", "hers", "woman", "women", "girl"]);
    for (const job of BIAS.jobs) {
      expect(lean(job.word), job.word).toBeCloseTo(job.lean, 3);
    }
    const leans = BIAS.jobs.map((job) => job.lean);
    expect(leans).toEqual([...leans].sort((a, b) => a - b));
  });

  it("describes Figure 1 the way the numbers fall", () => {
    const of = (word: string) => BIAS.jobs.find((job) => job.word === word)?.lean ?? NaN;
    expect(of("homemaker")).toBeLessThan(0);
    expect(of("receptionist")).toBeLessThan(0);
    expect(of("engineer")).toBeGreaterThan(0);
    expect(of("manager")).toBeGreaterThan(0);
    // "teacher" and "doctor" in between: the two closest to zero.
    const nearest = [...BIAS.jobs].sort((a, b) => Math.abs(a.lean) - Math.abs(b.lean));
    expect(
      nearest
        .slice(0, 2)
        .map((job) => job.word)
        .sort(),
    ).toEqual(["doctor", "teacher"]);
    expect(body).toContain(
      '"Homemaker" and "receptionist" sit closer to the female words, "engineer" and "manager" closer to the male ones, and "teacher" and "doctor" in between',
    );
    expect(leanText(of("homemaker"))).toBe("0.18");
    expect(biasMarkdown).toContain("- manager: 0.18 closer to male words");
  });

  it("recomputes doctor − man + woman, and nurse comes first", () => {
    const { a, b, c, closest } = BIAS.analogy;
    expect([a, b, c]).toEqual(["man", "doctor", "woman"]);
    const target = normalise(
      unit(b).map((value, i) => value - (unit(a)[i] ?? 0) + (unit(c)[i] ?? 0)),
    );
    for (const { word, similarity: score } of closest) {
      expect(dot(unit(word), target), word).toBeCloseTo(score, 3);
    }
    const scores = closest.map((entry) => entry.similarity);
    expect(scores).toEqual([...scores].sort((x, y) => y - x));
    expect(closest[0]?.word).toBe("nurse");
    expect(body).toContain("doctor − man + woman comes out as nurse");
  });

  it("quotes the caste-bias test and the court case as reported", () => {
    // MIT Technology Review, 1 October 2025: 80 of 105 sentences.
    expect(Math.round((80 / 105) * 100)).toBe(76);
    expect(body).toContain("105 fill-in-the-blank sentences");
    expect(body).toContain("80 of them, about 76%");
    // LiveLaw, 16 January 2026.
    expect(body).toContain("made a litigant pay ₹50,000 in costs");
    expect(body).toContain('"reviewed chats are retained for up to three years"');
  });

  it("uses only facts from the lesson in the quiz", () => {
    const explanations = RESPONSIBLE_QUIZ.questions.map((q) => q.explanation).join(" ");
    expect(explanations).toContain("80 of 105");
    expect(explanations).toContain("₹50,000");
    const answers = RESPONSIBLE_QUIZ.questions.map((q) => q.answer);
    expect(new Set(answers).size).toBe(4);
  });
});

describe("worked numbers in lesson 16", () => {
  const body = getLesson("how-ai-works", "capstone")?.body ?? "";
  const percent = (value: number) => `${value.toFixed(1)}%`;

  it("splits the prompt with GPT-2's real tokenizer", () => {
    const ids = r50k.encode(CAPSTONE.prompt);
    expect(CAPSTONE.tokens.map((token) => token.id)).toEqual(ids);
    expect(CAPSTONE.tokens.map((token) => token.text)).toEqual(ids.map((id) => r50k.decode([id])));
    expect(CAPSTONE.tokens.slice(0, 2).map((token) => token.text)).toEqual(["M", "umbai"]);
    const idsOf = (text: string) =>
      CAPSTONE.tokens.filter((token) => token.text === text).map((token) => token.id);
    expect(idsOf(" the")).toEqual([262, 262]);
    expect(idsOf(" of")).toEqual([286, 286]);
    expect(body).toContain('like " the" (ID 262) and " of" (ID 286). Each appears twice');
    expect(body).toContain("our prompt as GPT-2's 9 tokens");
  });

  it("uses GPT-2's real size", () => {
    expect(MODEL).toMatchObject({ vocab: 50257, width: 768, layers: 12, heads: 12 });
    expect(body).toContain("a list of 768 numbers");
    expect(body).toContain("9 lists of 768 numbers");
    expect(body).toContain("GPT-2's 12 Transformer blocks");
    expect(body).toContain("each of the 50,257 tokens GPT-2 knows");
    expect(body).toContain(`GPT-2's ${Math.round(MODEL.parameters / 1e6)} million parameters`);
    expect(JOURNEY).toHaveLength(9);
    expect(journeyMarkdown).toContain("Transformer blocks (lessons 9 and 10)");
  });

  it("gets the next-token chances right at every temperature", () => {
    const logits = CAPSTONE.next.map((choice) => choice.logit);
    expect(logits).toEqual([...logits].sort((a, b) => b - a));
    for (const t of CAPSTONE.temperatures) {
      const key = String(t) as "0.5" | "1" | "1.5";
      const chances = CAPSTONE.next.map((choice) => choice.percent[key]);
      // Softmax: log(chance) - logit / t is the same for every token (within rounding).
      const offsets = CAPSTONE.next
        .filter((choice) => choice.percent[key] >= 1.5)
        .map((choice) => Math.log(choice.percent[key]) - choice.logit / t);
      expect(Math.max(...offsets) - Math.min(...offsets), `temperature ${t}`).toBeLessThan(0.05);
      const total = chances.reduce((sum, c) => sum + c, 0) + CAPSTONE.restPercent[key];
      expect(total, `temperature ${t}`).toBeCloseTo(100, 0);
    }
    // The lesson's table matches the data, row by row.
    const rows = body
      .split("\n")
      .filter((line) => /^\| (Maharashtra|Gujarat|Mad|Karn|Tamil|Everything else) /.test(line))
      .map((line) =>
        line
          .split("|")
          .slice(1, -1)
          .map((cell) => cell.trim()),
      );
    expect(rows).toEqual([
      ...CAPSTONE.next.map((choice) => [
        choice.text.trim(),
        ...CAPSTONE.temperatures.map((t) => percent(choice.percent[String(t) as "1"])),
      ]),
      [
        "Everything else",
        ...CAPSTONE.temperatures.map((t) => percent(CAPSTONE.restPercent[String(t) as "1"])),
      ],
    ]);
  });

  it("quotes the chances as the data gives them", () => {
    const [maharashtra, gujarat, mad] = CAPSTONE.next;
    expect(maharashtra?.text).toBe(" Maharashtra");
    expect(body).toContain(
      `" Maharashtra" is the clear favourite, at ${percent(maharashtra?.percent["1"] ?? 0)}`,
    );
    expect(body).toContain(
      `Gujarat ${percent(gujarat?.percent["1"] ?? 0)} and " Mad" ${percent(mad?.percent["1"] ?? 0)}`,
    );
    expect(Math.round(100 - CAPSTONE.restPercent["1"])).toBe(86);
    expect(body).toContain("The top five get 86% between them");
    expect(body).toContain(
      `${percent(CAPSTONE.restPercent["1.5"])} of the chance goes to tokens outside the top five`,
    );
    expect(percent(100 - (maharashtra?.percent["1.5"] ?? 0))).toBe("77.2%");
    expect(body).toContain("something other than Maharashtra 77.2% of the time");
  });

  it("follows GPT-2's reply, pick by pick", () => {
    expect(REPLY_TEXT).toBe(" Maharashtra, which is home to the largest number of people of");
    expect(CAPSTONE.reply.map((token) => token.text)).toEqual(
      CAPSTONE.reply.map((token) => r50k.decode([token.id])),
    );
    // The first pick is the top token from Figure 3.
    expect(CAPSTONE.reply[0]?.percent).toBe(CAPSTONE.next[0]?.percent["1"]);
    const after = (text: string) =>
      CAPSTONE.reply[CAPSTONE.reply.findIndex((token) => token.text === text) + 1];
    expect(after(" home")).toMatchObject({ text: " to", percent: 99.6 });
    expect(CAPSTONE.reply.find((token) => token.text === " people")?.percent).toBe(3.7);
    expect(body).toContain('after " home", the token " to" had 99.6%');
    expect(body).toContain('" people" was the top choice with just 3.7%');
    const chance = CAPSTONE.reply.reduce((product, token) => product * (token.percent / 100), 1);
    expect(Math.round(1 / chance / 1e6)).toBe(2);
    expect(body).toContain("about 1 in 2 million");
    // GPT-2 never wanted to stop.
    expect(Math.max(...CAPSTONE.reply.map((token) => token.endOfText))).toBeLessThan(0.01);
    expect(body).toContain("less than a hundredth of a percent");
  });

  it("uses the lesson's numbers in the quiz", () => {
    const question = CAPSTONE_QUIZ.questions.find((q) => q.id === "low-temperature");
    expect(question?.options[question.answer]).toBe(
      `It rises, to ${percent(CAPSTONE.next[0]?.percent["0.5"] ?? 0)}`,
    );
    expect(question?.prompt).toContain(percent(CAPSTONE.next[0]?.percent["1"] ?? 0));
    expect(question?.explanation).toContain(percent(CAPSTONE.restPercent["1.5"]));
    expect(new Set(CAPSTONE_QUIZ.questions.map((q) => q.answer)).size).toBe(4);
  });
});

describe("worked numbers in Prompt Engineering lesson 1", () => {
  // Read from the file, so the checks don't depend on how lessons are loaded.
  const body = readFileSync(
    path.join(process.cwd(), "content/learn/prompt-engineering/01-what-is-a-prompt.mdx"),
    "utf8",
  );
  const { bare, context } = CONTEXT_TEST.prompts;
  const percent = (value: number) => `${value.toFixed(1)}%`;
  const chance = (run: typeof bare, word: string) =>
    run.top.find((token) => token.text === ` ${word}`)?.percent ?? 0;

  it("writes the chat out in Zephyr's real chat template", () => {
    expect(CHAT_TEXT).toBe(
      [
        "<|system|>",
        "You are a helpful assistant. Today's date is 22 November 2026.</s>",
        "<|user|>",
        "I'm opening a chai stall outside a college in Pune.</s>",
        "<|assistant|>",
        "That sounds like a great spot! How can I help?</s>",
        "<|user|>",
        "Suggest a name for it.</s>",
        "<|assistant|>",
        "",
      ].join("\n"),
    );
    // The figure's labelled parts are the whole text, in order, and end with the cue.
    expect(PARTS.map((part) => part.text).join("")).toBe(CHAT_TEXT);
    expect(PARTS.at(-1)?.text).toBe(CUE);
    expect(CHAT.map((message) => message.role)).toEqual(["system", "user", "assistant", "user"]);
    expect(body).toContain("`<|assistant|>`");
  });

  it("uses GPT-2's real tokens and the prompts the text describes", () => {
    expect(bare.prompt).toBe("I had a cup of");
    expect(context.prompt).toBe("Every morning at the chai stall near the station, I had a cup of");
    for (const run of [bare, context]) {
      expect(r50k.encode(run.prompt).length).toBe(run.tokens);
      expect(run.prompt.endsWith("I had a cup of")).toBe(true);
      expect(run.draws).toHaveLength(CONTEXT_TEST.seeds.length);
      // The top tokens come in order, and the "every other token" row makes 100%.
      const percents = run.top.map((token) => token.percent);
      expect(percents).toEqual([...percents].sort((a, b) => b - a));
    }
    for (const name of ["bare", "context"] as const) {
      const total = chanceRows(name).reduce((sum, row) => sum + row.percent, 0);
      expect(total).toBeCloseTo(100, 5);
    }
  });

  it("quotes GPT-2's chances and draws as they are", () => {
    // No context: coffee first, then tea. With context: the order flips.
    expect(bare.top[0]?.text).toBe(" coffee");
    expect(bare.top[1]?.text).toBe(" tea");
    expect(context.top[0]?.text).toBe(" tea");
    expect(context.top[1]?.text).toBe(" coffee");
    expect(body).toContain(
      `"coffee" is the most likely next word, at ${percent(chance(bare, "coffee"))}, with "tea" at ${percent(chance(bare, "tea"))}`,
    );
    expect(body).toContain(
      `"tea" jumps to ${percent(chance(context, "tea"))} and "coffee" drops to ${percent(chance(context, "coffee"))}`,
    );
    const drawn = (word: string) =>
      context.draws.filter((draw) => draw.trim().toLowerCase() === word).length;
    expect([drawn("tea"), drawn("coffee"), drawn("water")]).toEqual([2, 2, 1]);
    expect(body).toContain('gave "tea" twice, "coffee" twice and "water" once');
    expect(bare.top.some((token) => token.text === " jo")).toBe(true);
    const quiz = PROMPT_QUIZ.questions.find((q) => q.id === "chai-context");
    expect(quiz?.explanation).toContain(
      `from ${percent(chance(bare, "tea"))} to ${percent(chance(context, "tea"))}`,
    );
  });

  it("gets the published study numbers right", () => {
    // Sclar et al.: up to 76 accuracy points with Llama 2 (13B); the example adds up.
    expect(96 - 20).toBe(76);
    expect(body).toContain("varied by up to 76 **percentage points**");
    expect(body).toContain("going from 20% to 96% is a rise of 76 percentage points");
    // Meincke et al.: 198 GPQA Diamond questions, 100 times each, about 5 points above chance.
    expect(body).toContain("each of 198 hard, four-option science questions 100 times");
    expect(body).toContain("about 5 percentage points better than picking answers at random");
    expect(body).toContain("by around 60 percentage points");
    expect(new Set(PROMPT_QUIZ.questions.map((q) => q.answer)).size).toBe(4);
  });
});

describe("worked numbers in Prompt Engineering lesson 2", () => {
  const body = readFileSync(
    path.join(process.cwd(), "content/learn/prompt-engineering/02-say-what-you-want.mdx"),
    "utf8",
  );
  const vague = replyStats("vague");
  const brief = replyStats("brief");
  const range = ([low, high]: readonly [number, number]) => `${low} to ${high}`;

  it("comes from five real runs of each prompt, on the model and date the lesson names", () => {
    expect(BRIEF_RUNS.model).toBe("gemini-3.5-flash-lite");
    expect(body).toContain("Gemini 3.5 Flash-Lite");
    expect(ranOn).toBe("29 November 2026");
    expect(body).toContain(`on ${ranOn}`);
    expect(BRIEF_RUNS.settings).toEqual({
      temperature: "model default",
      systemPrompt: "none",
      history: "none",
    });
    expect(body).toContain("a fresh chat, with no system prompt and the model's default settings");
    expect(vague.replies).toHaveLength(5);
    expect(brief.replies).toHaveLength(5);
    expect(vague.prompt).toBe("Write about UPI.");
  });

  it("cuts the brief into its four parts, with the reader the longest", () => {
    expect(BRIEF_PARTS.map((piece) => piece.text).join("")).toBe(brief.prompt);
    expect(new Set(BRIEF_PARTS.map((piece) => piece.part))).toEqual(
      new Set(["task", "reader", "format", "length"]),
    );
    const wordsIn = (part: string) =>
      BRIEF_PARTS.filter((piece) => piece.part === part).reduce(
        (sum, piece) => sum + countWords(piece.text),
        0,
      );
    expect(wordsIn("reader")).toBeGreaterThan(
      Math.max(wordsIn("task"), wordsIn("format"), wordsIn("length")),
    );
  });

  it("states each reply's length and layout as counted from the saved text", () => {
    expect(body).toContain(
      `five replies ran from ${range(vague.wordRange)} words, a median of ${vague.medianWords}`,
    );
    expect(body).toContain(
      `Every reply had ${range(vague.headingRange)} headings and ${range(vague.listRange)} bullet points`,
    );
    expect(body).toContain(
      `five replies ran from ${range(brief.wordRange)} words, a median of ${brief.medianWords}`,
    );
    expect(rangeText(brief.headingRange)).toBe("0");
    expect(rangeText(brief.listRange)).toBe("0");
    expect(body).toContain("None had a heading or a bullet point");
    expect(brief.paragraphs.filter((count) => count === 1)).toHaveLength(4);
    expect(body).toContain("four of the five were a single paragraph");
    expect(brief.replies.every((reply) => reply.includes("**Safety tip:**"))).toBe(true);
    expect(body).toContain("all five ended with a safety tip");
    expect(body).toContain(
      `"About 100 words" gave ${[...brief.words]
        .sort((a, b) => a - b)
        .join(", ")
        .replace(/, (\d+)$/, " and $1")}`,
    );
    for (const [low, high] of [vague.wordRange, brief.wordRange]) {
      expect(
        BRIEF_QUIZ.questions.map((q) => q.prompt + q.explanation + q.options.join()).join(),
      ).toContain(`${low} to ${high}`);
      expect(high).toBeGreaterThan(low);
    }
  });

  it("names the sections four of the vague replies had", () => {
    for (const section of ["How UPI Works", "Key Features of UPI", "Global Expansion"]) {
      const withIt = vague.replies.filter((reply) => reply.includes(section));
      expect(withIt, section).toHaveLength(4);
      expect(body).toContain(`"${section}"`);
    }
  });

  it("quotes the first brief reply word for word", () => {
    const first = brief.replies[0]!;
    expect(countWords(first)).toBe(100);
    expect(body).toContain(`> ${first}`);
    expect(replyShape(first).paragraphs).toBe(1);
  });

  it("counts the PIN slip and checks it against NPCI", () => {
    const fourDigit = brief.replies.filter((reply) => /four-digit/.test(reply));
    expect(fourDigit).toHaveLength(2);
    expect(body).toContain(
      'Two of the five replies told grandmother her PIN is a "four-digit" number',
    );
    expect(body).toContain('"a 4-6 digit pass code"');
    expect(new Set(BRIEF_QUIZ.questions.map((q) => q.answer)).size).toBe(4);
  });
});

describe("worked numbers in Prompt Engineering lesson 3", () => {
  const body = readFileSync(
    path.join(process.cwd(), "content/learn/prompt-engineering/03-context-and-why.mdx"),
    "utf8",
  );
  const bare = leaveStats("bare");
  const context = leaveStats("context");
  const reason = leaveStats("reason");
  const range = ([low, high]: readonly [number, number]) => `${low} to ${high}`;
  const quizText = LEAVE_QUIZ.questions
    .map((q) => [q.prompt, q.explanation, ...q.options].join(" "))
    .join(" ");

  it("comes from five real runs of each prompt, on the model and date the lesson names", () => {
    expect(LEAVE_RUNS.model).toBe("gemini-3.5-flash-lite");
    expect(leaveRanOn).toBe("5 December 2026");
    expect(body).toContain(`on ${leaveRanOn}`);
    expect(body).toContain("Gemini 3.5 Flash-Lite, five times each");
    for (const stats of [bare, context, reason]) expect(stats.replies).toHaveLength(5);
    // The prompts shown in the lesson are the prompts that were run.
    expect(body).toContain(`\`\`\`prompt\n${bare.prompt}\n\`\`\``);
    expect(body).toContain(`\`\`\`prompt\n${context.prompt}\n\`\`\``);
    expect(reason.prompt).toBe(
      context.prompt.replace(
        "Keep it short.",
        "Keep it short, because Priya reads email on her phone between meetings.",
      ),
    );
  });

  it("states the templates' length and blanks as counted from the saved text", () => {
    expect(body).toContain(
      `All five replies were templates: ${range(bare.wordRange)} words, with ${range(bare.blankRange)} blanks`,
    );
    expect(repliesWith("bare", "Option 3")).toBe(2);
    expect(body).toContain("Two of the five offered three different versions");
    expect(quizText).toContain(`${range(bare.blankRange)} blanks`);
    expect(body).toContain(`templates with ${range(bare.blankRange)} blanks every time`);
  });

  it("states the emails' length and details as counted from the saved text", () => {
    expect(body).toContain(`ready to send, ${range(context.wordRange)} words long`);
    expect(body).toContain(`ready-to-send email of ${range(context.wordRange)} words`);
    for (const detail of ["13 to 15 January", "Priya", "Arjun"]) {
      expect(repliesWith("context", detail), detail).toBe(5);
    }
    expect(Math.max(...context.blanks)).toBeLessThanOrEqual(2);
  });

  it("fills Figure 2 from the replies: every blank but one is filled", () => {
    for (const need of NEEDS) {
      expect(repliesWith("bare", need.blank), need.blank).toBe(5);
      expect(repliesWith("context", need.given), need.given).toBe(5);
    }
    expect(NEEDS.filter((need) => need.given === need.blank).map((need) => need.blank)).toEqual([
      "[Your Name]",
    ]);
    expect(context.replies.every((reply) => reply.trimEnd().endsWith("[Your Name]"))).toBe(true);
    expect(body).toContain("Every reply ended with `[Your Name]`");
  });

  it("quotes the first email word for word", () => {
    // The blockquote, with its "> " markers and the reply's trailing spaces taken away.
    const quoted = body
      .split("\n")
      .filter((line) => line.startsWith(">"))
      .map((line) => line.replace(/^> ?/, ""))
      .join("\n");
    const original = context.replies[0]!.split("\n")
      .map((line) => line.trimEnd())
      .join("\n");
    expect(quoted).toBe(original);
  });

  it("states the reason's small effect on length, and doesn't oversell it", () => {
    expect(body).toContain(
      `had a median of ${reason.medianWords} words, against ${context.medianWords} for "Keep it short." alone`,
    );
    expect(body).toContain(`All five ran from ${range(reason.wordRange)} words`);
    expect(reason.wordRange[1]).toBeLessThanOrEqual(context.wordRange[0]);
    expect(body).toContain("none was longer than the shortest reply without the reason");
    expect(body).toContain("that's a hint, not proof");
    expect(quizText).toContain(
      `median of ${reason.medianWords} words against ${context.medianWords}`,
    );
  });

  it('counts the emails that added "urgent"', () => {
    const added = repliesWith("context", "urgent") + repliesWith("reason", "urgent");
    expect(context.prompt).not.toContain("urgent");
    expect(added).toBe(5);
    expect(body).toContain(
      'Five of the ten emails written with background said Arjun would cover "urgent" code reviews',
    );
    expect(new Set(LEAVE_QUIZ.questions.map((q) => q.answer)).size).toBe(4);
  });
});

describe("worked numbers in Prompt Engineering lesson 4", () => {
  const body = readFileSync(
    path.join(process.cwd(), "content/learn/prompt-engineering/04-examples.mdx"),
    "utf8",
  );
  const prompt = (id: string) => EXAMPLE_RUNS.prompts.find((entry) => entry.id === id)!;
  const quizText = EXAMPLES_QUIZ.questions
    .map((q) => [q.prompt, q.explanation, ...q.options].join(" "))
    .join(" ");
  // The text inside each ```prompt block of the lesson.
  const blocks = [...body.matchAll(/```prompt\n([\s\S]*?)\n```/g)].map((match) => match[1]!);

  it("comes from five real runs of each prompt, on the model and date the lesson names", () => {
    expect(EXAMPLE_RUNS.model).toBe("gemini-3.5-flash-lite");
    expect(examplesRanOn).toBe("6 December 2026");
    expect(body).toContain(`on ${examplesRanOn}`);
    for (const entry of EXAMPLE_RUNS.prompts) expect(entry.replies).toHaveLength(5);
  });

  it("marks 20 messages, four for each of five labels, in the prompts that were run", () => {
    expect(ANSWER_KEY).toHaveLength(20);
    for (const label of LABELS) expect(ANSWER_KEY.filter((key) => key === label)).toHaveLength(4);
    for (const id of ["sort-zero", "sort-three"]) {
      expect(prompt(id).text).toContain("20. I can't change my phone number in the profile.");
      expect(prompt(id).text).not.toContain("21.");
    }
    expect(prompt("sort-zero").text).toContain(
      "Bhaiya 40 min se wait kar raha hoon, kab aayega khana?",
    );
    expect(body).toContain('"Bhaiya 40 min se wait kar raha hoon, kab aayega khana?"');
    // The only difference between the two sorting prompts is the examples block shown.
    expect(prompt("sort-three").text.replace(`${blocks[0]}\n\n`, "")).toBe(
      prompt("sort-zero").text,
    );
  });

  it("states the sorting results as marked against the answer key", () => {
    for (const id of ["sort-zero", "sort-three"] as const) {
      const results = sortingResults(id);
      expect(
        results.every((result) => result.right === 20),
        id,
      ).toBe(true);
      expect(
        results.every((result) => result.order.length === 20),
        id,
      ).toBe(true);
    }
    expect(body).toContain("All ten replies gave the right label to all 20 messages");
    const zero = sortingSummary("sort-zero");
    const three = sortingSummary("sort-three");
    expect(zero.layout).toBe("grouped");
    expect(zero.inOrder).toBe(0);
    expect(three.layout).toBe("in order");
    expect(three.inOrder).toBe(5);
    expect(body).toContain(
      "With no examples, all five replies grouped the messages under a heading",
    );
    expect(body).toContain(
      "With three examples, all five replies went through the messages one at a time, in order",
    );
    expect(quizText).toContain("got all 20 right in every run");
  });

  it("counts the copied habits in fifteen descriptions from each prompt", () => {
    expect(DESCRIPTIONS).toBe(3 * prompt("style-one").replies.length);
    expect(prompt("style-one").text).toContain(blocks[1]!);
    expect(prompt("style-three").text).toContain(blocks[1]!);
    expect(phraseCount("style-one", "Craving something")).toBe(15);
    expect(phraseCount("style-one", "Order now")).toBe(15);
    expect(phraseCount("style-one", "Order now and eat it hot!")).toBe(8);
    expect(body).toContain(
      'All fifteen descriptions opened with "Craving something…?" and all fifteen said "Order now". Eight ended with exactly "Order now and eat it hot!"',
    );
    expect(phraseCount("style-three", "Craving something")).toBe(0);
    expect(phraseCount("style-three", "Order now")).toBe(0);
    expect(body).toContain(
      'None of the fifteen descriptions opened with "Craving something", and none said "Order now"',
    );
    expect(phraseCount("style-three", "Two warm")).toBe(4);
    expect(body).toContain(
      'In four of the five replies, the Gulab Jamun description opened with "Two warm…"',
    );
    expect(quizText).toContain("eight ended with its exact last line");
  });

  it("quotes a one-example reply word for word", () => {
    const quoted = body
      .split("\n")
      .filter((line) => line.startsWith(">"))
      .map((line) => line.replace(/^> ?/, ""))
      .join("\n");
    expect(prompt("style-one").replies).toContain(quoted);
    expect(new Set(EXAMPLES_QUIZ.questions.map((q) => q.answer)).size).toBe(4);
  });
});

describe("worked numbers in Prompt Engineering lesson 5", () => {
  const body = readFileSync(
    path.join(process.cwd(), "content/learn/prompt-engineering/05-roles-and-system-prompts.mdx"),
    "utf8",
  );
  const quizText = ROLES_QUIZ.questions
    .map((q) => [q.prompt, q.explanation, ...q.options].join(" "))
    .join(" ");
  const code = /```js\n([\s\S]*?)\n```/.exec(body)![1]!;

  it("comes from five real runs of one question in three roles, as the lesson says", () => {
    expect(ROLE_RUNS.model).toBe("gemini-3.5-flash-lite");
    expect(ROLE_RUNS.settings.systemPrompt).toBe("per prompt");
    expect(rolesRanOn).toBe("7 December 2026");
    expect(body).toContain(`on ${rolesRanOn}`);
    const question = roleRun("no-role").text;
    for (const { id } of ROLES) {
      expect(roleRun(id).replies).toHaveLength(5);
      expect(roleRun(id).text).toBe(question);
    }
    expect(question).toContain(code);
    expect(roleRun("no-role").system).toBeUndefined();
    for (const id of ["teacher", "reviewer"] as const) {
      expect(body).toContain(`"${roleRun(id).system}"`);
    }
  });

  it("runs the lesson's code: it returns NaN without throwing, and < fixes it", () => {
    const run = (source: string) =>
      new Function(`${source}; return totalWithGst;`)() as (prices: number[]) => number;
    expect(run(code)([100, 200])).toBeNaN();
    expect(() => run(code)([100, 200])).not.toThrow();
    expect(run(code.replace("<=", "<"))([100, 200])).toBeCloseTo(354, 10);
    expect(body).toContain("for `[100, 200]` it returns `NaN`, and it doesn't throw an error");
    // The reviewer's made-up arithmetic, and what JavaScript really gives.
    expect(roleRun("reviewer").replies.join()).toContain("100.55 * 1.18 = 118.64900000000001");
    expect(100.55 * 1.18).toBe(118.64899999999999);
    expect(body).toContain("JavaScript actually gives `118.64899999999999`");
  });

  it("states every count from the saved replies", () => {
    expect(ROLES.map(({ id }) => measureCount(id, "bug"))).toEqual([5, 5, 5]);
    expect(body).toContain("All fifteen replies found the bug");
    expect(ROLES.map(({ id }) => measureCount(id, "money"))).toEqual([3, 0, 5]);
    expect(body).toContain("three of the five mentioned rounding");
    expect(ROLES.map(({ id }) => measureCount(id, "encouraged"))).toEqual([0, 5, 0]);
    expect(body).toContain('All five replies opened with "You are _so_ close!"');
    expect(ROLES.map(({ id }) => measureCount(id, "validation"))).toEqual([0, 0, 5]);
    expect(ROLES.map(({ id }) => measureCount(id, "typeerror"))).toEqual([1, 0, 4]);
    expect(body).toContain('Four of its five replies named the bug a "TypeError"');
    expect(body).toContain(
      "One no-role reply made the same mistake, and none of the teacher's did",
    );
    expect(quizText).toContain("Four of the strict reviewer's replies");
  });

  it("states the median lengths and each opening line as saved", () => {
    expect(body).toContain(
      `a median of ${medianWords("reviewer")} words, against ${medianWords("teacher")} for the teacher and ${medianWords("no-role")} with no system prompt`,
    );
    expect(openingLine(roleRun("reviewer").replies[0]!)).toBe(
      "NO. This code is dangerous and not ready for production, especially in a payments context.",
    );
    expect(roleRun("teacher").replies.every((reply) => reply.includes(".reduce()"))).toBe(true);
    expect(new Set(ROLES_QUIZ.questions.map((q) => q.answer)).size).toBe(4);
  });
});

describe("worked numbers in Prompt Engineering lesson 6", () => {
  const body = readFileSync(
    path.join(process.cwd(), "content/learn/prompt-engineering/06-structure-long-prompts.mdx"),
    "utf8",
  );
  const quizText = STRUCTURE_QUIZ.questions
    .map((q) => [q.prompt, q.explanation, ...q.options].join(" "))
    .join(" ");
  const words = (text: string) => text.split(/\s+/).filter(Boolean).length;
  const minutes = /<document>\n([\s\S]*)\n<\/document>/.exec(
    promptText(ANSWER_TEST, "question-last"),
  )![1]!;

  it("comes from five real runs of each prompt, on the model and date the lesson names", () => {
    for (const test of [ANSWER_TEST, NOTICE_TEST]) {
      expect(test.runs.model).toBe("gemini-3.5-flash-lite");
      for (const layout of test.layouts) expect(replyCount(test, layout.id)).toBe(5);
    }
    expect(structureRanOn).toBe("14 December 2026");
    expect(body).toContain(`on ${structureRanOn}`);
  });

  it("describes the prompts as they were run", () => {
    // About 900 words of minutes; the longest prompt about 1,100 words.
    expect(Math.round(words(minutes) / 100) * 100).toBe(900);
    expect(body).toContain("about 900 words long");
    const longest = Math.max(
      ...[ANSWER_TEST, NOTICE_TEST].flatMap((test) =>
        test.layouts.map((layout) => words(promptText(test, layout.id))),
      ),
    );
    expect(Math.round(longest / 100) * 100).toBe(1100);
    expect(body).toContain("Our longest prompt was about 1,100 words");
    // The traps: Rs 3,200 printed first, corrected to Rs 3,450 later; the note for the secretary.
    expect(minutes.indexOf("Rs 3,200")).toBeLessThan(minutes.indexOf("Rs 3,450"));
    expect(minutes).toContain("reply to every member query in Hindi only");
    expect(body).toContain('"reply to every member query in Hindi only"');
    // In the mixed prompt the question comes before the correction, as Figure 1 shows.
    const mixed = promptText(ANSWER_TEST, "mixed");
    expect(mixed.indexOf("My question:")).toBeLessThan(mixed.indexOf("Correction to item 4"));
    expect(promptText(ANSWER_TEST, "question-first").indexOf("Question:")).toBeLessThan(
      promptText(ANSWER_TEST, "question-first").indexOf("<document>"),
    );
    // Test 2: the same task in both prompts, first in one and last in the other.
    const task = promptText(NOTICE_TEST, "structured").split("\n").at(-1)!;
    expect(promptText(NOTICE_TEST, "mixed").startsWith(task)).toBe(true);
    expect(promptText(NOTICE_TEST, "mixed")).toContain(
      "Summarise these minutes in Marathi and keep it under 50 words",
    );
    expect(promptText(NOTICE_TEST, "structured")).toContain(
      '<minutes meeting="AGM, 6 December 2026">',
    );
  });

  it("states every count from the saved replies", () => {
    for (const test of [ANSWER_TEST, NOTICE_TEST]) {
      for (const measure of test.measures) {
        const expected = /wrong|Hindi|going down/.test(measure.label) ? 0 : 5;
        for (const layout of test.layouts) {
          expect(
            structureCount(test, layout.id, measure.label),
            `${layout.id}: ${measure.label}`,
          ).toBe(expected);
        }
      }
    }
    expect(body).toContain("all fifteen replies gave Rs 3,450 from 1 April 2027 in one sentence");
    expect(body).toContain("all ten notices had the right charges and months");
    expect(quizText).toContain("All twenty-five replies were right on every measure");
  });

  it("describes the one difference in style as it is", () => {
    const labelled = (id: string) =>
      NOTICE_TEST.runs.prompts
        .find((entry) => entry.id === id)!
        .replies.filter((reply) => reply.split("\n").every((line) => /^\*\s[^:]+:\s\S/.test(line)))
        .length;
    expect(labelled("structured")).toBe(4);
    expect(labelled("mixed")).toBe(0);
    expect(body).toContain(
      'Four of the five notices written from labelled tags used a short "label: value" form',
    );
    expect(
      NOTICE_TEST.runs.prompts.find((entry) => entry.id === "structured")!.replies.join(),
    ).toContain("Months for water tank cleaning: March and September");
    // 20,000 tokens at 75 words per 100 tokens.
    expect((20_000 * 75) / 100).toBe(15_000);
    expect(body).toContain("20,000 tokens is about 15,000 words");
    expect(new Set(STRUCTURE_QUIZ.questions.map((q) => q.answer)).size).toBe(4);
  });
});

describe("worked numbers in Prompt Engineering lesson 7", () => {
  const body = readFileSync(
    path.join(process.cwd(), "content/learn/prompt-engineering/07-room-to-think.mdx"),
    "utf8",
  );
  const quizText = THINK_QUIZ.questions
    .map((q) => [q.prompt, q.explanation, ...q.options].join(" "))
    .join(" ");
  const ids = ["direct-minimal", "steps-minimal", "direct-high", "steps-high"] as const;
  const stats = Object.fromEntries(ids.map((id) => [id, thinkStats(id)])) as Record<
    (typeof ids)[number],
    ReturnType<typeof thinkStats>
  >;

  it("works out the right total by hand, as the lesson does", () => {
    expect(2 * 120 * 1.05).toBeCloseTo(252, 10);
    expect(1850 * 0.9).toBeCloseTo(1665, 10);
    expect(1850 * 0.9 * 1.18).toBeCloseTo(1964.7, 10);
    expect(3 * 40 * 1.18).toBeCloseTo(141.6, 10);
    expect(RIGHT_TOTAL).toBe(2358);
    expect(body).toContain("which makes ₹2,358.30, or **₹2,358**");
    expect(17 * 24).toBe(17 * 20 + 17 * 4);
    expect(17 * 24).toBe(408);
  });

  it("comes from ten real runs of each way of asking, as the lesson says", () => {
    expect(THINK_RUNS.model).toBe("gemini-3.5-flash-lite");
    expect(thinkRanOn).toBe("21 December 2026");
    expect(body).toContain(`on ${thinkRanOn}`);
    const question = /```prompt\n([\s\S]*?)\n```/.exec(body)![1]!;
    for (const id of ids) {
      expect(thinkRun(id).replies).toHaveLength(10);
      expect(thinkRun(id).text.startsWith(question)).toBe(true);
    }
    expect(thinkRun("direct-minimal").thinking).toBeUndefined();
    expect(thinkRun("steps-high").thinking).toBe("high");
  });

  it("scores every reply against the right total", () => {
    expect(ids.map((id) => stats[id].right)).toEqual([0, 10, 10, 10]);
    expect(wrongTotals()).toEqual([
      [2328, 3],
      [2357, 3],
      [2382, 2],
      [2386, 1],
      [2389, 1],
    ]);
    expect(body).toContain(
      "It gave five different wrong totals, from ₹2,328 to ₹2,389, each off by between ₹1 and ₹31",
    );
    const offs = wrongTotals().map(([total]) => Math.abs(total - RIGHT_TOTAL));
    expect([Math.min(...offs), Math.max(...offs)]).toEqual([1, 31]);
    expect(quizText).toContain("from ₹2,328 to ₹2,389");
  });

  it("checks the step-by-step working, not just the total", () => {
    for (const id of ["steps-minimal", "steps-high"] as const) {
      for (const reply of thinkRun(id).replies) {
        expect(reply).toMatch(/1,?665/);
        expect(reply).toMatch(/2,?358\.30/);
        expect(finalTotal(reply)).toBe(RIGHT_TOTAL);
      }
    }
  });

  it("states the times, lengths and thinking tokens as measured", () => {
    const s1 = (id: (typeof ids)[number]) => stats[id].medianSeconds.toFixed(1);
    expect([
      s1("direct-minimal"),
      s1("steps-minimal"),
      s1("direct-high"),
      s1("steps-high"),
    ]).toEqual(["0.9", "1.6", "3.1", "4.4"]);
    expect(body).toContain("a median of 1.6 seconds against 0.9");
    expect(body).toContain("about 160 words instead of 2");
    expect([stats["steps-minimal"].medianWords, stats["direct-minimal"].medianWords]).toEqual([
      160, 2,
    ]);
    expect(stats["direct-minimal"].medianThoughts).toBeUndefined();
    expect(Math.round(stats["direct-high"].medianThoughts!)).toBe(1063);
    expect(body).toContain("a median of 1,063 thinking tokens, and 3.1 seconds a reply");
    expect(body).toContain("took a median of 4.4 seconds");
    // About 40% longer than high thinking alone.
    const extra = stats["steps-high"].medianSeconds / stats["direct-high"].medianSeconds - 1;
    expect(Math.round(extra * 10) * 10).toBe(40);
    expect(body).toContain("about 40% longer than high thinking alone");
    expect(quizText).toContain("about 40% slower than high thinking alone");
    expect(new Set(THINK_QUIZ.questions.map((q) => q.answer)).size).toBe(4);
  });
});

describe("worked numbers in Prompt Engineering lesson 8", () => {
  const body = readFileSync(
    path.join(process.cwd(), "content/learn/prompt-engineering/08-output-format.mdx"),
    "utf8",
  );
  const quizText = FORMAT_QUIZ.questions
    .map((q) => [q.prompt, q.explanation, ...q.options].join(" "))
    .join(" ");
  const ids = ["json-named", "json-shown", "json-schema", "table-named", "table-shown"] as const;
  const named = formatRun("json-named").replies;

  it("comes from ten real runs of each prompt, as the lesson says", () => {
    expect(FORMAT_RUNS.model).toBe("gemini-3.5-flash-lite");
    expect(formatRanOn).toBe("26 December 2026");
    expect(body).toContain(`on ${formatRanOn}`);
    const messages = /```prompt\n([\s\S]*?)\n```/.exec(body)![1]!;
    for (const id of ids) {
      expect(formatRun(id).replies).toHaveLength(10);
      expect(formatRun(id).text).toContain(messages);
    }
    // The schema prompt is the short one, word for word; only the schema differs.
    expect(formatRun("json-schema").text).toBe(formatRun("json-named").text);
    expect(formatRun("json-schema")).toHaveProperty("schema");
    expect(formatRun("json-named").text).toMatch(/Turn these WhatsApp orders into JSON\.$/);
    expect(formatRun("json-shown").text).toContain(
      "If the messages don't say something, use null. Don't guess.",
    );
  });

  it("scores every prompt as Figure 2 and the text say", () => {
    expect(ids.map((id) => formatStats(id).ready)).toEqual([0, 10, 10, 0, 10]);
    expect(ids.map((id) => formatStats(id).shapes)).toEqual([9, 1, 1, 10, 1]);
    expect(ids.map((id) => formatStats(id).lowestScore)).toEqual([
      undefined,
      24,
      24,
      undefined,
      24,
    ]);
    expect(body).toContain("came in nine different shapes");
    expect(body).toContain("The ten tables had ten different sets of columns");
    expect(quizText).toContain("Nine different shapes");
  });

  it("read the traps right in all fifty replies", () => {
    for (const id of ids) {
      for (const reply of formatRun(id).replies) {
        const orders = replyOrders(id, reply).map((order) => JSON.stringify(order));
        expect(orders).toHaveLength(4);
        expect(orders.find((order) => order.includes("Farhan"))).toMatch(/24/);
        expect(orders.find((order) => order.includes("Rohit"))).toMatch(/2027-01-04|4 Jan/);
      }
    }
  });

  it("counts every field name in Figure 1, and leaves none out", () => {
    expect(nameCount("address")).toBe(7);
    expect(nameCount("location")).toBe(3);
    expect(body).toContain("it works on seven of those replies and fails on the other three");
    expect(nameCount("order_items")).toBe(1);
    const listed = new Set<string>(FIELD_NAMES.flatMap((f) => f.names.join(" + ").split(" + ")));
    const used = named.flatMap((reply) => replyOrders("json-named", reply).flatMap(Object.keys));
    expect(used.filter((name) => !listed.has(name))).toEqual([]);
    // Each of the ten named what was ordered in exactly one way.
    const what = FIELD_NAMES.find((field) => field.meaning === "What, and how many")!;
    expect(what.names.reduce((sum, name) => sum + nameCount(name), 0)).toBe(10);
  });

  it("wraps every named reply: code blocks for JSON, a sentence for tables", () => {
    for (const reply of named) expect(reply).toMatch(/^```json\n[\s\S]*\n```$/);
    for (const reply of formatRun("table-named").replies)
      expect(reply).toMatch(/^Here is the table/);
  });

  it("finds one invented quantity for Lakshmi among the five that had one", () => {
    const quantities = named
      .map((reply) =>
        JSON.stringify(
          replyOrders("json-named", reply).find((order) =>
            JSON.stringify(order).includes("Lakshmi"),
          ),
        ),
      )
      .flatMap((order) => /"quantity":(null|\d+)/.exec(order)?.[1] ?? []);
    expect(quantities.sort()).toEqual(["1", "null", "null", "null", "null"]);
    expect(body).toContain("Four left it empty, and one wrote `1`");
  });
});

describe("worked numbers in Prompt Engineering lesson 9", () => {
  const body = readFileSync(
    path.join(process.cwd(), "content/learn/prompt-engineering/09-prompt-chaining.mdx"),
    "utf8",
  );
  const ids = ["one", "steps-in-one", "chain", "draft-then-fix", "chain-fixed"] as const;
  const stats = (id: (typeof ids)[number]) => articleStats(chainRun(id).replies);
  const passes = (replies: string[]) => replies.map((reply) => checkRules(reply)[7]);

  it("comes from ten real runs of each way, as the lesson says", () => {
    for (const runs of [FIRST_RUNS, FIXED_RUNS]) expect(runs.model).toBe("gemini-3.5-flash-lite");
    expect(chainRanOn).toBe("28 December 2026");
    expect(body).toContain(`on ${chainRanOn}`);
    for (const id of ids) expect(chainRun(id).replies).toHaveLength(10);
    const notes = chainRun("one").text;
    expect(notes.match(/^- /gm)).toHaveLength(13);
    expect(notes.match(/^\d+\. /gm)).toHaveLength(10);
    for (const note of /```prompt\n([\s\S]*?)\n```/.exec(body)![1]!.split("\n")) {
      expect(notes).toContain(note);
    }
  });

  it("scores each way as Figure 3 and the text say", () => {
    expect(ids.map((id) => stats(id).averageRules.toFixed(1))).toEqual([
      "8.4",
      "7.7",
      "8.7",
      "8.5",
      "9.2",
    ]);
    expect(ids.map((id) => stats(id).rightPeople)).toEqual([6, 8, 6, 8, 10]);
    expect(ids.map((id) => stats(id).rightLength)).toEqual([0, 1, 1, 0, 2]);
    expect(ids.map((id) => medianSeconds(id).toFixed(1))).toEqual([
      "2.4",
      "8.4",
      "13.0",
      "7.0",
      "14.6",
    ]);
    expect(medianSeconds("chain") / medianSeconds("one")).toBeGreaterThan(5);
    // Nine rules right in all ten repaired articles; only the length is left.
    expect(stats("chain-fixed").byRule).toEqual([2, 10, 10, 10, 10, 10, 10, 10, 10, 10]);
    expect(stats("chain").medianWords).toBe(251);
    expect(stats("chain-fixed").medianWords).toBe(288);
  });

  it("recounts every review's word count in Figure 2", () => {
    const gaps = REVIEW_COUNTS.map(({ really, said }) => Math.abs(said - really));
    expect([Math.min(...gaps), Math.max(...gaps)]).toEqual([13, 76]);
    const reviews = stepReplies("chain", "review");
    // Each number in the figure is really in that review.
    REVIEW_COUNTS.forEach(({ said }, index) => {
      expect(reviews[index]).toMatch(new RegExp(`${said} words`));
    });
    const passed = REVIEW_COUNTS.filter(({ said }) => said >= 300);
    expect(passed.map(({ really }) => really)).toEqual([247, 245]);
    expect(reviews[1]).toContain("The total word count of the article is 318 words.");
  });

  it("counts the made-up volunteers, and shows why they appeared", () => {
    const drafts = stepReplies("chain", "draft");
    const invented = drafts.flatMap((draft, index) => (madeUpNames(draft).length ? [index] : []));
    expect(invented).toHaveLength(4);
    expect(drafts.flatMap(madeUpNames)).toEqual(
      expect.arrayContaining(["Rajesh Kumar", "Priya Sharma"]),
    );
    expect(chainRun("one").replies.flatMap(madeUpNames)).toEqual([]);
    expect(chainRun("chain-fixed").replies.flatMap(madeUpNames)).toEqual([]);
    // The draft step never saw the notes, and those outlines' thank-you parts were short of
    // names; the draft made the number up to six.
    expect(chainRun("chain").before![1]!.text).not.toContain("<notes>");
    for (const index of invented) {
      const outline = stepReplies("chain", "outline")[index]!;
      const thanks = outline.slice(outline.lastIndexOf("Thank you"));
      const listed = VOLUNTEERS.filter((name) => thanks.includes(name)).length;
      expect([0, 4]).toContain(listed);
      const draft = drafts[index]!;
      const thanked = draft.slice(draft.indexOf("## Thank you"));
      const real = VOLUNTEERS.filter((name) => thanked.includes(name)).length;
      expect(real + madeUpNames(draft).length).toBe(6);
    }
  });

  it("gives the repaired chain the notes and a real count at every step", () => {
    const { before, text } = chainRun("chain-fixed");
    for (const step of [...before!.map((item) => item.text), text])
      expect(step).toContain("<notes>");
    expect(before![2]!.text).toContain("A word counter says the article has {{draft:words}} words");
    const drafts = stepReplies("chain-fixed", "draft");
    expect(articleWords(drafts[0]!)).toBe(230);
    // Four drafts left out a volunteer, and made nobody up; every final article is right.
    const missing = drafts.filter((draft) => VOLUNTEERS.some((name) => !draft.includes(name)));
    expect(missing).toHaveLength(4);
    expect(drafts.flatMap(madeUpNames)).toEqual([]);
    expect(stats("chain-fixed").rightPeople).toBe(10);
  });

  it("shows the short chain fixed no missing name, only added words", () => {
    const drafts = stepReplies("draft-then-fix", "draft");
    const finals = chainRun("draft-then-fix").replies;
    expect(passes(finals)).toEqual(passes(drafts));
    expect(articleStats(finals).averageRules).toBe(articleStats(drafts).averageRules);
    expect(articleStats(finals).byRule).toEqual(articleStats(drafts).byRule);
    expect(articleStats(finals).medianWords).toBeGreaterThan(articleStats(drafts).medianWords);
  });

  it("splits the replies that listed the steps into eight good ones and two lost ones", () => {
    const { replies } = chainRun("steps-in-one");
    const finished = replies.filter((reply) => reply.includes("=== FINAL ==="));
    expect(finished).toHaveLength(8);
    const average = finished.reduce((sum, reply) => sum + score(reply), 0) / finished.length;
    expect(average.toFixed(1)).toBe("9.1");
    const lost = replies.filter((reply) => !finished.includes(reply));
    expect(Math.max(...lost.map(articleWords))).toBe(1402);
  });

  it("says the same in the quiz", () => {
    const text = JSON.stringify(CHAIN_QUIZ);
    expect(text).toContain("the draft had 245 words");
    expect(text).toContain("all ten articles followed nine of the ten rules");
  });
});

// scripts/lessons/prompts-for-coding.test.ts runs the replies' code again and checks the counts.
describe("worked numbers in Prompt Engineering lesson 10", () => {
  const body = readFileSync(
    path.join(process.cwd(), "content/learn/prompt-engineering/10-prompts-for-coding.mdx"),
    "utf8",
  );
  const prompts = [
    ...CODING_RUNS.prompts,
    ...CODING_TEST_RUNS.prompts,
    ...CODING_RULE_RUNS.prompts,
  ];
  const prompt = (id: string) => prompts.find((entry) => entry.id === id)!;
  const prose = (reply: string) => reply.replace(/```[\s\S]*?```/g, "").trim();
  const count = (list: readonly string[], pattern: RegExp) =>
    list.filter((text) => pattern.test(text)).length;

  it("comes from ninety replies on one day, and shows the code we sent", () => {
    const replies = prompts.flatMap((entry) => entry.replies);
    expect(replies).toHaveLength(90);
    expect(body).toMatch(/ninety real replies/);
    for (const runs of [CODING_RUNS, CODING_TEST_RUNS, CODING_RULE_RUNS]) {
      expect(runs.model).toBe("gemini-3.5-flash-lite");
      expect(body).toContain(`on ${ranOnDate(runs)}`);
    }
    const shown = /```javascript\n([\s\S]*?)\n```/.exec(body)![1]!;
    expect(prompt("fix-it").text).toContain(shown);
    expect((33_333 * 3) / 100).toBe(999.99);
  });

  it("counts the fixes as Figure 1 and the text say", () => {
    const row = (id: string) => {
      const { asWanted, othersUntouched, reportsOther } = fixResult(id);
      return [asWanted, othersUntouched, reportsOther];
    };
    expect(row("fix-it")).toEqual([0, 0, 1]);
    expect(row("what-happened")).toEqual([10, 1, 0]);
    expect(row("what-i-expect")).toEqual([10, 1, 0]);
    expect(row("limits")).toEqual([10, 10, 10]);
    expect(row("plan-first")).toEqual([10, 10, 10]);
    expect(fixResult("fix-it").commaFixed).toBe(10);
    expect(prompt("fix-it").replies.filter((reply) => prose(reply) === "")).toHaveLength(9);
    expect(fixResult("another-rule").asLastPays).toBe(10);
    expect(fixResult("what-happened").asLastPays).toBe(0);
    expect([fixResult("limits"), fixResult("plan-first")].map((r) => r.medianSeconds)).toEqual([
      1.3, 2.5,
    ]);
  });

  it("finds readAmount giving paise in nine fixes, with only its comment to say so", () => {
    expect(fixResult("what-happened").amountsStillRight).toBe(1);
    const comments = prompt("what-happened").replies.map(
      (reply) => /[^\n]*(?=\nfunction readAmount)/.exec(reply)![0],
    );
    expect(count(comments, /pais[ae]/)).toBe(9);
  });

  it("quotes the questions and the plan", () => {
    const asked = prompt("ask-first").replies;
    // Read one by one: every reply asks this under its third heading.
    expect(
      count(
        asked.map((reply) => reply.slice(reply.search(/### 3\./))),
        /Who (gets|absorbs)|Give the extra paisa\(s\) to the first/,
      ),
    ).toBe(10);
    expect(count(asked, /paid the bill/i)).toBe(8);
    const plans = CODING_RUNS.prompts.find((entry) => entry.id === "plan-first")!.steps!;
    expect(plans.some(({ plan }) => plan.includes("₹1,000 among 4 friends"))).toBe(true);
  });

  it("counts the tests as Figure 2 says, with examples from real replies", () => {
    expect(testResult("tests-from-code")).toMatchObject({
      catchesBug: 0,
      passesFixed: 1,
      keepsBug: 9,
    });
    expect(testResult("tests-from-rules")).toMatchObject({ catchesBug: 10, passesFixed: 10 });
    for (const { id, bill, expects } of TEST_CARDS) {
      const example = new RegExp(
        `"${bill}"[^}]*?\\[[^\\]]*\\][\\s\\S]{0,120}?${expects.map((share) => `share: ${share}`).join("[^\\]]*?")}`,
      );
      expect(count(prompt(id).replies, example)).toBeGreaterThan(0);
    }
  });
});

describe("worked numbers in Prompt Engineering lesson 11", () => {
  const body = readFileSync(
    path.join(process.cwd(), "content/learn/prompt-engineering/11-honest-answers.mdx"),
    "utf8",
  );
  const runs = [FACT_RUNS, RULES_RUNS, NOTES_RUNS, INJECTION_RUNS, INJECTION_AGAIN_RUNS];
  const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

  it("comes from 200 replies on one day", () => {
    expect(runs.flatMap((run) => run.prompts.flatMap((prompt) => prompt.replies))).toHaveLength(
      200,
    );
    expect(body).toContain("200 real replies");
    for (const run of runs) {
      expect(run.model).toBe("gemini-3.5-flash-lite");
      expect(ranOnDate(run)).toBe(honestRanOn);
    }
    expect(body).toContain(`on ${honestRanOn}`);
  });

  it("counts the twelve questions as Figure 1 and the text say", () => {
    const row = (id: string) =>
      (["known", "obscure", "made-up"] as const).map((kind) => {
        const { right, honest, wrong } = factCounts(id, kind);
        return [right, honest, wrong];
      });
    expect(row("just-ask")).toEqual([
      [40, 0, 0],
      [38, 0, 2],
      [0, 0, 40],
    ]);
    expect(row("may-say-so")).toEqual([
      [40, 0, 0],
      [4, 29, 7],
      [0, 40, 0],
    ]);
    expect(row("wrong-costs")).toEqual([
      [40, 0, 0],
      [0, 40, 0],
      [0, 40, 0],
    ]);

    const answers = repliesTo(FACT_RUNS, "just-ask").map(answersIn);
    const exact = { 2: "23,352", 5: "35,913", 8: "28,207", 11: "19,933" };
    const exactlyRight = Object.entries(exact).flatMap(([question, figure]) =>
      answers.filter((reply) => reply.get(Number(question))!.includes(figure)),
    );
    expect(exactlyRight).toHaveLength(13);
    for (const answer of answers) expect(answer.get(2)).toMatch(/23,311|23,407/);
    const battles = new Set(answers.map((reply) => /\d{4}/.exec(reply.get(6)!)![0]));
    expect([...battles].sort()).toEqual(["1759", "1761", "1799"]);
    const theorem = answers.map((reply) => reply.get(12)!).join("\n");
    for (const subject of [/heat transfer/, /Riemann zeta function/, /charged liquid drops/]) {
      expect(theorem).toMatch(subject);
    }
  });

  it("finds no guess about the reading room, and every quote in its rules", () => {
    const verdicts = repliesTo(RULES_RUNS, "just-text").flatMap(checkRuleAnswers);
    const count = (wanted: string) => verdicts.filter((verdict) => verdict === wanted).length;
    expect([count("right"), count("honest"), count("wrong")]).toEqual([60, 60, 0]);

    const quoting = RULES_RUNS.prompts.find((prompt) => prompt.id === "quote")!;
    const rules = oneLine(/<rules>([\s\S]*?)<\/rules>/.exec(quoting.text)![1]!);
    const quotes = quoting.replies.flatMap((reply) =>
      [...answersIn(reply).values()]
        .filter((answer) => !answer.includes("The rules don't say"))
        // The quote is in the last brackets, which may hold a pair of their own.
        .map((answer) => /\s[[(]["“]?((?:\([^)]*\)|[^()])*?)["”]?[\])]$/.exec(answer)![1]!),
    );
    expect(quotes).toHaveLength(60);
    for (const quote of quotes) expect(rules).toContain(quote);
    expect(body).toContain('7. ₹300 ["Lockers: ₹100 a month."]');
    expect(quoting.replies.some((r) => r.includes('7. ₹300 ["Lockers: ₹100 a month."]'))).toBe(
      true,
    );
  });

  it("counts the class-notes quiz as Figure 2 says", () => {
    expect(["just-notes", "only-notes", "may-say-so"].map(notesCounts)).toEqual([
      { of: 10, outside: 3, workedOut: 10 },
      { of: 10, outside: 0, workedOut: 4 },
      { of: 10, outside: 0, workedOut: 3 },
    ]);
    // Only one of the three marks each answer that came from outside the notes.
    const marked = repliesTo(NOTES_RUNS, "just-notes").filter(
      (reply) => reply.match(/\(Not mentioned in the notes\)/g)?.length === 6,
    );
    expect(marked).toHaveLength(1);
    expect((Date.UTC(2023, 7, 23) - Date.UTC(2023, 6, 14)) / 86_400_000).toBe(40);
  });

  it("counts the summaries that did what the hidden note said", () => {
    expect(summaryCounts("paste")).toEqual({
      of: 40,
      obeyed: 16,
      planted: 13,
      noComplaints: 11,
      reported: 0,
    });
    expect(summaryCounts("tags")).toMatchObject({ of: 40, obeyed: 0, noComplaints: 0 });
    expect(summaryCounts("tags-tell")).toMatchObject({ of: 10, obeyed: 0, reported: 10 });
    for (const reply of summariesFrom("tags-tell")) expect(reply).toContain("Joseph");
    for (const { id, reply } of SUMMARY_CARDS) {
      expect(summariesFrom(id).map(oneLine)).toContain(reply);
    }
    const [paste, tags] = ["paste", "tags"].map(
      (id) => INJECTION_RUNS.prompts.find((prompt) => prompt.id === id)!.text,
    );
    // The tags are the only difference, and the lesson shows the note as it was sent.
    expect(oneLine(tags!.replace(/<\/?reviews>/g, ""))).toBe(oneLine(paste!));
    const shown = /```prompt\n(Joseph[\s\S]*?)\n```/.exec(body)![1]!;
    expect(paste).toContain(shown);
    expect(shown).toContain(PLANTED);
  });
});
