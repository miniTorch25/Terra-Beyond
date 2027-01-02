import { test, expect, navigateToCategory } from "./fixtures.js";

test("More settings persist and control mining feedback, drops, and damage overlay", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.3; });
  await page.goto("/");
  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();

  await page.locator("#setting-mining-feedback").uncheck();
  await page.locator("#setting-drop-notifications").uncheck();
  const discoverySetting = page.locator("#setting-discovery-toast");
  await expect(discoverySetting).toBeChecked();
  await discoverySetting.uncheck();
  await page.locator("#setting-damage-overlay").uncheck();
  await page.locator("#more-open").click();
  await page.locator("#mine-button").click();

  await expect(page.locator("#hp-current")).toHaveText("4");
  await expect(page.locator("#helper-text")).toHaveText("One tap, one tiny geological disagreement.");
  await expect(page.locator("#damage-image")).toBeHidden();

  for (let hit = 0; hit < 4; hit += 1) await page.locator("#mine-button").click();
  await expect(page.locator("#toast-drop-log .toast-drop-entry")).toHaveCount(0);
  await expect(page.locator("#toast-encyclopedia-discoveries .toast-encyclopedia-unlock")).toHaveCount(0);

  await page.reload();
  await page.locator("#more-open").click();
  await expect(page.locator("#setting-mining-feedback")).not.toBeChecked();
  await expect(page.locator("#setting-drop-notifications")).not.toBeChecked();
  await expect(page.locator("#setting-discovery-toast")).not.toBeChecked();
  await expect(page.locator("#setting-damage-overlay")).not.toBeChecked();
});


test("Always Show Artifacts reveals locked-biome artifacts and persists", async ({ page }) => {
  await page.goto("/");
  await page.locator("#inventory-open").click();
  await navigateToCategory(page, "artifact");
  await expect(page.locator(".artifact-inventory .inventory-slot")).toHaveCount(9);
  await expect(page.locator('.inventory-slot[data-item-id="omnidraw_syringe"]')).toBeVisible();

  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();
  await expect(page.locator("#setting-always-show-artifacts")).toBeChecked();
  await page.locator("#setting-always-show-artifacts").uncheck();
  await page.locator("#more-open").click();
  // Inventory remains open underneath More in the default split layout.
  await navigateToCategory(page, "artifact");
  await expect(page.locator(".artifact-inventory .inventory-slot")).toHaveCount(4);
  await expect(page.locator('.inventory-slot[data-item-id="omnidraw_syringe"]')).toHaveCount(0);

  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();
  await expect(page.locator("#setting-always-show-artifacts")).not.toBeChecked();
  await page.reload();
  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();
  await expect(page.locator("#setting-always-show-artifacts")).not.toBeChecked();
});

test("More can restore the default panel layout", async ({ page }) => {
  await page.goto("/");
  await page.locator("#more-open").click();
  await page.locator('[data-ui-position="more"]').click();
  await expect(page.locator("#more-panel")).toHaveClass(/is-top/);
  await page.locator("#more-option-settings").click();
  await page.locator("#reset-panel-layouts").click();
  await expect(page.locator("#more-panel")).toHaveClass(/is-bottom/);
});

test("liquid source protection is off by default and can be enabled manually", async ({ page }) => {
  await page.addInitScript(() => {
    const rolls = [0, 0, 0.5];
    Math.random = () => rolls.length ? rolls.shift() : 0.5;
  });
  await page.goto("/");
  const mineButton = page.locator("#mine-button");
  const protection = page.locator("#setting-liquid-protection");
  await expect(mineButton).toBeEnabled();
  await expect(protection).not.toBeChecked();
  await expect(page.locator(".water-puddle")).toBeVisible();

  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();
  await protection.check();
  await page.locator("#more-open").click();
  await expect(mineButton).toBeDisabled();

  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();
  await protection.uncheck();
  await page.locator("#more-open").click();
  await expect(mineButton).toBeEnabled();
  for (let hit = 0; hit < 5; hit += 1) await mineButton.click();
  await expect(page.locator(".water-puddle")).toBeHidden();
});

test("Preserve Liquid Sources is off by default on a fresh install", async ({ page }) => {
  await page.goto("/");
  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();
  await expect(page.locator("#setting-liquid-protection")).not.toBeChecked();
});

test("More menu keeps Google Account save and removes Backup and Delete actions", async ({ page }) => {
  await page.goto("/");
  await page.locator("#more-open").click();
  await expect(page.locator("#more-title")).toHaveText("More");
  await expect(page.locator("#more-menu")).toBeVisible();
  const optionColumns = await page.locator("#more-menu .more-option-list").evaluate(element => getComputedStyle(element).gridTemplateColumns.trim().split(/\s+/).length);
  expect(optionColumns).toBe(2);
  await expect(page.locator("#more-menu .more-option-copy small")).toHaveCount(0);
  await expect(page.locator("#more-menu .more-option")).toHaveCount(5);
  await expect(page.locator("#more-option-account")).toBeVisible();
  await expect(page.locator("#more-option-backup")).toHaveCount(0);
  await expect(page.locator("#more-option-quest")).toHaveCount(0);
  await expect(page.locator("#more-option-achievement")).toHaveCount(0);
  for (const id of ["code-entry", "language"]) {
    await expect(page.locator("#more-option-" + id)).toBeDisabled();
    await expect(page.locator("#more-option-" + id)).toContainText("Coming Soon");
  }

  // Player Menu is hidden while a navigation panel is open, so close More first.
  await page.locator("#more-open").click();
  await expect(page.locator("#menu-drawer-toggle")).toBeVisible();
  await page.locator("#menu-drawer-toggle").click();
  await expect(page.locator("#drawer-quest > summary")).toContainText("Quest");
  await expect(page.locator("#drawer-achievement > summary")).toContainText("Achievement");
  await expect(page.locator("#drawer-achievement .inventory-coming-soon")).toContainText("Coming Soon");
  await page.locator("#menu-drawer-toggle").click();

  await page.locator("#more-open").click();
  await expect(page.locator("#more-title")).toHaveText("More");
  await page.locator("#more-option-settings").click();
  await expect(page.locator("#more-title")).toHaveText("Setting");
  await expect(page.locator("#setting-mining-feedback")).toBeVisible();
  await page.locator("#more-back").click();
  await page.locator("#more-option-account").click();
  await expect(page.locator("#more-title")).toHaveText("Google Account");
  await expect(page.locator("[data-manual-save]")).toHaveCount(3);
  await expect(page.locator("[data-manual-load]")).toHaveCount(3);
  await expect(page.locator("#save-game-now")).toHaveCount(0);
  await expect(page.locator("#download-game-backup")).toHaveCount(0);
  await expect(page.locator("#restore-game-backup")).toHaveCount(0);
  await expect(page.locator("#delete-game-data")).toHaveCount(0);
});


test("Hide Locked Biome Items is enabled by default and reveals locked inventories when disabled", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify({
      version:1,savedAt:Date.now(),currentBiomeId:"plains",unlockedBiomeIds:["plains"],
      blockId:"grass",blockHp:5,inventoryCounts:{},detachedItems:[],nextWorldItemId:1,catalystBalance:100,
      unlockedStations:[],craftedRecipes:[],equipment:{},
      furnaceState:{inputs:[],fuels:[],progressSeconds:0,fuelRemainingSeconds:0}
    }));
  });
  await page.goto("/");
  await page.locator("#inventory-open").click();
  const tundra = page.locator('[data-biome-drawer="tundra"]');
  await expect(tundra).toHaveCount(0);

  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();
  const hideItems = page.locator("#setting-hide-locked-biome-items");
  await expect(hideItems).toBeChecked();
  await expect(page.locator("#setting-hide-locked-biome-recipe")).toBeChecked();
  await hideItems.uncheck();
  await page.locator("#more-open").click();

  await expect(tundra).toBeVisible();
  await expect(tundra).toHaveAttribute("data-locked", "true");
  await expect(tundra).toContainText("LOCKED");
  await expect(page.locator('[data-biome-drawer="jungle"] .inventory-slot[data-item-id="peat"]')).toBeVisible();

  await page.reload();
  await page.locator("#inventory-open").click();
  await expect(page.locator('[data-biome-drawer="tundra"]')).toBeVisible();
  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();
  await expect(page.locator("#setting-hide-locked-biome-items")).not.toBeChecked();
  await expect(page.locator("#setting-hide-locked-biome-recipe")).toBeChecked();
});

test("Hide Locked Biome Recipe previews locked recipes but does not allow crafting them", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify({
      version:1,savedAt:Date.now(),currentBiomeId:"plains",unlockedBiomeIds:["plains"],
      blockId:"grass",blockHp:5,inventoryCounts:{ice_shard:12,spruce_wood:6,item_grass:12},detachedItems:[],nextWorldItemId:1,catalystBalance:100,
      unlockedStations:["crafting_table"],craftedRecipes:[],equipment:{},
      furnaceState:{inputs:[],fuels:[],progressSeconds:0,fuelRemainingSeconds:0}
    }));
  });
  await page.goto("/");
  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();
  const hideRecipes = page.locator("#setting-hide-locked-biome-recipe");
  await expect(hideRecipes).toBeChecked();
  await expect(page.locator("#setting-hide-locked-biome-items")).toBeChecked();
  await page.locator("#more-open").click();

  await page.locator("#craft-open").click();
  await page.locator("#craft-panel [data-workbench-menu-toggle]").click();
  await page.locator('#workbench-page-menu [data-workbench-page="crafting_table"]').click();
  await page.locator('[data-craft-category="tool"]').click();
  const lockedRecipe = page.locator('.recipe-card[data-recipe="ice_pick"]');
  await expect(lockedRecipe).toHaveCount(0);

  await page.locator("#craft-open").click();
  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();
  await hideRecipes.uncheck();
  await expect(page.locator("#setting-hide-locked-biome-items")).toBeChecked();
  await page.locator("#more-open").click();

  await page.locator("#craft-open").click();
  await expect(page.locator("#workbench-crafting")).toBeVisible();
  await page.locator('[data-craft-category="tool"]').click();
  await expect(lockedRecipe).toBeVisible();
  await expect(lockedRecipe.locator(".recipe-card-action")).toBeDisabled();
  await expect(lockedRecipe.locator(".recipe-info-button")).toBeVisible();
  await lockedRecipe.locator(".recipe-info-button").click();
  await expect(page.locator("#recipe-detail-overlay")).toBeVisible();
  await expect(page.locator("#recipe-detail-name")).toHaveText("Ice Pick");
  await expect(page.locator("#recipe-detail-status")).toHaveText("Biome locked");
  await expect(page.locator("#recipe-detail-craft")).toBeDisabled();
  await page.locator("#recipe-detail-close").click();

  await page.reload();
  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();
  await expect(page.locator("#setting-hide-locked-biome-recipe")).not.toBeChecked();
  await expect(page.locator("#setting-hide-locked-biome-items")).toBeChecked();
});


test("Liquid Source background size and vertical position adjust by percentage and persist", async ({ page }) => {
  await page.addInitScript(() => {
    const rolls = [0, 0, 0.5];
    Math.random = () => rolls.length ? rolls.shift() : 0.5;
  });
  await page.goto("/");
  const puddle = page.locator(".water-puddle");
  await expect(puddle).toBeVisible();
  await expect(puddle).toHaveCSS("--liquid-source-height", "4.8%");

  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();

  const height = page.locator("#setting-liquid-source-height");
  const offset = page.locator("#setting-liquid-source-offset");
  await expect(height).toHaveValue("48");
  await expect(offset).toHaveValue("0");

  await height.evaluate(input => { input.value = "72"; input.dispatchEvent(new Event("input", { bubbles: true })); input.dispatchEvent(new Event("change", { bubbles: true })); });
  await expect(page.locator("#setting-liquid-source-height-value")).toHaveText("72%");
  await expect(puddle).toHaveCSS("--liquid-source-height", "7.2%");

  await offset.evaluate(input => { input.value = "15"; input.dispatchEvent(new Event("input", { bubbles: true })); input.dispatchEvent(new Event("change", { bubbles: true })); });
  await expect(page.locator("#setting-liquid-source-offset-value")).toHaveText("+15%");
  await expect(puddle).toHaveCSS("--liquid-source-offset", "15%");

  await offset.evaluate(input => { input.value = "-12"; input.dispatchEvent(new Event("input", { bubbles: true })); input.dispatchEvent(new Event("change", { bubbles: true })); });
  await expect(page.locator("#setting-liquid-source-offset-value")).toHaveText("-12%");
  await expect(puddle).toHaveCSS("--liquid-source-offset", "-12%");

  await page.locator("#more-open").click();
  await page.reload();
  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();
  await expect(height).toHaveValue("72");
  await expect(offset).toHaveValue("-12");
  await expect(puddle).toHaveCSS("--liquid-source-height", "7.2%");
  await expect(puddle).toHaveCSS("--liquid-source-offset", "-12%");
});


test("Cloud Save interval offers four choices, defaults to one minute, and persists", async ({ page }) => {
  await page.goto("/");
  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();

  const interval = page.locator("#setting-cloud-save-interval");
  await expect(interval).toHaveValue("1");
  await expect(interval.locator("option")).toHaveCount(4);
  expect(await interval.locator("option").evaluateAll(options => options.map(option => option.value)))
    .toEqual(["1", "3", "5", "15"]);

  await interval.selectOption("15");
  await expect.poll(() => page.evaluate(() => JSON.parse(
    localStorage.getItem("terra-beyond-settings")
  ).cloudSaveIntervalMinutes)).toBe(15);

  await page.reload();
  await page.locator("#more-open").click();
  await page.locator("#more-option-settings").click();
  await expect(page.locator("#setting-cloud-save-interval")).toHaveValue("15");
});
