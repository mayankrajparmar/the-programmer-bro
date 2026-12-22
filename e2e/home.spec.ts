import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// The full site (as on previews), with sample news from e2e/fixtures/news.json.

const LESSON_1 = "/learn/how-ai-works/what-is-ai";
const PROMPT_LESSON_1 = "/learn/prompt-engineering/what-is-a-prompt";

test.describe("home page", () => {
  test("welcomes a first visit with the promise and where to start", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    await page.goto("/");
    await expect(page).toHaveTitle("The Programmer Bro: Learn how AI really works");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Learn how AI really works");
    const hero = page.getByRole("region", { name: "Learn how AI really works" });
    await expect(hero.getByRole("link", { name: "Start lesson 1", exact: true })).toHaveAttribute(
      "href",
      LESSON_1,
    );
    await expect(hero.getByRole("link", { name: "Read today's AI news" })).toHaveAttribute(
      "href",
      "/news",
    );
    // The hero names every track that's out, each with a way to its lessons.
    await expect(hero.getByRole("link", { name: "How AI Works" })).toHaveAttribute(
      "href",
      "/learn/how-ai-works",
    );
    await expect(hero.getByRole("link", { name: "Prompt Engineering" })).toHaveAttribute(
      "href",
      "/learn/prompt-engineering",
    );
    // The prompt machine rests on its finished picture (the tests ask for reduced motion).
    const machine = page.getByRole("figure", { name: "A real run of GPT-2" });
    await expect(
      machine.getByText(/reads the prompt “Mumbai is the capital of the state of” as 9 tokens/),
    ).toBeAttached();
    await expect(machine.getByText("64.4%", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Pause" })).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test("answers a question with the lessons that cover it", async ({ page }) => {
    await page.goto("/");
    const ask = page.getByRole("textbox", { name: "Ask a question, find the lesson" });
    const answers = page.getByRole("list", { name: "Lessons that answer it" });

    // One of the ready-made questions, from the second track.
    await page.getByRole("button", { name: "Should I give examples in my prompt?" }).click();
    await expect(ask).toHaveValue("Should I give examples in my prompt?");
    await expect(answers.getByRole("link").first()).toHaveAttribute(
      "href",
      "/learn/prompt-engineering/examples",
    );

    // The visitor's own words, which no lesson uses in quite that way.
    await ask.fill("why is chatgpt confidently wrong");
    await expect(answers.getByRole("link").first()).toHaveAttribute(
      "href",
      "/learn/how-ai-works/search-vs-llm",
    );
    await expect(answers.getByRole("link").first()).toContainText("How AI Works, lesson 6");

    await ask.fill("best biryani recipe");
    await expect(page.getByText(/^No lesson covers that yet/)).toBeVisible();

    await page.getByRole("button", { name: "Clear the question" }).click();
    await expect(page.getByRole("list", { name: "Questions to try" })).toBeVisible();
    await expect(ask).toBeFocused();

    // Enter opens the best answer.
    await ask.fill("what is a token");
    await expect(answers.getByRole("link").first()).toContainText("Tokens");
    await ask.press("Enter");
    await expect(page).toHaveURL(/\/learn\/how-ai-works\/tokens$/);
  });

  test("says so when the lesson search can't load, and recovers", async ({ page }) => {
    await page.route("**/lesson-search.json", (route) => route.abort());
    await page.goto("/");
    const ask = page.getByRole("textbox", { name: "Ask a question, find the lesson" });
    await ask.fill("what is a neuron");
    await expect(page.getByText(/^The lesson search didn't load/)).toBeVisible();
    await page.unroute("**/lesson-search.json");
    await ask.fill("what is a neuron?");
    await expect(page.getByRole("list", { name: "Lessons that answer it" })).toBeVisible();
  });

  test("opens a lesson from its dot on the map", async ({ page, isMobile }) => {
    test.skip(isMobile, "the same picture, too small on a phone to aim at without its names");
    await page.goto("/");
    await page.getByRole("button", { name: "Why does AI make things up?" }).click();
    await expect(page.getByRole("list", { name: "Lessons that answer it" })).toBeVisible();
    // The map turns the best answer to the front, so sweep the picture until a dot answers.
    const canvas = page.locator("figure canvas").first();
    const box = (await canvas.boundingBox())!;
    let found = false;
    for (let y = 60; y < box.height - 40 && !found; y += 18) {
      for (let x = 60; x < box.width - 60 && !found; x += 18) {
        await page.mouse.move(box.x + x, box.y + y);
        found = await canvas.evaluate((node) => (node as HTMLElement).style.cursor === "pointer");
      }
    }
    expect(found).toBe(true);
    await page.mouse.down();
    await page.mouse.up();
    await expect(page).toHaveURL(/\/learn\/(how-ai-works|prompt-engineering)\/[a-z-]+$/);
  });

  test("shows how a better prompt changes a real reply", async ({ page }) => {
    await page.goto("/");
    const compare = page.getByRole("figure", { name: "Real replies from Gemini 3.5 Flash-Lite" });
    await expect(compare.getByText("Write a leave request email to my manager.")).toBeVisible();
    await expect(compare.getByText(/^This reply leaves 13 blanks/)).toBeVisible();
    await compare.getByRole("button", { name: "Prompt with background" }).click();
    await expect(compare.getByText("Hi Priya,")).toBeVisible();
    await expect(compare.getByText(/^This reply leaves 1 blank for you/)).toBeVisible();
    await expect(compare.getByText("Write a leave request email to my manager.")).toBeHidden();
    await expect(
      page.getByRole("link", { name: "Lesson 3: Give context and the reason why" }),
    ).toHaveAttribute("href", "/learn/prompt-engineering/context-and-why");
  });

  test("lets a visitor step through the prompt machine and open each stage's lesson", async ({
    page,
  }) => {
    await page.goto("/");
    const machine = page.getByRole("figure", { name: "A real run of GPT-2" });
    await machine.getByRole("button", { name: "Tokens", exact: true }).click();
    await expect(machine.getByRole("button", { name: "Tokens", exact: true })).toHaveAttribute(
      "aria-current",
      "step",
    );
    await expect(
      machine.getByText("The text is cut into 9 tokens, common chunks of text."),
    ).toBeVisible();
    await expect(machine.getByRole("link", { name: /^Lesson 5: Tokens/ })).toHaveAttribute(
      "href",
      "/learn/how-ai-works/tokens",
    );
  });

  test("plays the prompt machine until it is paused", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    const machine = page.getByRole("figure", { name: "A real run of GPT-2" });
    await machine.scrollIntoViewIfNeeded(); // it only plays on screen
    const current = machine.locator('[aria-current="step"]');
    await expect(current).toHaveText(/Prompt/);
    await expect(current).toHaveText(/Tokens/, { timeout: 6000 });

    await machine.getByRole("button", { name: "Pause" }).click();
    const held = (await current.textContent()) ?? "";
    await page.waitForTimeout(3500); // longer than the next stage would take
    await expect(current).toHaveText(held);
    await expect(machine.getByRole("button", { name: "Play" })).toBeVisible();
    // One switch for the whole page: the map in the hero stops too.
    await expect(
      page
        .getByRole("region", { name: "Learn how AI really works" })
        .getByRole("button", { name: "Play" }),
    ).toBeVisible();
  });

  test("offers every track, module by module", async ({ page }) => {
    await page.goto("/");
    const tracks = page.getByRole("region", { name: "Pick a track" });
    await expect(tracks.getByRole("heading", { level: 3 })).toHaveText([
      "How AI Works",
      "Prompt Engineering",
    ]);
    await expect(
      tracks.getByRole("progressbar", { name: "How AI Works progress" }),
    ).toHaveAttribute("aria-valuenow", "0");
    await expect(
      tracks.getByRole("link", { name: "Start lesson 1: What is AI, really?" }),
    ).toHaveAttribute("href", LESSON_1);
    await expect(
      tracks.getByRole("link", { name: "Start lesson 1: What is a prompt, really?" }),
    ).toHaveAttribute("href", PROMPT_LESSON_1);
    await expect(tracks.getByRole("link", { name: /^Inside the model/ })).toHaveAttribute(
      "href",
      "/learn/how-ai-works#module-c",
    );
    await expect(tracks.getByRole("link", { name: /^Foundations 4 lessons$/ })).toHaveAttribute(
      "href",
      "/learn/prompt-engineering#module-a",
    );

    const closing = page.getByRole("region", { name: "Your first lesson takes 6 minutes" });
    await expect(closing.getByRole("link", { name: /What is AI, really\?/ })).toHaveAttribute(
      "href",
      LESSON_1,
    );
    await expect(closing.getByRole("link", { name: /What is a prompt, really\?/ })).toHaveAttribute(
      "href",
      PROMPT_LESSON_1,
    );
  });

  test("picks up where a returning learner left off, in each track", async ({ page }) => {
    await page.addInitScript(() => {
      const done = {
        bestScore: 5,
        total: 6,
        attempts: 1,
        completedAt: "2026-10-28T10:00:00.000Z",
      };
      localStorage.setItem(
        "tpb:progress:v1",
        JSON.stringify({
          version: 1,
          lessons: {
            "how-ai-works/what-is-ai": done,
            "prompt-engineering/what-is-a-prompt": done,
            "prompt-engineering/say-what-you-want": done,
          },
        }),
      );
    });
    await page.goto("/");
    const tracks = page.getByRole("region", { name: "Pick a track" });
    await expect(
      tracks.getByRole("progressbar", { name: "How AI Works progress" }),
    ).toHaveAttribute("aria-valuetext", "1 of 16 lessons done");
    await expect(
      tracks.getByRole("progressbar", { name: "Prompt Engineering progress" }),
    ).toHaveAttribute("aria-valuetext", "2 of 13 lessons done");
    await expect(tracks.getByRole("link", { name: /^Continue with lesson 2: / })).toBeVisible();
    await expect(
      tracks.getByRole("link", { name: "Continue with lesson 3: Give context and the reason why" }),
    ).toBeVisible();
  });

  test("shows the three latest stories and the tracks coming next", async ({ page }) => {
    await page.goto("/");
    const news = page.getByRole("region", { name: "Latest AI news" });
    await expect(news.getByRole("article")).toHaveCount(3);
    await expect(news.getByRole("heading", { level: 3 }).first()).toHaveText(
      "An open-source model release adds a longer context window",
    );
    await expect(news.getByRole("link", { name: /^All AI news/ }).first()).toHaveAttribute(
      "href",
      "/news",
    );

    // The newest story leads with its summary; the two before it show their headlines only.
    await expect(news.getByRole("article").first()).toContainText("accepts much longer prompts");
    await expect(news.getByRole("article").nth(1)).not.toContainText("runs a project's test suite");

    // Prompt Engineering's first lesson is out, so that track has left "Coming next".
    const next = page.getByRole("region", { name: "Coming next" });
    await expect(next.getByRole("listitem")).toHaveCount(5);
    await expect(next.getByText("Prompt Engineering", { exact: true })).toHaveCount(0);
    await expect(next.getByRole("listitem").first()).toContainText("Building with LLM APIs");
    await expect(next.getByRole("listitem").first()).toContainText("Up next");
    await expect(next.getByText("Up next")).toHaveCount(1);
  });

  test("shows what learners say in a carousel that goes round", async ({ page, isMobile }) => {
    await page.goto("/");
    const voices = page.getByRole("region", { name: "What learners say" });
    await expect(
      voices.getByText("In their own words, shared with their permission."),
    ).toBeVisible();
    await expect(voices.getByRole("listitem")).toHaveCount(5);
    await expect(voices.getByRole("listitem").first()).toContainText("Nikhil Kumar");
    await expect(voices.getByRole("listitem").first()).toContainText("Data Analyst");
    // Real quotes are never labelled as samples.
    await expect(voices.getByText("Sample", { exact: true })).toHaveCount(0);

    // It's a carousel that moves only when asked, and it goes round: back from the first
    // quote is the last, and on from the last is the first.
    const previous = voices.getByRole("button", { name: "Previous quote" });
    const next = voices.getByRole("button", { name: "Next quote" });
    const first = voices.getByRole("listitem").first();
    await expect(voices.getByText("Quote 1 of 5")).toBeAttached();
    await previous.click();
    await expect(voices.getByText("Quote 5 of 5")).toBeAttached();
    await next.click();
    await expect(voices.getByText("Quote 1 of 5")).toBeAttached();
    await next.click();
    await expect(voices.getByText("Quote 2 of 5")).toBeAttached();

    // Whichever quote is in focus, the copy that screen readers can reach is the one on
    // screen, with a neighbour on both sides of it (phones are too narrow to show them).
    for (let press = 0; press < 4; press++) await next.click();
    await expect(voices.getByText("Quote 1 of 5")).toBeAttached();
    await expect(first).toBeInViewport({ ratio: 0.9 });
    await expect
      .poll(() =>
        first.evaluate((slide, narrow) => {
          const row = slide.parentElement;
          if (!row) return false;
          const box = slide.getBoundingClientRect();
          const frame = row.getBoundingClientRect();
          const before = slide.previousElementSibling?.getBoundingClientRect();
          const after = slide.nextElementSibling?.getBoundingClientRect();
          const centred = Math.abs(box.left + box.width / 2 - (frame.left + frame.width / 2)) < 2;
          const flanked =
            !!before && before.right > frame.left && !!after && after.left < frame.right;
          return centred && (narrow || flanked);
        }, isMobile),
      )
      .toBe(true);
  });

  test("slides the quotes on by itself until it is paused", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    const voices = page.getByRole("region", { name: "What learners say" });
    await voices.scrollIntoViewIfNeeded();
    await expect(voices.getByText("Quote 1 of 5")).toBeAttached();
    await expect(voices.getByText("Quote 2 of 5")).toBeAttached({ timeout: 9000 });

    await voices.getByRole("button", { name: "Pause sliding" }).click();
    await page.mouse.move(0, 0); // off the carousel, so only the button is holding it
    const held = await voices.getByText(/^Quote \d of 5$/).textContent();
    await page.waitForTimeout(6500); // longer than one wait
    await expect(voices.getByText(/^Quote \d of 5$/)).toHaveText(held ?? "");
    await expect(voices.getByRole("button", { name: "Resume sliding" })).toBeVisible();
  });

  test("fits the screen without sideways scrolling", async ({ page }) => {
    await page.goto("/");
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });

  for (const theme of ["dark", "light"] as const) {
    test(`has no detectable accessibility problems in the ${theme} theme`, async ({ page }) => {
      await page.addInitScript((value) => localStorage.setItem("tpb-theme", value), theme);
      await page.goto("/");
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
        .analyze();
      expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    });
  }
});
