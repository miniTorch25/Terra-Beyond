import { test, expect } from "./fixtures.js";

test("Skill Tree reset refunds every v2 rank once and keeps lifetime SP sources unchanged", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify({
      version: 1,
      savedAt: Date.now(),
      currentBiomeId: "plains",
      unlockedBiomeIds: ["plains"],
      blockId: "grass",
      blockHp: 5,
      inventoryCounts: {},
      detachedItems: [],
      nextWorldItemId: 1,
      catalystBalance: 100,
      prestigeLevel: 0,
      skillTree: { version: 2, levels: { a_base_damage: 2, b_extra_loot: 1 } },
      skillTreePoints: 74,
      skillPointSources: { prestige: 0, encyclopedia: 0, biomeUnlock: 0, recovered: 100 },
      destroyedBlockCounts: {},
      discoveredBlockIds: ["grass"],
      unlockedStations: [],
      craftedRecipes: [],
      furnaceState: null,
      equipment: {},
      itemHotbar: [null, null, null, null, null, null],
    }));
  });
  await page.goto("/");
  await page.locator("#inventory-open").click();
  const inventory = page.locator("#inventory-panel");
  await inventory.locator('.inventory-tabs [data-category="skill_tree"]').click();

  const reset = inventory.locator("[data-skill-tree-reset]");
  await expect(reset).toBeVisible();
  await reset.click();
  const dialog = page.locator("#skill-tree-reset-overlay");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("#skill-tree-reset-ranks")).toHaveText("3");
  await expect(dialog.locator("#skill-tree-reset-invested")).toHaveText("26 SP");
  await expect(dialog.locator("#skill-tree-reset-refund")).toHaveText("26 SP");
  await expect(dialog.locator("#skill-tree-reset-result")).toHaveText("100 SP");
  await dialog.locator("#skill-tree-reset-cancel").click();
  await expect(dialog).toBeHidden();

  await inventory.locator('[data-skill-branch="A"]').click();
  await expect(inventory.locator("[data-skill-tree-reset]")).toBeVisible();
  await inventory.locator("[data-skill-tree-reset]").click();
  await dialog.locator("#skill-tree-reset-confirm").click();

  await expect(dialog).toBeHidden();
  await expect(inventory.locator(".upgrade-summary strong")).toContainText("0");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.skillTree.version).toBe(2);
  expect(saved.skillTree.levels).toEqual({});
  expect(saved.skillTreePoints).toBe(100);
  expect(saved.skillPointSources).toEqual({
    prestige: 0,
    encyclopedia: 0,
    biomeUnlock: 0,
    recovered: 100,
  });
});
