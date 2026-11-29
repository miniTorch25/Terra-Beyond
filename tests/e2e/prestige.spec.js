import { test, expect } from "@playwright/test";

test("Prestige is available when the next locked biome requires a higher Prestige level", async ({ page }) => {
  await page.goto("/");
  await page.locator("#map-open").click();
  await page.locator('[data-map-mode="prestige"]').click();

  await expect(page.locator(".prestige-stat").first()).toContainText("Prestige Level");
  await expect(page.locator(".prestige-stat").first()).toContainText("0");
  await expect(page.locator("[data-prestige-open]")).toBeEnabled();

  await page.locator("[data-prestige-open]").click();
  await expect(page.locator("#prestige-confirm-overlay")).toBeVisible();
  await page.locator("#prestige-confirm-button").click();

  await expect(page.locator(".prestige-stat").first()).toContainText("1");
  await expect(page.locator(".prestige-stat").nth(1)).toContainText("5");
  await expect(page.locator("#prestige-confirm-overlay")).toBeHidden();

  await page.reload();
  await page.locator("#map-open").click();
  await page.locator('[data-map-mode="prestige"]').click();
  await expect(page.locator(".prestige-stat").first()).toContainText("1");
  await expect(page.locator(".prestige-stat").nth(1)).toContainText("5");
});
