import { test, expect, navigateToCategory } from "./fixtures.js";

const tundraSyringeSave = {
  version: 1,
  savedAt: Date.now(),
  currentBiomeId: "tundra",
  unlockedBiomeIds: ["plains", "tundra"],
  blockId: "ice_block",
  blockHp: 30,
  waterPuddle: true,
  waterPuddleType: "cold_water",
  waterSourcePercent: 35,
  inventoryCounts: { omnidraw_syringe: 1 },
  detachedItems: [],
  nextWorldItemId: 1,
  catalystBalance: 100,
  unlockedStations: [],
  craftedRecipes: [],
  equipment: { tool: [], sword: [], artifact: ["omnidraw_syringe"] },
};

test("clicking Omnidraw Syringe automatically collects from the current liquid source", async ({ page }) => {
  await page.addInitScript(save => {
    Math.random = () => 0.5;
    if (!localStorage.getItem("terra-beyond-game-save")) {
      localStorage.setItem("terra-beyond-game-save", JSON.stringify(save));
    }
  }, tundraSyringeSave);
  await page.goto("/");

  const puddle = page.locator("#water-puddle");
  await expect(puddle).toBeVisible();
  await expect(puddle).toHaveClass(/is-cold/);
  const syringe = page.locator('[data-artifact-use="omnidraw_syringe"]');
  await expect(syringe).toBeVisible();
  await expect(page.locator("#current-biome-label")).toHaveText("TUNDRA BIOME");
  await expect(page.locator("#block-name")).toHaveText("Ice Block");
  await syringe.click();

  await expect(puddle).toBeVisible();
  await expect(page.locator("#liquid-source-percent")).toHaveText("5%");
  await expect(page.locator("#helper-text")).toContainText("9 Cold Water");
  await page.locator("#inventory-open").click();
  await navigateToCategory(page, "item");
  await expect(page.locator('[data-biome-drawer="tundra"] .inventory-slot[data-item-id="cold_water"] .item-count')).toHaveText("9");
  await expect(page.locator('[data-artifact-use="omnidraw_syringe"]')).toHaveCount(1);
  await expect(page.locator("#artifact-hotbar")).toBeVisible();

  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.inventoryCounts.cold_water).toBe(9);
  expect(saved.waterSourcePercent).toBe(5);
  expect(saved.inventoryCounts.omnidraw_syringe).toBe(1);
  expect(saved.equipment.artifact[0]).toBe("omnidraw_syringe");

  await page.reload();
  await expect(page.locator("#water-puddle")).toBeVisible();
  await expect(page.locator("#liquid-source-percent")).toHaveText("5%");
  await expect(page.locator('[data-artifact-use="omnidraw_syringe"]')).toHaveCount(1);
  const reloadedSave = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(reloadedSave.inventoryCounts.omnidraw_syringe).toBe(1);
});