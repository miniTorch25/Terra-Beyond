import { test, expect } from "./fixtures.js";

test("mining drops show a compact icon log and expire after five seconds", async ({ page }) => {
  await page.clock.install();
  await page.addInitScript(() => { Math.random = () => 0.3; });
  await page.goto("/");
  for (let i = 0; i < 5; i += 1) await page.locator("#mine-button").click();

  const log = page.locator("#toast-drop-log .toast-drop-entry");
  await expect(log).toHaveCount(1);
  await expect(log.locator(".toast-drop-amount")).toHaveText("+1");
  await expect(log.locator("img")).toHaveAttribute("src", /item_grass\.png$/);
  await expect(log).toBeVisible();

  await page.clock.fastForward(5000);
  await expect(log).toHaveCount(0);
});

test("warning notifications are capped at three and expire after five seconds", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await page.locator("#craft-open").click();
  const unlockButton = page.locator("#crafting-table-unlock");
  for (let i = 0; i < 4; i += 1) await unlockButton.click();
  const notices = page.locator("#toast-notifications .toast-notice");
  await expect(notices).toHaveCount(3);
  await expect(notices.last()).toContainText("Not enough materials");
  await expect(notices.last()).toHaveClass(/toast-notice--warning/);

  await page.clock.fastForward(5000);
  await expect(notices).toHaveCount(0);
});

test("locked biome details mark missing materials and disable Confirm", async ({ page }) => {
  await page.goto("/");
  await page.locator("#map-open").click();
  const unlock = page.locator('[data-biome-visit="tundra"]');
  await expect(unlock).toBeEnabled();
  await unlock.click();
  const costs = page.locator("#biome-unlock-costs .biome-unlock-cost-row");
  await expect(costs).toHaveCount(5);
  for (const cost of await costs.all()) await expect(cost).toHaveClass(/is-insufficient/);
  await expect(costs.nth(4)).toContainText("Emerald");
  await expect(costs.nth(4)).toContainText("10");
  await expect(page.locator("#biome-unlock-confirm")).toBeDisabled();
  await expect(page.locator("#toast-notifications .toast-notice")).toHaveCount(0);
});

test("attempting an unavailable craft shows yellow resource advice", async ({ page }) => {
  await page.goto("/");
  await page.locator("#craft-open").click();
  // This test injects a synthetic recipe button, so expose the recipe scroller
  // without leaving the locked-station card competing for the same flex space.
  await page.locator("#crafting-table-locked").evaluate((card) => { card.hidden = true; });
  await page.locator("#workbench-crafting").evaluate((panel) => { panel.hidden = false; });
  await page.locator("#workbench-recipes").evaluate((container) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "recipe-card-action";
    button.dataset.recipeCraft = "sharp_stone";
    button.dataset.craftAmount = "1";
    button.textContent = "Sharp Stone";
    container.append(button);
  });
  await page.locator('[data-recipe-craft="sharp_stone"]').click();
  const notice = page.locator("#toast-notifications .toast-notice").last();
  await expect(notice).toHaveText("Gather the required resources before crafting this item.");
  await expect(notice).toHaveClass(/toast-notice--warning/);
});
test("many matching drops automatically combine instead of filling the ground with separate items", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.3; });
  await page.goto("/");
  const mine = page.locator("#mine-button");
  for (let i = 0; i < 165; i += 1) await mine.click();
  await page.locator("#inventory-open").click();
  const grass = page.locator('.inventory-slot[data-item-id="item_grass"] .inventory-item-button');
  for (let i = 0; i < 33; i += 1) await grass.click();
  await expect(page.locator(".world-item")).toHaveCount(1);
  await expect(page.locator(".world-item-stack")).toHaveText("x33");
  await expect(page.locator("#toast-notifications .toast-notice")).toHaveCount(0);
});


test("successful Item, Tool, and Artifact crafts appear in the Drop Toast", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify({
      version: 1,
      savedAt: Date.now(),
      currentBiomeId: "cave",
      unlockedBiomeIds: ["plains", "cave"],
      blockId: "stone_block",
      blockHp: 15,
      inventoryCounts: {
        raw_copper: 4,
        coal: 5,
        cobble_rock: 2,
        oak_planks: 13,
        item_grass: 16
      },
      detachedItems: [],
      nextWorldItemId: 1,
      catalystBalance: 100,
      unlockedStations: ["crafting_table"],
      craftedRecipes: [],
      equipment: {},
      furnaceState: { inputs: [], fuels: [], progressSeconds: 0, fuelRemainingSeconds: 0 }
    }));
  });
  await page.goto("/");
  await page.locator("#craft-open").click();
  await page.locator("#craft-panel [data-workbench-menu-toggle]").click();
  await page.locator('#workbench-page-menu [data-workbench-page="crafting_table"]').click();

  const drops = page.locator("#toast-drop-log .toast-drop-entry");

  await page.locator('.recipe-card-action[data-recipe-craft="copper_bar"]').click();
  await expect(drops).toHaveCount(1);
  await expect(drops.last().locator(".toast-drop-amount")).toHaveText("+1");
  await expect(drops.last().locator("img")).toHaveAttribute("src", /copper_bar\.png$/);

  await page.locator('[data-craft-category="tool"]').click();
  await page.locator('.recipe-card-action[data-recipe-craft="sharp_stone"]').click();
  await expect(drops).toHaveCount(2);
  await expect(drops.last().locator("img")).toHaveAttribute("src", /sharp_stone\.png$/);

  await page.locator('[data-craft-category="artifact"]').click();
  await page.locator('.recipe-card-action[data-recipe-craft="wood_bucket"]').click();
  await expect(drops).toHaveCount(3);
  await expect(drops.last().locator("img")).toHaveAttribute("src", /wood_bucket\.png$/);
});

test("crafted item Drop Toast respects the Show Drop Notifications setting", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("terra-beyond-settings", JSON.stringify({ showDropNotifications: false }));
    localStorage.setItem("terra-beyond-game-save", JSON.stringify({
      version: 1,
      savedAt: Date.now(),
      currentBiomeId: "plains",
      unlockedBiomeIds: ["plains"],
      blockId: "grass",
      blockHp: 5,
      inventoryCounts: { cobble_rock: 2 },
      detachedItems: [],
      nextWorldItemId: 1,
      catalystBalance: 100,
      unlockedStations: ["crafting_table"],
      craftedRecipes: [],
      equipment: {},
      furnaceState: { inputs: [], fuels: [], progressSeconds: 0, fuelRemainingSeconds: 0 }
    }));
  });
  await page.goto("/");
  await page.locator("#craft-open").click();
  await page.locator("#craft-panel [data-workbench-menu-toggle]").click();
  await page.locator('#workbench-page-menu [data-workbench-page="crafting_table"]').click();
  await page.locator('[data-craft-category="tool"]').click();
  await page.locator('.recipe-card-action[data-recipe-craft="sharp_stone"]').click();
  await expect(page.locator("#toast-drop-log .toast-drop-entry")).toHaveCount(0);
});
