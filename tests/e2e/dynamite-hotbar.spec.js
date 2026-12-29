import { test, expect } from "./fixtures.js";

async function loadDynamite(page, waterPuddle) {
  await page.addInitScript(save => {
    Math.random = () => 0.5;
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(save));
  }, {
    version: 1,
    savedAt: Date.now(),
    currentBiomeId: "plains",
    unlockedBiomeIds: ["plains"],
    blockId: "grass",
    blockHp: 5,
    waterPuddle,
    waterPuddleType: waterPuddle ? "water" : null,
    waterSourcePercent: waterPuddle ? 10 : 0,
    inventoryCounts: { dynamite: 1 },
    detachedItems: [],
    nextWorldItemId: 1,
    catalystBalance: 100,
    unlockedStations: [],
    craftedRecipes: [],
    equipment: {
      tool: [null, null, null],
      sword: [null, null, null],
      artifact: ["dynamite", null, null, null, null, null],
    },
  });
  await page.goto("/");
  await expect(page.locator("#game-loading-screen")).toBeHidden();
}

for (const activeLiquidSource of [false, true]) {
  test("clicking Dynamite automatically selects the current " + (activeLiquidSource ? "Liquid Source" : "block") + " target", async ({ page }) => {
    await loadDynamite(page, activeLiquidSource);
    const dynamite = page.locator('[data-artifact-use="dynamite"]');
    await expect(dynamite).toBeVisible();
    await dynamite.click();

    await expect(page.locator("#helper-text")).toContainText("Dynamite destroyed 10 blocks");
    await expect(dynamite.locator(".artifact-hotbar-count")).toHaveText("9/10");
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
    expect(saved.artifactAbilityState.dynamite.usesRemaining).toBe(9);
    expect(saved.inventoryCounts.dynamite).toBe(1);
  });
}
