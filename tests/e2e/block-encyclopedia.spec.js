import { test, expect } from "./fixtures.js";

async function openBlockEncyclopedia(page) {
  await page.locator("#more-open").click();
  await page.locator("#more-option-encyclopedia").click();
  await page.locator('[data-encyclopedia-view="blocks"]').click();
}

test("Block Encyclopedia uses the Inventory grid and item-detail presentation", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.3; });
  await page.goto("/");
  await openBlockEncyclopedia(page);
  const discoveryToast = page.locator("#toast-encyclopedia-discoveries .toast-encyclopedia-unlock");
  await expect(discoveryToast).toHaveCount(0);

  const plains = page.locator('#block-encyclopedia-list [data-encyclopedia-biome="plains"]');
  await expect(plains).toHaveClass(/biome-drawer/);
  await expect(plains.locator(".inventory-section h3")).toHaveText("Blocks");
  await expect(plains.locator(".item-row")).toHaveCount(1);
  await expect(plains.locator(".inventory-slot")).toHaveCount(7);

  const grassSlot = plains.locator('[data-block-id="grass"]');
  const grassButton = grassSlot.locator(".inventory-item-button");
  await expect(grassButton).toBeDisabled();
  await expect(grassButton.locator(".encyclopedia-block-unknown")).toHaveText("?");
  await expect(grassButton.locator("img")).toHaveCount(0);
  const emeraldButton = plains.locator('[data-encyclopedia-block="emerald_ore"]');
  await expect(emeraldButton).toBeDisabled();

  for (let hit = 0; hit < 5; hit += 1) await page.locator("#mine-button").click();
  await expect(discoveryToast).toHaveText("Encyclopedia Unlocked: Grass");

  const beforePrestigeSave = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(beforePrestigeSave.prestigeLevel).toBe(0);
  expect(beforePrestigeSave.skillTreePoints).toBe(0);
  await expect(grassButton).toBeEnabled();
  await expect(grassButton.locator("img")).toHaveAttribute("src", "./sprites/block/plains/grass.png");
  await expect(grassSlot.locator(".item-count")).toHaveText("1");
  await expect(emeraldButton).toBeDisabled();

  await grassButton.click();
  await expect(page.locator("#item-detail-overlay")).toBeVisible();
  await expect(page.locator("#detail-item-name")).toHaveText("Grass");
  await expect(page.locator("#detail-item-block-health")).toContainText("5");
  await expect(page.locator("#detail-item-block-health")).toBeVisible();
  await expect(page.locator("#detail-item-damage .detail-label")).toHaveText("Drops");
  await expect(page.locator("#detail-item-damage-list")).toContainText("Grass");
  await expect(page.locator("#detail-item-damage-list")).toContainText("×1");
  await expect(page.locator("#item-detail-origin .detail-label")).toHaveText("Found In");
  await expect(page.locator("#item-detail-origin .origin-name")).toHaveText("Plains, River");
  await expect(page.locator("#detail-item-tag").locator("..")).toContainText("Type");
  await expect(page.locator("#detail-item-tag")).toHaveText("Block");
  await expect(page.locator("#detail-item-block-tag")).toBeVisible();
  await expect(page.locator("#detail-item-block-tag-value")).toHaveText("Ground");
  await expect(page.locator("#detail-item-count").locator("..")).toContainText("Blocks Destroyed");
  await expect(page.locator("#detail-item-count")).toHaveText("1");

  await page.keyboard.press("Escape");
  await expect(page.locator("#item-detail-overlay")).toBeHidden();
  await expect(page.locator("#block-encyclopedia-list")).toBeVisible();

  await page.reload();
  const restoredDiscoveryToast = page.locator("#toast-encyclopedia-discoveries .toast-encyclopedia-unlock");
  await expect(restoredDiscoveryToast).toHaveCount(0);
  for (let hit = 0; hit < 5; hit += 1) await page.locator("#mine-button").click();
  await expect(restoredDiscoveryToast).toHaveCount(0);
  await openBlockEncyclopedia(page);
  const restoredGrass = page.locator('[data-block-id="grass"]');
  await expect(restoredGrass.locator(".item-count")).toHaveText("2");
  await restoredGrass.locator(".inventory-item-button").click();
  await expect(page.locator("#item-detail-overlay")).toBeVisible();
  await expect(page.locator("#detail-item-count")).toHaveText("2");
});

test("Opening an Inventory item after a block detail restores normal item labels and fields", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.3; });
  await page.goto("/");
  for (let hit = 0; hit < 5; hit += 1) await page.locator("#mine-button").click();
  await openBlockEncyclopedia(page);
  await page.locator('[data-block-id="grass"] .inventory-item-button').click();
  await page.keyboard.press("Escape");

  await page.locator("#inventory-open").click();
  await page.locator("#inventory-click-mode").click();
  await page.locator('.inventory-slot[data-item-id="item_grass"] .inventory-item-button').click();
  await expect(page.locator("#item-detail-overlay")).toBeVisible();
  await expect(page.locator("#detail-item-block-health")).toBeHidden();
  await expect(page.locator("#detail-item-damage .detail-label")).toHaveText("Damage Stats");
  await expect(page.locator("#item-detail-origin .detail-label")).toHaveText("Origin");
  await expect(page.locator("#detail-item-tag").locator("..")).toContainText("Tag");
  await expect(page.locator("#detail-item-block-tag")).toBeHidden();
  await expect(page.locator("#detail-item-count").locator("..")).toContainText("Quantity");
});


test("Discovery Toast remains visible for four seconds", async ({ page }) => {
  await page.clock.install();
  await page.addInitScript(() => { Math.random = () => 0.3; });
  await page.goto("/");
  for (let hit = 0; hit < 5; hit += 1) await page.locator("#mine-button").click();

  const discoveryToast = page.locator("#toast-encyclopedia-discoveries .toast-encyclopedia-unlock");
  await expect(discoveryToast).toHaveText("Encyclopedia Unlocked: Grass");
  await page.clock.fastForward(3000);
  await expect(discoveryToast).toBeVisible();
  await page.clock.fastForward(1000);
  await expect(discoveryToast).toHaveCount(0);
});


test("discovered River-exclusive blocks open their own Encyclopedia details", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify({
      version: 1,
      savedAt: Date.now(),
      currentBiomeId: "plains",
      currentSubbiomeId: "plains_river",
      unlockedBiomeIds: ["plains"],
      unlockedSubbiomeIds: ["plains_river"],
      blockId: "sugar_cane_crops",
      blockHp: 1,
      waterPuddle: false,
      waterPuddleType: null,
      waterSourcePercent: 0,
      inventoryCounts: { sugar_cane: 1, clay_ball: 4 },
      detachedItems: [],
      nextWorldItemId: 1,
      catalystBalance: 1000,
      prestigeLevel: 0,
      skillTreePoints: 0,
      destroyedBlockCounts: { sugar_cane_crops: 2, clay: 3 },
      discoveredBlockIds: ["sugar_cane_crops", "clay"],
      unlockedStations: [],
      craftedRecipes: [],
      equipment: { tool: [], sword: [], artifact: [] },
    }));
    Math.random = () => 0.5;
  });

  await page.goto("/");
  await openBlockEncyclopedia(page);

  const plains = page.locator('#block-encyclopedia-list [data-encyclopedia-biome="plains"]');
  const riverBlocks = [
    {
      id: "sugar_cane_crops",
      name: "Sugar Cane Crops",
      health: "6",
      drop: "Sugar Cane",
      amount: "×1",
      destroyed: "2",
      tag: "Plant",
    },
    {
      id: "clay",
      name: "Clay",
      health: "8",
      drop: "Clay Ball",
      amount: "×4",
      destroyed: "3",
      tag: "Ground",
    },
  ];

  for (const block of riverBlocks) {
    const slot = plains.locator('[data-block-id="' + block.id + '"]');
    const button = slot.locator(".inventory-item-button");
    await expect(button).toBeEnabled();
    await expect(button.locator("img")).toHaveCount(1);

    await button.click();
    await expect(page.locator("#item-detail-overlay")).toBeVisible();
    await expect(page.locator("#detail-item-name")).toHaveText(block.name);
    await expect(page.locator("#detail-item-block-health")).toContainText(block.health);
    await expect(page.locator("#detail-item-block-tag-value")).toHaveText(block.tag);
    await expect(page.locator("#detail-item-description")).toContainText("Found in: River.");
    await expect(page.locator("#detail-item-damage .detail-label")).toHaveText("Drops");
    await expect(page.locator("#detail-item-damage-list")).toContainText(block.drop);
    await expect(page.locator("#detail-item-damage-list")).toContainText(block.amount);
    await expect(page.locator("#item-detail-origin .detail-label")).toHaveText("Found In");
    await expect(page.locator("#item-detail-origin .origin-name")).toHaveText("River");
    await expect(page.locator("#detail-item-count")).toHaveText(block.destroyed);

    await page.keyboard.press("Escape");
    await expect(page.locator("#item-detail-overlay")).toBeHidden();
  }
});
