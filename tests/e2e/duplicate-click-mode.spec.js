import { test, expect, navigateToCategory } from "./fixtures.js";

async function openInventory(page, { counts = { item_grass: 1, water: 2 }, catalystBalance = 100, category = "item", biomeId = "plains" } = {}) {
  await page.addInitScript(({ counts, catalystBalance, biomeId }) => {
    localStorage.setItem("terra-beyond-settings", JSON.stringify({ hideDuplicateMode: false }));
    localStorage.setItem("terra-beyond-game-save", JSON.stringify({
      version: 1,
      savedAt: Date.now(),
      currentBiomeId: biomeId,
      unlockedBiomeIds: biomeId === "plains" ? ["plains"] : ["plains", biomeId],
      blockId: "grass",
      blockHp: 5,
      waterPuddle: false,
      inventoryCounts: counts,
      detachedItems: [],
      nextWorldItemId: 1,
      catalystBalance,
      unlockedStations: [],
      craftedRecipes: [],
      equipment: {},
    }));
  }, { counts, catalystBalance, biomeId });
  await page.goto("/");
  await page.locator("#inventory-open").click();
  if (category === "tool") await navigateToCategory(page, "tool");
  await expect(page.locator("#inventory-click-mode")).toHaveText("Click Mode: Drop");
  await page.locator("#inventory-click-mode").click();
  await expect(page.locator("#inventory-click-mode")).toHaveText("Click Mode: Info");
  await page.locator("#inventory-click-mode").click();
  await expect(page.locator("#inventory-click-mode")).toHaveText("Click Mode: Duplicate");
}

test("Duplicate Click Mode immediately spends 1 Plains IC and adds 10 Item copies", async ({ page }) => {
  await openInventory(page);
  await page.locator('.inventory-slot[data-item-id="item_grass"] .inventory-item-button').click();
  await expect(page.locator("#item-detail-overlay")).toBeHidden();
  await expect(page.locator("#ic-balance")).toHaveText("99");
  await expect(page.locator('.inventory-slot[data-item-id="item_grass"] .item-count')).toHaveText("11");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.catalystBalance).toBe(99);
  expect(saved.inventoryCounts.item_grass).toBe(11);
});

test("Duplicate Click Mode duplicates Liquid prototypes through the same click action", async ({ page }) => {
  await openInventory(page);
  await page.locator('.inventory-slot[data-item-id="water"] .inventory-item-button').click();
  await expect(page.locator('.inventory-slot[data-item-id="water"] .item-count')).toHaveText("12");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.catalystBalance).toBe(99);
  expect(saved.inventoryCounts.water).toBe(12);
});

test("Tundra Duplicate Click Mode spends 2 IC and still grants 10 items", async ({ page }) => {
  await openInventory(page, {
    counts: { sweet_berry: 1 },
    catalystBalance: 2,
    biomeId: "tundra",
  });
  await page.locator('.inventory-slot[data-item-id="sweet_berry"] .inventory-item-button').click();
  await expect(page.locator("#ic-balance")).toHaveText("0");
  await expect(page.locator('.inventory-slot[data-item-id="sweet_berry"] .item-count')).toHaveText("11");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.catalystBalance).toBe(0);
  expect(saved.inventoryCounts.sweet_berry).toBe(11);
});

test("Duplicate Click Mode shows a red warning and makes no changes without a prototype", async ({ page }) => {
  await openInventory(page, { counts: { item_grass: 0, water: 0 } });
  await page.locator('.inventory-slot[data-item-id="item_grass"] .inventory-item-button').click();
  await expect(page.locator(".toast-notice--danger")).toContainText("prototype");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.catalystBalance).toBe(100);
  expect(saved.inventoryCounts.item_grass).toBe(0);
});

test("Duplicate Click Mode shows a red warning when IC is insufficient", async ({ page }) => {
  await openInventory(page, { catalystBalance: 0 });
  await page.locator('.inventory-slot[data-item-id="item_grass"] .inventory-item-button').click();
  await expect(page.locator(".toast-notice--danger")).toContainText("Not enough Infinity Catalyst");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.catalystBalance).toBe(0);
  expect(saved.inventoryCounts.item_grass).toBe(1);
});

test("Hide Duplicate Mode is enabled by default and can be turned off in settings", async ({ page }) => {
  await page.goto("/");
  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();
  const setting = page.locator("#setting-hide-duplicate-mode");
  await expect(setting).toBeChecked();
  await setting.uncheck();
  await page.locator("#inventory-open").click();
  await expect(page.locator("#inventory-click-mode")).toHaveText("Click Mode: Drop");
  await page.locator("#inventory-click-mode").click();
  await expect(page.locator("#inventory-click-mode")).toHaveText("Click Mode: Info");
  await page.locator("#inventory-click-mode").click();
  await expect(page.locator("#inventory-click-mode")).toHaveText("Click Mode: Duplicate");
});
