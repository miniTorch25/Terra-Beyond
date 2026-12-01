import { test, expect } from "@playwright/test";

function volcanoSave(itemId) {
  return {
    version: 1,
    savedAt: Date.now(),
    currentBiomeId: "lava_fields",
    unlockedBiomeIds: ["plains", "tundra", "cave", "deep_caverns", "desert", "jungle", "ocean", "lava_fields"],
    blockId: "tuff_block",
    blockHp: 12000,
    waterPuddle: true,
    waterPuddleType: "slag",
    waterSourcePercent: 20,
    inventoryCounts: {},
    detachedItems: [{
      instanceId: 1,
      itemId,
      stackCount: 4,
      expiresAt: Date.now() + 60_000,
    }],
    nextWorldItemId: 2,
    catalystBalance: 1_000_000,
    prestigeLevel: 3,
    skillTreePoints: 0,
    unlockedStations: [],
    craftedRecipes: [],
    equipment: { tool: [], sword: [], artifact: [] },
  };
}

for (const itemId of ["water", "cold_water"]) {
  test(`dragging ${itemId} into the Slag source turns the block into Obsidian and consumes the full stack`, async ({ page }) => {
    await page.addInitScript(({ save }) => {
      localStorage.setItem("terra-beyond-game-save", JSON.stringify(save));
      Math.random = () => 0;
    }, { save: volcanoSave(itemId) });
    await page.goto("/");

    await expect(page.locator("#current-biome-label")).toHaveText("VOLCANO BIOME");
    await expect(page.locator("#block-name")).toHaveText("Tuff Block");
    await expect(page.locator("#water-puddle")).toBeVisible();
    await expect(page.locator("#water-puddle")).toHaveAttribute("data-liquid-type", "slag");
    await expect(page.locator("#liquid-source-percent")).toHaveText("20%");

    const worldItem = page.locator('.world-item[aria-label*="' + (itemId === "cold_water" ? "Cold Water" : "Water") + '"]');
    await expect(worldItem).toHaveCount(1);
    await expect(worldItem).toHaveAttribute("aria-label", new RegExp("4 "));

    const source = await worldItem.boundingBox();
    const stage = await page.locator(".block-stage").boundingBox();
    if (!source || !stage) throw new Error("Could not measure the world item or Volcano stage");

    const targetX = stage.x + stage.width / 2;
    const targetY = stage.y + stage.height * 0.95;
    await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2);
    await page.mouse.down();
    await page.mouse.move(targetX, targetY, { steps: 8 });
    await page.mouse.up();

    await expect(page.locator("#block-name")).toHaveText("Obsidian Block");
    await expect(page.locator("#water-puddle")).toBeHidden();
    await expect(page.locator("#liquid-source-percent")).toBeHidden();
    await expect(page.locator("#helper-text")).toContainText("The block became Obsidian");
    await expect(page.locator(".world-item")).toHaveCount(0);

    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
    expect(saved.blockId).toBe("obsidian_block");
    expect(saved.waterPuddle).toBe(false);
    expect(saved.waterPuddleType).toBeNull();
    expect(saved.waterSourcePercent).toBe(0);
    expect(saved.detachedItems).toEqual([]);
  });
}
