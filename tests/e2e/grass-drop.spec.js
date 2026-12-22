import { test, expect, navigateToCategory } from "./fixtures.js";

test("breaking a Grass block grants one Grass item in the Inventory UI", async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0.3;
  });
  await page.goto("/");

  const blockImage = page.locator("#block-image");
  await expect(blockImage).toHaveAttribute("src", "./sprites/block/plains/grass.png");
  await expect(blockImage).toHaveJSProperty("complete", true);
  await expect.poll(() => blockImage.evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);

  const mineButton = page.locator("#mine-button");
  await expect(page.locator("#block-name")).toHaveText("Grass");
  for (let hit = 0; hit < 4; hit += 1) {
    await mineButton.click();
  }
  await expect(page.locator("#hp-current")).toHaveText("1");
  await expect(page.locator("#helper-text")).toContainText("1 HP remaining");

  await mineButton.click();
  await expect(page.locator("#helper-text")).toContainText("Grass +1");
  await expect(page.locator("#block-name")).toHaveText("Grass");

  await page.locator("#inventory-open").click();
  const grassCount = page.locator('.inventory-slot[data-item-id="item_grass"] .item-count');
  await expect(grassCount).toHaveText("1");
});

test("Map Unlock button opens a details dialog with all Tundra material costs", async ({ page }) => {
  await page.goto("/");
  await page.locator("#map-open").click();
  const unlock = page.locator('[data-biome-visit="tundra"]');
  await expect(unlock).toHaveText("Unlock");
  await expect(unlock).toBeEnabled();
  await unlock.click();
  const costs = page.locator("#biome-unlock-costs");
  await expect(costs).toContainText("Emerald");
  for (const [name, amount] of [["Grass", "60"], ["Pumpkin", "55"], ["Wood Scrap", "50"], ["Cobble Rock", "35"], ["Emerald", "10"]]) {
    await expect(costs).toContainText(name);
    await expect(costs).toContainText(amount);
  }
  await expect(costs.locator("img").nth(4)).toHaveAttribute("src", "./sprites/item/plains/emerald.png");
  await expect(page.locator("#biome-unlock-confirm")).toBeDisabled();
});

test("Inventory hides locked biome drawers and Cold Water", async ({ page }) => {
  await page.goto("/");
  await page.locator("#inventory-open").click();
  await expect(page.locator('[data-biome-drawer="plains"]')).toBeVisible();
  await expect(page.locator('[data-biome-drawer="tundra"]')).toHaveCount(0);
  await expect(page.locator('[data-biome-drawer="cave"]')).toHaveCount(0);
  await page.locator('[data-category="liquid"]').click();
  await expect(page.locator('.liquid-inventory .inventory-slot[data-item-id="water"]')).toBeVisible();
  await expect(page.locator('[data-item-id="cold_water"]')).toHaveCount(0);
});
test("Biome detail overlay lists each block spawn chance on its own line", async ({ page }) => {
  await page.goto("/");
  await page.locator("#map-open").click();
  await page.locator('[data-biome-info="plains"]').click();
  await expect(page.locator("#biome-detail-overlay")).toBeVisible();
  const info = page.locator("#biome-detail-spawn");
  await expect(info.locator("li")).toHaveCount(5);
  await expect(info).toContainText("Grass");
  await expect(info).toContainText("40%");
  await expect(info).toContainText("Pumpkin Block");
  await expect(info).toContainText("10%");
  await expect(info).toContainText("Emerald Ore");
  await expect(info).toContainText("5%");
});
test("Natural item details show the origin block spawn chance", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.3; });
  await page.goto("/");
  for (let i = 0; i < 5; i += 1) await page.locator("#mine-button").click();
  await page.locator("#inventory-open").click();
  await page.locator('#inventory-click-mode').click();
  await page.locator('[data-item-id="item_grass"] .inventory-item-button').click();
  await expect(page.locator("#item-detail-origin .origin-name")).toHaveText("Grass · Spawn Chance: 40%");
});

test("water source display height scales with remaining liquid and stays anchored to the bottom of the mining stage", async ({ page }) => {
  await page.addInitScript(() => {
    const rolls = [0.1, 0.1];
    Math.random = () => rolls.length ? rolls.shift() : 0.5;
  });
  await page.goto("/");
  const stage = page.locator(".block-stage");
  const water = page.locator("#water-puddle");
  await expect(water).toBeVisible();
  await expect(water).toHaveCSS("--liquid-source-height", "4.8%");
  const dimensions = await water.evaluate(element => {
    const waterRect = element.getBoundingClientRect();
    const stageRect = element.parentElement.getBoundingClientRect();
    return {
      widthRatio: waterRect.width / stageRect.width,
      heightRatio: waterRect.height / stageRect.height,
      bottomGap: stageRect.bottom - waterRect.bottom,
    };
  });
  expect(dimensions.widthRatio).toBeGreaterThan(0.98);
  expect(dimensions.heightRatio).toBeGreaterThan(0.04);
  expect(dimensions.heightRatio).toBeLessThan(0.06);
  expect(dimensions.bottomGap).toBeLessThanOrEqual(2);
  await expect(stage).toBeVisible();
});
