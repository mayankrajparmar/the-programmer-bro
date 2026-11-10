import { expect, type Locator, type Page, test } from "@playwright/test";

/*
 * Elements that lift on hover must not flicker when the pointer rests near their bottom
 * edge. If the lift moves the element's hover area away from the pointer, hover switches
 * off, the element drops back under the pointer, hover switches on again, and so on,
 * every frame. These tests park the mouse just inside and just below the bottom edge and
 * count how often the hover state changes over half a second.
 */

async function hoverState(
  page: Page,
  element: Locator,
  fromBottom: number,
): Promise<{ changes: number; hovered: boolean }> {
  await element.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800); // let entrance animations finish
  const box = await element.boundingBox();
  if (!box) throw new Error("element is not visible");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height + fromBottom);
  await page.waitForTimeout(250); // let the lift settle
  return element.evaluate(async (node) => {
    let changes = 0;
    let hovered = node.matches(":hover");
    const start = performance.now();
    while (performance.now() - start < 500) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      if (node.matches(":hover") !== hovered) {
        changes++;
        hovered = !hovered;
      }
    }
    return { changes, hovered };
  });
}

/** Steady hover just inside the bottom edge, and steady no-hover just below it. */
async function expectSteady(page: Page, element: Locator) {
  expect(await hoverState(page, element, -1)).toEqual({ changes: 0, hovered: true });
  await page.mouse.move(0, 0);
  expect(await hoverState(page, element, 3)).toEqual({ changes: 0, hovered: false });
}

test.describe("hover lift", () => {
  test.beforeEach(({ isMobile }) => {
    test.skip(isMobile, "phones have no hover");
  });

  test("keeps a resource card still with the pointer at its bottom edge", async ({ page }) => {
    await page.goto("/resources");
    await expectSteady(page, page.locator("main article").first());
  });

  test("keeps the lesson pager still with the pointer at its bottom edge", async ({ page }) => {
    await page.goto("/learn/how-ai-works/tokens");
    await expectSteady(
      page,
      page.getByRole("navigation", { name: "Lessons" }).getByRole("link").last(),
    );
  });

  test("keeps the primary button still with the pointer at its bottom edge", async ({ page }) => {
    await page.goto("/");
    await expectSteady(
      page,
      page.getByRole("link", { name: "Start lesson 1", exact: true }).first(),
    );
  });
});
