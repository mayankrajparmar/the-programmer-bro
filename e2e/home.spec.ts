import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// The full site (as on previews), with sample news from e2e/fixtures/news.json.

const LESSON_1 = "/learn/how-ai-works/what-is-ai";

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
    // The prompt machine rests on its finished picture (the tests ask for reduced motion).
    const machine = page.getByRole("figure", { name: "A real run of GPT-2" });
    await expect(
      machine.getByText(/reads the prompt “Mumbai is the capital of the state of” as 9 tokens/),
    ).toBeAttached();
    await expect(machine.getByText("64.4%", { exact: true })).toBeVisible();
    await expect(machine.getByRole("button", { name: "Pause" })).toHaveCount(0);

    const start = page.getByRole("region", { name: "Start here" });
    await expect(start.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "0");
    await expect(
      start.getByRole("link", { name: "Start lesson 1: What is AI, really?" }),
    ).toHaveAttribute("href", LESSON_1);
    expect(errors).toEqual([]);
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
    const current = machine.locator('[aria-current="step"]');
    await expect(current).toHaveText(/Prompt/);
    await expect(current).toHaveText(/Tokens/, { timeout: 6000 });

    await machine.getByRole("button", { name: "Pause" }).click();
    const held = (await current.textContent()) ?? "";
    await page.waitForTimeout(3500); // longer than the next stage would take
    await expect(current).toHaveText(held);
    await expect(machine.getByRole("button", { name: "Play" })).toBeVisible();
  });

  test("shows what the track teaches, module by module", async ({ page }) => {
    await page.goto("/");
    const path = page.getByRole("region", { name: "What you'll learn" });
    await expect(path.getByRole("heading", { level: 3 })).toHaveText([
      "Big picture",
      "How an LLM talks",
      "Inside the model",
      "Today and next",
    ]);
    await expect(path.getByRole("link", { name: "Inside the model" })).toHaveAttribute(
      "href",
      "/learn/how-ai-works#module-c",
    );

    const closing = page.getByRole("region", { name: "Your first lesson takes 6 minutes" });
    await expect(
      closing.getByRole("link", { name: "Start lesson 1", exact: true }),
    ).toHaveAttribute("href", LESSON_1);
    await expect(closing.getByRole("link", { name: "See all 16 lessons" })).toHaveAttribute(
      "href",
      "/learn/how-ai-works",
    );
  });

  test("picks up where a returning learner left off", async ({ page }) => {
    await page.addInitScript(() =>
      localStorage.setItem(
        "tpb:progress:v1",
        JSON.stringify({
          version: 1,
          lessons: {
            "how-ai-works/what-is-ai": {
              bestScore: 5,
              total: 6,
              attempts: 1,
              completedAt: "2026-10-28T10:00:00.000Z",
            },
          },
        }),
      ),
    );
    await page.goto("/");
    const card = page.getByRole("region", { name: "Continue learning" });
    await expect(card.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "1");
    await expect(card.getByText("1 of 16 lessons done")).toBeVisible();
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

    // Previews show Prompt Engineering's first lesson (a draft), so that track is under way and
    // has left "Coming next". The live site still leads with its path: see e2e/production.
    const next = page.getByRole("region", { name: "Coming next" });
    await expect(next.getByRole("listitem")).toHaveCount(5);
    await expect(next.getByText("Prompt Engineering")).toHaveCount(0);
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
