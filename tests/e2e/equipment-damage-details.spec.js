async function unlockTundra(page) {
  await page.addInitScript(() => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify({
      version: 1, savedAt: Date.now(), currentBiomeId: "tundra", unlockedBiomeIds: ["plains", "tundra"],
      blockId: "berry_bush", blockHp: 15, waterPuddle: false,
      inventoryCounts: { ice_pick: 1, sapphire_pick: 1 },
      detachedItems: [], nextWorldItemId: 1, catalystBalance: 100000000,
      unlockedStations: [], craftedRecipes: [],
      equipment: { tool: [null, null, null], sword: [null, null, null], artifact: [null, null, null, null, null, null] },
    }));
  });
  await page.goto("/");
}
import{test,expect}from"@playwright/test";test("Inventory info buttons are enlarged and show non-zero equipment damage",async({page})=>{await unlockTundra(page);await page.locator("#inventory-open").click();await page.locator('.inventory-tab[data-category="tool"]').click();const info=page.locator('.inventory-slot[data-item-id="ice_pick"] .item-info-button');await expect(info).toBeVisible();const size=await info.evaluate(el=>({width:getComputedStyle(el).width,height:getComputedStyle(el).height}));expect(size.width).toBe("28.5px");expect(size.height).toBe("28.5px");await info.click();await expect(page.locator("#detail-item-damage")).toBeVisible();await expect(page.locator("#detail-item-damage-list")).toContainText("Base Dmg");await expect(page.locator("#detail-item-damage-list")).toContainText("Block Dmg");await expect(page.locator("#detail-item-damage-list")).not.toContainText("Mob Dmg");await expect(page.locator("#detail-item-damage-list")).toContainText("4");});test("Sapphire Pick shows +7 Block Dmg in its item detail",async({page})=>{await unlockTundra(page);await page.locator("#inventory-open").click();await page.locator('.inventory-tab[data-category="tool"]').click();await page.locator('.inventory-slot[data-item-id="sapphire_pick"] .item-info-button').click();await expect(page.locator("#detail-item-damage-list")).toContainText("7");});