import { test, expect } from "./fixtures.js";

test("Daily Quest page shows eight tasks and persists rerolls", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#game-loading-screen")).toBeHidden();
  await expect(page.locator("#mine-button")).toBeEnabled();

  const uid = "terra-beyond-e2e-user";
  const cloudSaveKey = "__tb_e2e_firestore_user_save:" + uid;
  await expect.poll(() => page.evaluate(key => Boolean(localStorage.getItem(key)), cloudSaveKey)).toBe(true);

  await page.locator("#menu-drawer-toggle").click();
  const drawer = page.locator("#game-drawer");
  await expect(drawer).toBeVisible();
  await drawer.locator("#drawer-quest > summary").click();
  await expect(page.locator("#daily-quest-list .daily-quest-card")).toHaveCount(8);
  await expect(page.locator("#main-quest-coming-soon")).toBeVisible();
  await expect(page.locator("#daily-quest-reroll-count")).toContainText("8");

  const firstQuest = page.locator("#daily-quest-list .daily-quest-card").first();
  await firstQuest.locator("[data-daily-quest-reroll]").click();
  await expect(page.locator("#daily-quest-reroll-count")).toContainText("7");
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect.poll(() => page.evaluate(key => {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw).gameProgress?.dailyQuestState?.rerollsUsed ?? null : null;
  }, cloudSaveKey)).toBe(1);

  await page.reload();
  await expect(page.locator("#game-loading-screen")).toBeHidden();
  await expect(page.locator("#mine-button")).toBeEnabled();
  await page.locator("#menu-drawer-toggle").click();
  await page.locator("#game-drawer #drawer-quest > summary").click();
  await expect(page.locator("#daily-quest-list .daily-quest-card")).toHaveCount(8);
  await expect(page.locator("#daily-quest-reroll-count")).toContainText("7");
});
