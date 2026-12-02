import { test, expect } from "./fixtures.js";
import { SUNKEN_SEA_BLOCKS } from "../../src/game.js";
import { SUNKEN_SEA_INVENTORY, LIQUID_INVENTORY, getItemDetails } from "../../src/inventory.js";

const oceanSave = (prestigeLevel = 1) => ({
  version: 1,
  savedAt: Date.now(),
  currentBiomeId: "jungle",
  unlockedBiomeIds: ["plains", "tundra", "cave", "deep_caverns", "desert", "jungle"],
  blockId: "jungle_log",
  blockHp: 1215,
  waterPuddle: false,
  inventoryCounts: {
    jade: 80,
    manganese: 60,
    titanium_bar: 30,
    cupronickel_ingot: 30,
    invar_plate: 30,
  },
  detachedItems: [],
  nextWorldItemId: 1,
  catalystBalance: 1000000,
  prestigeLevel,
  skillTreePoints: 0,
  unlockedStations: ["crafting_table", "furnace", "alloy_smelter"],
  craftedRecipes: [],
  equipment: { tool: [], sword: [], artifact: [] },
});

async function seedOcean(page, prestigeLevel) {
  await page.addInitScript(save => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(save));
    localStorage.setItem("terra-beyond-settings", JSON.stringify({ hideUpcomingBiomes: false }));
    Math.random = () => 0;
  }, oceanSave(prestigeLevel));
  await page.goto("/");
  await page.locator("#map-open").click();
  return page.locator('[data-biome-row="ocean"] .biome-visit-button');
}

test("Sunken Sea requires Prestige 1 even when all unlock materials are available", async ({ page }) => {
  const ocean = await seedOcean(page, 0);
  await expect(ocean).toBeDisabled();
  await expect(ocean).toHaveText("Prestige 1 Required");
});

test("Sunken Sea unlocks at Prestige 1, loads its sprites, and exposes its ordered Inventory items", async ({ page }) => {
  const ocean = await seedOcean(page, 1);
  await expect(page.locator('[data-biome-row="ocean"] h3')).toHaveText("Sunken Sea");
  await expect(ocean).toBeEnabled();
  await expect(ocean).toHaveText("Unlock");
  await ocean.click();
  await expect(page.locator("#biome-unlock-overlay")).toBeVisible();
  await expect(page.locator("#biome-unlock-title")).toHaveText("Unlock Sunken Sea?");
  for (const [name, amount] of [
    ["Jade", "80"],
    ["Manganese", "60"],
    ["Titanium Bar", "30"],
    ["Cupronickel Ingot", "30"],
    ["Invar Plate", "30"],
  ]) {
    await expect(page.locator("#biome-unlock-costs")).toContainText(name);
    await expect(page.locator("#biome-unlock-costs")).toContainText(amount);
  }
  await page.locator("#biome-unlock-confirm").click();
  await expect(ocean).toHaveText("Visit");
  await ocean.click();
  await expect(page.locator("#current-biome-label")).toHaveText("SUNKEN SEA BIOME");
  await expect(page.locator("#block-name")).toHaveText("Sea Sand Block");
  await expect(page.locator("#liquid-source-percent")).toHaveText("101%");
  await expect(page.locator("#water-puddle")).toBeVisible();
  await expect(page.locator("#water-puddle")).toHaveAttribute("data-liquid-type", "seawater");
  expect(LIQUID_INVENTORY.find(item => item.id === "seawater")?.biome).toBe("Sunken Sea");
  expect(getItemDetails("sea_sand")?.description).toContain("Sunken Sea");
  expect(getItemDetails("aquamarine")?.description).toContain("Sunken Sea");
  expect(getItemDetails("seawater")?.description).toContain("Sunken Sea");

  const oceanSpritePaths = [
    ...SUNKEN_SEA_BLOCKS.map(block => block.image),
    ...Object.values(SUNKEN_SEA_INVENTORY).flatMap(category =>
      Object.values(category).flat().map(item => item.image)),
    ...LIQUID_INVENTORY.filter(item => item.biomeId === "ocean").map(item => item.image),
  ];
  const imageResults = await page.evaluate(async paths => Promise.all(paths.map(path => new Promise(resolve => {
    const image = new Image();
    image.onload = () => resolve({ path, loaded: true });
    image.onerror = () => resolve({ path, loaded: false });
    image.src = path;
  }))), oceanSpritePaths);
  expect(imageResults.filter(image => !image.loaded)).toEqual([]);

  await page.locator("#inventory-open").click();
  const drawer = page.locator('[data-biome-drawer="ocean"]');
  await expect(drawer).toBeVisible();
  for (const id of ["sea_sand", "sea_rock", "prismarine_crystal", "raw_cobalt", "raw_chromium", "sodium", "aquamarine"]) {
    await expect(drawer.locator('[data-item-id="' + id + '"] .inventory-item-button')).toHaveCount(1);
  }
  await page.locator('[data-category="tool"]').click();
  for (const id of ["prismarine_pick", "sodium_pick", "aquamarine_pick", "chromarine_pick"]) {
    await expect(drawer.locator('[data-item-id="' + id + '"] .inventory-item-button')).toHaveCount(1);
  }
  await page.locator('[data-category="sword"]').click();
  for (const id of ["prismarine_sword", "chromium_sword", "inconel_sword", "chromarine_sword"]) {
    await expect(drawer.locator('[data-item-id="' + id + '"] .inventory-item-button')).toHaveCount(1);
  }
});
