import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { INDEXNOW_KEY } from "../../jobs/indexnow/indexnow.ts";

const LEARN_CONTENT = fileURLToPath(new URL("../../content/learn/", import.meta.url));

/** Every lesson marked `draft: true`, as its page path (lesson files are NN-<slug>.mdx). */
function draftLessonPaths(): string[] {
  return readdirSync(LEARN_CONTENT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap(({ name: track }) =>
      readdirSync(join(LEARN_CONTENT, track))
        .filter((file) => file.endsWith(".mdx"))
        .filter((file) =>
          /^draft: true$/m.test(readFileSync(join(LEARN_CONTENT, track, file), "utf8")),
        )
        .map((file) => `/learn/${track}/${file.replace(/^\d+-/, "").replace(/\.mdx$/, "")}`),
    );
}

// Runs against a production build (VERCEL_ENV=production npm run build, then
// npm run test:e2e:production): the site as visitors get it, with drafts and internal pages hidden.

test.describe("the live site", () => {
  test("opens on the home page, not the coming-soon page", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Learn how AI really works");
    await expect(
      page.getByRole("banner").getByRole("link", { name: "The Programmer Bro home" }),
    ).toBeVisible();
    await expect(page.locator('meta[name="description"]')).not.toHaveAttribute(
      "content",
      /Launching soon/,
    );
    await expect(
      page
        .getByRole("region", { name: "Learn how AI really works" })
        .getByRole("link", { name: "Start lesson 1", exact: true }),
    ).toHaveAttribute("href", "/learn/how-ai-works/what-is-ai");
  });

  test("shows the learners' quotes, and no sample cards", async ({ page }) => {
    await page.goto("/");
    const voices = page.getByRole("region", { name: "What learners say" });
    await expect(voices.getByRole("listitem")).toHaveCount(5);
    await expect(voices.getByRole("listitem").first()).toContainText("Nikhil Kumar");
    await expect(page.getByText("Sample", { exact: true })).toHaveCount(0);
  });

  for (const [slug, title] of [
    ["what-is-ai", "What is AI, really?"],
    ["history", "From rules to reasoning: a short history"],
    ["meet-the-llm", "Meet the LLM"],
    ["next-word", "Predicting the next word"],
    ["tokens", "Tokens: the LLM's alphabet"],
    ["search-vs-llm", "Search engine vs LLM"],
    ["embeddings", "Embeddings: meaning as numbers"],
    ["rag", "RAG: giving the model an open book"],
    ["neural-networks", "Neural networks without the scary maths"],
    ["transformer", "The Transformer, step by step"],
    ["how-models-learn", "How models learn"],
    ["base-model-to-assistant", "From base model to assistant"],
    ["can-ai-reason", "Can AI reason?"],
    ["multimodal-and-agents", "Beyond text: multimodal AI and agents"],
    ["responsible-ai", "Using AI responsibly"],
    ["capstone", "Capstone: the journey of one prompt"],
  ] as const) {
    test(`publishes ${slug}, without a draft notice`, async ({ page }) => {
      const response = await page.goto(`/learn/how-ai-works/${slug}`);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
      await expect(page.getByText("Draft: waiting for review")).toHaveCount(0);
    });
  }

  test("answers lessons that don't exist with a 404", async ({ request }) => {
    expect((await request.get("/learn/how-ai-works/no-such-lesson")).status()).toBe(404);
  });

  test("hides lessons that are still drafts", async ({ request }) => {
    const drafts = draftLessonPaths();
    test.skip(drafts.length === 0, "No lessons are drafts right now");
    const sitemap = await (await request.get("/sitemap.xml")).text();
    const llms = await (await request.get("/llms.txt")).text();
    for (const draft of drafts) {
      expect((await request.get(draft)).status(), draft).toBe(404);
      expect(sitemap).not.toContain(draft);
      expect(llms).not.toContain(draft);
    }
  });

  test("serves the IndexNow key file, so Bing can check the site is ours", async ({ request }) => {
    const response = await request.get(`/${INDEXNOW_KEY}.txt`);
    expect(response.status()).toBe(200);
    expect((await response.text()).trim()).toBe(INDEXNOW_KEY);
  });

  test("keeps internal pages out of production", async ({ request }) => {
    expect((await request.get("/design-system")).status()).toBe(404);
  });

  for (const [path, label, title] of [
    ["/about", "About", "About"],
    ["/privacy", "Privacy", "Privacy policy"],
    ["/terms", "Terms", "Terms of use"],
    ["/ai-content", "AI-content disclaimer", "AI-content disclaimer"],
    ["/contact", "Contact", "Contact"],
  ] as const) {
    test(`links to ${path} from the footer`, async ({ page }) => {
      await page.goto("/");
      await page.getByRole("contentinfo").getByRole("link", { name: label, exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    });
  }

  test("tells search engines about every public page", async ({ request }) => {
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Allow: /");
    expect(robots).toContain("Disallow: /admin");
    const sitemap = await (await request.get("/sitemap.xml")).text();
    for (const path of [
      "/",
      "/learn/how-ai-works/what-is-ai",
      "/learn/how-ai-works/history",
      "/learn/how-ai-works/meet-the-llm",
      "/learn/how-ai-works/next-word",
      "/learn/how-ai-works/tokens",
      "/learn/how-ai-works/search-vs-llm",
      "/learn/how-ai-works/embeddings",
      "/learn/how-ai-works/rag",
      "/learn/how-ai-works/neural-networks",
      "/learn/how-ai-works/transformer",
      "/learn/how-ai-works/how-models-learn",
      "/learn/how-ai-works/base-model-to-assistant",
      "/learn/how-ai-works/can-ai-reason",
      "/learn/how-ai-works/multimodal-and-agents",
      "/learn/how-ai-works/responsible-ai",
      "/learn/how-ai-works/capstone",
      "/news",
      "/privacy",
      "/contact",
    ]) {
      expect(sitemap).toContain(`<loc>https://theprogrammerbro.in${path}</loc>`);
    }
  });

  test("has no detectable accessibility problems on the home page", async ({ page }) => {
    await page.goto("/");
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });

  test("publishes Prompt Engineering's first seven lessons, without a draft notice", async ({
    page,
  }) => {
    for (const [slug, title] of [
      ["what-is-a-prompt", "What is a prompt, really?"],
      ["say-what-you-want", "Say exactly what you want"],
      ["context-and-why", "Give context and the reason why"],
      ["examples", "Show, don't just tell: examples"],
      ["roles-and-system-prompts", "Roles and system prompts"],
      ["structure-long-prompts", "Structure a long prompt"],
      ["room-to-think", "Give the model room to think"],
    ]) {
      const response = await page.goto(`/learn/prompt-engineering/${slug}`);
      expect(response?.status()).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(title!);
      await expect(page.getByText("Draft: waiting for review")).toHaveCount(0);
      // No lesson sends a reader to a page that isn't there.
      const links = await page
        .getByRole("main")
        .locator('a[href^="/"]')
        .evaluateAll((all) => [...new Set(all.map((link) => link.getAttribute("href")!))]);
      for (const link of links) {
        expect((await page.request.get(link)).status(), `${slug} links to ${link}`).toBe(200);
      }
    }

    await page.goto("/learn/prompt-engineering");
    // All of Module A is out, and Module B has three of its four lessons.
    await expect(page.getByText("4 lessons", { exact: true })).toBeVisible();
    await expect(page.getByText("4 lessons · 3 out now")).toBeVisible();
    await expect(page.getByRole("link", { name: /^Start lesson 1/ }).first()).toHaveAttribute(
      "href",
      "/learn/prompt-engineering/what-is-a-prompt",
    );

    // The track is under way, so it has left "Coming next" and is listed with the tracks.
    await page.goto("/");
    const next = page.getByRole("region", { name: "Coming next" });
    await expect(next.getByText("Prompt Engineering", { exact: true })).toHaveCount(0);
    await expect(
      page
        .getByRole("region", { name: "Pick a track" })
        .getByRole("link", { name: "Start lesson 1: What is a prompt, really?" }),
    ).toHaveAttribute("href", "/learn/prompt-engineering/what-is-a-prompt");
    // The home page's question box works on the live site too.
    await page
      .getByRole("textbox", { name: "Ask a question, find the lesson" })
      .fill("make the answer short");
    await expect(
      page.getByRole("list", { name: "Lessons that answer it" }).getByRole("link").first(),
    ).toHaveAttribute("href", "/learn/prompt-engineering/say-what-you-want");
    await page.goto("/learn");
    await expect(page.getByRole("link", { name: "Open the track" })).toHaveCount(2);
  });
});
