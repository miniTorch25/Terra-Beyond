import { test, expect } from "./fixtures.js";
import { BLOCKS_BY_BIOME } from "../../src/game.js";
import { JUNGLE_INVENTORY, LIQUID_INVENTORY } from "../../src/inventory.js";

const jungleSave = (overrides = {}) => ({
  version: 1,
  savedAt: Date.now(),
  currentBiomeId: "jungle",
  unlockedBiomeIds: ["plains", "tundra", "cave", "deep_caverns", "desert", "jungle"],
  blockId: "jungle_log",
  blockHp: 1215,
  waterPuddle: false,
  inventoryCounts: {},
  detachedItems: [],
  nextWorldItemId: 1,
  catalystBalance: 100000000,
  prestigeLevel: 1,
  skillTreePoints: 0,
  unlockedStations: ["crafting_table", "furnace", "alloy_smelter"],
  craftedRecipes: [],
  equipment: { tool: [], sword: [], artifact: [] },
  ...overrides,
});

test("Jungle unlock requires Prestige 1 and its three approved resources", async ({ page }) => {
  const save = jungleSave({
    currentBiomeId: "desert",
    unlockedBiomeIds: ["plains", "tundra", "cave", "deep_caverns", "desert"],
    blockId: "sand_block",
    blockHp: 405,
    inventoryCounts: { item_cactus: 100, ancient_inscription: 50, topaz: 16 },
  });
  await page.addInitScript(initialSave => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(initialSave));
    localStorage.setItem("terra-beyond-settings", JSON.stringify({ hideUpcomingBiomes: false }));
    Math.random = () => 0;
  }, save);
  await page.goto("/");
  await page.locator("#map-open").click();

  const row = page.locator('[data-biome-row="jungle"]');
  const visit = row.locator(".biome-visit-button");
  await expect(row.locator("h3")).toHaveText("Jungle");
  await expect(visit).toHaveText("Unlock");
  await visit.click();
  await expect(page.locator("#biome-unlock-overlay")).toBeVisible();
  await expect(page.locator("#biome-unlock-title")).toHaveText("Unlock Jungle?");
  for (const [name, amount] of [["Cactus", "100"], ["Ancient Inscription", "50"], ["Topaz", "16"]]) {
    await expect(page.locator("#biome-unlock-costs")).toContainText(name);
    await expect(page.locator("#biome-unlock-costs")).toContainText(amount);
  }
  await page.locator("#biome-unlock-confirm").click();
  await expect(visit).toHaveText("Visit");
  await visit.click();
  await expect(page.locator("#current-biome-label")).toHaveText("JUNGLE BIOME");
  await expect(page.locator("#block-name")).toHaveText("Jungle Log");
  await expect(page.locator("#hp-max")).toHaveText("1215");
});

test("Jungle inventory shows the registered assets and weapon progression", async ({ page }) => {
  await page.addInitScript(save => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(save));
    Math.random = () => 0;
  }, jungleSave());
  await page.goto("/");
  const jungleInventoryImages = Object.values(JUNGLE_INVENTORY).flatMap((sections) =>
    Object.values(sections).flat()
  ).map((entry) => entry.image);
  const jungleSpritePaths = [
    ...BLOCKS_BY_BIOME.jungle.map((block) => block.image),
    ...jungleInventoryImages,
    ...LIQUID_INVENTORY.filter((entry) => entry.biomeId === "jungle").map((entry) => entry.image),
  ];
  const imageResults = await page.evaluate(async (paths) => Promise.all(paths.map((path) => new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve({ path, loaded: true });
    image.onerror = () => resolve({ path, loaded: false });
    image.src = path;
  }))), jungleSpritePaths);
  expect(imageResults.filter((image) => !image.loaded)).toEqual([]);

  await page.locator("#inventory-open").click();

  const drawer = page.locator('[data-biome-drawer="jungle"]');
  await expect(drawer).toBeVisible();
  for (const id of ["jungle_wood", "poison_spike", "peat", "raw_nickel", "jade", "raw_titanium", "manganese"]) {
    await expect(drawer.locator('[data-item-id="' + id + '"] .inventory-item-button')).toHaveCount(1);
  }
  const naturalImages = drawer.locator(".inventory-slot img");
  await expect.poll(() => naturalImages.evaluateAll(images => images.every(image => image.complete && image.naturalWidth > 0))).toBe(true);

  await page.locator('[data-category="tool"]').click();
  for (const id of ["nickel_alloy_pick", "jade_pick", "titanium_pick"]) {
    await expect(drawer.locator('[data-item-id="' + id + '"] .inventory-item-button')).toHaveCount(1);
  }
  await page.locator('[data-category="sword"]').click();
  for (const id of ["nickel_sword", "jade_sword", "titanium_sword"]) {
    await expect(drawer.locator('[data-item-id="' + id + '"] .inventory-item-button')).toHaveCount(1);
  }
});

test("Omnidraw Syringe dismantles a Jungle Spike Trap and collects both drops", async ({ page }) => {
  const save = jungleSave({
    blockId: "spike_trap_block",
    blockHp: 1458,
    inventoryCounts: { omnidraw_syringe: 1 },
    craftedRecipes: ["omnidraw_syringe"],
    equipment: { tool: [], sword: [], artifact: ["omnidraw_syringe"] },
  });
  await page.addInitScript(initialSave => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(initialSave));
    Math.random = () => 0;
  }, save);
  await page.goto("/");
  await expect(page.locator("#block-name")).toHaveText("Spike Trap Block");
  const syringe = page.locator('[data-artifact-use="omnidraw_syringe"]');
  await expect(syringe).toBeVisible();

  const didExtract = await page.evaluate(() => {
    const source = document.querySelector('[data-artifact-use="omnidraw_syringe"]');
    const target = document.querySelector(".block-stage");
    if (!source || !target) return false;
    const sourceRect = source.getBoundingClientRect();
    const targetRect = target.getBoundingClientRect();
    const startX = sourceRect.left + sourceRect.width / 2;
    const startY = sourceRect.top + sourceRect.height / 2;
    const endX = targetRect.left + targetRect.width / 2;
    const endY = targetRect.top + targetRect.height / 2;
    source.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", clientX: startX, clientY: startY, buttons: 1 }));
    document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", clientX: endX, clientY: endY, buttons: 0 }));
    return true;
  });
  expect(didExtract).toBe(true);
  await expect(page.locator("#block-name")).toHaveText("Jungle Log");
  await expect(page.locator("#helper-text")).toMatchAriaSnapshot ? await expect(page.locator("#helper-text")).toContainText(/\\d+ Liquid Poison and \\d+ Raw Iron/) : await expect(page.locator("#helper-text")).toContainText(/\\d+ Liquid Poison and \\d+ Raw Iron/);

  await page.locator("#inventory-open").click();
  await page.locator('[data-category="liquid"]').click();
  await expect(page.locator('.liquid-inventory [data-item-id="liquid_poison"] .item-count')).toHaveText("1");
  await page.locator('[data-category="item"]').click();
  await expect(page.locator('[data-biome-drawer="cave"] [data-item-id="raw_iron"] .item-count')).toHaveText("1");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.inventoryCounts.liquid_poison).toBe(1);
  expect(saved.inventoryCounts.raw_iron).toBe(1);
  expect(saved.inventoryCounts.omnidraw_syringe).toBe(1);
});
