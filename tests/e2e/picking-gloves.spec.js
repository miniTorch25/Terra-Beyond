import { test, expect, navigateToCategory } from "./fixtures.js";

const glovesSave = (overrides = {}) => ({
  version: 1,
  savedAt: Date.now(),
  currentBiomeId: "plains",
  unlockedBiomeIds: ["plains"],
  blockId: "grass",
  blockHp: 100,
  waterPuddle: false,
  inventoryCounts: { picking_gloves: 1 },
  detachedItems: [],
  nextWorldItemId: 1,
  catalystBalance: 100,
  unlockedStations: [],
  craftedRecipes: [],
  equipment: {
    tool: [null, null, null],
    sword: [null, null, null],
    artifact: ["picking_gloves", null, null, null, null, null],
  },
  ...overrides,
});

test("Artifact Inventory is a single list and shows origin-labelled artifacts", async ({ page }) => {
  await page.addInitScript(save => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(save));
  }, glovesSave({
    currentBiomeId: "deep_caverns",
    unlockedBiomeIds: ["plains", "deep_caverns"],
    inventoryCounts: { picking_gloves: 1, omnidraw_syringe: 1 },
    equipment: { tool: [null, null, null], sword: [null, null, null], artifact: ["picking_gloves", "omnidraw_syringe", null, null, null, null] },
  }));
  await page.goto("/");
  await page.locator("#inventory-open").click();
  await navigateToCategory(page, "artifact");
  await expect(page.locator(".artifact-inventory")).toBeVisible();
  await expect(page.locator(".artifact-inventory .inventory-slot")).toHaveCount(9);
  expect(await page.locator(".artifact-inventory .inventory-slot").evaluateAll(nodes => nodes.map(node => node.dataset.itemId)))
    .toEqual(["wood_bucket", "rock_hopper", "picking_gloves", "emerald_pendant", "permafrost_pendant", "permafrost_shield", "flint_and_steel", "dynamite", "omnidraw_syringe"]);
  await expect(page.locator(".artifact-inventory .biome-drawer")).toHaveCount(0);
  await page.locator('.inventory-slot[data-item-id="picking_gloves"] .inventory-item-button').click();
  await expect(page.locator("#item-detail-origin .origin-name")).toHaveText("Plains");
});

test("clicking Picking Gloves instantly breaks the current block and consumes one use", async ({ page }) => {
  await page.addInitScript(save => {
    Math.random = () => 0.5;
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(save));
  }, glovesSave());
  await page.goto("/");
  const gloves = page.locator('[data-artifact-use="picking_gloves"]');
  await expect(gloves).toBeVisible();
  await gloves.click();
  await expect(page.locator("#helper-text")).toContainText("instantly broke");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.artifactAbilityState.picking_gloves.usesRemaining).toBe(4);
});

test("Picking Gloves fade and show a countdown while on cooldown", async ({ page }) => {
  await page.addInitScript(save => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(save));
  }, glovesSave({
    artifactAbilityState: { picking_gloves: { usesRemaining: 0, cooldownEndsAt: Date.now() + 30_000 } },
  }));
  await page.goto("/");
  const gloves = page.locator('[data-artifact-use="picking_gloves"]');
  await expect(gloves).toBeDisabled();
  await expect(gloves).toHaveClass(/is-cooldown/);
  await expect(gloves.locator(".artifact-hotbar-count")).toHaveText("0/5");
  await expect(gloves.locator(".artifact-hotbar-cooldown")).toHaveText(/^(29|30)$/);
});
