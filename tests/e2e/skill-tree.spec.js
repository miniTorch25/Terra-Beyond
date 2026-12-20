import {test,expect} from "./fixtures.js";

test("Upgrade Center exposes all five progression categories and keeps upgrades disabled",async({page})=>{
 await page.addInitScript(()=>localStorage.setItem("terra-beyond-game-save",JSON.stringify({
  version:1,savedAt:Date.now(),currentBiomeId:"plains",unlockedBiomeIds:["plains"],
  blockId:"grass",blockHp:1,inventoryCounts:{},detachedItems:[],nextWorldItemId:1,
  catalystBalance:100,prestigeLevel:1,unlockedStations:[],craftedRecipes:[],furnaceState:null,equipment:{},
  skillTree:{version:2,levels:{}},skillTreePoints:1300,
  skillPointSources:{prestige:5,encyclopedia:0,biomeUnlock:0,recovered:1295}
 })));
 await page.goto("/");
 await page.locator("#inventory-open").click();
 const panel=page.locator("#inventory-panel");
 await panel.locator('.inventory-tabs [data-category="skill_tree"]').click();
 await expect(panel.locator(".upgrade-center")).toBeVisible();
 const categories=panel.locator(".upgrade-category-tab");
 await expect(categories).toHaveCount(5);
 for (const [index,name] of ["Gathering","Crafting","Exploration","Survival","Mastery"].entries()) {
  await expect(categories.nth(index)).toContainText(name);
 }
 await categories.filter({hasText:"Gathering"}).click();
 await panel.locator('[data-skill-node-open="strong_hands"]').click();
 const detail=page.locator("#skill-info-overlay");
 await expect(detail).toBeVisible();
 await expect(detail.locator("#skill-info-name")).toHaveText("Strong Hands");
 await expect(detail.locator("#skill-info-upgrade")).toBeDisabled();
 await expect(detail.locator("#skill-info-upgrade")).toHaveText("Disabled");
 const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("terra-beyond-game-save")));
 expect(saved.skillTreePoints).toBe(1300);
 expect(saved.skillTree.levels.strong_hands||0).toBe(0);
});

test("Upgrade Center categories use the current named paths instead of legacy letter branches",async({page})=>{
 await page.goto("/");
 await page.locator("#inventory-open").click();
 const panel=page.locator("#inventory-panel");
 await panel.locator('.inventory-tabs [data-category="skill_tree"]').click();
 await panel.locator('[data-skill-branch="crafting"]').click();
 await expect(panel.locator(".upgrade-center")).toContainText("Crafting");
 await expect(panel.locator('[data-skill-node-open="steady_heat"]')).toContainText("Steady Heat");
 await panel.locator('[data-skill-node-open="steady_heat"]').click();
 await expect(page.locator("#skill-info-upgrade")).toBeDisabled();
 await expect(page.locator("#skill-info-upgrade")).toHaveText("Disabled");
});
