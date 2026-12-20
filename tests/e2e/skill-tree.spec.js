import {test,expect} from "./fixtures.js";

test("Upgrade Center exposes the four categories and purchases upgrades",async({page})=>{
 await page.addInitScript(()=>{
  localStorage.setItem("terra-beyond-game-save",JSON.stringify({
   version:1,savedAt:Date.now(),currentBiomeId:"plains",unlockedBiomeIds:["plains"],
   blockId:"grass",blockHp:1,inventoryCounts:{},detachedItems:[],nextWorldItemId:1,
   catalystBalance:100,prestigeLevel:5,unlockedStations:[],craftedRecipes:[],furnaceState:null,equipment:{},
   skillTree:{version:2,levels:{}},skillTreePoints:1300,
   skillPointSources:{prestige:0,encyclopedia:0,biomeUnlock:0,recovered:1300}
  }));
 });
 await page.goto("/");
 await page.locator("#inventory-open").click();
 const panel=page.locator("#inventory-panel");
 await panel.locator('.inventory-tabs [data-category="skill_tree"]').click();
 await expect(panel.locator(".upgrade-center")).toBeVisible();
 await expect(panel.locator(".upgrade-category-tab")).toHaveCount(4);
 await expect(panel.locator(".upgrade-category-tab").nth(0)).toContainText("Combat & Damage");
 await expect(panel.locator(".upgrade-category-tab").nth(1)).toContainText("Utility & Efficiency");
 await expect(panel.locator(".upgrade-category-tab").nth(2)).toContainText("Unlock & Retention");
 await expect(panel.locator(".upgrade-category-tab").nth(3)).toContainText("Future Mechanisms");
 await panel.locator('[data-skill-branch="A"]').click();
 await panel.locator('[data-skill-node-open="a_base_damage"]').click();
 const detail=page.locator("#skill-info-overlay");
 await expect(detail).toBeVisible();
 await expect(detail.locator("#skill-info-name")).toHaveText("Base Damage");
 await expect(detail.locator("#skill-info-upgrade")).toHaveText("Upgrade · 3 SP");
 await detail.locator("#skill-info-upgrade").click();
 let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("terra-beyond-game-save")));
 expect(saved.skillTree.version).toBe(2);
 expect(saved.skillTree.levels.a_base_damage).toBe(1);
 expect(saved.skillTreePoints).toBe(1297);
 await page.keyboard.press("Escape");
 await panel.locator("[data-skill-back]").click();
 await panel.locator('[data-skill-branch="B"]').click();
 await panel.locator('[data-skill-node-open="b_extra_loot"]').click();
 await expect(detail.locator("#skill-info-name")).toHaveText("Extra Loot");
 await expect(detail.locator("#skill-info-upgrade")).toHaveText("Upgrade · 20 SP");
 await detail.locator("#skill-info-upgrade").click();
 saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("terra-beyond-game-save")));
 expect(saved.skillTree.levels.b_extra_loot).toBe(1);
 expect(saved.skillTreePoints).toBe(1277);
 await page.keyboard.press("Escape");
 await panel.locator('[data-skill-node-open="b_extra_prestige_sp"]').click();
 await expect(detail.locator("#skill-info-upgrade")).toHaveText("Upgrade · 1000 SP");
 await detail.locator("#skill-info-upgrade").click();
 saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("terra-beyond-game-save")));
 expect(saved.skillTree.levels.b_extra_prestige_sp).toBe(1);
 expect(saved.skillTreePoints).toBe(352);
 await page.keyboard.press("Escape");
 await panel.locator("[data-skill-back]").click();
 await panel.locator('[data-skill-branch="D"]').click();
 await panel.locator('[data-skill-node-open="d_mob_spawn"]').click();
 await expect(detail.locator("#skill-info-upgrade")).toBeDisabled();
 await expect(detail.locator("#skill-info-upgrade")).toHaveText("Disabled");
});


test("Upgrade Center unlocks the matching Tool and Sword Hotbar slots",async({page})=>{
 await page.addInitScript(()=>{
  localStorage.setItem("terra-beyond-game-save",JSON.stringify({
   version:1,savedAt:Date.now(),currentBiomeId:"plains",unlockedBiomeIds:["plains"],
   blockId:"grass",blockHp:1,inventoryCounts:{},detachedItems:[],nextWorldItemId:1,
   catalystBalance:100,prestigeLevel:0,unlockedStations:[],craftedRecipes:[],furnaceState:null,equipment:{},
   skillTree:{version:2,levels:{}},skillTreePoints:500,
   skillPointSources:{prestige:0,encyclopedia:0,biomeUnlock:0,recovered:500}
  }));
 });
 await page.goto("/");
 const hotbar=page.locator("#equipment-hotbar-slots");
 await expect(hotbar.locator(".equipment-hotbar-lock")).toHaveCount(4);
 await page.locator("#inventory-open").click();
 const panel=page.locator("#inventory-panel");
 await panel.locator('.inventory-tabs [data-category="skill_tree"]').click();
 await panel.locator('[data-skill-branch="C"]').click();
 await panel.locator('[data-skill-node-open="c_tool_slots"]').click();
 await page.locator("#skill-info-upgrade").click();
 await expect(hotbar.locator(".equipment-hotbar-lock")).toHaveCount(3);
 await page.keyboard.press("Escape");
 await panel.locator("[data-skill-back]").click();
 await panel.locator('[data-skill-branch="C"]').click();
 await panel.locator('[data-skill-node-open="c_sword_slots"]').click();
 await page.locator("#skill-info-upgrade").click();
 await expect(hotbar.locator(".equipment-hotbar-lock")).toHaveCount(2);
});
