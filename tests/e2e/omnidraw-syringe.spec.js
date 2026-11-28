import { test, expect } from "@playwright/test";

const tundraSyringeSave = {
  version: 1,
  savedAt: Date.now(),
  currentBiomeId: "tundra",
  unlockedBiomeIds: ["plains", "tundra"],
  blockId: "ice_block",
  blockHp: 30,
  waterPuddle: true,
  waterPuddleType: "cold_water",
  inventoryCounts: { omnidraw_syringe: 1 },
  detachedItems: [],
  nextWorldItemId: 1,
  catalystBalance: 100,
  unlockedStations: [],
  craftedRecipes: [],
  equipment: { tool: [], sword: [], artifact: ["omnidraw_syringe"] },
};

test("Omnidraw Syringe extracts Cold Water from a Tundra pool by dragging", async ({ page }) => {
  await page.addInitScript(save => {
    Math.random = () => 0.5;
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(save));
  }, tundraSyringeSave);
  await page.goto("/");

  const puddle = page.locator("#water-puddle");
  await expect(puddle).toBeVisible();
  await expect(puddle).toHaveClass(/is-cold/);
  const syringe = page.locator('[data-artifact-use="omnidraw_syringe"]');
  await expect(syringe).toBeVisible();
  const sourceBox = await syringe.boundingBox();
  const stageBox = await page.locator(".block-stage").boundingBox();
  await page.mouse.move(sourceBox.x + sourceBox.width / 2, sourceBox.y + sourceBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(stageBox.x + stageBox.width / 2, stageBox.y + stageBox.height * 0.8, { steps: 6 });
  await page.mouse.up();

  await expect(puddle).toBeHidden();
  await expect(page.locator("#helper-text")).toContainText("5 Cold Water");
  await page.locator("#inventory-open").click();
  await expect(page.locator('.liquid-inventory [data-item-id="cold_water"] .item-count')).toHaveText("5");
  await expect(page.locator('[data-artifact-use="omnidraw_syringe"]')).toHaveCount(0);
});
