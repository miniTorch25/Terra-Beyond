import { test, expect } from "@playwright/test";

test("item magnet is off by default and pulls matching drops together when enabled", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.3; });
  await page.goto("/");
  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();
  const magnet = page.locator("#setting-item-magnet");
  await expect(magnet).not.toBeChecked();

  await magnet.check();
  await expect.poll(async () => {
    return page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-settings")).magnetizeWorldItems);
  }).toBe(true);
  await page.locator("#more-open").click();

  for (let i = 0; i < 10; i += 1) await page.locator("#mine-button").click();
  await page.locator("#inventory-open").click();
  const grassSlot = page.locator('.inventory-slot[data-item-id="item_grass"]');
  await expect(grassSlot.locator(".item-count")).toHaveText("2");
  await grassSlot.locator(".inventory-item-button").click();
  const drops = page.locator(".world-item");
  await expect(drops).toHaveCount(1);
  await drops.nth(0).evaluate(node => { node.style.left = "100px"; node.style.top = "120px"; });
  await grassSlot.locator(".inventory-item-button").click();
  await expect(drops).toHaveCount(2);
  await drops.nth(1).evaluate(node => { node.style.left = "270px"; node.style.top = "120px"; });

  await expect(drops).toHaveCount(1, { timeout: 7000 });
  await expect(page.locator(".world-item-stack")).toHaveText("x2");

  const mergedDrop = drops.first();
  const bounds = await mergedDrop.boundingBox();
  const targetX = 320;
  const targetY = 240;
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await page.mouse.down();
  await page.mouse.move(targetX, targetY, { steps: 2 });
  const draggedBounds = await mergedDrop.boundingBox();
  expect(Math.abs(draggedBounds.x + draggedBounds.width / 2 - targetX)).toBeLessThan(2);
  expect(Math.abs(draggedBounds.y + draggedBounds.height / 2 - targetY)).toBeLessThan(2);
  await page.mouse.up();
});

test("matching dropped items auto-merge at close range even with the magnet disabled", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.3; });
  await page.goto("/");
  for (let i = 0; i < 10; i += 1) await page.locator("#mine-button").click();
  await page.locator("#inventory-open").click();
  const grassSlot = page.locator('.inventory-slot[data-item-id="item_grass"]');
  await grassSlot.locator(".inventory-item-button").click();
  const drops = page.locator(".world-item");
  await expect(drops).toHaveCount(1);
  await drops.nth(0).evaluate(node => { node.style.left = "100px"; node.style.top = "120px"; });
  await grassSlot.locator(".inventory-item-button").click();
  await expect(drops).toHaveCount(2);
  await drops.nth(1).evaluate(node => { node.style.left = "145px"; node.style.top = "120px"; });

  await expect(drops).toHaveCount(1, { timeout: 3000 });
  await expect(page.locator(".world-item-stack")).toHaveText("x2");
});
