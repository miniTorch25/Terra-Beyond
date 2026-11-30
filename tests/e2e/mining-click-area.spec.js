import { test, expect } from "@playwright/test";

test("the full Liquid Source footprint can mine without clicking the block or having an active source", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.3; });
  await page.goto("/");

  await expect(page.locator("#block-name")).toHaveText("Grass");
  await expect(page.locator("#water-puddle")).toBeHidden();

  const stage = page.locator(".block-stage");
  const point = await stage.evaluate(element => {
    const rect = element.getBoundingClientRect();
    const button = element.querySelector("#mine-button").getBoundingClientRect();
    const x = rect.width / 2;
    const y = rect.height - 25;
    return {
      x,
      y,
      insideButton: rect.left + x >= button.left && rect.left + x <= button.right
        && rect.top + y >= button.top && rect.top + y <= button.bottom,
    };
  });
  expect(point.insideButton).toBe(false);

  await stage.click({ position: { x: point.x, y: point.y } });
  await expect(page.locator("#hp-current")).toHaveText("4");

  await stage.click({ position: { x: 10, y: 10 } });
  await expect(page.locator("#hp-current")).toHaveText("4");

  await page.locator("#mine-button").click();
  await expect(page.locator("#hp-current")).toHaveText("3");
});

test("mining hit area uses the full 100% Liquid Source footprint, not its depleted visible height", async ({ page }) => {
  await page.addInitScript(() => {
    const rolls = [0.1, 0.1];
    Math.random = () => rolls.length ? rolls.shift() : 0.5;
  });
  await page.goto("/");

  const puddle = page.locator("#water-puddle");
  await expect(puddle).toBeVisible();
  await expect(puddle).toHaveCSS("--liquid-source-height", "4.8%");

  const stage = page.locator(".block-stage");
  const point = await stage.evaluate(element => {
    const rect = element.getBoundingClientRect();
    const button = element.querySelector("#mine-button").getBoundingClientRect();
    const puddleRect = element.querySelector("#water-puddle").getBoundingClientRect();
    const x = rect.width / 2;
    const y = rect.height - 25;
    return {
      x,
      y,
      insideButton: rect.left + x >= button.left && rect.left + x <= button.right
        && rect.top + y >= button.top && rect.top + y <= button.bottom,
      insideVisiblePuddle: rect.top + y >= puddleRect.top && rect.top + y <= puddleRect.bottom,
    };
  });
  expect(point.insideButton).toBe(false);
  expect(point.insideVisiblePuddle).toBe(false);

  await stage.click({ position: { x: point.x, y: point.y } });
  await expect(page.locator("#hp-current")).toHaveText("4");
});
