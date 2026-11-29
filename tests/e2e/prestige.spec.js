import { test, expect } from "@playwright/test";

const seedProgress = (unlockedBiomeIds) => ({
  version: 1,
  savedAt: Date.now(),
  currentBiomeId: "deep_caverns",
  unlockedBiomeIds,
  blockId: "deepslate_block",
  blockHp: 135,
  inventoryCounts: {},
  detachedItems: [],
  nextWorldItemId: 1,
  catalystBalance: 1234,
  unlockedStations: [],
  craftedRecipes: [],
  furnaceState: null,
  equipment: {},
});

test("Prestige is available when the next locked biome requires a higher Prestige level", async ({ page }) => {
  await page.addInitScript((save) => { if (sessionStorage.getItem("terra-beyond-test-seeded")) return; localStorage.setItem("terra-beyond-game-save", JSON.stringify(save)); sessionStorage.setItem("terra-beyond-test-seeded", "true"); }, seedProgress(["plains", "tundra", "cave", "deep_caverns"]));
  await page.goto("/");
  await page.locator("#map-open").click();
  const desert = page.locator('[data-biome-row="desert"] .biome-visit-button');
  await expect(desert).toBeDisabled();
  await expect(desert).toContainText("Prestige 1 Required");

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

test("a legacy save with Desert already unlocked can still visit it at Prestige 0", async ({ page }) => {
  await page.addInitScript((save) => { if (sessionStorage.getItem("terra-beyond-test-seeded")) return; localStorage.setItem("terra-beyond-game-save", JSON.stringify(save)); sessionStorage.setItem("terra-beyond-test-seeded", "true"); }, seedProgress(["plains", "tundra", "cave", "deep_caverns", "desert"]));
  await page.goto("/");
  await page.locator("#map-open").click();
  const desert = page.locator('[data-biome-row="desert"] .biome-visit-button');
  await expect(desert).toBeEnabled();
  await expect(desert).toHaveText("Visit");
});
