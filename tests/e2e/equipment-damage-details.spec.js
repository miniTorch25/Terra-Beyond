import { test, expect, navigateToCategory } from "./fixtures.js";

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
test("Inventory Info mode opens equipment details and shows non-zero damage",async({page})=>{await unlockTundra(page);await page.locator("#inventory-open").click();await navigateToCategory(page, "tool");await expect(page.locator(".item-info-button")).toHaveCount(0);await page.locator('.inventory-slot[data-item-id="ice_pick"] .inventory-item-button').click();await expect(page.locator("#detail-item-damage")).toBeVisible();await expect(page.locator("#detail-item-damage-list")).toContainText("Base Dmg");await expect(page.locator("#detail-item-damage-list")).toContainText("Block Dmg");await expect(page.locator("#detail-item-damage-list")).not.toContainText("Mob Dmg");await expect(page.locator("#detail-item-damage-list")).toContainText("5");await expect(page.locator("#detail-item-tag")).toHaveText("Tool");await expect(page.locator("#detail-item-tag").locator("..").locator(".detail-label")).toHaveText("Tag");});test("Sapphire Pick shows +9 Block Dmg in its item detail",async({page})=>{await unlockTundra(page);await page.locator("#inventory-open").click();await navigateToCategory(page, "tool");await page.locator('.inventory-slot[data-item-id="sapphire_pick"] .inventory-item-button').click();await expect(page.locator("#detail-item-damage-list")).toContainText("9");});