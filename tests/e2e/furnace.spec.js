import { test, expect } from "@playwright/test";

async function seedUnlockedFurnace(page) {
  await page.addInitScript(() => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify({
      version: 1,
      savedAt: Date.now(),
      currentBiomeId: "cave",
      unlockedBiomeIds: ["plains", "cave"],
      blockId: "stone_block",
      blockHp: 15,
      inventoryCounts: { raw_copper: 1, wood_scrap: 10, item_grass: 1, cobble_rock: 1 },
      detachedItems: [],
      nextWorldItemId: 1,
      catalystBalance: 100,
      unlockedStations: ["crafting_table", "furnace"],
      craftedRecipes: [],
      equipment: {},
      furnaceState: { inputs: [], fuels: [], progressSeconds: 0, fuelRemainingSeconds: 0 }
    }));
  });
}

test("Furnace displays five input slots with the last three locked and three fuel slots", async ({ page }) => {
  await seedUnlockedFurnace(page);
  await page.goto("/");
  await page.locator("#craft-open").click();
  await page.locator('#craft-panel [data-station="furnace"]').click();
  await expect(page.locator("#furnace-workspace")).toBeVisible();
  await expect(page.locator("#furnace-inputs [data-furnace-slot]")).toHaveCount(5);
  await expect(page.locator('#furnace-inputs [data-furnace-slot="input"]').nth(0)).toBeEnabled();
  await expect(page.locator('#furnace-inputs [data-furnace-slot="input"]').nth(1)).toBeEnabled();
  await expect(page.locator('#furnace-inputs [data-furnace-slot="input"]').nth(2)).toBeDisabled();
  await expect(page.locator("#furnace-fuels [data-furnace-slot]")).toHaveCount(3);
});

test("Furnace defaults to the lower half of the screen", async ({ page }) => {
  await seedUnlockedFurnace(page);
  await page.goto("/");
  await page.locator("#craft-open").click();
  await page.locator('#craft-panel [data-station="furnace"]').click();
  await expect(page.locator("#furnace-panel")).toHaveClass(/is-half/);
  await expect(page.locator("#furnace-panel")).toHaveClass(/is-bottom/);
  const layout = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-panel-layouts") || "{}"));
  expect(layout.furnace).toMatchObject({ half: true, position: "bottom" });
});

test("Inventory and Furnace can remain open together in separate halves", async ({ page }) => {
  await seedUnlockedFurnace(page);
  await page.goto("/");
  await page.locator("#craft-open").click();
  await page.locator('#craft-panel [data-station="furnace"]').click();
  await page.locator("#inventory-open").click();

  await expect(page.locator("#inventory-panel")).toBeVisible();
  await expect(page.locator("#furnace-panel")).toBeVisible();
  await expect(page.locator("#inventory-panel")).toHaveClass(/is-half/);
  await expect(page.locator("#inventory-panel")).toHaveClass(/is-top/);
  await expect(page.locator("#furnace-panel")).toHaveClass(/is-half/);
  await expect(page.locator("#furnace-panel")).toHaveClass(/is-bottom/);
});

test("Inventory item selection loads a Furnace slot and smelts one raw ore after 20 seconds", async ({ page }) => {
  await page.clock.install();
  await seedUnlockedFurnace(page);
  await page.goto("/");
  await page.locator("#craft-open").click();
  await page.locator('#craft-panel [data-station="furnace"]').click();

  await page.locator("#inventory-open").click();
  await expect(page.locator("#inventory-panel")).toBeVisible();
  await expect(page.locator("#furnace-panel")).toBeVisible();
  await page.locator('[data-item-id="raw_copper"] .inventory-item-button').click();
  await expect(page.locator("#inventory-panel")).toBeVisible();
  await expect(page.locator("#furnace-panel")).toBeVisible();
  await expect(page.locator("#furnace-workspace")).toBeVisible();
  await page.locator('#furnace-inputs [data-furnace-slot="input"][data-slot-index="0"]').click();

  await page.locator('[data-item-id="wood_scrap"] .inventory-item-button').click();
  await expect(page.locator("#inventory-panel")).toBeVisible();
  await expect(page.locator("#furnace-panel")).toBeVisible();
  await page.locator('#furnace-fuels [data-furnace-slot="fuel"][data-slot-index="0"]').click();

  await expect(page.locator('#furnace-inputs [data-furnace-slot="input"][data-slot-index="0"]')).toContainText("×1");
  await page.clock.fastForward(20000);
  await expect(page.locator("#toast-drop-log .toast-smelt-entry")).toHaveCount(1);
  await expect(page.locator("#toast-drop-log .toast-smelt-item small")).toHaveText("A +1");
  await expect(page.locator('#furnace-inputs [data-furnace-slot="input"][data-slot-index="0"]')).toContainText("+");
  await expect(page.locator('#furnace-fuels [data-furnace-slot="fuel"][data-slot-index="0"]')).toContainText("+");
});
