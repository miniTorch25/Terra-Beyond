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

test("Inventory selection transfers up to 20 items per click for both ores and fuel", async ({ page }) => {
  await seedUnlockedFurnace(page);
  await page.addInitScript(() => {
    const save = JSON.parse(localStorage.getItem("terra-beyond-game-save"));
    save.inventoryCounts.raw_copper = 45;
    save.inventoryCounts.coal = 23;
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(save));
  });
  await page.goto("/");
  await page.locator("#craft-open").click();
  await page.locator('#craft-panel [data-station="furnace"]').click();
  await page.locator("#inventory-open").click();

  await page.locator('[data-item-id="raw_copper"] .inventory-item-button').click();
  await page.locator('#furnace-inputs [data-slot-index="0"]').click();
  await expect(page.locator('#furnace-inputs [data-slot-index="0"]')).toContainText("×20");
  await page.locator('[data-item-id="raw_copper"] .inventory-item-button').click();
  await page.locator('#furnace-inputs [data-slot-index="1"]').click();
  await expect(page.locator('#furnace-inputs [data-slot-index="1"]')).toContainText("×20");
  await expect(page.locator('[data-item-id="raw_copper"] .item-count')).toHaveText("5");

  await page.locator('[data-item-id="coal"] .inventory-item-button').click();
  await page.locator('#furnace-fuels [data-slot-index="0"]').click();
  await expect(page.locator('#furnace-fuels [data-slot-index="0"]')).toContainText("×20");
  await page.locator('[data-item-id="coal"] .inventory-item-button').click();
  await page.locator('#furnace-fuels [data-slot-index="1"]').click();
  await expect(page.locator('#furnace-fuels [data-slot-index="1"]')).toContainText("×3");
  await expect(page.locator('[data-item-id="coal"] .item-count')).toHaveText("0");
});

test("Dropped ore and fuel stacks can be dragged into Furnace slots in batches of 20", async ({ page }) => {
  await seedUnlockedFurnace(page);
  await page.addInitScript(() => {
    const save = JSON.parse(localStorage.getItem("terra-beyond-game-save"));
    save.detachedItems = [
      { instanceId: 10, itemId: "raw_iron", stackCount: 25, expiresAt: Date.now() + 90000 },
      { instanceId: 11, itemId: "coal", stackCount: 22, expiresAt: Date.now() + 90000 }
    ];
    save.nextWorldItemId = 12;
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(save));
  });
  await page.goto("/");
  await page.locator("#craft-open").click();
  await page.locator('#craft-panel [data-station="furnace"]').click();

  const ore = page.locator('[data-world-item-id="10"]');
  await expect(ore).toBeVisible();
  await ore.dragTo(page.locator('#furnace-inputs [data-slot-index="0"]'));
  await expect(page.locator('#furnace-inputs [data-slot-index="0"]')).toContainText("×20");
  await expect(ore).toContainText("x5");
  await ore.dragTo(page.locator('#furnace-inputs [data-slot-index="1"]'));
  await expect(page.locator('#furnace-inputs [data-slot-index="1"]')).toContainText("×5");
  await expect(ore).toHaveCount(0);

  const fuel = page.locator('[data-world-item-id="11"]');
  await fuel.dragTo(page.locator('#furnace-fuels [data-slot-index="0"]'));
  await expect(page.locator('#furnace-fuels [data-slot-index="0"]')).toContainText("×20");
  await expect(fuel).toContainText("x2");
  await fuel.dragTo(page.locator('#furnace-fuels [data-slot-index="1"]'));
  await expect(page.locator('#furnace-fuels [data-slot-index="1"]')).toContainText("×2");
  await expect(fuel).toHaveCount(0);
});
