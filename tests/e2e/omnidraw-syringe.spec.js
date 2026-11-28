import { test, expect } from "@playwright/test";

const tundraSyringeSave = {
  version: 1,
  savedAt: Date.now(),
  currentBiomeId: "tundra",
  unlockedBiomeIds: ["plains", "tundra"],
  blockId: "ice_block",
  blockHp: 30,
  waterPuddle: true,
  waterPuddleType: "cold_water",
  inventoryCounts: { omnidraw_syringe: 1 },
  detachedItems: [],
  nextWorldItemId: 1,
  catalystBalance: 100,
  unlockedStations: [],
  craftedRecipes: [],
  equipment: { tool: [], sword: [], artifact: ["omnidraw_syringe"] },
};

test("Omnidraw Syringe remains available and can extract from multiple Tundra pools", async ({ page }) => {
  await page.addInitScript(save => {
    Math.random = () => 0.5;
    if (!localStorage.getItem("terra-beyond-game-save")) {
      localStorage.setItem("terra-beyond-game-save", JSON.stringify(save));
    }
  }, tundraSyringeSave);
  await page.goto("/");

  const puddle = page.locator("#water-puddle");
  await expect(puddle).toBeVisible();
  await expect(puddle).toHaveClass(/is-cold/);
  const syringe = page.locator('[data-artifact-use="omnidraw_syringe"]');
  await expect(syringe).toBeVisible();
  await expect(page.locator("#current-biome-label")).toHaveText("TUNDRA BIOME");
  await expect(page.locator("#block-name")).toHaveText("Ice Block");
  const didExtract = await page.evaluate(() => {
    const source = document.querySelector('[data-artifact-use="omnidraw_syringe"]');
    const puddleNode = document.querySelector("#water-puddle");
    if (!source || !puddleNode || puddleNode.hidden) return false;
    const sourceRect = source.getBoundingClientRect();
    const poolRect = puddleNode.getBoundingClientRect();
    const startX = sourceRect.left + sourceRect.width / 2;
    const startY = sourceRect.top + sourceRect.height / 2;
    const endX = poolRect.left + poolRect.width / 2;
    const endY = poolRect.top + poolRect.height / 2;
    source.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", clientX: startX, clientY: startY, buttons: 1 }));
    document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", clientX: endX, clientY: endY, buttons: 0 }));
    return true;
  });
  expect(didExtract).toBe(true);

  await expect(puddle).toBeHidden();
  await expect(page.locator("#helper-text")).toContainText("5 Cold Water");
  await page.locator("#inventory-open").click();
  await expect(page.locator('.liquid-inventory [data-item-id="cold_water"] .item-count')).toHaveText("5");
  await expect(page.locator('[data-artifact-use="omnidraw_syringe"]')).toHaveCount(1);
  await expect(page.locator("#artifact-hotbar")).toBeVisible();

  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.inventoryCounts.cold_water).toBe(5);
  expect(saved.inventoryCounts.omnidraw_syringe).toBe(1);
  saved.waterPuddle = true;
  saved.waterPuddleType = "cold_water";
  await page.evaluate(value => localStorage.setItem("terra-beyond-game-save", JSON.stringify(value)), saved);
  await page.reload();

  await expect(page.locator("#water-puddle")).toBeVisible();
  await expect(page.locator('[data-artifact-use="omnidraw_syringe"]')).toHaveCount(1);
  const extractedAgain = await page.evaluate(() => {
    const source = document.querySelector('[data-artifact-use="omnidraw_syringe"]');
    const puddleNode = document.querySelector("#water-puddle");
    if (!source || !puddleNode || puddleNode.hidden) return false;
    const sourceRect = source.getBoundingClientRect();
    const poolRect = puddleNode.getBoundingClientRect();
    source.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", clientX: sourceRect.left + sourceRect.width / 2, clientY: sourceRect.top + sourceRect.height / 2, buttons: 1 }));
    document.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, cancelable: true, pointerId: 1, pointerType: "mouse", clientX: poolRect.left + poolRect.width / 2, clientY: poolRect.top + poolRect.height / 2, buttons: 0 }));
    return true;
  });
  expect(extractedAgain).toBe(true);
  await expect(page.locator("#water-puddle")).toBeHidden();
  await page.locator("#inventory-open").click();
  await expect(page.locator('.liquid-inventory [data-item-id="cold_water"] .item-count')).toHaveText("10");
  await expect(page.locator('[data-artifact-use="omnidraw_syringe"]')).toHaveCount(1);
});
