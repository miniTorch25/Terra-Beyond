import { test, expect } from "./fixtures.js";

const baseSave = (overrides = {}) => ({
  version: 1,
  savedAt: Date.now(),
  currentBiomeId: "plains",
  unlockedBiomeIds: ["plains"],
  blockId: "grass",
  blockHp: 100,
  waterPuddle: true,
  waterPuddleType: "water",
  waterSourcePercent: 10,
  inventoryCounts: {},
  detachedItems: [],
  nextWorldItemId: 1,
  catalystBalance: 100,
  unlockedStations: [],
  craftedRecipes: [],
  equipment: {
    tool: [null, null, null],
    sword: [null, null, null],
    artifact: [null, null, null, null, null, null],
  },
  ...overrides,
});

test("Wood Bucket collects from anywhere in the full source area and keeps four of five uses after reload", async ({ page }) => {
  await page.addInitScript(({ save, fixedNow }) => {
    Math.random = () => 0.5;
    const NativeDate = Date;
    window.Date = class FrozenDate extends NativeDate {
      constructor(...args) { super(...(args.length ? args : [fixedNow])); }
      static now() { return fixedNow; }
    };
    if (!localStorage.getItem("terra-beyond-game-save")) {
      localStorage.setItem("terra-beyond-game-save", JSON.stringify(save));
    }
  }, {
    save: baseSave({
      inventoryCounts: { wood_bucket: 1 },
      equipment: { tool: [null, null, null], sword: [null, null, null], artifact: [null, null, null, null, null, "wood_bucket"] },
    }),
    fixedNow: Date.now(),
  });
  await page.goto("/");
  const bucket = page.locator('[data-artifact-use="wood_bucket"]');
  await expect(bucket).toBeVisible();
  const dragged = await page.evaluate(() => {
    const source = document.querySelector('[data-artifact-use="wood_bucket"]');
    const target = document.querySelector("#water-puddle");
    if (!source || !target || target.hidden) return false;
    const a = source.getBoundingClientRect();
    const b = target.getBoundingClientRect();
    const stageRect = document.querySelector(".block-stage")?.getBoundingClientRect();
    if (!stageRect) return false;
    const endX = stageRect.left + stageRect.width / 2;
    const endY = stageRect.bottom - stageRect.height * 0.24;
    if (endY >= b.top && endY <= b.bottom) return false;
    source.dispatchEvent(new PointerEvent("pointerdown", {
      bubbles: true, cancelable: true, pointerId: 8, pointerType: "mouse", buttons: 1,
      clientX: a.left + a.width / 2, clientY: a.top + a.height / 2,
    }));
    document.dispatchEvent(new PointerEvent("pointerup", {
      bubbles: true, cancelable: true, pointerId: 8, pointerType: "mouse", buttons: 0,
      clientX: endX, clientY: endY,
    }));
    return true;
  });
  expect(dragged).toBe(true);
  await expect(page.locator("#water-puddle")).toBeHidden();
  await expect(page.locator("#helper-text")).toContainText("Wood Bucket collected 3 Water");
  await expect(bucket).toBeEnabled();
  await expect(bucket.locator(".artifact-hotbar-count")).toHaveText("4/5");
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.inventoryCounts.water).toBe(3);
  expect(saved.waterSourcePercent).toBe(0);
  expect(saved.artifactAbilityState.wood_bucket.usesRemaining).toBe(4);
  expect(saved.artifactAbilityState.wood_bucket.cooldownEndsAt).toBeNull();
  expect(saved.equipment.artifact[5]).toBe("wood_bucket");
  await page.reload();
  await expect(page.locator('[data-artifact-use="wood_bucket"]')).toBeEnabled();
  await expect(page.locator('[data-artifact-use="wood_bucket"] .artifact-hotbar-count')).toHaveText("4/5");
});

test("Rock Hopper auto-collects a world item with ten seconds or less remaining from any Artifact slot", async ({ page }) => {
  await page.addInitScript(save => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(save));
  }, baseSave({
    waterPuddle: false,
    inventoryCounts: { rock_hopper: 1, wood_scrap: 0 },
    detachedItems: [{ instanceId: 1, itemId: "wood_scrap", stackCount: 2, expiresAt: Date.now() + 5_000 }],
    nextWorldItemId: 2,
    equipment: { tool: [null, null, null], sword: [null, null, null], artifact: [null, null, null, null, null, "rock_hopper"] },
  }));
  await page.goto("/");
  await expect.poll(async () => page.evaluate(() => {
    const cloud = JSON.parse(localStorage.getItem("__tb_e2e_firestore_user_save") || "null");
    const save = cloud?.gameProgress;
    return save ? { count: save.inventoryCounts.wood_scrap, detached: save.detachedItems.length } : null;
  })).toEqual({ count: 2, detached: 0 });
});

test("Rock Hopper instantly collects Water when it transforms into Cold Water", async ({ page }) => {
  await page.addInitScript(save => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(save));
  }, baseSave({
    currentBiomeId: "tundra",
    unlockedBiomeIds: ["plains", "tundra"],
    blockId: "ice_block",
    waterPuddle: false,
    inventoryCounts: { rock_hopper: 1, cold_water: 0 },
    detachedItems: [{
      instanceId: 1, itemId: "water", stackCount: 1, expiresAt: Date.now() + 30_000,
      placedAt: Date.now() - 12_000, placedBiomeId: "tundra",
    }],
    nextWorldItemId: 2,
    equipment: { tool: [null, null, null], sword: [null, null, null], artifact: [null, null, "rock_hopper", null, null, null] },
  }));
  await page.goto("/");
  await expect.poll(async () => page.evaluate(() => {
    const cloud = JSON.parse(localStorage.getItem("__tb_e2e_firestore_user_save") || "null");
    const save = cloud?.gameProgress;
    return save ? { coldWater: save.inventoryCounts.cold_water, detached: save.detachedItems.length } : null;
  })).toEqual({ coldWater: 1, detached: 0 });
});
