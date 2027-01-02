import { test, expect } from "./fixtures.js";

const frozenCaveCosts = {
  sweet_berry: 30,
  snowball: 45,
  spruce_wood: 15,
  sapphire: 10,
};

const tundraUnlockCosts = {
  item_grass: 60,
  pumpkin: 55,
  wood_scrap: 50,
  cobble_rock: 35,
  emerald: 10,
};

function createSeedSave({ currentBiomeId = "plains", unlockedBiomeIds = ["plains"], unlockedSubbiomeIds = [] } = {}) {
  const inventoryCounts = { ...tundraUnlockCosts, ...frozenCaveCosts, sweet_berry: 35, snowball: 50, spruce_wood: 20, sapphire: 15 };
  return {
    version: 1,
    savedAt: Date.now(),
    currentBiomeId,
    currentSubbiomeId: null,
    unlockedBiomeIds,
    unlockedSubbiomeIds,
    blockId: currentBiomeId === "tundra" ? "berry_bush" : "grass",
    blockHp: currentBiomeId === "tundra" ? 9 : 5,
    waterPuddle: false,
    waterPuddleType: null,
    waterSourcePercent: 0,
    inventoryCounts,
    detachedItems: [],
    nextWorldItemId: 1,
    catalystBalance: 1000000,
    prestigeLevel: 0,
    workbenchUnlockPolicyVersion: 2,
    unlockedStations: [],
    craftedRecipes: [],
    furnaceState: null,
    equipment: {},
  };
}

async function prepareMap(page, save) {
  await page.addInitScript(initialSave => {
    Math.random = () => 0;
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(initialSave));
    localStorage.setItem("terra-beyond-settings", JSON.stringify({ hideUpcomingBiomes: false }));
  }, save);
  await page.goto("/");
  await page.locator("#map-open").click();
}

test("unlocking Tundra does not automatically unlock Frozen Cave", async ({ page }) => {
  await prepareMap(page, createSeedSave());

  const tundraButton = page.locator('[data-biome-row="tundra"] [data-biome-visit="tundra"]');
  await expect(tundraButton).toHaveText("Unlock");
  await tundraButton.click();
  await expect(page.locator("#biome-unlock-overlay")).toBeVisible();
  await expect(page.locator("#biome-unlock-costs .biome-unlock-cost-row")).toHaveCount(5);
  await page.locator("#biome-unlock-confirm").click();
  await expect(page.locator("#biome-unlock-overlay")).toBeHidden();

  let saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.unlockedBiomeIds).toContain("tundra");
  expect(saved.unlockedSubbiomeIds || []).not.toContain("tundra_frozen_cave");

  await page.locator("#map-open").click();
  await page.locator('[data-biome-drawer-toggle="tundra"]').click();
  const frozenCaveButton = page.locator('[data-subbiome-row="tundra_frozen_cave"] [data-subbiome-action="tundra_frozen_cave"]');
  await expect(frozenCaveButton).toHaveText("Unlock");
  await expect(frozenCaveButton).toBeEnabled();

  await frozenCaveButton.click();
  await expect(page.locator("#biome-unlock-overlay")).toBeVisible();
  await expect(page.locator("#biome-unlock-costs .biome-unlock-cost-row")).toHaveCount(4);
  await page.locator("#biome-unlock-confirm").click();
  await expect(page.locator("#biome-unlock-overlay")).toBeHidden();

  saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.unlockedSubbiomeIds).toContain("tundra_frozen_cave");
  for (const [itemId, amount] of Object.entries(frozenCaveCosts)) {
    expect(saved.inventoryCounts[itemId]).toBe(5);
  }
});

test("loading a legacy Tundra save with a free Frozen Cave marker resets it to locked", async ({ page }) => {
  await prepareMap(page, createSeedSave({
    currentBiomeId: "tundra",
    unlockedBiomeIds: ["plains", "tundra"],
    unlockedSubbiomeIds: ["tundra_frozen_cave"],
  }));

  const savedAfterLoad = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(savedAfterLoad.unlockedSubbiomeIds || []).not.toContain("tundra_frozen_cave");

  await page.locator('[data-biome-drawer-toggle="tundra"]').click();
  const frozenCaveRow = page.locator('[data-subbiome-row="tundra_frozen_cave"]');
  const frozenCaveButton = frozenCaveRow.locator('[data-subbiome-action="tundra_frozen_cave"]');
  await expect(frozenCaveButton).toHaveText("Unlock");
  await expect(frozenCaveButton).toBeEnabled();

  await frozenCaveButton.click();
  await expect(page.locator("#biome-unlock-overlay")).toBeVisible();
  await expect(page.locator("#biome-unlock-costs .biome-unlock-cost-row")).toHaveCount(4);
  await page.locator("#biome-unlock-cancel").click();
  await expect(frozenCaveButton).toHaveText("Unlock");
});
