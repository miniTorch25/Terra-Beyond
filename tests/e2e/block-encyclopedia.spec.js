import { test, expect } from "@playwright/test";

test("block encyclopedia hides undiscovered blocks and unlocks details after destruction", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.3; });
  await page.goto("/");
  await page.locator("#more-open").click();
  await page.locator("#more-option-encyclopedia").click();
  await page.locator('[data-encyclopedia-view="blocks"]').click();

  const grassCard = page.locator('[data-encyclopedia-block="grass"]');
  await expect(grassCard).toBeDisabled();
  await expect(grassCard).toContainText("?");
  await expect(grassCard.locator("img")).toHaveCount(0);
  const emeraldCard = page.locator('[data-encyclopedia-block="emerald_ore"]');
  await expect(emeraldCard).toBeDisabled();

  for (let hit = 0; hit < 5; hit += 1) await page.locator("#mine-button").click();

  await expect(grassCard).toBeEnabled();
  await expect(grassCard.locator("img")).toHaveAttribute("src", "./sprites/block/plains/grass.png");
  await expect(grassCard).toContainText("Grass");
  await expect(emeraldCard).toBeDisabled();

  await grassCard.click();
  await expect(page.locator("#block-encyclopedia-detail")).toContainText("Maximum HP");
  await expect(page.locator("#block-encyclopedia-detail")).toContainText("Blocks Destroyed");
  await expect(page.locator(".encyclopedia-destroyed-count strong")).toHaveText("1");
  await expect(page.locator("#block-encyclopedia-detail")).toContainText("Grass");
  await expect(page.locator("#block-encyclopedia-detail")).toContainText("Plains");

  await page.reload();
  await page.locator("#more-open").click();
  await page.locator("#more-option-encyclopedia").click();
  await page.locator('[data-encyclopedia-view="blocks"]').click();
  await page.locator('[data-encyclopedia-block="grass"]').click();
  await expect(page.locator(".encyclopedia-destroyed-count strong")).toHaveText("1");
});
