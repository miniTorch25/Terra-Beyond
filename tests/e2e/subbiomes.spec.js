import { test, expect } from "@playwright/test";

test("unlocked River is visible while upcoming Forest and Flower Field stay hidden by default", async ({ page }) => {
  await page.goto("/");
  await page.locator("#map-open").click();

  const plains = page.locator('[data-biome-row="plains"]');
  const drawerToggle = plains.locator("[data-biome-drawer-toggle]");
  await expect(drawerToggle).toBeVisible();
  await drawerToggle.click();

  const subbiomes = plains.locator(".map-subbiome-row");
  await expect(subbiomes).toHaveCount(1);
  await expect(subbiomes.first()).toContainText("River");
  await expect(plains.locator('[data-subbiome-action="plains_river"]')).toHaveText("Unlock");
});

test("River has unlock costs and block spawn details while planned sub-biomes remain Coming Soon", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("terra-beyond-settings", JSON.stringify({ hideUpcomingBiomes: false }));
  });
  await page.goto("/");
  await page.locator("#map-open").click();

  const plains = page.locator('[data-biome-row="plains"]');
  await plains.locator("[data-biome-drawer-toggle]").click();

  const subbiomes = plains.locator(".map-subbiome-row");
  await expect(subbiomes).toHaveCount(3);
  await expect(subbiomes.nth(0)).toContainText("River");
  await expect(subbiomes.nth(1)).toContainText("Forest");
  await expect(subbiomes.nth(2)).toContainText("Flower Field");
  await expect(plains.locator('[data-subbiome-action="plains_river"]')).toBeEnabled();
  await expect(plains.locator('[data-subbiome-action="plains_river"]')).toHaveText("Unlock");
  await expect(plains.locator('[data-subbiome-action="plains_forest"]')).toBeDisabled();
  await expect(plains.locator('[data-subbiome-action="plains_flower_field"]')).toBeDisabled();

  await plains.locator('[data-subbiome-info="plains_river"]').click();
  await expect(page.locator("#biome-detail-overlay")).toBeVisible();
  await expect(page.locator("#biome-detail-name")).toHaveText("River");
  await expect(page.locator("#biome-detail-coming-soon")).toBeHidden();
  await expect(page.locator("#biome-detail-status")).toHaveText("Unlock");
  for (const [name, amount] of [["Grass", "60"], ["Wood Scrap", "40"], ["Emerald", "5"]]) {
    await expect(page.locator("#biome-detail-costs")).toContainText(name);
    await expect(page.locator("#biome-detail-costs")).toContainText(amount);
  }
  await expect(page.locator("#biome-detail-spawn")).toContainText("Grass");
  await expect(page.locator("#biome-detail-spawn")).toContainText("60%");
  await expect(page.locator("#biome-detail-spawn")).toContainText("Cobblestone");
  await expect(page.locator("#biome-detail-spawn")).toContainText("39%");
  await expect(page.locator("#biome-detail-spawn")).toContainText("Emerald Ore");
  await expect(page.locator("#biome-detail-spawn")).toContainText("1%");
  await expect(page.locator("#biome-detail-description")).toContainText("75%");
  await page.locator("#biome-detail-close").click();

  await plains.locator('[data-subbiome-info="plains_forest"]').click();
  await expect(page.locator("#biome-detail-coming-soon")).toBeVisible();
  await expect(page.locator("#biome-detail-coming-soon")).toContainText("cannot be unlocked or visited");
});

test("River unlock consumes its materials, becomes visitable, and persists as the active sub-biome", async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
    if (!localStorage.getItem("terra-beyond-game-save")) {
      localStorage.setItem("terra-beyond-game-save", JSON.stringify({
        version: 1, savedAt: Date.now(), currentBiomeId: "plains", unlockedBiomeIds: ["plains"],
        blockId: "grass", blockHp: 5, waterPuddle: false, inventoryCounts: {
          item_grass: 60, wood_scrap: 40, emerald: 5,
        },
        detachedItems: [], nextWorldItemId: 1, catalystBalance: 100,
        unlockedStations: [], craftedRecipes: [], equipment: {},
      }));
    }
  });
  await page.goto("/");
  await page.locator("#map-open").click();
  const plains = page.locator('[data-biome-row="plains"]');
  await plains.locator("[data-biome-drawer-toggle]").click();

  const riverAction = plains.locator('[data-subbiome-action="plains_river"]');
  await expect(riverAction).toHaveText("Unlock");
  await riverAction.click();
  await expect(page.locator("#biome-unlock-overlay")).toBeVisible();
  await expect(page.locator("#biome-unlock-title")).toHaveText("Unlock River?");
  for (const [name, amount] of [["Grass", "60"], ["Wood Scrap", "40"], ["Emerald", "5"]]) {
    await expect(page.locator("#biome-unlock-costs")).toContainText(name);
    await expect(page.locator("#biome-unlock-costs")).toContainText(amount);
  }
  await expect(page.locator("#biome-unlock-confirm")).toBeEnabled();
  await page.locator("#biome-unlock-confirm").click();

  await expect(riverAction).toHaveText("Visit");
  const afterUnlock = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(afterUnlock.inventoryCounts.item_grass).toBe(0);
  expect(afterUnlock.inventoryCounts.wood_scrap).toBe(0);
  expect(afterUnlock.inventoryCounts.emerald).toBe(0);
  expect(afterUnlock.unlockedSubbiomeIds).toContain("plains_river");

  await riverAction.click();
  await expect(page.locator("#current-biome-label")).toHaveText("RIVER SUBBIOME");
  await expect(page.locator("#block-name")).toHaveText("Grass");
  await expect(page.locator("#water-puddle")).toBeVisible();
  const riverSave = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(riverSave.currentBiomeId).toBe("plains");
  expect(riverSave.currentSubbiomeId).toBe("plains_river");
  expect(riverSave.waterPuddle).toBe(true);

  await page.reload();
  await expect(page.locator("#current-biome-label")).toHaveText("RIVER SUBBIOME");
  await expect(page.locator("#water-puddle")).toBeVisible();
  const restored = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(restored.currentSubbiomeId).toBe("plains_river");
  expect(restored.unlockedSubbiomeIds).toContain("plains_river");

  await page.locator("#map-open").click();
  await plains.locator("[data-biome-drawer-toggle]").click();
  await expect(plains.locator('[data-subbiome-action="plains_river"]')).toHaveText("Current");
  await expect(plains.locator('[data-subbiome-action="plains_river"]')).toBeDisabled();
  await expect(plains.locator('[data-biome-visit="plains"]')).toHaveText("Visit");
  await page.evaluate(() => { Math.random = () => 0.3; });
  await plains.locator('[data-biome-visit="plains"]').click();
  await expect(page.locator("#current-biome-label")).toHaveText("PLAINS BIOME");
  await expect(page.locator("#water-puddle")).toBeHidden();
});
