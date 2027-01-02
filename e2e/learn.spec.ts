import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const TRACK = "/learn/how-ai-works";
const LESSON = `${TRACK}/what-is-ai`;
const LESSON_2 = `${TRACK}/history`;
const LESSON_3 = `${TRACK}/meet-the-llm`;
const LESSON_4 = `${TRACK}/next-word`;
const LESSON_5 = `${TRACK}/tokens`;
const LESSON_6 = `${TRACK}/search-vs-llm`;
const LESSON_7 = `${TRACK}/embeddings`;
const LESSON_8 = `${TRACK}/rag`;
const LESSON_9 = `${TRACK}/neural-networks`;
const LESSON_10 = `${TRACK}/transformer`;
const LESSON_11 = `${TRACK}/how-models-learn`;
const LESSON_12 = `${TRACK}/base-model-to-assistant`;
const LESSON_13 = `${TRACK}/can-ai-reason`;
const LESSON_14 = `${TRACK}/multimodal-and-agents`;
const LESSON_15 = `${TRACK}/responsible-ai`;
const LESSON_16 = `${TRACK}/capstone`;
// Correct options for lesson 1's quiz, in order (content/quizzes/what-is-ai.json).
const CORRECT = [
  "It learns patterns from examples instead of following rules a person wrote",
  "A machine learning model trained on past payments",
  "AI, machine learning, deep learning, generative AI",
  "Generative AI",
  "The neural network has many layers",
  "No, it's one fixed rule that a person wrote",
];

test.describe("learning section", () => {
  test("lists the track on /learn", async ({ page }) => {
    await page.goto("/learn");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Learn");
    // The track's modules link straight to their lessons, and the next tracks are listed.
    await expect(page.getByRole("link", { name: /^Inside the model/ })).toHaveAttribute(
      "href",
      `${TRACK}#module-c`,
    );
    await expect(
      page.getByRole("region", { name: "Coming next" }).getByRole("listitem"),
    ).toHaveCount(5);
    // Prompt Engineering has a lesson out, so it's listed as a track, not a path.
    const tracks = page.getByRole("link", { name: "Open the track" });
    await expect(tracks).toHaveCount(2);
    await expect(tracks.nth(1)).toHaveAttribute("href", "/learn/prompt-engineering");
    await expect(page.getByRole("link", { name: "See the lesson path" })).toHaveCount(0);
    await tracks.first().click();
    await expect(page).toHaveURL(TRACK);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("How AI Works");
  });

  test("shows Prompt Engineering's first lesson", async ({ page }) => {
    await page.goto("/learn/prompt-engineering");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Prompt Engineering");
    // All of Module A is out.
    await expect(page.getByText("4 lessons", { exact: true }).first()).toBeVisible();
    const main = page.getByRole("main");
    await expect(main.getByRole("link", { name: /What is a prompt, really\?/ })).toHaveAttribute(
      "href",
      "/learn/prompt-engineering/what-is-a-prompt",
    );
    await expect(main.getByRole("link", { name: /Say exactly what you want/ })).toHaveAttribute(
      "href",
      "/learn/prompt-engineering/say-what-you-want",
    );
    await expect(
      main.getByRole("link", { name: /Give context and the reason why/ }),
    ).toHaveAttribute("href", "/learn/prompt-engineering/context-and-why");
    await expect(main.getByRole("link", { name: /Show, don't just tell/ })).toHaveAttribute(
      "href",
      "/learn/prompt-engineering/examples",
    );
    // Lessons 8 to 11 are drafts, which previews show: Module B is complete here and Module C has
    // begun. The live site has three of Module B's four lessons (e2e/production).
    await expect(page.getByText("4 lessons", { exact: true })).toHaveCount(2);
    await expect(main.getByRole("link", { name: /Roles and system prompts/ })).toHaveAttribute(
      "href",
      "/learn/prompt-engineering/roles-and-system-prompts",
    );
    await expect(main.getByRole("link", { name: /Structure a long prompt/ })).toHaveAttribute(
      "href",
      "/learn/prompt-engineering/structure-long-prompts",
    );
    await expect(main.getByRole("link", { name: /Give the model room to think/ })).toHaveAttribute(
      "href",
      "/learn/prompt-engineering/room-to-think",
    );
    await expect(main.getByRole("link", { name: /Get the format you need/ })).toHaveAttribute(
      "href",
      "/learn/prompt-engineering/output-format",
    );
    await expect(page.getByText("5 lessons · 3 out now")).toBeVisible();
    await expect(main.getByRole("link", { name: /Break big tasks into steps/ })).toHaveAttribute(
      "href",
      "/learn/prompt-engineering/prompt-chaining",
    );
    await expect(main.getByRole("link", { name: /Prompts for coding/ })).toHaveAttribute(
      "href",
      "/learn/prompt-engineering/prompts-for-coding",
    );
    await expect(main.getByRole("link", { name: /Keep answers honest/ })).toHaveAttribute(
      "href",
      "/learn/prompt-engineering/honest-answers",
    );
    // The other two are still coming soon, so they aren't links.
    await expect(main.getByRole("link", { name: /Test and improve your prompts/ })).toHaveCount(0);
    await page
      .getByRole("link", { name: /^Start lesson 1/ })
      .first()
      .click();
    await expect(page).toHaveURL("/learn/prompt-engineering/what-is-a-prompt");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("What is a prompt, really?");
    // Both figures: the chat as the model reads it, and GPT-2's real chances and draws.
    await expect(page.getByRole("region", { name: /as the model reads it/ })).toBeVisible();
    await expect(page.getByRole("list", { name: "Five draws" })).toHaveCount(2);
  });

  test("shows lesson 2's real replies, measured", async ({ page }) => {
    await page.goto("/learn/prompt-engineering/say-what-you-want");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Say exactly what you want");
    // Figure 2: five runs of each prompt, with every reply's word count.
    for (const name of ["Vague prompt", "Full brief"]) {
      const panel = page.getByRole("region", { name });
      await expect(
        panel.getByRole("list", { name: "Words in each reply" }).getByRole("listitem"),
      ).toHaveCount(5);
    }
    await expect(page.getByRole("list", { name: "Key" }).getByRole("listitem")).toHaveCount(4);
  });

  test("shows lesson 3's real replies and the blanks they left", async ({ page }) => {
    await page.goto("/learn/prompt-engineering/context-and-why");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Give context and the reason why",
    );
    await expect(page.getByRole("list", { name: "Words in each reply" })).toHaveCount(3);
    const table = page.getByRole("table");
    await expect(table.getByRole("row")).toHaveCount(5);
    await expect(table.getByRole("row", { name: /Your own name/ })).toContainText("Still blank");
  });

  test("shows lesson 11's guesses, quiz and hidden note", async ({ page }) => {
    await page.goto("/learn/prompt-engineering/honest-answers");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Keep answers honest");
    const ways = page.getByRole("list", { name: "Three ways to ask twelve questions" });
    await expect(ways.getByRole("listitem")).toHaveCount(3);
    await expect(ways.getByRole("listitem").first()).toContainText("40 made up");
    await expect(
      page.getByRole("list", { name: "Three ways to ask the quiz" }).getByRole("listitem").nth(1),
    ).toContainText("0 of 10");
    await expect(page.getByRole("region", { name: "Pasted in", exact: true })).toContainText(
      "16 of 40",
    );
    await expect(page.getByRole("region", { name: "Pasted between tags" })).toContainText(
      "0 of 40",
    );
  });

  test("shows what lesson 10's fixes and tests did", async ({ page }) => {
    await page.goto("/learn/prompt-engineering/prompts-for-coding");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Prompts for coding");
    const fixes = page.getByRole("list", { name: "Five ways to ask for the fix" });
    await expect(fixes.getByRole("listitem")).toHaveCount(5);
    // A numbered list in a lesson shows its numbers.
    await expect(
      page.locator("ol.tpb-list", { hasText: "It doesn't work properly. Fix it." }).first(),
    ).toHaveCSS("list-style-type", "decimal");
    await expect(fixes.getByRole("listitem").first()).toContainText("Fixed our bug0 of 10");
    await expect(fixes.getByRole("listitem").nth(3)).toContainText("Left other code alone10 of 10");
    await expect(page.getByRole("region", { name: "Tests written from the code" })).toContainText(
      "33.33 + 33.33 + 33.33",
    );
  });

  test("shows lesson 9's chain, miscounts and results", async ({ page }) => {
    await page.goto("/learn/prompt-engineering/prompt-chaining");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Break big tasks into steps");
    await expect(
      page.getByRole("list", { name: "A chain of four prompts" }).getByRole("listitem"),
    ).toHaveCount(4);
    const counts = page.getByRole("list", { name: "Word counts, draft by draft" });
    await expect(counts.getByRole("listitem")).toHaveCount(10);
    await expect(counts.getByRole("listitem").nth(1)).toContainText("245");
    const ways = page.getByRole("list", { name: "Five ways to get the article" });
    await expect(ways.getByRole("listitem")).toHaveCount(5);
    await expect(ways.getByRole("listitem").last()).toContainText("9.2 of 10");
  });

  test("shows lesson 8's field names and results", async ({ page }) => {
    await page.goto("/learn/prompt-engineering/output-format");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Get the format you need");
    const names = page.getByRole("list", { name: "Field names in ten replies to “JSON”" });
    await expect(names.getByText("delivery_area")).toBeVisible();
    await expect(names.getByRole("list", { name: "Names Gemini used" })).toHaveCount(7);
    const results = page.getByRole("table", { name: "Ten replies to each prompt" });
    await expect(results.getByRole("row")).toHaveCount(6);
    await expect(results.getByRole("row", { name: /JSON, shape shown/ })).toContainText("24 of 24");
  });

  test("shows lesson 7's four ways of asking and the wrong totals", async ({ page }) => {
    await page.goto("/learn/prompt-engineering/room-to-think");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Give the model room to think",
    );
    const minimal = page.getByRole("region", { name: "Minimal thinking (the default)" });
    await expect(minimal.getByText("0 of 10 right", { exact: true })).toBeVisible();
    await expect(minimal.getByText("10 of 10 right", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("list", { name: "Totals given without working" }).getByRole("listitem"),
    ).toHaveCount(5);
  });

  test("shows lesson 6's layouts and both tests' results", async ({ page }) => {
    await page.goto("/learn/prompt-engineering/structure-long-prompts");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Structure a long prompt");
    await expect(
      page.getByRole("list", { name: "Three layouts" }).getByRole("heading"),
    ).toHaveCount(3);
    await expect(page.getByRole("table")).toHaveCount(2);
    await expect(
      page
        .getByRole("table", { name: /Test 1/ })
        .getByRole("row", { name: /Right charge and date/ }),
    ).toContainText("555");
    await expect(page.getByRole("link", { name: "Keep answers honest" }).first()).toBeVisible();
  });

  test("names a lesson that isn't out yet without linking to a missing page", async ({ page }) => {
    await page.goto("/learn/prompt-engineering/what-is-a-prompt");
    await expect(page.getByText("Test and improve your prompts (coming soon)")).toBeVisible();
    await expect(page.getByRole("link", { name: "Test and improve your prompts" })).toHaveCount(0);
  });

  test("shows lesson 5's three roles and what they did", async ({ page }) => {
    await page.goto("/learn/prompt-engineering/roles-and-system-prompts");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Roles and system prompts");
    await expect(
      page.getByRole("list", { name: "How each reply began" }).getByRole("listitem"),
    ).toHaveCount(3);
    const table = page.getByRole("table");
    await expect(table.getByRole("row", { name: /Found the <= bug/ })).toContainText("555");
    await expect(table.getByRole("row", { name: /TypeError/ })).toContainText("104");
  });

  test("shows lesson 4's sorting and copying results", async ({ page }) => {
    await page.goto("/learn/prompt-engineering/examples");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Show, don't just tell: examples",
    );
    for (const name of ["No examples", "Three examples"]) {
      await expect(page.getByRole("region", { name })).toContainText(
        "20/20 20/20 20/20 20/20 20/20",
      );
    }
    await expect(
      page.getByRole("list", { name: "One example: copied habits" }).getByRole("listitem").first(),
    ).toContainText("15 of 15");
    await expect(
      page
        .getByRole("list", { name: "Three varied examples: copied habits" })
        .getByRole("listitem")
        .first(),
    ).toContainText("0 of 15");
  });

  test("shows the track plan with the first lesson up next", async ({ page, isMobile }) => {
    await page.goto(TRACK);
    await expect(page.getByText("0 of 16 lessons done")).toBeVisible();
    // The track is complete, so it no longer promises new lessons every week.
    await expect(page.getByText("16 lessons in 4 modules", { exact: true })).toBeVisible();
    await expect(page.getByText(/every week/)).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 2, name: /^Module [A-D]/ })).toHaveCount(4);
    await expect(page.getByRole("link", { name: /What is AI, really\?/ })).toBeVisible();
    // Every lesson in the track is written, so the last one is a link too.
    await expect(
      page.getByRole("link", { name: /Capstone: the journey of one prompt/ }),
    ).toBeVisible();
    if (!isMobile) {
      const nav = page.getByRole("banner").getByRole("navigation", { name: "Main" });
      await expect(nav.getByRole("link", { name: "Learn" })).toHaveAttribute(
        "aria-current",
        "page",
      );
    }
  });

  test("renders a lesson with its summary, sections and sources", async ({ page, isMobile }) => {
    await page.goto(LESSON);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("What is AI, really?");
    await expect(page.getByRole("region", { name: "In short" })).toBeVisible();
    await expect(
      page.getByRole("heading", { level: 2, name: "Machine learning: learning from examples" }),
    ).toBeVisible();
    await expect(page.getByRole("img", { name: /Four nested boxes/ })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Key takeaways" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Sources and further reading" })).toBeVisible();

    const toc = isMobile
      ? page.locator("details").filter({ hasText: "On this page" })
      : page.getByRole("navigation", { name: "On this page" });
    await expect(toc).toBeVisible();
  });

  test("renders lesson 2 with its timeline, linked from lesson 1", async ({ page }) => {
    await page.goto(LESSON_2);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "From rules to reasoning: a short history",
    );
    const timeline = page.getByRole("list", { name: "Timeline of AI from 1950 to today" });
    await expect(timeline.getByRole("listitem")).toHaveCount(13);
    await expect(timeline.getByRole("listitem").first()).toContainText("1950");
    await expect(page.locator("#quiz").getByText("Question 1 of 8")).toBeVisible();
    await expect(page.getByRole("link", { name: /^Previous · Lesson 1/ })).toHaveAttribute(
      "href",
      LESSON,
    );
  });

  test("renders lesson 3 with its model sizes, linked from lesson 2", async ({ page }) => {
    await page.goto(LESSON_3);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Meet the LLM");
    const sizes = page.getByRole("list", { name: "Parameters in three LLMs" });
    await expect(sizes.getByRole("listitem")).toHaveCount(3);
    await expect(sizes.getByRole("listitem").last()).toContainText("405 billion");
    await expect(page.locator("#quiz").getByText("Question 1 of 8")).toBeVisible();
    await expect(page.getByRole("link", { name: /^Previous · Lesson 2/ })).toHaveAttribute(
      "href",
      LESSON_2,
    );
  });

  test("renders lesson 4 with its probabilities, linked from lesson 3", async ({ page }) => {
    await page.goto(LESSON_4);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Predicting the next word");
    const choices = page.getByRole("list", { name: /Made-up probabilities for the next word/ });
    await expect(choices.getByRole("listitem")).toHaveCount(6);
    await expect(choices.getByRole("listitem").first()).toContainText("35%");
    await expect(page.getByRole("cell", { name: "under 1%" })).toBeVisible();
    await expect(page.locator("#quiz").getByText("Question 1 of 8")).toBeVisible();
    await expect(page.getByRole("link", { name: /^Previous · Lesson 3/ })).toHaveAttribute(
      "href",
      LESSON_3,
    );
  });

  test("renders lesson 5 with its token splits, linked from lesson 4", async ({ page }) => {
    await page.goto(LESSON_5);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tokens: the LLM's alphabet");
    const english = page.getByRole("list", { name: /as 7 tokens, each with its ID/ });
    await expect(english.getByRole("listitem")).toHaveCount(7);
    await expect(english.getByRole("listitem").nth(1)).toContainText("space then am, ID 939");
    const hindi = page.getByRole("list", { name: "The same sentence in Hindi as 23 tokens" });
    await expect(hindi.getByRole("listitem")).toHaveCount(23);
    await expect(page.locator("#quiz").getByText("Question 1 of 8")).toBeVisible();
    await expect(page.getByRole("link", { name: /^Previous · Lesson 4/ })).toHaveAttribute(
      "href",
      LESSON_4,
    );
  });

  test("renders lesson 6 with its comparison, linked from lesson 5", async ({ page }) => {
    await page.goto(LESSON_6);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Search engine vs LLM");
    for (const name of ["How a search engine answers", "How an LLM answers"]) {
      await expect(page.getByRole("region", { name }).getByRole("listitem")).toHaveCount(3);
    }
    await expect(page.getByRole("cell", { name: "Search engine" }).first()).toBeVisible();
    await expect(page.locator("#quiz").getByText("Question 1 of 8")).toBeVisible();
    await expect(page.getByRole("link", { name: /^Previous · Lesson 5/ })).toHaveAttribute(
      "href",
      LESSON_5,
    );
  });

  test("renders lesson 7 with its meaning map, linked from lesson 6", async ({ page }) => {
    await page.goto(LESSON_7);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Embeddings: meaning as numbers",
    );
    await expect(
      page.getByRole("img", { name: /A map of twelve words placed by meaning/ }),
    ).toBeVisible();
    await expect(page.getByRole("cell", { name: "dosa and idli" })).toBeVisible();
    await expect(page.getByRole("cell", { name: "−0.09" })).toBeVisible();
    await expect(page.locator("#quiz").getByText("Question 1 of 8")).toBeVisible();
    await expect(page.getByRole("link", { name: /^Previous · Lesson 6/ })).toHaveAttribute(
      "href",
      LESSON_6,
    );
  });

  test("renders lesson 8 with its RAG steps, linked from lesson 7", async ({ page }) => {
    await page.goto(LESSON_8);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "RAG: giving the model an open book",
    );
    for (const name of ["Preparing the documents", "Answering a question"]) {
      await expect(page.getByRole("region", { name }).getByRole("listitem")).toHaveCount(3);
    }
    await expect(
      page.getByRole("region", { name: "Answering a question" }).getByRole("listitem").first(),
    ).toContainText("Retrieve.");
    await expect(
      page.getByText("Question: Can I come back at 10:30 pm on a Saturday?"),
    ).toBeVisible();
    await expect(page.locator("#quiz").getByText("Question 1 of 8")).toBeVisible();
    await expect(page.getByRole("link", { name: /^Previous · Lesson 7/ })).toHaveAttribute(
      "href",
      LESSON_7,
    );
  });

  test("renders lesson 9 with its neuron and digit network, linked from lesson 8", async ({
    page,
  }) => {
    await page.goto(LESSON_9);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Neural networks without the scary maths",
    );
    await expect(page.getByRole("img", { name: /A neuron with three inputs/ })).toBeVisible();
    await expect(
      page.getByRole("img", { name: /A neural network reading a handwritten 3/ }),
    ).toBeVisible();
    const after = page.getByRole("region", {
      name: "Outputs for the handwritten 3 after training",
    });
    await expect(after.getByRole("listitem")).toHaveCount(10);
    await expect(after.getByRole("listitem").nth(3)).toContainText("99.8%");
    await expect(page.getByRole("cell", { name: "2 + 3 − 4 − 1 = 0" })).toBeVisible();
    await expect(page.locator("#quiz").getByText("Question 1 of 8")).toBeVisible();
    await expect(page.getByRole("link", { name: /^Previous · Lesson 8/ })).toHaveAttribute(
      "href",
      LESSON_8,
    );
  });

  test("renders lesson 10 with GPT-2's attention, linked from lesson 9", async ({ page }) => {
    await page.goto(LESSON_10);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "The Transformer, step by step",
    );
    const journey = page.getByRole("list", { name: "The journey of a prompt through GPT-2" });
    await expect(journey.getByRole("heading", { level: 3 })).toHaveCount(4);
    const fromIt = page.getByRole("region", { name: "Attention from it" });
    await expect(fromIt.getByRole("listitem")).toHaveCount(10);
    await expect(fromIt).toContainText("To suitcase: 52.4%");
    await expect(page.getByRole("cell", { name: "heavy" })).toBeVisible();
    await expect(
      page.getByRole("img", { name: /^One GPT-2 block, from top to bottom/ }),
    ).toBeVisible();
    const sources = page.getByRole("region", { name: "Sources and further reading" });
    await expect(sources.getByRole("link", { name: /Transformer Explainer/ })).toHaveAttribute(
      "href",
      "https://poloclub.github.io/transformer-explainer/",
    );
    await expect(sources.getByRole("link", { name: /LLM Visualization/ })).toHaveAttribute(
      "href",
      "https://bbycroft.net/llm",
    );
    await expect(page.locator("#quiz").getByText("Question 1 of 8")).toBeVisible();
    await expect(page.getByRole("link", { name: /^Previous · Lesson 9/ })).toHaveAttribute(
      "href",
      LESSON_9,
    );
  });

  test("renders lesson 11 with its loss figures, linked from lesson 10", async ({ page }) => {
    await page.goto(LESSON_11);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("How models learn");
    await expect(page.getByRole("img", { name: /loss for every guessed price/ })).toBeVisible();
    await expect(page.getByRole("img", { name: /handwriting network's loss/ })).toBeVisible();
    await expect(page.getByRole("cell", { name: "₹26.45" })).toBeVisible();
    await expect(page.getByRole("cell", { name: "62.4%" })).toBeVisible();
    await expect(page.locator("#quiz").getByText("Question 1 of 8")).toBeVisible();
    await expect(page.getByRole("link", { name: /^Previous · Lesson 10/ })).toHaveAttribute(
      "href",
      LESSON_10,
    );
  });

  test("renders lesson 12 with GPT-2's real continuations, linked from lesson 11", async ({
    page,
  }) => {
    await page.goto(LESSON_12);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "From base model to assistant",
    );
    await expect(page.getByRole("region", { name: "A question" })).toContainText(
      "What is the capital of India?",
    );
    const guesses = page.getByRole("region", { name: "GPT-2's top guesses for the answer" });
    await expect(guesses.getByRole("listitem")).toHaveCount(5);
    await expect(guesses.getByRole("listitem").first()).toContainText("Mumbai");
    const stages = page.getByRole("list", { name: "From base model to assistant" });
    await expect(stages.getByRole("heading", { level: 3 })).toHaveCount(3);
    await expect(page.locator("#quiz").getByText("Question 1 of 8")).toBeVisible();
    await expect(page.getByRole("link", { name: /^Previous · Lesson 11/ })).toHaveAttribute(
      "href",
      LESSON_11,
    );
  });

  test("renders lesson 13 with a reasoning model's rough work, linked from lesson 12", async ({
    page,
  }) => {
    await page.goto(LESSON_13);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Can AI reason?");
    await expect(page.getByRole("region", { name: "The question" })).toContainText("₹100 note");
    const thinking = page.getByRole("region", { name: "The model's thinking" });
    await expect(thinking.getByRole("listitem")).toHaveCount(5);
    await expect(thinking).toContainText("Total: ₹45 + ₹24 = ₹69");
    await expect(page.getByRole("region", { name: "The answer" })).toHaveText(
      /Riya gets ₹31 back\./,
    );
    const aime = page.getByRole("list", { name: "Share of AIME 2024 maths problems solved" });
    await expect(aime.getByRole("listitem")).toHaveCount(4);
    await expect(aime.getByRole("listitem").nth(1)).toContainText("74% (11.1 of 15)");
    await expect(page.getByRole("cell", { name: "77.4%" })).toBeVisible();
    await expect(page.locator("#quiz").getByText("Question 1 of 8")).toBeVisible();
    await expect(page.getByRole("link", { name: /^Previous · Lesson 12/ })).toHaveAttribute(
      "href",
      LESSON_12,
    );
  });

  test("renders lesson 14 with picture patches and an agent run, linked from lesson 13", async ({
    page,
  }) => {
    await page.goto(LESSON_14);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Beyond text: multimodal AI and agents",
    );
    await expect(
      page.getByRole("img", { name: /cut into a grid of 14 by 14 patches/ }),
    ).toBeVisible();
    await expect(
      page.getByRole("list", { name: /What the model reads: 196 patch tokens/ }),
    ).toBeVisible();
    await expect(page.getByRole("region", { name: "How GPT-4o answers" })).toContainText(
      "232 milliseconds",
    );
    const run = page.getByRole("list", { name: "A made-up agent run, step by step" });
    await expect(run.getByRole("listitem")).toHaveCount(8);
    await expect(run.getByRole("listitem").nth(3)).toContainText("Garden City Express");
    await expect(page.getByRole("cell", { name: "1,920" })).toBeVisible();
    await expect(page.locator("#quiz").getByText("Question 1 of 8")).toBeVisible();
    await expect(page.getByRole("link", { name: /^Previous · Lesson 13/ })).toHaveAttribute(
      "href",
      LESSON_13,
    );
  });

  test("renders lesson 15 with real bias numbers and a paste guide, linked from lesson 14", async ({
    page,
  }) => {
    await page.goto(LESSON_15);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Using AI responsibly");
    const bias = page.getByRole("list", {
      name: "How much closer each job word sits to male or female words",
    });
    await expect(bias.getByRole("listitem")).toHaveCount(10);
    await expect(bias.getByRole("listitem").first()).toHaveAccessibleName(
      "homemaker: 0.18 closer to female words",
    );
    await expect(bias.getByRole("listitem").last()).toHaveAccessibleName(
      "manager: 0.18 closer to male words",
    );
    const analogy = page.getByRole("list", {
      name: /Words closest to doctor minus man plus woman/,
    });
    await expect(analogy.getByRole("listitem").first()).toContainText("nurse");
    await expect(page.getByRole("region", { name: "Don't paste" })).toContainText("Aadhaar");
    await expect(page.locator("#quiz").getByText("Question 1 of 8")).toBeVisible();
    await expect(page.getByRole("link", { name: /^Previous · Lesson 14/ })).toHaveAttribute(
      "href",
      LESSON_14,
    );
  });

  test("renders lesson 16 with GPT-2's real journey, linked from lesson 15", async ({ page }) => {
    await page.goto(LESSON_16);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Capstone: the journey of one prompt",
    );
    const journey = page.getByRole("list", {
      name: "The journey of a prompt, from your keyboard to the reply",
    });
    await expect(journey.getByRole("heading", { level: 3 })).toHaveCount(9);
    const tokens = page.getByRole("list", { name: /as 9 GPT-2 tokens, each with its ID/ });
    await expect(tokens.getByRole("listitem")).toHaveCount(9);
    const next = page.getByRole("list", { name: "GPT-2's chances for the next token" });
    await expect(next.getByRole("listitem").first()).toContainText("Maharashtra");
    await expect(next.getByRole("listitem").first()).toContainText("64.4%");
    const reply = page.getByRole("list", {
      name: "Each token GPT-2 picked, in order, with the chance it gave that token",
    });
    await expect(reply.getByRole("listitem")).toHaveCount(12);
    await expect(page.getByRole("cell", { name: "60.2%" })).toBeVisible();
    await expect(page.locator("#quiz").getByText("Question 1 of 8")).toBeVisible();
    await expect(page.getByRole("link", { name: /^Previous · Lesson 15/ })).toHaveAttribute(
      "href",
      LESSON_15,
    );
  });

  // One test for each page and theme, so the list can keep growing without hitting the
  // per-test time limit, and a failure names the page.
  const ACCESSIBILITY_PAGES = [
    "/learn",
    TRACK,
    LESSON,
    LESSON_2,
    LESSON_3,
    LESSON_4,
    LESSON_5,
    LESSON_6,
    LESSON_7,
    LESSON_8,
    LESSON_9,
    LESSON_10,
    LESSON_11,
    LESSON_12,
    LESSON_13,
    LESSON_14,
    LESSON_15,
    LESSON_16,
    "/learn/prompt-engineering",
    "/learn/prompt-engineering/what-is-a-prompt",
    "/learn/prompt-engineering/say-what-you-want",
    "/learn/prompt-engineering/context-and-why",
    "/learn/prompt-engineering/examples",
    "/learn/prompt-engineering/roles-and-system-prompts",
    "/learn/prompt-engineering/structure-long-prompts",
    "/learn/prompt-engineering/room-to-think",
    "/learn/prompt-engineering/output-format",
    "/learn/prompt-engineering/prompt-chaining",
    "/learn/prompt-engineering/prompts-for-coding",
    "/learn/prompt-engineering/honest-answers",
  ];

  for (const theme of ["dark", "light"] as const) {
    test.describe(`has no detectable accessibility problems in the ${theme} theme`, () => {
      for (const path of ACCESSIBILITY_PAGES) {
        test(path, async ({ page }) => {
          await page.addInitScript((value) => localStorage.setItem("tpb-theme", value), theme);
          await page.goto(path);
          const results = await new AxeBuilder({ page })
            .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
            .analyze();
          expect(results.violations.map((v) => `${path} ${v.id}: ${v.help}`)).toEqual([]);
        });
      }
    });
  }

  test("takes the quiz and remembers the lesson as done", async ({ page }) => {
    await page.goto(LESSON);
    const quiz = page.locator("#quiz");

    for (const [index, option] of CORRECT.entries()) {
      await expect(quiz.getByText(`Question ${index + 1} of ${CORRECT.length}`)).toBeVisible();
      await quiz.getByLabel(option, { exact: true }).check();
      await quiz.getByRole("button", { name: "Check answer" }).click();
      await expect(quiz.getByRole("status").first()).toContainText("Correct!");
      const last = index === CORRECT.length - 1;
      await quiz.getByRole("button", { name: last ? "See your score" : "Next question" }).click();
    }

    await expect(quiz.getByRole("heading", { level: 3 })).toHaveText("You scored 6 of 6");

    await page.goto(TRACK);
    await expect(page.getByText("1 of 16 lessons done")).toBeVisible();
    await expect(page.getByText("Your progress is saved in this browser.")).toBeVisible();
  });

  test("answers lessons that don't exist with a 404", async ({ page }) => {
    const response = await page.goto(`${TRACK}/no-such-lesson`);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
  });
});
