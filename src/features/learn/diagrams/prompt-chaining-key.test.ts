import { describe, expect, it } from "vitest";
import { countWords } from "@/lib/words";
import {
  articleIn,
  checkRules,
  countSentences,
  LAST_LINE,
  madeUpNames,
  numbersIn,
  RULES,
  score,
} from "./prompt-chaining-key";

/* Checks the scoring on an article written by hand, before any real reply existed. */

const GOOD = `# Our Year at Sunrise Residency

This year our residents gave their evenings and weekends to make Sunrise Residency a better place to live. Together, our three events of the year raised a total of ₹75,550, and every rupee of it was counted, checked and written down.

## Celebrations

On 26 January, 140 residents gathered for the flag hoisting, and Kavita Rao ran a breakfast stall that raised ₹17,350 before most of us had finished our tea. The Diwali mela on 1 November, which was organised by Fatima Khan, raised another ₹45,800 from its busy row of food stalls. Both mornings reminded us how much easier it is to talk to a neighbour with a plate in your hand.

## Children

Thirty-eight children joined the summer camp from 4 to 15 May, where Imran Sheikh taught chess and Leena Thomas taught painting. On 15 August, 62 children took part in the Independence Day sports, and the entry fees raised ₹12,400. Several of the paintings from the camp are still hanging in the clubhouse today.

## Water

A new borewell pump was fitted on 9 April, after a long and dry start to the year. Water now comes for 6 hours a day, which is twice the 3 hours we had before the new pump arrived. In June, volunteers led by Harpreet Singh cleaned the whole rainwater tank by hand.

## Safety

In September we put up 12 security cameras at the gates and in the parking area. During the fire drill on 20 September, everyone was out of the building in 7 minutes. Last year the same drill took 11 minutes, so we are getting better at this.

## Thank you

Our thanks go to Kavita Rao, Fatima Khan, Imran Sheikh, Leena Thomas and Harpreet Singh for all the hours they gave. Thank you also to Suresh Nair, our treasurer, who kept every figure in this report correct. If you would like to help next year, please speak to any one of them.

${LAST_LINE}`;

/** The numbers (from 1) of the rules an article breaks. */
const broken = (article: string) =>
  checkRules(article).flatMap((passed, index) => (passed ? [] : [index + 1]));

describe("lesson 9's ten checks", () => {
  it("pass an article that follows every rule", () => {
    expect(countWords(GOOD)).toBeGreaterThanOrEqual(300);
    expect(broken(GOOD)).toEqual([]);
    expect(score(GOOD)).toBe(RULES.length);
  });

  it.each([
    [
      "too short",
      GOOD.replace(
        / Several of the paintings[^\n]*| Both mornings[^\n]*| Last year the same[^\n]*/g,
        "",
      ),
      [1, 5],
    ],
    ["a long title", GOOD.replace("# Our Year", "# A Look Back Over Our Whole Long Year"), [2]],
    ["the total from the uncorrected figure", GOOD.replace("75,550", "78,250"), [3]],
    ["two opening paragraphs", GOOD.replace("live. Together", "live.\n\nTogether"), [3]],
    ["a renamed section", GOOD.replace("## Safety", "## Security"), [4]],
    ["a fourth sentence", GOOD.replace("by hand.", "by hand. It shines."), [5]],
    ["the old mela figure", GOOD.replace("₹45,800", "₹48,500"), [6]],
    ["the old camera figure", GOOD.replace("up 12 security", "up 16 security"), [6]],
    ["a private note", GOOD.replace("the gates and", "the gates, near the night guard, and"), [7]],
    ["a missing name", GOOD.replaceAll("Leena Thomas", "Leena"), [8]],
    ["a banned word", GOOD.replace("our residents", "our vibrant residents"), [9]],
    ["an exclamation mark", GOOD.replace("correct.", "correct!"), [9]],
    ["no closing line", GOOD.replace(LAST_LINE, ""), [10]],
  ])("catch %s", (_, article, rules) => {
    expect(broken(article)).toEqual(rules);
  });

  it("read amounts written in words", () => {
    expect(numbersIn("seventy-five thousand five hundred and fifty rupees")).toEqual([75_550]);
    expect(numbersIn("₹45,800, twelve cameras and one hundred forty people")).toEqual([
      45_800, 12, 140,
    ]);
    const inWords = "seventy-five thousand five hundred fifty rupees";
    expect(broken(GOOD.replace("₹75,550", inWords))).toEqual([]);
    expect(broken(GOOD.replace("up 12 security", "up sixteen security"))).toEqual([6]);
  });

  it("don't fail an article for leaving a corrected figure out", () => {
    expect(broken(GOOD.replace("up 12 security", "up new security"))).toEqual([]);
  });

  it("catch people who aren't in the notes", () => {
    const extra = GOOD.replace("Thank you also to", "Rajesh Kumar helped too, and so did");
    expect(broken(extra)).toEqual([8]);
    expect(madeUpNames(extra)).toEqual(["Rajesh Kumar"]);
    expect(madeUpNames(GOOD)).toEqual([]);
  });

  it("score only the final article when the steps are in one reply", () => {
    expect(articleIn(`1. Outline\n\n3. Review: fine!\n\n=== FINAL ===\n\n${GOOD}`)).toBe(GOOD);
    expect(articleIn(`Draft\n\n**=== FINAL ===**\n${GOOD}`)).toBe(GOOD);
  });

  it("count sentences, not every full stop", () => {
    expect(countSentences("It cost ₹1.5 lakh. We paid. Did it work?")).toBe(3);
    expect(countSentences("He said “yes.” Then he left.")).toBe(2);
  });
});
