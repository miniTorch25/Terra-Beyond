import { test, expect } from "@playwright/test";

test("More settings persist and control mining feedback, drops, and damage overlay", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.3; });
  await page.goto("/");
  await page.locator("#more-open").click();

  await page.locator("#setting-mining-feedback").uncheck();
  await page.locator("#setting-drop-notifications").uncheck();
  await page.locator("#setting-damage-overlay").uncheck();
  await page.locator("#more-open").click();
  await page.locator("#mine-button").click();

  await expect(page.locator("#hp-current")).toHaveText("4");
  await expect(page.locator("#helper-text")).toHaveText("Each click deals 1 damage.");
  await expect(page.locator("#damage-image")).toBeHidden();

  for (let hit = 0; hit < 4; hit += 1) await page.locator("#mine-button").click();
  await expect(page.locator("#toast-drop-log .toast-drop-entry")).toHaveCount(0);

  await page.reload();
  await page.locator("#more-open").click();
  await expect(page.locator("#setting-mining-feedback")).not.toBeChecked();
  await expect(page.locator("#setting-drop-notifications")).not.toBeChecked();
  await expect(page.locator("#setting-damage-overlay")).not.toBeChecked();
});

test("reset progress requires confirmation and starts a fresh run without changing preferences", async ({ page }) => {
  await page.addInitScript(() => { Math.random = () => 0.3; });
  await page.goto("/");
  await page.locator("#mine-button").click();
  await expect(page.locator("#hp-current")).toHaveText("4");

  await page.locator("#more-open").click();
  await page.locator("#delete-game-data").click();
  await expect(page.locator("#reset-data-overlay")).toBeVisible();
  await page.locator("#reset-data-cancel").click();
  await expect(page.locator("#hp-current")).toHaveText("4");

  await page.locator("#delete-game-data").click();
  await page.locator("#reset-data-confirm").click();
  await expect(page.locator("#reset-data-overlay")).toBeHidden();
  await expect(page.locator("#hp-current")).toHaveText("5");
  await expect(page.locator("#block-name")).toHaveText("Grass");
  await expect(page.locator("#current-biome-label")).toHaveText("PLAINS BIOME");
  await expect(page.locator("#more-panel")).toBeHidden();
});

test("Always Show Artifacts reveals locked-biome artifacts and persists", async ({ page }) => {
  await page.goto("/");
  await page.locator("#inventory-open").click();
  await page.locator('[data-category="artifact"]').click();
  await expect(page.locator('[data-biome-drawer="deep_caverns"]')).toBeVisible();
  await expect(page.locator('.inventory-slot[data-item-id="omnidraw_syringe"]')).toBeVisible();

  await page.locator("#more-open").click();
  await expect(page.locator("#setting-always-show-artifacts")).toBeChecked();
  await page.locator("#setting-always-show-artifacts").uncheck();
  await page.locator("#more-open").click();
  await page.locator("#inventory-open").click();
  await page.locator('[data-category="artifact"]').click();
  await expect(page.locator('[data-biome-drawer="deep_caverns"]')).toHaveCount(0);

  await page.locator("#more-open").click();
  await expect(page.locator("#setting-always-show-artifacts")).not.toBeChecked();
  await page.reload();
  await page.locator("#more-open").click();
  await expect(page.locator("#setting-always-show-artifacts")).not.toBeChecked();
});

test("More can restore the default panel layout", async ({ page }) => {
  await page.goto("/");
  await page.locator("#more-open").click();
  await page.locator('[data-ui-position="more"]').click();
  await expect(page.locator("#more-panel")).toHaveClass(/is-top/);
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
  await protection.check();
  await page.locator("#more-open").click();
  await expect(mineButton).toBeDisabled();

  await page.locator("#more-open").click();
  await protection.uncheck();
  await page.locator("#more-open").click();
  await expect(mineButton).toBeEnabled();
  for (let hit = 0; hit < 5; hit += 1) await mineButton.click();
  await expect(page.locator(".water-puddle")).toBeHidden();
});

test("Preserve Liquid Sources is off by default on a fresh install", async ({ page }) => {
  await page.goto("/");
  await page.locator("#more-open").click();
  await expect(page.locator("#setting-liquid-protection")).not.toBeChecked();
});
