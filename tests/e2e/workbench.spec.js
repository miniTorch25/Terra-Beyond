import{test,expect,navigateToCategory}from"./fixtures.js";

async function selectWorkbenchPage(page,pageId){
  await page.locator("[data-workbench-menu-toggle]:visible").click();
  await page.locator('#workbench-page-menu [data-workbench-page="'+pageId+'"]').click();
}
test("Workbench opens with Inventory-style navigation and keeps locked stations navigable",async({page})=>{
  await page.goto("/");
  await page.locator("#craft-open").click();
  await expect(page.locator("#craft-title")).toHaveText("Workbench");
  await expect(page.locator("[data-workbench-navigation]:visible")).toHaveCount(1);
  await expect(page.locator("[data-workbench-page-label]:visible")).toHaveText("Crafting Table [1/3]");
  await expect(page.locator("#workbench-station-list")).toHaveCount(0);
  await expect(page.locator("#crafting-table-locked")).toBeVisible();
  await page.locator("[data-workbench-menu-toggle]:visible").click();
  const furnace=page.locator('#workbench-page-menu [data-workbench-page="furnace"]');
  await expect(furnace).toBeEnabled();
  await expect(furnace).toContainText("45 Cobble Rock");
  await expect(furnace).toContainText("1 Coal");
  await expect(furnace).not.toContainText("Stone");
  await expect(page.locator("#workbench-crafting")).toBeHidden();
});
test("Crafting Table lock card keeps both material icons and its Unlock button visible",async({page})=>{
  await page.goto("/");
  await page.locator("#craft-open").click();
  await expect(page.locator("#crafting-table-lock-cost")).toContainText("Cost");
  await expect(page.locator("#crafting-table-lock-cost")).toContainText("10 Wood Scrap");
  await expect(page.locator("#crafting-table-lock-cost")).toContainText("2 Cobble Rock");
  await expect(page.locator('[data-workbench-lock-cost-list="crafting_table"] img')).toHaveCount(2);
  await expect(page.locator("#crafting-table-unlock")).toBeVisible();
});
test("Unlocking Crafting Table consumes its materials and hides the full lock card",async({page})=>{
  await page.addInitScript(()=>localStorage.setItem("terra-beyond-game-save",JSON.stringify({
    version:1,savedAt:Date.now(),currentBiomeId:"plains",unlockedBiomeIds:["plains"],
    blockId:"grass",blockHp:15,inventoryCounts:{wood_scrap:10,cobble_rock:2},
    detachedItems:[],nextWorldItemId:1,catalystBalance:100,
    workbenchUnlockPolicyVersion:2,unlockedStations:[],craftedRecipes:[],equipment:{},
    furnaceState:{inputs:[],fuels:[],progressSeconds:0,fuelRemainingSeconds:0}
  })));
  await page.goto("/");
  await page.locator("#craft-open").click();
  await expect(page.locator("#crafting-table-locked")).toBeVisible();
  await expect(page.locator('[data-workbench-lock-cost-list="crafting_table"] img')).toHaveCount(2);
  await page.locator("#crafting-table-unlock").click();
  await expect(page.locator("#crafting-table-locked")).toBeHidden();
  await expect(page.locator("#crafting-table-lock-cost")).toBeHidden();
  await expect(page.locator("#crafting-table-unlock")).toBeHidden();
  await expect(page.locator("#workbench-crafting")).toBeVisible();
  const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(saved.inventoryCounts.wood_scrap).toBe(0);
  expect(saved.inventoryCounts.cobble_rock).toBe(0);
});
test("Gear panel shows Player Info and damage values",async({page})=>{await page.goto("/");await page.locator("#gear-open").click();await expect(page.locator("#player-equipment")).toContainText("TOOL");await expect(page.locator("#player-equipment")).toContainText("SWORD");await expect(page.locator("#player-base-damage")).toHaveText("1");});
test("Unowned crafted gear cannot be equipped from item details",async({page})=>{await page.goto("/");await page.locator("#inventory-open").click();await navigateToCategory(page,"tool");await page.locator('.inventory-slot[data-item-id="sharp_stone"] .inventory-item-button').click();await expect(page.locator("#detail-equip-button")).toBeVisible();await expect(page.locator("#detail-equip-button")).toBeDisabled();});

test("Gear exposes separate Tool and Sword equipment slots",async({page})=>{await page.goto("/");await page.locator("#gear-open").click();await expect(page.locator(".equipment-group-tool .equipment-slot-card")).toHaveCount(3);await expect(page.locator(".equipment-group-sword .equipment-slot-card")).toHaveCount(3);await expect(page.locator(".equipment-group-artifact .equipment-slot-card")).toHaveCount(6);await expect(page.locator(".equipment-group-tool .equipment-slot-card").nth(1)).toHaveClass(/is-locked/);await expect(page.locator(".equipment-group-sword .equipment-slot-card").nth(2)).toHaveClass(/is-locked/);});

test("Crafting Table and Furnace use the shared Inventory-style navigation",async({page})=>{
  await page.addInitScript(()=>localStorage.setItem("terra-beyond-game-save",JSON.stringify({
    version:1,savedAt:Date.now(),currentBiomeId:"cave",unlockedBiomeIds:["plains","cave"],blockId:"stone_block",blockHp:15,
    inventoryCounts:{wood_scrap:10,cobble_rock:2,stone_item:10,coal:1},detachedItems:[],nextWorldItemId:1,catalystBalance:100,
    workbenchUnlockPolicyVersion:2,unlockedStations:["crafting_table","furnace"],craftedRecipes:[],
    equipment:{},furnaceState:{inputs:[{itemId:"raw_copper",count:1}],fuels:[{itemId:"coal",count:1}],progressSeconds:7,fuelRemainingSeconds:3}
  })));
  await page.goto("/");
  await page.locator("#craft-open").click();
  await expect(page.locator("#craft-panel")).toBeVisible();
  await expect(page.locator("[data-workbench-navigation]:visible")).toBeVisible();
  await expect(page.locator("#workbench-station-list")).toHaveCount(0);
  await expect(page.locator("#workbench-crafting")).toBeVisible();
  await selectWorkbenchPage(page,"furnace");
  await expect(page.locator("#furnace-panel")).toBeVisible();
  await expect(page.locator("#furnace-workspace")).toBeVisible();
  await expect(page.locator("#workbench-crafting")).toBeHidden();
  await expect(page.locator("#furnace-progress-label")).toContainText("Copper Bar · 13s");
  await expect(page.locator("[data-workbench-navigation]:visible")).toBeVisible();
  await page.locator("#furnace-panel [data-workbench-previous]").click();
  await expect(page.locator("#craft-panel")).toBeVisible();
  await expect(page.locator("#furnace-panel")).toBeHidden();
  await expect(page.locator("#workbench-crafting")).toBeVisible();
});

test("Omnidraw Syringe recipe is shown in Deep Caverns and can be crafted once",async({page})=>{
 await page.addInitScript(()=>localStorage.setItem("terra-beyond-game-save",JSON.stringify({
  version:1,savedAt:Date.now(),currentBiomeId:"deep_caverns",unlockedBiomeIds:["plains","cave","deep_caverns"],
  blockId:"deepslate_block",blockHp:135,
  inventoryCounts:{iron_bar:25,lead_bar:25,deepslate_item:25,lapis_cube:50,tungsten_bar:50,diamond:8},
  detachedItems:[],nextWorldItemId:1,catalystBalance:100,
  unlockedStations:["crafting_table"],craftedRecipes:[],equipment:{},
  furnaceState:{inputs:[],fuels:[],progressSeconds:0,fuelRemainingSeconds:0}
 })));
 await page.goto("/");
 await page.locator("#craft-open").click();
 await selectWorkbenchPage(page,"crafting_table");
 await page.locator('[data-craft-category="artifact"]').click();
 const recipe=page.locator('.recipe-card[data-recipe="omnidraw_syringe"]');
 await expect(recipe).toBeVisible();
 await expect(recipe).toHaveAttribute("data-recipe","omnidraw_syringe");
 await recipe.locator(".recipe-info-button").click();
 await expect(page.locator("#recipe-detail-name")).toHaveText("Omnidraw Syringe");
 await page.locator("#recipe-detail-close").click();
 await recipe.locator(".recipe-card-action").click();
 await expect(page.locator('.recipe-card[data-recipe="omnidraw_syringe"]')).toHaveCount(0);
 await expect(page.locator("#helper-text")).toContainText("Crafted Omnidraw Syringe");
});


test("Show Crafted Recipe keeps crafted tools at the bottom and persists",async({page})=>{
 await page.addInitScript(()=>{
  localStorage.setItem("terra-beyond-settings",JSON.stringify({showCraftedRecipe:true}));
  localStorage.setItem("terra-beyond-game-save",JSON.stringify({
   version:1,savedAt:Date.now(),currentBiomeId:"plains",unlockedBiomeIds:["plains"],
   blockId:"stone_block",blockHp:15,inventoryCounts:{},detachedItems:[],nextWorldItemId:1,catalystBalance:100,
   unlockedStations:["crafting_table"],craftedRecipes:["sharp_stone"],equipment:{},
   furnaceState:{inputs:[],fuels:[],progressSeconds:0,fuelRemainingSeconds:0}
  }));
 });
 await page.goto("/");
 await page.locator("#craft-open").click();
 await selectWorkbenchPage(page,"crafting_table");
 await page.locator('[data-craft-category="tool"]').click();
 const cards=page.locator("#workbench-recipes .recipe-card");
 await expect(cards).toHaveCount(4);
 await expect(cards.first()).not.toHaveAttribute("data-recipe","sharp_stone");
 await expect(cards.last()).toHaveAttribute("data-recipe","sharp_stone");
 await expect(cards.last().locator(".recipe-card-action")).toBeDisabled();
 await page.locator("#more-open").click();
 await page.locator('[data-more-page="settings"]').click();
 await expect(page.locator("#setting-show-crafted-recipe")).toBeChecked();
 await page.reload();
 await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem("terra-beyond-settings")).showCraftedRecipe)).toBe(true);
 await page.locator("#more-open").click();
 await page.locator('[data-more-page="settings"]').click();
 await expect(page.locator("#setting-show-crafted-recipe")).toBeChecked();
});

test("Workbench navigation is restored after reload without the legacy list",async({page})=>{
  await page.goto("/");
  await page.locator("#craft-open").click();
  await expect(page.locator("[data-workbench-navigation]:visible")).toBeVisible();
  await expect(page.locator("#workbench-station-list")).toHaveCount(0);
  await page.reload();
  await expect(page.locator("#craft-panel")).toBeVisible();
  await expect(page.locator("[data-workbench-navigation]:visible")).toBeVisible();
  await expect(page.locator("#workbench-station-list")).toHaveCount(0);
  await expect(page.locator("[data-workbench-page-label]:visible")).toHaveText("Crafting Table [1/3]");
});

test("Crafting Table is remembered as a separate Workbench page",async({page})=>{
  await page.addInitScript(()=>localStorage.setItem("terra-beyond-game-save",JSON.stringify({
    version:1,savedAt:Date.now(),currentBiomeId:"cave",unlockedBiomeIds:["plains","cave"],blockId:"stone_block",blockHp:15,
    inventoryCounts:{wood_scrap:10,cobble_rock:2,stone_item:10,coal:1},detachedItems:[],nextWorldItemId:1,catalystBalance:100,
    workbenchUnlockPolicyVersion: 2,
    unlockedStations:["crafting_table","furnace"],craftedRecipes:[],equipment:{},furnaceState:{inputs:[],fuels:[],progressSeconds:0,fuelRemainingSeconds:0}
  })));
  await page.goto("/");
  await page.locator("#craft-open").click();
  await selectWorkbenchPage(page,"crafting_table");
  await expect(page.locator("#workbench-crafting")).toBeVisible();
  await expect(page.locator("#workbench-station-list")).toHaveCount(0);
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem("terra-beyond-last-workbench-page"))).toBe("crafting_table");
  await page.reload();
  await expect(page.locator("#craft-panel")).toBeVisible();
  await expect(page.locator("#workbench-crafting")).toBeVisible();
  await expect(page.locator("#workbench-station-list")).toHaveCount(0);
});

test("Furnace is restored after reload",async({page})=>{
  await page.addInitScript(()=>localStorage.setItem("terra-beyond-game-save",JSON.stringify({
    version:1,savedAt:Date.now(),currentBiomeId:"cave",unlockedBiomeIds:["plains","cave"],blockId:"stone_block",blockHp:15,
    inventoryCounts:{stone_item:10,coal:1},detachedItems:[],nextWorldItemId:1,catalystBalance:100,
    workbenchUnlockPolicyVersion: 2,
    unlockedStations:["furnace"],craftedRecipes:[],equipment:{},furnaceState:{inputs:[],fuels:[],progressSeconds:0,fuelRemainingSeconds:0}
  })));
  await page.goto("/");
  await page.locator("#craft-open").click();
  await selectWorkbenchPage(page,"furnace");
  await expect(page.locator("#furnace-panel")).toBeVisible();
  await page.reload();
  await expect(page.locator("#furnace-panel")).toBeVisible();
  await expect(page.locator("#furnace-workspace")).toBeVisible();
});

test("Closed Workbench stays closed after reload while remembering its last page", async ({page})=>{
  await page.addInitScript(()=>localStorage.setItem("terra-beyond-game-save",JSON.stringify({
    version:1,savedAt:Date.now(),currentBiomeId:"cave",unlockedBiomeIds:["plains","cave"],blockId:"stone_block",blockHp:15,
    inventoryCounts:{wood_scrap:10,cobble_rock:2,stone_item:10,coal:1},detachedItems:[],nextWorldItemId:1,catalystBalance:100,
    workbenchUnlockPolicyVersion: 2,
    unlockedStations:["crafting_table","furnace"],craftedRecipes:[],equipment:{},furnaceState:{inputs:[],fuels:[],progressSeconds:0,fuelRemainingSeconds:0}
  })));
  await page.goto("/");
  await page.locator("#craft-open").click();
  await selectWorkbenchPage(page,"crafting_table");
  await expect(page.locator("#workbench-crafting")).toBeVisible();
  await page.locator('#craft-panel [data-panel-close]').click();
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem("terra-beyond-workbench-open"))).toBe("false");
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem("terra-beyond-last-workbench-page"))).toBe("crafting_table");
  await page.reload();
  await expect(page.locator("#craft-panel")).toBeHidden();
  await expect(page.locator("#furnace-panel")).toBeHidden();
  await expect(page.locator("#alloy_smelter-panel")).toHaveCount(0);
  await expect(page.locator("#craft-open")).not.toHaveClass(/is-selected/);
});

test("Toggling the Workbench navigation button closed prevents reopening after reload", async ({page})=>{
  await page.goto("/");
  await page.locator("#craft-open").click();
  await expect(page.locator("#craft-panel")).toBeVisible();
  await page.locator("#craft-open").click();
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem("terra-beyond-workbench-open"))).toBe("false");
  await page.reload();
  await expect(page.locator("#craft-panel")).toBeHidden();
  await expect(page.locator("#craft-open")).not.toHaveClass(/is-selected/);
});


test("Craft quantity controls are available only for Item recipes", async ({page})=>{
 await page.addInitScript(()=>localStorage.setItem("terra-beyond-game-save",JSON.stringify({
  version:1,savedAt:Date.now(),currentBiomeId:"deep_caverns",
  unlockedBiomeIds:["plains","tundra","cave","deep_caverns","desert","jungle"],
  blockId:"deepslate_block",blockHp:135,
  inventoryCounts:{raw_copper:100,coal:100,cobble_rock:20,iron_bar:25,lead_bar:25,deepslate_item:25,lapis_cube:50,tungsten_bar:50,diamond:8},
  detachedItems:[],nextWorldItemId:1,catalystBalance:100,
  unlockedStations:["crafting_table"],craftedRecipes:[],equipment:{},
  furnaceState:{inputs:[],fuels:[],progressSeconds:0,fuelRemainingSeconds:0}
 })));
 await page.goto("/");
 await page.locator("#craft-open").click();
 await selectWorkbenchPage(page,"crafting_table");

 const quantityControls=page.locator("#craft-quantity-controls");
 const quantityMenuToggle=page.locator("#craft-quantity-menu-toggle");
 await expect(quantityMenuToggle).toBeVisible();
 await expect(quantityControls).toBeHidden();
 await quantityMenuToggle.click();
 await expect(quantityControls).toBeVisible();
 await quantityControls.locator('[data-craft-quantity="25"]').click();
 await expect(quantityControls.locator('[data-craft-quantity="25"]')).toHaveAttribute("aria-pressed","true");

 await page.locator('[data-craft-category="tool"]').click();
 await expect(quantityControls).toBeHidden();
 await expect(page.locator("#workbench-recipes .recipe-card").first()).toHaveAttribute("data-craft-amount","1");

 await page.locator('[data-craft-category="artifact"]').click();
 await expect(quantityControls).toBeHidden();
 await expect(page.locator('.recipe-card[data-recipe="omnidraw_syringe"]')).toHaveAttribute("data-craft-amount","1");

 await page.locator('[data-craft-category="item"]').click();
 await expect(quantityControls).toBeHidden();
 await expect(quantityMenuToggle).toHaveAttribute("aria-expanded","false");
 await quantityMenuToggle.click();
 await expect(quantityControls).toBeVisible();
 await expect(quantityControls.locator('[data-craft-quantity="25"]')).toHaveAttribute("aria-pressed","true");
});


test("Picking Gloves recipe appears in Artifact and crafts from the exact Plains materials", async ({page})=>{
 await page.addInitScript(()=>localStorage.setItem("terra-beyond-game-save",JSON.stringify({
  version:1,savedAt:Date.now(),currentBiomeId:"plains",unlockedBiomeIds:["plains"],
  blockId:"grass",blockHp:15,
  inventoryCounts:{item_grass:128,oak_planks:4,cobble_rock:4,emerald:8},
  detachedItems:[],nextWorldItemId:1,catalystBalance:100,
  unlockedStations:["crafting_table"],craftedRecipes:[],equipment:{},
  furnaceState:{inputs:[],fuels:[],progressSeconds:0,fuelRemainingSeconds:0}
 })));
 await page.goto("/");
 await page.locator("#craft-open").click();
 await selectWorkbenchPage(page,"crafting_table");
 await page.locator('[data-craft-category="artifact"]').click();

 const recipe=page.locator('.recipe-card[data-recipe="picking_gloves"]');
 await expect(recipe).toBeVisible();
 await expect(recipe.locator(".recipe-result-image")).toBeVisible();
 await expect(recipe.locator(".recipe-info-button")).toBeVisible();
 await recipe.locator(".recipe-info-button").click();
 await expect(page.locator("#recipe-detail-overlay")).toBeVisible();
 await expect(page.locator("#recipe-detail-name")).toHaveText("Picking Gloves");
 const materialRows=page.locator("#recipe-detail-materials .recipe-detail-cost-row");
 await expect(materialRows).toHaveCount(4);
 await expect(page.locator("#recipe-detail-materials")).toContainText("128");
 await expect(page.locator("#recipe-detail-materials")).toContainText("4");
 await expect(page.locator("#recipe-detail-materials")).toContainText("8");
 await expect(page.locator("#recipe-detail-requirements")).toContainText("None");
 await page.locator("#recipe-detail-close").click();
 await recipe.locator('.recipe-card-action').click();
 await expect(page.locator("#helper-text")).toContainText("Crafted Picking Gloves ×1");

 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("terra-beyond-game-save")));
 for(const id of ["item_grass","oak_planks","cobble_rock","emerald"]) expect(saved.inventoryCounts[id]).toBe(0);
 expect(saved.inventoryCounts.picking_gloves).toBe(1);
 expect(saved.craftedRecipes).toContain("picking_gloves");

 await page.locator("#inventory-open").click();
 await navigateToCategory(page,"artifact");
 await page.locator('.inventory-slot[data-item-id="picking_gloves"] .inventory-item-button').click();
 await expect(page.locator("#item-detail-origin .origin-name")).toHaveText("Plains");
});

test("Workbench navigation closes and reopens the last active page",async({page})=>{
  await page.addInitScript(()=>localStorage.setItem("terra-beyond-game-save",JSON.stringify({
    version:1,savedAt:Date.now(),currentBiomeId:"cave",unlockedBiomeIds:["plains","cave"],blockId:"stone_block",blockHp:15,
    inventoryCounts:{wood_scrap:10,cobble_rock:2,stone_item:10,coal:1},detachedItems:[],nextWorldItemId:1,catalystBalance:100,
    workbenchUnlockPolicyVersion:2,unlockedStations:["crafting_table","furnace"],craftedRecipes:[],equipment:{},
    furnaceState:{inputs:[],fuels:[],progressSeconds:0,fuelRemainingSeconds:0}
  })));
  await page.goto("/");
  await page.locator("#craft-open").click();
  await expect(page.locator("#workbench-crafting")).toBeVisible();
  await page.locator("#craft-open").click();
  await expect(page.locator("#craft-panel")).toBeHidden();
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem("terra-beyond-last-workbench-page"))).toBe("crafting_table");
  await page.locator("#craft-open").click();
  await expect(page.locator("#workbench-crafting")).toBeVisible();
  await selectWorkbenchPage(page,"furnace");
  await expect(page.locator("#furnace-panel")).toBeVisible();
  await page.locator("#craft-open").click();
  await expect(page.locator("#furnace-panel")).toBeHidden();
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem("terra-beyond-last-workbench-page"))).toBe("furnace");
  await page.locator("#craft-open").click();
  await expect(page.locator("#furnace-panel")).toBeVisible();
  await page.reload();
  await expect(page.locator("#furnace-panel")).toBeVisible();
  await expect(page.locator("#workbench-station-list")).toHaveCount(0);
  await expect(page.locator("#alloy_smelter-panel")).toHaveCount(0);
});

test("Workbench menu includes Enchanting Table as a navigable Coming Soon page",async({page})=>{
  await page.goto("/");
  await page.locator("#craft-open").click();
  await page.locator("[data-workbench-menu-toggle]:visible").click();
  await expect(page.locator('#workbench-page-menu [data-workbench-page="crafting_table"]')).toBeVisible();
  await expect(page.locator('#workbench-page-menu [data-workbench-page="furnace"]')).toBeVisible();
  const enchanting=page.locator('#workbench-page-menu [data-workbench-page="enchanting_table"]');
  await expect(enchanting).toBeEnabled();
  await expect(enchanting).toContainText("Coming Soon");
  await enchanting.click();
  await expect(page.locator("#enchanting-panel")).toBeVisible();
  await expect(page.locator("#enchanting-coming-soon")).toContainText("Enchanting Table");
  await expect(page.locator("#enchanting-coming-soon")).toContainText("Coming Soon");
  await expect(page.locator("[data-workbench-page-label]:visible")).toHaveText("Enchanting Table [3/3]");
  await expect(page.locator("#alloy_smelter-panel")).toHaveCount(0);
});

test("Furnace unlock consumes 45 Cobble Rock and 1 Coal",async({page})=>{
 await page.addInitScript(()=>localStorage.setItem("terra-beyond-game-save",JSON.stringify({
  version:1,savedAt:Date.now(),currentBiomeId:"cave",unlockedBiomeIds:["plains","tundra","cave"],
  blockId:"stone_block",blockHp:15,inventoryCounts:{stone_item:10,coal:1,cobble_rock:45},
  detachedItems:[],nextWorldItemId:1,catalystBalance:100,unlockedStations:[],craftedRecipes:[],equipment:{},
  furnaceState:{inputs:[],fuels:[],progressSeconds:0,fuelRemainingSeconds:0}
 })));
 await page.goto("/");
 await page.locator("#craft-open").click();
 await page.locator("[data-workbench-menu-toggle]:visible").click();
  const furnaceButton=page.locator('#workbench-page-menu [data-workbench-page="furnace"]');
  await expect(furnaceButton).toBeEnabled();
  await expect(page.locator('[data-workbench-page-cost="furnace"]')).toContainText("45 Cobble Rock");
  await expect(page.locator('[data-workbench-page-cost="furnace"]')).toContainText("1 Coal");
  await expect(page.locator('[data-workbench-page-cost="furnace"]')).not.toContainText("Stone");
  await furnaceButton.click();
 await expect(page.locator("#furnace-panel")).toBeVisible();
 await expect(page.locator("#furnace-locked")).toBeVisible();
 await page.locator("#furnace-unlock").click();
 await expect(page.locator("#furnace-locked")).toBeHidden();
 await expect(page.locator("#furnace-lock-cost")).toBeHidden();
 await expect(page.locator("#furnace-unlock")).toBeHidden();
 await expect(page.locator("#furnace-workspace")).toBeVisible();
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("terra-beyond-game-save")));
 expect(saved.unlockedStations).toContain("furnace");
 expect(saved.inventoryCounts.stone_item).toBe(10);
 expect(saved.inventoryCounts.coal).toBe(0);
 expect(saved.inventoryCounts.cobble_rock).toBe(0);
});

test("legacy saves show the Furnace lock and updated unlock cost", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("terra-beyond-game-save", JSON.stringify({
    version: 1,
    savedAt: Date.now(),
    currentBiomeId: "cave",
    unlockedBiomeIds: ["plains", "cave"],
    blockId: "stone_block",
    blockHp: 15,
    inventoryCounts: {},
    detachedItems: [],
    nextWorldItemId: 1,
    catalystBalance: 100,
    unlockedStations: ["furnace"],
    craftedRecipes: [],
    equipment: {},
    furnaceState: { inputs: [], fuels: [], progressSeconds: 0, fuelRemainingSeconds: 0 }
  })));

  await page.goto("/");
  await page.locator("#craft-open").click();
  await page.locator("[data-workbench-menu-toggle]:visible").click();
  const furnace = page.locator('#workbench-page-menu [data-workbench-page="furnace"]');
  await expect(furnace).toBeEnabled();
  await expect(page.locator('[data-workbench-page-status="furnace"]')).toHaveText("Locked");
  const cost = page.locator('[data-workbench-page-cost="furnace"]');
  await expect(cost).toContainText("45 Cobble Rock");
  await expect(cost).toContainText("1 Coal");
  await expect(cost).not.toContainText("Stone");
});

test("Legacy Workbench list-page key migrates to the Crafting Table page",async({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem("terra-beyond-last-workbench-page","craft");
    localStorage.setItem("terra-beyond-workbench-open","true");
  });
  await page.goto("/");
  await expect(page.locator("#craft-panel")).toBeVisible();
  await expect(page.locator("[data-workbench-navigation]:visible")).toBeVisible();
  await expect(page.locator("[data-workbench-page-label]:visible")).toHaveText("Crafting Table [1/3]");
  await expect(page.locator("#workbench-station-list")).toHaveCount(0);
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem("terra-beyond-last-workbench-page"))).toBe("crafting_table");
});

test("Workbench navigation opens locked stations, reaches Enchanting, and wraps in both directions",async({page})=>{
  await page.goto("/");
  await page.locator("#craft-open").click();
  await expect(page.locator("[data-workbench-page-label]:visible")).toHaveText("Crafting Table [1/3]");
  await page.locator("#craft-panel [data-workbench-next]").click();
  await expect(page.locator("#furnace-panel")).toBeVisible();
  await expect(page.locator("[data-workbench-page-label]:visible")).toHaveText("Furnace [2/3]");
  await expect(page.locator("#furnace-locked")).toBeVisible();
  await expect(page.locator("#furnace-workspace")).toBeHidden();
  await expect(page.locator("#furnace-lock-cost")).toContainText("Cost");
  await expect(page.locator("#furnace-lock-cost")).toContainText("45 Cobble Rock");
  await expect(page.locator("#furnace-lock-cost")).toContainText("1 Coal");
  await expect(page.locator("#furnace-lock-cost")).not.toContainText("Stone");
  await expect(page.locator('[data-workbench-lock-cost-list="furnace"] img')).toHaveCount(2);
  await expect(page.locator("#furnace-unlock")).toBeVisible();
  await page.locator("#furnace-panel [data-workbench-next]").click();
  await expect(page.locator("#enchanting-panel")).toBeVisible();
  await expect(page.locator("[data-workbench-page-label]:visible")).toHaveText("Enchanting Table [3/3]");
  await expect(page.locator("#enchanting-coming-soon")).toBeVisible();
  await page.locator("#enchanting-panel [data-workbench-next]").click();
  await expect(page.locator("#craft-panel")).toBeVisible();
  await expect(page.locator("[data-workbench-page-label]:visible")).toHaveText("Crafting Table [1/3]");
  await page.locator("#craft-panel [data-workbench-previous]").click();
  await expect(page.locator("#enchanting-panel")).toBeVisible();
  await expect(page.locator("[data-workbench-page-label]:visible")).toHaveText("Enchanting Table [3/3]");
  await page.locator("#enchanting-panel [data-workbench-previous]").click();
  await expect(page.locator("#furnace-panel")).toBeVisible();
});

test("Workbench page menu closes when Workbench is dismissed",async({page})=>{
  await page.goto("/");
  await page.locator("#craft-open").click();
  await page.locator("[data-workbench-menu-toggle]:visible").click();
  await expect(page.locator("#workbench-page-menu")).toBeVisible();
  await page.locator("#craft-open").click();
  await expect(page.locator("#craft-panel")).toBeHidden();
  await expect(page.locator("#workbench-page-menu")).toBeHidden();
});

test("Enchanting Table page is restored after reload",async({page})=>{
  await page.addInitScript(()=>{
    localStorage.setItem("terra-beyond-last-workbench-page","enchanting_table");
    localStorage.setItem("terra-beyond-workbench-open","true");
  });
  await page.goto("/");
  await expect(page.locator("#enchanting-panel")).toBeVisible();
  await expect(page.locator("#enchanting-coming-soon")).toContainText("Coming Soon");
  await page.reload();
  await expect(page.locator("#enchanting-panel")).toBeVisible();
  await expect(page.locator("[data-workbench-page-label]:visible")).toHaveText("Enchanting Table [3/3]");
});


test("Crafting recipes show up to three materials below the result image and keep readiness borders", async ({page})=>{
  await page.addInitScript(()=>localStorage.setItem("terra-beyond-game-save",JSON.stringify({
    version:1,savedAt:Date.now(),currentBiomeId:"plains",unlockedBiomeIds:["plains"],
    blockId:"grass",blockHp:15,inventoryCounts:{item_grass:128,oak_planks:4,cobble_rock:4,emerald:8},
    detachedItems:[],nextWorldItemId:1,catalystBalance:100,
    unlockedStations:["crafting_table"],craftedRecipes:[],equipment:{},
    furnaceState:{inputs:[],fuels:[],progressSeconds:0,fuelRemainingSeconds:0}
  })));
  await page.setViewportSize({width:375,height:812});
  await page.goto("/");
  await page.locator("#craft-open").click();
  await selectWorkbenchPage(page,"crafting_table");
  await page.locator('[data-craft-category="artifact"]').click();

  const recipe=page.locator('.recipe-card[data-recipe="picking_gloves"]');
  await expect(recipe).toBeVisible();
  await expect(recipe.locator(".recipe-result-image")).toBeVisible();
  await expect(recipe.locator(".recipe-info-button")).toHaveText("?");
  await expect(recipe.locator(".recipe-card-title")).toHaveCount(0);
  await expect(recipe.locator(".recipe-status")).toHaveCount(0);
  const materialPreview=recipe.locator(".recipe-material-preview");
  await expect(materialPreview).toBeVisible();
  await expect(materialPreview.locator(".recipe-ingredient")).toHaveCount(3);
  await expect(materialPreview.locator(".recipe-more-materials")).toHaveText("+1");
  await expect(materialPreview.locator(".recipe-ingredient img")).toHaveCount(3);

  const columnCount=async()=>page.locator("#workbench-recipes").evaluate(node=>getComputedStyle(node).gridTemplateColumns.trim().split(/\s+/).length);
  expect(await columnCount()).toBe(3);
  await page.setViewportSize({width:430,height:812});
  expect(await columnCount()).toBe(4);
  await page.setViewportSize({width:375,height:812});
  await expect(recipe).toHaveClass(/is-ready/);
  const readyBorder=await recipe.evaluate(card=>getComputedStyle(card).borderTopColor);
  expect(readyBorder).toBe("rgb(50, 182, 106)");

  const unavailable=page.locator("#workbench-recipes .recipe-card.is-unavailable").first();
  await expect(unavailable).toBeVisible();
  await expect(unavailable.locator(".recipe-card-action")).toBeDisabled();
  await expect(unavailable.locator(".recipe-info-button")).toBeEnabled();
  const unavailableBorder=await unavailable.evaluate(card=>getComputedStyle(card).borderTopColor);
  expect(unavailableBorder).toBe("rgb(223, 80, 80)");

  await page.setViewportSize({width:359,height:812});
  expect(await columnCount()).toBe(2);
  await page.setViewportSize({width:375,height:812});

  const infoButton=recipe.locator(".recipe-info-button");
  const geometry=await recipe.evaluate(card=>{
    const cardRect=card.getBoundingClientRect();
    const buttonRect=card.querySelector(".recipe-info-button").getBoundingClientRect();
    const imageRect=card.querySelector(".recipe-result-image").getBoundingClientRect();
    const materialsRect=card.querySelector(".recipe-material-preview").getBoundingClientRect();
    return {
      buttonWidth:buttonRect.width,
      rightGap:cardRect.right-buttonRect.right,
      cardHeight:cardRect.height,
      imageCenterOffset:Math.abs((imageRect.left+imageRect.width/2)-(cardRect.left+cardRect.width/2)),
      imageMaterialsGap:materialsRect.top-imageRect.bottom
    };
  });
  expect(geometry.buttonWidth).toBe(24);
  expect(geometry.rightGap).toBeCloseTo(5,0);
  expect(geometry.cardHeight).toBe(76);
  expect(geometry.imageCenterOffset).toBeLessThanOrEqual(0.5);
  expect(geometry.imageMaterialsGap).toBeGreaterThanOrEqual(0);

  await page.setViewportSize({width:768,height:900});
  const desktopButtonWidth=await infoButton.evaluate(button=>button.getBoundingClientRect().width);
  expect(desktopButtonWidth).toBe(24);
  await page.setViewportSize({width:375,height:812});

  await infoButton.click();
  await expect(page.locator("#recipe-detail-overlay")).toBeVisible();
  await expect(page.locator("#recipe-detail-name")).toHaveText("Picking Gloves");
  await expect(page.locator("#recipe-detail-description")).toContainText("Instantly breaks a targeted block");
  await expect(page.locator("#recipe-detail-materials .recipe-detail-cost-row")).toHaveCount(4);
  await expect(page.locator("#recipe-detail-requirements")).toContainText("None");

  await page.locator("#recipe-detail-craft").click();
  await expect(page.locator("#helper-text")).toContainText("Crafted Picking Gloves ×1");
  await expect(page.locator("#recipe-detail-status")).toHaveText("Already crafted");
  await expect(page.locator("#recipe-detail-craft")).toBeDisabled();
});

test("Craft quantity buttons are hidden behind the Workbench menu and keep the selected amount", async ({page})=>{
  await page.addInitScript(()=>localStorage.setItem("terra-beyond-game-save",JSON.stringify({
    version:1,savedAt:Date.now(),currentBiomeId:"plains",unlockedBiomeIds:["plains","tundra","cave","deep_caverns","desert","jungle","ocean","lava_fields"],
    blockId:"grass",blockHp:15,inventoryCounts:{wood_scrap:100,oak_planks:20,item_grass:100},
    detachedItems:[],nextWorldItemId:1,catalystBalance:100,
    unlockedStations:["crafting_table"],craftedRecipes:[],equipment:{},
    furnaceState:{inputs:[],fuels:[],progressSeconds:0,fuelRemainingSeconds:0}
  })));
  await page.goto("/");
  await page.locator("#craft-open").click();
  await selectWorkbenchPage(page,"crafting_table");

  const toggle=page.locator("#craft-quantity-menu-toggle");
  const controls=page.locator("#craft-quantity-controls");
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded","false");
  await expect(controls).toBeHidden();

  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded","true");
  await expect(controls).toBeVisible();
  await controls.locator('[data-craft-quantity="25"]').click();
  await expect(controls.locator('[data-craft-quantity="25"]')).toHaveAttribute("aria-pressed","true");

  await page.locator('[data-craft-category="tool"]').click();
  await expect(toggle).toBeHidden();
  await expect(controls).toBeHidden();
  await page.locator('[data-craft-category="item"]').click();
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded","false");
  await expect(controls).toBeHidden();
  await toggle.click();
  await expect(controls).toBeVisible();
  await expect(controls.locator('[data-craft-quantity="25"]')).toHaveAttribute("aria-pressed","true");

  // Leaving the Crafting Table page also closes the quantity strip.
  await page.locator("#craft-panel [data-workbench-next]").click();
  await expect(page.locator("#furnace-panel")).toBeVisible();
  await page.locator("#furnace-panel [data-workbench-previous]").click();
  await expect(page.locator("#craft-panel")).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded","false");
  await expect(controls).toBeHidden();

  // Closing through the panel's X button also resets visibility, but keeps the selected multiplier.
  await toggle.click();
  await expect(controls).toBeVisible();
  await page.locator("#craft-panel [data-panel-close]").click();
  await expect(page.locator("#craft-panel")).toBeHidden();
  await page.locator("#craft-open").click();
  await expect(page.locator("#craft-panel")).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded","false");
  await expect(controls).toBeHidden();
  await toggle.click();
  await expect(controls.locator('[data-craft-quantity="25"]')).toHaveAttribute("aria-pressed","true");
});


test("Craft quantity controls remain visible while the recipe list scrolls", async ({page})=>{
  await page.addInitScript(()=>localStorage.setItem("terra-beyond-game-save",JSON.stringify({
    version:1,savedAt:Date.now(),currentBiomeId:"deep_caverns",
    unlockedBiomeIds:["plains","tundra","cave","deep_caverns","desert","jungle"],
    blockId:"deepslate_block",blockHp:135,
    inventoryCounts:{raw_copper:100,coal:100,cobble_rock:20,iron_bar:25,lead_bar:25,deepslate_item:25,lapis_cube:50,tungsten_bar:50,diamond:8},
    detachedItems:[],nextWorldItemId:1,catalystBalance:100,
    unlockedStations:["crafting_table"],craftedRecipes:[],equipment:{},
    furnaceState:{inputs:[],fuels:[],progressSeconds:0,fuelRemainingSeconds:0}
  })));
  await page.setViewportSize({width:375,height:420});
  await page.goto("/");
  await page.locator("#craft-open").click();
  await expect(page.locator("#craft-panel")).not.toHaveClass(/is-half/);
  await selectWorkbenchPage(page,"crafting_table");

  const panel=page.locator("#craft-panel");
  const navigation=page.locator("#craft-panel [data-workbench-navigation]");
  const toolbar=page.locator("#workbench-crafting-controls");
  const recipeList=page.locator("#workbench-crafting");
  const toggle=page.locator("#craft-quantity-menu-toggle");
  const controls=page.locator("#craft-quantity-controls");

  await toggle.click();
  await expect(controls).toBeVisible();
  await expect(navigation).toBeVisible();
  await expect(page.locator("#workbench-crafting-heading,#equipped-tool-label")).toHaveCount(0);
  expect(await toggle.evaluate(node=>getComputedStyle(node).backgroundColor)).toBe("rgba(0, 0, 0, 0)");
  expect(await controls.locator("[data-craft-quantity]").first().evaluate(node=>getComputedStyle(node).backgroundColor)).toBe("rgba(0, 0, 0, 0)");

  const panelLayout=await panel.evaluate(node=>({
    display:getComputedStyle(node).display,
    overflowY:getComputedStyle(node).overflowY,
    navigationPosition:getComputedStyle(node.querySelector(":scope > .workbench-controls")).position,
    recipeOverflowY:getComputedStyle(node.querySelector("#workbench-crafting")).overflowY
  }));
  expect(panelLayout.display).toBe("flex");
  expect(panelLayout.overflowY).toBe("hidden");
  expect(panelLayout.navigationPosition).toBe("relative");
  expect(panelLayout.recipeOverflowY).toBe("auto");

  const scrollMetrics=await recipeList.evaluate(node=>({height:node.clientHeight,scrollHeight:node.scrollHeight}));
  expect(scrollMetrics.scrollHeight).toBeGreaterThan(scrollMetrics.height);
  await recipeList.evaluate(node=>{node.scrollTop=node.scrollHeight;});
  await expect.poll(()=>recipeList.evaluate(node=>node.scrollTop)).toBeGreaterThan(0);

  await expect(navigation).toBeInViewport();
  await expect(toolbar).toBeInViewport();
  await expect(toggle).toBeInViewport();
  await expect(controls).toBeInViewport();

  const layout=await panel.evaluate(node=>{
    const nav=node.querySelector("[data-workbench-navigation]").getBoundingClientRect();
    const filters=node.querySelector("#workbench-crafting-controls").getBoundingClientRect();
    const recipe=node.querySelector("#workbench-crafting").getBoundingClientRect();
    return {navigationBottom:nav.bottom,filtersTop:filters.top,filtersBottom:filters.bottom,recipeTop:recipe.top};
  });
  expect(layout.filtersTop).toBeGreaterThanOrEqual(layout.navigationBottom-1);
  expect(layout.recipeTop).toBeGreaterThanOrEqual(layout.filtersBottom-1);

  await controls.locator('[data-craft-quantity="25"]').click();
  await expect(controls.locator('[data-craft-quantity="25"]')).toHaveAttribute("aria-pressed","true");
  await expect(navigation).toBeInViewport();

  await page.setViewportSize({width:768,height:900});
  await expect(toolbar).toBeVisible();
  expect(await recipeList.evaluate(node=>getComputedStyle(node).overflowY)).toBe("auto");
});


test("Crafting recipe materials and Requirements remain available in the details dialog", async ({page})=>{
  await page.addInitScript(()=>localStorage.setItem("terra-beyond-game-save",JSON.stringify({
    version:1,savedAt:Date.now(),currentBiomeId:"plains",unlockedBiomeIds:["plains"],
    blockId:"grass",blockHp:15,inventoryCounts:{item_grass:100,oak_planks:100,cobble_rock:100},
    detachedItems:[],nextWorldItemId:1,catalystBalance:100,
    unlockedStations:["crafting_table"],craftedRecipes:[],equipment:{},
    furnaceState:{inputs:[],fuels:[],progressSeconds:0,fuelRemainingSeconds:0}
  })));
  await page.setViewportSize({width:375,height:812});
  await page.goto("/");
  await page.locator("#craft-open").click();
  await selectWorkbenchPage(page,"crafting_table");
  await page.locator('[data-craft-category="tool"]').click();

  const recipe=page.locator('.recipe-card[data-recipe="wood_pick"]');
  await expect(recipe).toBeVisible();
  const infoButton=recipe.locator(".recipe-info-button");
  await expect(infoButton).toBeVisible();
  await infoButton.click({timeout:5000});
  await expect(page.locator("#recipe-detail-overlay")).toBeVisible({timeout:5000});
  const materials=page.locator("#recipe-detail-materials");
  const requirements=page.locator("#recipe-detail-requirements");
  await expect(materials.locator(".recipe-detail-cost-row")).toHaveCount(2);
  await expect(requirements).toContainText("Sharp Stone");
  await expect(requirements.locator(".recipe-detail-cost-copy strong")).toContainText("Sharp Stone");
});

test("Crafting Table recipe status refreshes immediately when mining adds materials", async ({page}) => {
  await page.addInitScript(() => localStorage.setItem("terra-beyond-game-save", JSON.stringify({
    version: 1,
    savedAt: Date.now(),
    currentBiomeId: "cave",
    unlockedBiomeIds: ["plains", "cave"],
    blockId: "copper_ore",
    blockHp: 1,
    inventoryCounts: { raw_copper: 3, coal: 5 },
    detachedItems: [],
    nextWorldItemId: 1,
    catalystBalance: 100,
    workbenchUnlockPolicyVersion: 2,
    unlockedStations: ["crafting_table"],
    craftedRecipes: [],
    equipment: {},
    furnaceState: { inputs: [], fuels: [], progressSeconds: 0, fuelRemainingSeconds: 0 }
  })));

  await page.goto("/");
  await page.locator("#craft-open").click();

  const copperBar = page.locator('.recipe-card[data-recipe="copper_bar"]');
  await expect(copperBar).toBeVisible();
  await expect(copperBar).toHaveClass(/is-unavailable/);
  await expect(copperBar.locator(".recipe-card-action")).toBeDisabled();

  // One hit breaks this prepared Copper Ore block and adds the missing Raw Copper.
  await page.locator("#mine-button").click();

  await expect(copperBar).toHaveClass(/is-ready/);
  await expect(copperBar.locator(".recipe-card-action")).toBeEnabled();
  await expect(page.locator("#craft-panel")).toBeVisible();
});

test("Jungle Pick recipe images load from their biome tool sprite folder", async ({page}) => {
  await page.addInitScript(() => localStorage.setItem("terra-beyond-game-save", JSON.stringify({
    version: 1,
    savedAt: Date.now(),
    currentBiomeId: "jungle",
    unlockedBiomeIds: ["plains", "tundra", "cave", "deep_caverns", "desert", "jungle"],
    blockId: "jungle_log",
    blockHp: 1215,
    inventoryCounts: {},
    detachedItems: [],
    nextWorldItemId: 1,
    catalystBalance: 100,
    unlockedStations: ["crafting_table"],
    craftedRecipes: [],
    equipment: {},
    furnaceState: { inputs: [], fuels: [], progressSeconds: 0, fuelRemainingSeconds: 0 }
  })));

  await page.goto("/");
  await page.locator("#craft-open").click();
  await selectWorkbenchPage(page, "crafting_table");
  await page.locator('[data-craft-category="tool"]').click();

  const expectedImages = {
    nickel_alloy_pick: "./sprites/tool/jungle/nickel_alloy_pick.png",
    jade_pick: "./sprites/tool/jungle/jade_pick.png",
    titanium_pick: "./sprites/tool/jungle/titanium_pick.png",
  };

  for (const [recipeId, imagePath] of Object.entries(expectedImages)) {
    const image = page.locator('.recipe-card[data-recipe="' + recipeId + '"] .recipe-result-image');
    await expect(image).toBeVisible();
    await expect(image).toHaveAttribute("src", imagePath);
    await expect.poll(() => image.evaluate(element => element.naturalWidth)).toBeGreaterThan(0);
  }
});


test("Workbench navigation and Craft filters share one control region without legacy overlap",async({page})=>{
  await page.addInitScript(()=>localStorage.setItem("terra-beyond-game-save",JSON.stringify({
    version:1,savedAt:Date.now(),currentBiomeId:"deep_caverns",
    unlockedBiomeIds:["plains","tundra","cave","deep_caverns","desert","jungle"],
    blockId:"deepslate_block",blockHp:135,
    inventoryCounts:{raw_copper:100,coal:100,cobble_rock:20,iron_bar:25,lead_bar:25,deepslate_item:25,lapis_cube:50,tungsten_bar:50,diamond:8},
    detachedItems:[],nextWorldItemId:1,catalystBalance:100,
    unlockedStations:["crafting_table","furnace"],craftedRecipes:[],equipment:{},
    furnaceState:{inputs:[],fuels:[],progressSeconds:0,fuelRemainingSeconds:0}
  })));
  await page.setViewportSize({width:375,height:420});
  await page.goto("/");
  await page.locator("#craft-open").click();
  await expect(page.locator("#craft-panel")).not.toHaveClass(/is-half/);
  await selectWorkbenchPage(page,"crafting_table");

  const panel=page.locator("#craft-panel");
  const sharedControls=page.locator("#craft-panel > .workbench-controls");
  const navigation=page.locator("#craft-panel [data-workbench-navigation]");
  const toolbar=page.locator("#workbench-crafting-controls");
  const categoryTabs=toolbar.locator(".workbench-tabs");
  const quantityMenuToggle=page.locator("#craft-quantity-menu-toggle");
  const quantityControls=page.locator("#craft-quantity-controls");
  const recipeList=page.locator("#workbench-crafting");

  await expect(sharedControls).toBeVisible();
  await expect(navigation).toBeVisible();
  await expect(page.locator("[data-workbench-navigation]:visible")).toHaveCount(1);
  await expect(page.locator(".workbench-stations,#workbench-station-list")).toHaveCount(0);
  await expect(categoryTabs.locator("[data-craft-category]")).toHaveCount(3);
  await quantityMenuToggle.click();
  await expect(quantityControls).toBeVisible();

  await recipeList.evaluate(node=>{node.scrollTop=node.scrollHeight;});
  await expect.poll(()=>recipeList.evaluate(node=>node.scrollTop)).toBeGreaterThan(0);
  await expect(navigation).toBeInViewport();
  await expect(categoryTabs).toBeInViewport();
  await expect(quantityMenuToggle).toBeInViewport();
  await expect(quantityControls).toBeInViewport();

  const layout=await panel.evaluate(node=>{
    const wrapper=node.querySelector(":scope > .workbench-controls");
    const nav=wrapper.querySelector("[data-workbench-navigation]").getBoundingClientRect();
    const toolbar=wrapper.querySelector("#workbench-crafting-controls").getBoundingClientRect();
    const content=node.querySelector("#workbench-crafting");
    return {
      wrapperPosition:getComputedStyle(wrapper).position,
      panelOverflowY:getComputedStyle(node).overflowY,
      contentOverflowY:getComputedStyle(content).overflowY,
      navigationBottom:nav.bottom,
      toolbarTop:toolbar.top,
      toolbarBottom:toolbar.bottom,
      contentTop:content.getBoundingClientRect().top
    };
  });
  expect(layout.wrapperPosition).toBe("relative");
  expect(layout.panelOverflowY).toBe("hidden");
  expect(layout.contentOverflowY).toBe("auto");
  expect(layout.toolbarTop).toBeGreaterThanOrEqual(layout.navigationBottom-1);
  expect(layout.contentTop).toBeGreaterThanOrEqual(layout.toolbarBottom-1);

  await quantityControls.locator('[data-craft-quantity="25"]').click();
  await expect(quantityControls.locator('[data-craft-quantity="25"]')).toHaveAttribute("aria-pressed","true");
  await categoryTabs.locator('[data-craft-category="tool"]').click();
  await expect(categoryTabs.locator('[data-craft-category="tool"]')).toBeInViewport();
  await expect(quantityMenuToggle).toBeHidden();
  await expect(page.locator("[data-workbench-navigation]:visible")).toHaveCount(1);

  await selectWorkbenchPage(page,"furnace");
  await expect(page.locator("#furnace-panel")).toBeVisible();
  await expect(page.locator("#craft-panel")).toBeHidden();
  await expect(page.locator("[data-workbench-navigation]:visible")).toHaveCount(1);
  await expect(page.locator(".workbench-stations,#workbench-station-list")).toHaveCount(0);
});
