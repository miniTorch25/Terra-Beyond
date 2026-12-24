import { test, expect, navigateToCategory } from "./fixtures.js";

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
  await navigateToCategory(page, "skill_tree");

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
  await expect(inventory.locator("[data-skill-tree-reset]")).toBeDisabled();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.skillTree.version).toBe(3);
  expect(saved.skillTree.levels).toEqual({});
  expect(saved.skillTreePoints).toBe(100);
  expect(saved.skillPointSources).toEqual({
    prestige: 0,
    encyclopedia: 0,
    biomeUnlock: 0,
    recovered: 100,
  });
});


test("Skill detail reset refunds only the selected upgrade and preserves other ranks", async ({ page }) => {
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
      skillTree: {
        version: 3,
        levels: { a_base_damage: 2, b_extra_fuel: 1 },
        paidCosts: { a_base_damage: [5, 5], b_extra_fuel: [6] },
      },
      skillTreePoints: 10,
      skillPointSources: { prestige: 0, encyclopedia: 0, biomeUnlock: 0, recovered: 26 },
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
  await navigateToCategory(page, "skill_tree");
  await inventory.locator('[data-skill-branch="A"]').click();
  await inventory.locator('[data-skill-node-open="a_base_damage"]').click();

  const detail = page.locator("#skill-info-overlay");
  const reset = detail.locator("#skill-info-reset");
  await expect(detail).toBeVisible();
  await expect(reset).toBeVisible();
  await expect(reset).toBeEnabled();
  await reset.click();

  const confirmation = detail.locator("#skill-reset-confirm");
  await expect(confirmation).toBeVisible();
  await expect(detail.locator("#skill-reset-message")).toContainText("refund 10 SP");
  await confirmation.locator("#skill-reset-confirm-button").click();

  await expect(confirmation).toBeHidden();
  await expect(detail.locator("#skill-info-progress-label")).toHaveText("0 / 100");
  await expect(reset).toBeHidden();

  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.skillTree.version).toBe(3);
  expect(saved.skillTree.levels).toEqual({ b_extra_fuel: 1 });
  expect(saved.skillTree.paidCosts).toEqual({ b_extra_fuel: [6] });
  expect(saved.skillTreePoints).toBe(20);
  expect(saved.skillPointSources).toEqual({
    prestige: 0,
    encyclopedia: 0,
    biomeUnlock: 0,
    recovered: 26,
  });
});


test("Restore & Recalculate SP recovers missing points from a past Multi-Prestige", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify({
      version: 1,
      workbenchUnlockPolicyVersion: 2,
      savedAt: Date.now(),
      currentBiomeId: "plains",
      unlockedBiomeIds: ["plains"],
      prestigeLevel: 5,
      blockId: "grass",
      blockHp: 5,
      inventoryCounts: {},
      detachedItems: [],
      nextWorldItemId: 1,
      catalystBalance: 1234,
      skillTree: { version: 3, levels: {}, paidCosts: {} },
      skillTreePoints: 5,
      skillPointSources: { prestige: 5, encyclopedia: 0, biomeUnlock: 0, recovered: 0 },
      destroyedBlockCounts: {},
      discoveredBlockIds: [],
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
  await navigateToCategory(page, "skill_tree");

  const reset = inventory.locator("[data-skill-tree-reset]");
  await expect(reset).toBeEnabled();
  await reset.click();
  const dialog = page.locator("#skill-tree-reset-overlay");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("#skill-tree-reset-ranks")).toHaveText("0");
  await expect(dialog.locator("#skill-tree-reset-invested")).toHaveText("0 SP");
  await expect(dialog.locator("#skill-tree-reset-refund")).toHaveText("0 SP");
  await expect(dialog.locator("#skill-tree-reset-recovery")).toHaveText("20 SP");
  await expect(dialog.locator("#skill-tree-reset-result")).toHaveText("25 SP");

  await dialog.locator("#skill-tree-reset-confirm").click();
  await expect(dialog).toBeHidden();
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.skillTreePoints).toBe(25);
  expect(saved.skillPointSources.prestige).toBe(25);
  expect(saved.skillTree.levels).toEqual({});
});


test("Restore & Recalculate counts an owned Prestige SP bonus before resetting that upgrade", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify({
      version: 1,
      workbenchUnlockPolicyVersion: 2,
      savedAt: Date.now(),
      currentBiomeId: "plains",
      unlockedBiomeIds: ["plains"],
      prestigeLevel: 5,
      blockId: "grass",
      blockHp: 5,
      inventoryCounts: {},
      detachedItems: [],
      nextWorldItemId: 1,
      catalystBalance: 1234,
      skillTree: {
        version: 3,
        levels: { b_extra_prestige_sp: 1 },
        paidCosts: { b_extra_prestige_sp: [1000] },
      },
      skillTreePoints: 0,
      skillPointSources: { prestige: 5, encyclopedia: 0, biomeUnlock: 995, recovered: 0 },
      destroyedBlockCounts: {},
      discoveredBlockIds: [],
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
  await navigateToCategory(page, "skill_tree");

  const reset = inventory.locator("[data-skill-tree-reset]");
  await expect(reset).toBeEnabled();
  await reset.click();
  const dialog = page.locator("#skill-tree-reset-overlay");
  await expect(dialog.locator("#skill-tree-reset-invested")).toHaveText("1,000 SP");
  await expect(dialog.locator("#skill-tree-reset-recovery")).toHaveText("95 SP");
  await expect(dialog.locator("#skill-tree-reset-result")).toHaveText("1,095 SP");
  await dialog.locator("#skill-tree-reset-confirm").click();

  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.skillTree.levels).toEqual({});
  expect(saved.skillTreePoints).toBe(1095);
  expect(saved.skillPointSources.prestige).toBe(100);
  expect(saved.skillPointSources.biomeUnlock).toBe(995);
});
