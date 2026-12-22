import { test, expect, navigateToCategory } from "./fixtures.js";

const deepSave = (overrides = {}) => ({
  version: 1,
  savedAt: Date.now(),
  currentBiomeId: "cave",
  unlockedBiomeIds: ["plains", "tundra", "cave", "deep_caverns"],
  blockId: "lead_ore",
  blockHp: 135,
  waterPuddle: false,
  inventoryCounts: { stone_item: 75, coal: 40, copper_bar: 35, iron_bar: 30, lead_bar: 30 },
  detachedItems: [],
  nextWorldItemId: 1,
  catalystBalance: 100000000,
  unlockedStations: [],
  craftedRecipes: [],
  equipment: { tool: [null, null, null], sword: [null, null, null], artifact: [null, null, null, null, null, null] },
  ...overrides,
});

async function loadDeepCavernsSave(page, overrides) {
  await page.addInitScript((save) => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(save));
    Math.random = () => 0.3;
  }, deepSave(overrides));
  await page.goto("/");
}

test("Deep Caverns appears after Cave and can be entered", async ({ page }) => {
  await loadDeepCavernsSave(page);
  await page.locator("#map-open").click();

  const row = page.locator('[data-biome-row="deep_caverns"]');
  await expect(row.locator("h3")).toHaveText("Deep Caverns");
  await expect(row.locator(".biome-visit-button")).toHaveText("Visit");
  await row.locator(".biome-visit-button").click();

  await expect(page.locator("#current-biome-label")).toHaveText("DEEP CAVERNS BIOME");
  await expect(page.locator("#block-name")).toHaveText("Deepslate");
  await expect(page.locator("#hp-max")).toHaveText("135");
});

test("Deep Caverns requires Prestige 1 before a new unlock", async ({ page }) => {
  await loadDeepCavernsSave(page, {
    currentBiomeId: "cave",
    unlockedBiomeIds: ["plains", "tundra", "cave"],
    prestigeLevel: 0,
  });
  await page.locator("#map-open").click();
  const row = page.locator('[data-biome-row="deep_caverns"]');
  await expect(row.locator(".biome-visit-button")).toBeDisabled();
  await expect(row.locator(".biome-visit-button")).toHaveText("Prestige 1 Required");
});

test("Deep Caverns unlock consumes its five required materials at Prestige 1", async ({ page }) => {
  await loadDeepCavernsSave(page, {
    currentBiomeId: "cave",
    unlockedBiomeIds: ["plains", "tundra", "cave"],
    inventoryCounts: { stone_item: 75, coal: 40, copper_bar: 35, iron_bar: 30, lead_bar: 30 },
    prestigeLevel: 1,
  });
  await page.locator("#map-open").click();
  const row = page.locator('[data-biome-row="deep_caverns"]');
  await expect(row.locator(".biome-visit-button")).toHaveText("Unlock");
  await row.locator(".biome-visit-button").click();
  await expect(page.locator("#biome-unlock-overlay")).toBeVisible();
  for (const [name, amount] of [["Stone", "75"], ["Coal", "40"], ["Copper Bar", "35"], ["Iron Bar", "30"], ["Lead Bar", "30"]]) {
    await expect(page.locator("#biome-unlock-costs")).toContainText(name);
    await expect(page.locator("#biome-unlock-costs")).toContainText(amount);
  }
  await page.locator("#biome-unlock-confirm").click();
  await expect(row.locator(".biome-visit-button")).toHaveText("Current");
  await expect(page.locator("#map-panel")).toBeHidden();
  await expect(page.locator("#current-biome-label")).toHaveText("DEEP CAVERNS BIOME");
});

test("Deep Caverns inventory assets load and Omnidraw Syringe can be equipped", async ({ page }) => {
  await loadDeepCavernsSave(page);
  await page.locator("#inventory-open").click();
  const drawer = page.locator('[data-biome-drawer="deep_caverns"]');
  await expect(drawer).toBeVisible();

  const itemIds = ["deepslate_item", "lapis_cube", "raw_gold", "raw_tungsten", "diamond", "gold_bar", "tungsten_bar"];
  for (const id of itemIds) {
    await expect(drawer.locator('[data-item-id="' + id + '"] .inventory-item-button')).toHaveCount(1);
  }

  const itemImages = drawer.locator(".inventory-slot img");
  expect(await itemImages.count()).toBeGreaterThanOrEqual(itemIds.length);
  await expect.poll(async () => itemImages.evaluateAll(images =>
    images.every(image => image.complete && image.naturalWidth > 0)
  ), { timeout: 10000 }).toBe(true);

  await page.locator('[data-category="tool"]').click();
  for (const id of ["gold_pick", "tungsten_pick", "diamond_pick"]) {
    await expect(page.locator('[data-item-id="' + id + '"] .inventory-item-button')).toHaveCount(1);
  }
  await page.locator('[data-item-id="gold_pick"] .inventory-item-button').click();
  await expect(page.locator("#detail-item-count")).toBeHidden();
  await page.keyboard.press("Escape");

  await page.locator('[data-category="sword"]').click();
  for (const id of ["lapis_sword", "gold_sword", "tungsten_sword", "diamond_sword"]) {
    await expect(page.locator('[data-item-id="' + id + '"] .inventory-item-button')).toHaveCount(1);
  }
  await page.locator('[data-item-id="lapis_sword"] .inventory-item-button').click();
  await expect(page.locator("#detail-item-count")).toBeHidden();
  await page.keyboard.press("Escape");

  await page.locator('[data-category="artifact"]').click();
  await expect(page.locator('[data-item-id="omnidraw_syringe"] .inventory-item-button')).toHaveCount(1);
  await page.locator('[data-item-id="omnidraw_syringe"] .inventory-item-button').click();
  await expect(page.locator("#detail-item-count")).toBeHidden();
  await expect(page.locator("#detail-item-name")).toHaveText("Omnidraw Syringe");
  await expect(page.locator("#detail-item-description")).toBeVisible();
  await expect(page.locator("#detail-equip-button")).toBeVisible();
  await expect(page.locator("#detail-equip-button")).toBeDisabled();
});
