import { expect, type Page, test } from "@playwright/test";

/*
 * The 3D pictures at the top of each page. They're extras: every page has to work, and say
 * everything, without them.
 */

const PAGES = ["/learn", "/learn/how-ai-works", "/news", "/resources", "/about"];

/** Sweeps the pointer over the picture until something in it answers. */
async function pointAtSomething(page: Page) {
  const canvas = page.locator("[data-scene] canvas");
  const box = (await canvas.boundingBox())!;
  for (let y = box.height * 0.3; y < box.height * 0.85; y += 16) {
    for (let x = box.width * 0.25; x < box.width * 0.75; x += 24) {
      await page.mouse.move(box.x + x, box.y + y);
      if ((await canvas.evaluate((node) => node.style.cursor)) === "pointer") return;
    }
  }
  throw new Error("nothing in the picture answered the pointer");
}

test.describe("3D scenes", () => {
  for (const path of PAGES) {
    test(`${path} draws its scene and nothing moves by itself`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.goto(path);
      const scene = page.locator("[data-scene]");
      await expect(scene).toHaveAttribute("data-ready", "true", { timeout: 20_000 });
      await expect(scene.locator("canvas")).toHaveAttribute("aria-hidden", "true");
      // The tests ask for reduced motion: a still picture has nothing to pause.
      await expect(page.getByRole("button", { name: "Pause" })).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }

  test("opens a lesson from its neuron", async ({ page, isMobile }) => {
    test.skip(isMobile, "pointing needs a mouse");
    await page.goto("/learn/how-ai-works");
    await expect(page.locator("[data-scene]")).toHaveAttribute("data-ready", "true", {
      timeout: 20_000,
    });
    await pointAtSomething(page);
    await expect(page.locator("[data-scene]").getByText(/^\d+\. /)).toBeVisible();
    await page.mouse.down();
    await page.mouse.up();
    await expect(page).toHaveURL(/\/learn\/how-ai-works\/[a-z-]+$/);
  });

  test("finds a resource's card from the shelf", async ({ page, isMobile }) => {
    test.skip(isMobile, "pointing needs a mouse");
    await page.goto("/resources");
    await expect(page.locator("[data-scene]")).toHaveAttribute("data-ready", "true", {
      timeout: 20_000,
    });
    await pointAtSomething(page);
    await page.mouse.down();
    await page.mouse.up();
    const card = page.locator("[data-found]");
    await expect(card).toBeInViewport();
    await expect(card.getByRole("link", { name: /^Open / })).toBeFocused();
  });

  test("leaves the page whole in a browser without WebGL", async ({ page }) => {
    await page.addInitScript(() => {
      const real = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, kind: string) {
        return kind.startsWith("webgl") ? null : real.call(this, kind as "2d");
      } as typeof real;
    });
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/learn");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Learn");
    await expect(page.getByRole("link", { name: "Open the track" }).first()).toBeVisible();
    await page.waitForLoadState("networkidle");
    await expect(page.locator("[data-scene]")).toHaveAttribute("data-ready", "false");
    await expect(page.locator("[data-scene] figcaption")).toBeHidden();
    expect(errors).toEqual([]);
  });

  test.describe("with motion", () => {
    test.use({ contextOptions: { reducedMotion: "no-preference" } });

    test("one Pause button holds the picture still", async ({ page }) => {
      await page.goto("/contact");
      test.skip((page.viewportSize()?.width ?? 0) < 1024, "shown on wide screens only");
      await expect(page.locator("[data-scene]")).toHaveAttribute("data-ready", "true", {
        timeout: 20_000,
      });
      await page.getByRole("button", { name: "Pause" }).click();
      await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
      const canvas = page.locator("[data-scene] canvas");
      await page.mouse.move(5, 5);
      await page.waitForTimeout(4500); // past its entrance, and settled
      const before = await canvas.screenshot();
      await page.waitForTimeout(700);
      expect((await canvas.screenshot()).equals(before)).toBe(true);
    });
  });
});
