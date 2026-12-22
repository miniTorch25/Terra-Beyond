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
  await page.locator('[data-category="artifact"]').click();
  await expect(page.locator(".artifact-inventory")).toBeVisible();
  await expect(page.locator(".artifact-inventory .inventory-slot")).toHaveCount(5);
  expect(await page.locator(".artifact-inventory .inventory-slot").evaluateAll(nodes => nodes.map(node => node.dataset.itemId)))
    .toEqual(["wood_bucket", "rock_hopper", "picking_gloves", "omnidraw_syringe", "dynamite"]);
  await expect(page.locator(".artifact-inventory .biome-drawer")).toHaveCount(0);
  await page.locator('.inventory-slot[data-item-id="picking_gloves"] .inventory-item-button').click();
  await expect(page.locator("#item-detail-origin .origin-name")).toHaveText("Plains");
});

test("Dragging Picking Gloves onto the block instantly breaks it and consumes one use", async ({ page }) => {
  await page.addInitScript(save => {
    Math.random = () => 0.5;
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(save));
  }, glovesSave());
  await page.goto("/");
  const sourceButton = page.locator('[data-artifact-use="picking_gloves"]');
  const blockStage = page.locator(".block-stage");
  await expect(sourceButton).toBeVisible();
  await expect(blockStage).toBeVisible();
  const used = await page.evaluate(() => {
    const source = document.querySelector('[data-artifact-use="picking_gloves"]');
    const target = document.querySelector(".block-stage");
    if (!source || !target) return false;
    const a = source.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    source.dispatchEvent(new PointerEvent("pointerdown", {
      bubbles: true, cancelable: true, pointerId: 5, pointerType: "mouse", buttons: 1,
      clientX: a.left + a.width / 2, clientY: a.top + a.height / 2,
    }));
    document.dispatchEvent(new PointerEvent("pointerup", {
      bubbles: true, cancelable: true, pointerId: 5, pointerType: "mouse", buttons: 0,
      clientX: b.left + b.width / 2, clientY: b.top + b.height / 2,
    }));
    return true;
  });
  expect(used).toBe(true);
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
