import { test, expect, navigateToCategory } from "./fixtures.js";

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
 await navigateToCategory(page, "skill_tree");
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
 await expect(detail.locator("#skill-info-upgrade")).toHaveText("Upgrade · 5 SP");
 await detail.locator("#skill-info-upgrade").click();
 let saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("terra-beyond-game-save")));
 expect(saved.skillTree.version).toBe(3);
 expect(saved.skillTree.levels.a_base_damage).toBe(1);
 expect(saved.skillTreePoints).toBe(1295);
 await page.keyboard.press("Escape");
 await panel.locator("[data-skill-back]").click();
 await panel.locator('[data-skill-branch="B"]').click();
 await panel.locator('[data-skill-node-open="b_extra_loot"]').click();
 await expect(detail.locator("#skill-info-name")).toHaveText("Extra Loot");
 await expect(detail.locator("#skill-info-upgrade")).toHaveText("Upgrade · 29 SP");
 await detail.locator("#skill-info-upgrade").click();
 saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("terra-beyond-game-save")));
 expect(saved.skillTree.levels.b_extra_loot).toBe(1);
 expect(saved.skillTreePoints).toBe(1266);
 await page.keyboard.press("Escape");
 await panel.locator('[data-skill-node-open="b_extra_prestige_sp"]').click();
 await expect(detail.locator("#skill-info-upgrade")).toHaveText("Upgrade · 1000 SP");
 await detail.locator("#skill-info-upgrade").click();
 saved=await page.evaluate(()=>JSON.parse(localStorage.getItem("terra-beyond-game-save")));
 expect(saved.skillTree.levels.b_extra_prestige_sp).toBe(1);
 expect(saved.skillTreePoints).toBe(266);
 await page.keyboard.press("Escape");
 await panel.locator("[data-skill-back]").click();
 await panel.locator('[data-skill-branch="D"]').click();
 await panel.locator('[data-skill-node-open="d_mob_spawn"]').click();
 await expect(detail.locator("#skill-info-upgrade")).toBeDisabled();
 await expect(detail.locator("#skill-info-upgrade")).toHaveText("Disabled");
});

test("Upgrade buttons display green progress and split Act-locked upgrades into four sections",async({page})=>{
 await page.addInitScript(()=>{
  localStorage.setItem("terra-beyond-game-save",JSON.stringify({
   version:1,savedAt:Date.now(),currentBiomeId:"plains",unlockedBiomeIds:["plains"],
   blockId:"grass",blockHp:1,inventoryCounts:{},detachedItems:[],nextWorldItemId:1,
   catalystBalance:100,prestigeLevel:0,unlockedStations:[],craftedRecipes:[],furnaceState:null,equipment:{},
   skillTree:{version:3,levels:{a_base_damage:25,a_base_damage_percent:65}},skillTreePoints:5000,
   skillPointSources:{prestige:0,encyclopedia:0,biomeUnlock:0,recovered:5000}
  }));
 });
 await page.goto("/");
 await page.locator("#inventory-open").click();
 const panel=page.locator("#inventory-panel");
 await navigateToCategory(page,"skill_tree");
 await panel.locator('[data-skill-branch="A"]').click();

 const regular=panel.locator('[data-skill-node-open="a_base_damage"] .upgrade-progress');
 await expect(regular).toHaveAttribute("aria-valuenow","25");
 await expect(regular).toHaveAttribute("aria-valuemax","100");
 await expect(regular.locator(".upgrade-progress-fill")).toHaveAttribute("style",/width:\s*25%/);
 await expect(regular.locator(".upgrade-progress-segment")).toHaveCount(0);

 const actSplit=panel.locator('[data-skill-node-open="a_base_damage_percent"] .upgrade-progress');
 await expect(actSplit).toHaveAttribute("aria-valuenow","65");
 await expect(actSplit).toHaveAttribute("aria-valuemax","260");
 await expect(actSplit.locator(".upgrade-progress-segment")).toHaveCount(4);
 await expect(actSplit.locator('[data-act="1"]')).toHaveAttribute("data-act-level","65");
 await expect(actSplit.locator('[data-act="1"]')).toHaveAttribute("data-act-cap","65");
 for(let act=2;act<=4;act+=1){
  await expect(actSplit.locator('[data-act="'+act+'"]')).toHaveAttribute("data-act-level","0");
 }
 await panel.locator('[data-skill-node-open="a_base_damage_percent"]').click();
 const detail=page.locator("#skill-info-overlay");
 await expect(detail).toBeVisible();
 await expect(detail.locator("#skill-info-progress-track")).toHaveAttribute("aria-valuenow","65");
});
