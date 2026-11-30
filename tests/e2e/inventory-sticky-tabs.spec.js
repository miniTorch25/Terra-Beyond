import { test, expect } from "@playwright/test";

test("Inventory category tabs stay visible while the inventory panel scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 640 });
  await page.goto("/");
  await page.locator("#inventory-open").click();

  const panel = page.locator("#inventory-panel");
  const tabs = page.locator(".inventory-tabs");
  const heading = panel.locator(".inventory-heading");
  await expect(panel).toBeVisible();
  await expect(tabs.locator('[data-category="item"]')).toBeVisible();
  await expect(tabs.locator('[data-category="tool"]')).toBeVisible();
  await expect(tabs.locator('[data-category="sword"]')).toBeVisible();
  await expect(tabs.locator('[data-category="artifact"]')).toBeVisible();

  // Add scrollable content so the test does not depend on which biomes are unlocked.
  await page.locator("#inventory-content").evaluate((content) => {
    const filler = document.createElement("div");
    filler.dataset.testScrollableContent = "true";
    filler.style.height = "1200px";
    content.append(filler);
  });

  await panel.evaluate((element) => { element.scrollTop = 260; });
  await expect.poll(() => panel.evaluate((element) => element.scrollTop)).toBe(260);
  const firstTabBox = await tabs.boundingBox();
  const firstHeadingBox = await heading.boundingBox();
  expect(firstTabBox).not.toBeNull();
  expect(firstHeadingBox).not.toBeNull();
  expect(Math.abs(firstTabBox.y - (firstHeadingBox.y + firstHeadingBox.height))).toBeLessThanOrEqual(1);

  await panel.evaluate((element) => { element.scrollTop = 620; });
  await expect.poll(() => panel.evaluate((element) => element.scrollTop)).toBe(620);
  const secondTabBox = await tabs.boundingBox();
  expect(secondTabBox).not.toBeNull();
  expect(Math.abs(secondTabBox.y - firstTabBox.y)).toBeLessThanOrEqual(1);

  await tabs.locator('[data-category="tool"]').click();
  await expect(tabs.locator('[data-category="tool"]')).toHaveAttribute("aria-selected", "true");
});
