import { expect, type Page, test } from "@playwright/test";

/*
 * Sections rise in as they scroll into view, and that must never leave anything hidden:
 * not after scrolling through a page with motion on, and not at all with reduced motion.
 */

const PAGES = ["/", "/learn", "/learn/how-ai-works", "/news", "/resources"];
const PARTS = ".tpb-rise, .tpb-rise-card, .tpb-rise-mask";

function hiddenParts(page: Page) {
  return page.evaluate(
    (selector) =>
      [...document.querySelectorAll(selector)].filter(
        (element) => parseFloat(getComputedStyle(element).opacity) < 0.99,
      ).length,
    PARTS,
  );
}

test.describe("scroll motion", () => {
  for (const path of PAGES) {
    test(`shows every section on ${path} once it has been scrolled past`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-motion", "on");

      const height = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y <= height; y += 400) {
        await page.evaluate((top) => window.scrollTo(0, top), y);
        await page.waitForTimeout(80);
      }
      await expect.poll(() => hiddenParts(page), { timeout: 5000 }).toBe(0);
    });
  }

  test("hides nothing, even below the fold, with reduced motion", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).not.toHaveAttribute("data-motion");
    expect(await hiddenParts(page)).toBe(0);
  });
});
