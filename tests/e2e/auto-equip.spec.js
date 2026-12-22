import { test, expect } from "./fixtures.js";

test("Auto Equip preferences stay OFF by default and choose the strongest owned equipment when enabled", async ({ page }) => {
  const save = {
    version: 1,
    savedAt: Date.now(),
    currentBiomeId: "plains",
    unlockedBiomeIds: ["plains"],
    blockId: "grass",
    blockHp: 5,
    inventoryCounts: {
      iron_pick: 1,
      diamond_pick: 1,
      iron_sword: 1,
      diamond_sword: 1
    },
    detachedItems: [],
    nextWorldItemId: 1,
    catalystBalance: 100,
    prestigeLevel: 1,
    skillTreePoints: 0,
    skillTree: {
      version: 3,
      levels: { c_auto_tool_equip: 1, c_auto_sword_equip: 1 },
      paidCosts: { c_auto_tool_equip: [5], c_auto_sword_equip: [5] }
    },
    skillPointSources: { prestige: 10, encyclopedia: 0, biomeUnlock: 0, recovered: 0 },
    workbenchUnlockPolicyVersion: 2,
    unlockedStations: ["furnace"],
    craftedRecipes: [],
    furnaceState: null,
    equipment: {
      tool: ["iron_pick", null, null],
      sword: ["iron_sword", null, null],
      artifact: []
    }
  };
  await page.addInitScript(initialSave => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(initialSave));
  }, save);
  await page.goto("/");
  await page.locator("#gear-open").click();

  const gear = page.locator("#gear-auto-equip");
  const autoTool = gear.locator('[data-auto-equip-toggle="autoToolEquip"]');
  const autoSword = gear.locator('[data-auto-equip-toggle="autoSwordEquip"]');
  await expect(autoTool).toHaveText("OFF");
  await expect(autoSword).toHaveText("OFF");
  await expect(autoTool).toHaveAttribute("aria-pressed", "false");
  await expect(autoSword).toHaveAttribute("aria-pressed", "false");

  await autoTool.click();
  let stored = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(stored.equipment.tool[0]).toBe("diamond_pick");
  let settings = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-settings")));
  expect(settings.autoToolEquip).toBe(true);
  await expect(autoTool).toHaveText("ON");

  await autoSword.click();
  stored = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(stored.equipment.sword[0]).toBe("diamond_sword");
  settings = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-settings")));
  expect(settings.autoToolEquip).toBe(true);
  expect(settings.autoSwordEquip).toBe(true);
  await expect(autoSword).toHaveText("ON");
});


test("Auto Tool Equip recognizes Sharp Stone as an equipable Tool", async ({ page }) => {
  const save = {
    version: 1,
    savedAt: Date.now(),
    currentBiomeId: "plains",
    unlockedBiomeIds: ["plains"],
    blockId: "grass",
    blockHp: 5,
    inventoryCounts: { sharp_stone: 1 },
    detachedItems: [],
    nextWorldItemId: 1,
    catalystBalance: 100,
    prestigeLevel: 1,
    skillTreePoints: 0,
    skillTree: {
      version: 3,
      levels: { c_auto_tool_equip: 1 },
      paidCosts: { c_auto_tool_equip: [5] }
    },
    skillPointSources: { prestige: 10, encyclopedia: 0, biomeUnlock: 0, recovered: 0 },
    unlockedStations: [],
    craftedRecipes: [],
    equipment: {
      tool: [null, null, null],
      sword: [null, null, null],
      artifact: []
    }
  };
  await page.addInitScript(initialSave => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(initialSave));
  }, save);
  await page.goto("/");
  await page.locator("#gear-open").click();

  const autoTool = page.locator('#gear-auto-equip [data-auto-equip-toggle="autoToolEquip"]');
  await expect(autoTool).toHaveText("OFF");
  await autoTool.click();

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(stored.equipment.tool[0]).toBe("sharp_stone");
  await expect(autoTool).toHaveText("ON");
});
