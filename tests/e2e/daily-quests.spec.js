import { test, expect } from "./fixtures.js";

test("Daily Quest page shows five tasks and persists rerolls", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#game-loading-screen")).toBeHidden();
  await expect(page.locator("#mine-button")).toBeEnabled();

  await page.locator("#more-open").click();
  await page.locator("#more-option-quest").click();
  await expect(page.locator("#more-title")).toHaveText("Daily Quest");
  await expect(page.locator("#daily-quest-list .daily-quest-card")).toHaveCount(5);
  await expect(page.locator("#main-quest-coming-soon")).toBeVisible();
  await expect(page.locator("#daily-quest-reroll-count")).toContainText("5");

  const firstQuest = page.locator("#daily-quest-list .daily-quest-card").first();
  await firstQuest.locator("[data-daily-quest-reroll]").click();
  await expect(page.locator("#daily-quest-reroll-count")).toContainText("4");

  await page.reload();
  await expect(page.locator("#game-loading-screen")).toBeHidden();
  await expect(page.locator("#mine-button")).toBeEnabled();
  await page.locator("#more-open").click();
  await page.locator("#more-option-quest").click();
  await expect(page.locator("#daily-quest-list .daily-quest-card")).toHaveCount(5);
  await expect(page.locator("#daily-quest-reroll-count")).toContainText("4");
});
