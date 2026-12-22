import { test, expect, navigateToCategory } from "./fixtures.js";
import { BLOCKS_BY_BIOME } from "../../src/game.js";
import { VOLCANO_INVENTORY, LIQUID_INVENTORY, INVENTORY_ITEMS } from "../../src/inventory.js";
import { RECIPES } from "../../src/workbench.js";
import { getBlockDamage } from "../../src/damage.js";

const volcanoSave = {
  version: 1,
  savedAt: Date.now(),
  currentBiomeId: "ocean",
  unlockedBiomeIds: ["plains", "tundra", "cave", "deep_caverns", "desert", "jungle", "ocean"],
  blockId: "sea_sand_block",
  blockHp: 3645,
  waterPuddle: false,
  waterPuddleType: null,
  waterSourcePercent: 0,
  inventoryCounts: {
    cobalt_ingot: 25,
    chromium_plate: 25,
    sodium: 20,
    chromarine_ingot: 15,
    abyssalite_plate: 5,
  },
  detachedItems: [],
  nextWorldItemId: 1,
  catalystBalance: 1000000,
  prestigeLevel: 7,
  skillTreePoints: 0,
  unlockedStations: ["crafting_table", "furnace", "alloy_smelter"],
  craftedRecipes: [],
  furnaceState: null,
  equipment: { tool: [], sword: [], artifact: [] },
};

test("Volcano unlocks at Prestige 7 by consuming its five material costs and loads its ordered content", async ({ page }) => {
  await page.addInitScript(save => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(save));
    localStorage.setItem("terra-beyond-settings", JSON.stringify({ hideUpcomingBiomes: false }));
    Math.random = () => 0;
  }, volcanoSave);
  await page.goto("/");
  await page.locator("#map-open").click();

  const volcanoButton = page.locator('[data-biome-row="lava_fields"] .biome-visit-button');
  await expect(volcanoButton).toBeEnabled();
  await expect(volcanoButton).toHaveText("Unlock");
  await volcanoButton.click();
  await expect(page.locator("#biome-unlock-overlay")).toBeVisible();
  await expect(page.locator("#biome-unlock-confirm")).toBeEnabled();
  await page.locator("#biome-unlock-confirm").click();
  await expect(page.locator("#biome-unlock-overlay")).toBeHidden();

  const unlockedSave = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(unlockedSave.inventoryCounts.dynamite || 0).toBe(0);
  for (const [itemId, amount] of Object.entries({
    cobalt_ingot: 25, chromium_plate: 25, sodium: 20,
    chromarine_ingot: 15, abyssalite_plate: 5,
  })) {
    expect(unlockedSave.inventoryCounts[itemId] || 0).toBe(0);
  }

  await expect(volcanoButton).toHaveText("Current");
  await expect(page.locator("#map-panel")).toBeHidden();
  await expect(page.locator("#current-biome-label")).toHaveText("VOLCANO BIOME");
  await expect(page.locator("#block-name")).toHaveText("Tuff Block");
  await expect(page.locator("#block-image")).toHaveAttribute("src", /sprites\/block\/lava_fields\/tuff_block\.png$/);
  await expect(page.locator("#water-puddle")).toBeVisible();
  await expect(page.locator("#water-puddle")).toHaveAttribute("data-liquid-type", "slag");
  await expect(page.locator("#liquid-source-percent")).toHaveText("20%");

  expect(BLOCKS_BY_BIOME.lava_fields.map(block => [block.id, block.spawnRate])).toEqual([
    ["tuff_block", 55], ["rose_quartz_block", 15], ["brimstone_block", 15],
    ["cinnabar_ore", 14], ["obsidian_block", 1],
  ]);
  expect(BLOCKS_BY_BIOME.lava_fields.reduce((sum, block) => sum + block.spawnRate, 0)).toBe(100);
  expect(VOLCANO_INVENTORY.item.Natural.map(item => item.id)).toEqual([
    "tuff_rock", "rose_quartz", "brimstone", "cinnabar_crystal", "obsidian_shards",
  ]);
  expect(VOLCANO_INVENTORY.item.Crafted.map(item => item.id)).toEqual(["sulfer_dust"]);
  expect(VOLCANO_INVENTORY.tool.Crafted.map(item => item.id)).toEqual([
    "tuff_pick", "rose_quartz_pick", "cinnabar_pick", "obsidian_pick",
  ]);
  expect(VOLCANO_INVENTORY.sword.Crafted.map(item => item.id)).toEqual([
    "tuff_sword", "rose_quartz_sword", "cinnabar_sword", "obsidian_sword",
  ]);
  expect(VOLCANO_INVENTORY.artifact.Crafted.map(item => item.id)).toEqual(["dynamite"]);
  expect(LIQUID_INVENTORY.find(item => item.id === "slag")).toBeTruthy();
  expect(INVENTORY_ITEMS.find(item => item.id === "dynamite")?.image).toBe("./sprites/artifact/dynamite.png");

  const sulfer = RECIPES.item.find(recipe => recipe.id === "sulfer_dust");
  expect(sulfer.materials).toEqual({ brimstone: 3, tuff_rock: 1 });
  expect(RECIPES.tool.filter(recipe => recipe.biomeId === "lava_fields").map(recipe => recipe.materials)).toEqual([
    { deepslate_item: 6, titanium_bar: 6, sea_rock: 6, tuff_rock: 50 },
    { deepslate_item: 7, titanium_bar: 6, sea_rock: 6, rose_quartz: 16 },
    { deepslate_item: 8, titanium_bar: 7, sea_rock: 6, cinnabar_crystal: 24 },
    { deepslate_item: 8, titanium_bar: 8, sea_rock: 7, obsidian_shards: 14 },
  ]);
  expect(["tuff_pick", "rose_quartz_pick", "cinnabar_pick", "obsidian_pick"].map(id => getBlockDamage(id))).toEqual([138, 150, 163, 175]);

  const spritePaths = [
    ...BLOCKS_BY_BIOME.lava_fields.map(block => block.image),
    ...INVENTORY_ITEMS.filter(item => item.biomeId === "lava_fields").map(item => item.image),
    ...LIQUID_INVENTORY.filter(item => item.id === "slag").map(item => item.image),
  ];
  const images = await page.evaluate(paths => Promise.all(paths.map(path => new Promise(resolve => {
    const image = new Image();
    image.onload = () => resolve({ path, loaded: true });
    image.onerror = () => resolve({ path, loaded: false });
    image.src = path;
  }))), spritePaths);
  expect(images.filter(image => !image.loaded)).toEqual([]);

  await page.locator("#inventory-open").click();
  const drawer = page.locator('[data-biome-drawer="lava_fields"]');
  await expect(drawer).toBeVisible();
  await page.locator('[data-category="item"]').click();
  for (const id of ["tuff_rock", "rose_quartz", "brimstone", "cinnabar_crystal", "obsidian_shards", "sulfer_dust"]) {
    await expect(drawer.locator('.inventory-slot[data-item-id="' + id + '"]')).toHaveCount(1);
  }
  await page.locator('[data-category="tool"]').click();
  for (const id of ["tuff_pick", "rose_quartz_pick", "cinnabar_pick", "obsidian_pick"]) {
    await expect(drawer.locator('.inventory-slot[data-item-id="' + id + '"]')).toHaveCount(1);
  }
  await page.locator('[data-category="sword"]').click();
  for (const id of ["tuff_sword", "rose_quartz_sword", "cinnabar_sword", "obsidian_sword"]) {
    await expect(drawer.locator('.inventory-slot[data-item-id="' + id + '"]')).toHaveCount(1);
  }
  await page.locator('[data-category="artifact"]').click();
  await expect(page.locator(".artifact-inventory .inventory-slot[data-item-id=\"dynamite\"]")).toHaveCount(1);
});

test("Volcano shows its unlock requirements and can be unlocked without Ocean at Prestige 7", async ({ page }) => {
  await page.addInitScript(save => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify({
      ...save,
      currentBiomeId: "jungle",
      unlockedBiomeIds: ["plains", "tundra", "cave", "deep_caverns", "desert", "jungle"],
      prestigeLevel: 7,
    }));
    localStorage.setItem("terra-beyond-settings", JSON.stringify({ hideUpcomingBiomes: false }));
  }, volcanoSave);
  await page.goto("/");
  await page.locator("#map-open").click();

  const volcanoRow = page.locator('[data-biome-row="lava_fields"]');
  const volcanoButton = volcanoRow.locator(".biome-visit-button");
  await expect(volcanoButton).toBeEnabled();
  await expect(volcanoButton).toHaveText("Unlock");

  await volcanoRow.locator(".biome-info-toggle").click();
  const details = page.locator("#biome-detail-overlay");
  await expect(details).toBeVisible();
  await expect(details.locator("#biome-detail-status")).toHaveText("Unlock");
  await expect(details.locator("#biome-detail-costs .biome-detail-cost-row")).toHaveCount(5);
  await expect(details).not.toContainText("Unlock Ocean First");
  await page.locator("#biome-detail-close").click();
  await expect(details).toBeHidden();

  await volcanoButton.click();
  const unlockDialog = page.locator("#biome-unlock-overlay");
  await expect(unlockDialog).toBeVisible();
  await expect(unlockDialog.locator(".biome-unlock-cost-row")).toHaveCount(5);
  await page.locator("#biome-unlock-confirm").click();
  await expect(unlockDialog).toBeHidden();

  const unlockedSave = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(unlockedSave.unlockedBiomeIds).toContain("lava_fields");
  expect(unlockedSave.unlockedBiomeIds).not.toContain("ocean");
});
