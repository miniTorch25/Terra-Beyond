import { test, expect } from "./fixtures.js";

async function seedFurnace(page, overrides = {}) {
  await page.addInitScript((extra) => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify({
      version: 1,
      savedAt: Date.now(),
      currentBiomeId: "cave",
      unlockedBiomeIds: ["plains", "cave", "jungle", "ocean"],
      blockId: "stone_block",
      blockHp: 15,
      inventoryCounts: {
        raw_copper: 1,
        raw_iron: 1,
        raw_lead: 1,
        coal: 12,
        wood_scrap: 10,
        petrol_can: 3,
        nickel_rod: 1,
        ...(extra.inventoryCounts || {})
      },
      detachedItems: [],
      nextWorldItemId: 1,
      catalystBalance: 100,
      workbenchUnlockPolicyVersion: 2,
      unlockedStations: ["crafting_table", "furnace"],
      craftedRecipes: [],
      equipment: {},
      furnaceState: { inputs: [], fuels: [], progressSeconds: 0, fuelRemainingSeconds: 0 },
      ...(extra.save || {})
    }));
  }, overrides);
}

async function openFurnace(page) {
  await page.goto("/");
  await page.locator("#craft-open").click();
  await page.locator("#craft-panel [data-workbench-menu-toggle]").click();
  await page.locator('#workbench-page-menu [data-workbench-page="furnace"]').click();
  await expect(page.locator("#furnace-workspace")).toBeVisible();
}

test("Furnace displays ten queue positions with seven locked and three Fuel slots", async ({ page }) => {
  await seedFurnace(page);
  await openFurnace(page);
  await expect(page.locator("#furnace-queue .furnace-queue-slot")).toHaveCount(10);
  await expect(page.locator("#furnace-queue .furnace-queue-slot.is-locked")).toHaveCount(7);
  await expect(page.locator("#furnace-queue .furnace-queue-slot.is-empty")).toHaveCount(10);
  await expect(page.locator("#furnace-fuels .furnace-fuel-slot")).toHaveCount(3);
  await expect(page.locator("#furnace-cancel-all")).toBeDisabled();
  await expect(page.locator("#furnace-cancel-fuel")).toBeDisabled();
  await expect(page.locator(".furnace-tab")).toHaveCount(3);
});

test("Production Queue and Fuel item frames remain square on desktop and narrow mobile", async ({ page }) => {
  await seedFurnace(page);
  await openFurnace(page);

  for (const width of [390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    const dimensions = await page.locator(
      "#furnace-queue .furnace-queue-slot, #furnace-fuels .furnace-fuel-slot"
    ).evaluateAll((slots) => slots.map((slot) => {
      const rect = slot.getBoundingClientRect();
      return { width: rect.width, height: rect.height };
    }));

    expect(dimensions).toHaveLength(13);
    for (const frame of dimensions) {
      expect(Math.abs(frame.width - frame.height)).toBeLessThanOrEqual(1);
    }
  }
});

test("Common recipe can be queued, supplied with actual Fuel, and smelted", async ({ page }) => {
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1_000));
  await seedFurnace(page);
  await openFurnace(page);

  await page.locator('[data-furnace-recipe="copper_bar"]').click();
  await expect(page.locator("#furnace-queue .furnace-queue-slot.is-filled")).toContainText("×1");
  await page.locator('[data-furnace-category="fuel"]').click();
  await page.locator('[data-furnace-fuel="wood_scrap"]').click();
  await expect(page.locator("#furnace-fuels .furnace-fuel-slot").first()).toContainText("×10");

  await page.clock.fastForward(20_000);
  await expect(page.locator("#toast-drop-log .toast-smelt-entry")).toHaveCount(1);
  await expect(page.locator("#toast-drop-log .toast-smelt-item small")).toHaveText("+1");
  await expect(page.locator("#furnace-queue .furnace-queue-slot.is-filled")).toHaveCount(0);
});

test("Warm Buff appears while one-second Grass fuel is burning in the Furnace", async ({ page }) => {
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1_000));
  await seedFurnace(page, { inventoryCounts: { item_grass: 1 } });
  await openFurnace(page);

  await page.locator('[data-furnace-recipe="copper_bar"]').click();
  await page.locator('[data-furnace-category="fuel"]').click();
  await page.locator('[data-furnace-fuel="item_grass"]').click();

  const warmStatus = page.locator("#furnace-warm-status");
  await page.clock.runFor(500);
  expect(await page.evaluate(() => window.__TB_E2E_BUFFS__.getState().active.includes("warm"))).toBe(true);
  await expect(warmStatus).toBeVisible();
  await expect(warmStatus).toContainText("Warm Buff Active");

  await page.clock.runFor(1_000);
  expect(await page.evaluate(() => window.__TB_E2E_BUFFS__.getState().active.includes("warm"))).toBe(false);
  await expect(warmStatus).toBeHidden();
});

test("Cancel All queue refunds recipes independently from Cancel All Fuel", async ({ page }) => {
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1_000));
  await seedFurnace(page);
  await openFurnace(page);

  await page.locator('[data-furnace-recipe="copper_bar"]').click();
  await page.locator('[data-furnace-category="fuel"]').click();
  await page.locator('[data-furnace-fuel="coal"]').click();
  await expect(page.locator("#furnace-fuels .furnace-fuel-slot").first()).toContainText("×12");

  await page.locator("#furnace-cancel-fuel").click();
  await expect(page.locator("#furnace-fuels .furnace-fuel-slot").first()).toContainText("+");
  await expect(page.locator("#furnace-queue .furnace-queue-slot.is-filled")).toHaveCount(1);

  await page.locator("#furnace-cancel-all").click();
  await expect(page.locator("#furnace-queue .furnace-queue-slot.is-filled")).toHaveCount(0);
  await page.locator("#inventory-open").click();
  await expect(page.locator("#inventory-panel")).toBeVisible();
  await expect(page.locator('[data-item-id="raw_copper"] .item-count')).toHaveText("1");
});

test("clicking a Fuel slot removes one queued item and refunds it to Inventory", async ({ page }) => {
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1_000));
  await seedFurnace(page);
  await openFurnace(page);

  await page.locator('[data-furnace-recipe="copper_bar"]').click();
  await page.locator('[data-furnace-category="fuel"]').click();
  await page.locator('[data-furnace-fuel="coal"]').click();
  await expect(page.locator('#furnace-fuels [data-furnace-fuel-slot="0"]')).toContainText("×12");

  await page.locator('#furnace-fuels [data-furnace-fuel-slot="0"]').click();
  await expect(page.locator('#furnace-fuels [data-furnace-fuel-slot="0"]')).toContainText("×11");
  await expect(page.locator("#furnace-queue .furnace-queue-slot.is-filled")).toHaveCount(1);

  await page.locator("#inventory-open").click();
  await expect(page.locator("#inventory-panel")).toBeVisible();
  await expect(page.locator('[data-item-id="coal"] .item-count')).toHaveText("1");
});

test("legacy Alloy Smelter queue is moved into Furnace on load", async ({ page }) => {
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 1_000));
  await seedFurnace(page, {
    save: {
      alloySmelterState: {
        queue: [{
          recipe: {
            id: "cupronickel_ingot",
            name: "Cupronickel Ingot",
            itemId: "cupronickel_ingot",
            image: "./sprites/cupronickel_ingot.png",
            materials: { raw_copper: 1, nickel_rod: 1 },
            fuel: { petrol_can: 1 },
            durationSeconds: 18
          },
          count: 2
        }],
        activeSlotIndex: 0,
        progressSeconds: 5
      }
    },
    inventoryCounts: { raw_copper: 0, nickel_rod: 0, petrol_can: 0 }
  });
  await openFurnace(page);
  await expect(page.locator("#furnace-queue .furnace-queue-slot.is-filled")).toHaveCount(1);
  await expect(page.locator("#furnace-queue .furnace-queue-slot.is-filled").first()).toContainText("×2");
  await expect(page.locator("#furnace-progress-label")).toContainText("13s");
  await expect(page.locator('#workbench-page-menu [data-workbench-page="alloy_smelter"]')).toHaveCount(0);
  await expect(page.locator("#alloy-smelter-panel")).toHaveCount(0);
});
test("Hide Locked Biome Recipe also controls Furnace previews without unlocking them", async ({ page }) => {
  await seedFurnace(page);
  await openFurnace(page);

  const lockedRecipe = page.locator('[data-furnace-recipe="gold_bar"]');
  await expect(lockedRecipe).toHaveCount(0);

  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();
  const hideRecipes = page.locator("#setting-hide-locked-biome-recipe");
  await expect(hideRecipes).toBeChecked();
  await hideRecipes.uncheck();
  await page.locator("#more-open").click();

  // Opening More replaces the Workbench panel; restore the last Workbench page
  // before asserting its refreshed recipe list.
  await page.locator("#craft-open").click();
  await expect(page.locator("#furnace-workspace")).toBeVisible();
  await expect(lockedRecipe).toBeVisible();
  await expect(lockedRecipe).toBeDisabled();
  await expect(lockedRecipe).toHaveClass(/is-biome-locked/);
  await expect(lockedRecipe.locator("small").filter({ hasText: "Biome locked" })).toBeVisible();

  await page.reload();
  // The app restores the last open Workbench page during startup. Do not
  // toggle it again through openFurnace(), which would close the restored panel.
  await expect(page.locator("#furnace-workspace")).toBeVisible();
  await expect(lockedRecipe).toBeVisible();
  await expect(lockedRecipe).toBeDisabled();
});
