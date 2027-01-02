import test from "node:test";
import assert from "node:assert/strict";
import {SKILL_TREE_VERSION,SKILL_TREE_BRANCHES,SKILL_TREE_UPGRADES_ENABLED,createSkillTreeState,getSkillNodeLevel,getSkillTreeBonuses,getSkillUpgradeCost,getSkillNodeTotalEffect,getSkillTreePointsSpent,getLegacySkillTreePointsSpent,getSkillUpgradeAvailability,upgradeSkill,getSkillResetPreview,refundAllSkillPoints,getSkillNodeResetPreview,refundSkillNodePoints} from "../src/skill-tree.js";

const state=levels=>createSkillTreeState({version:SKILL_TREE_VERSION,levels});

test("Upgrade Center defines A-D with all 34 specified upgrade options",()=>{
 assert.equal(SKILL_TREE_UPGRADES_ENABLED,true);
 assert.deepEqual(SKILL_TREE_BRANCHES.map(x=>x.id),["A","B","C","D"]);
 assert.deepEqual(SKILL_TREE_BRANCHES.map(x=>x.nodes.length),[11,12,9,2]);
 assert.equal(SKILL_TREE_BRANCHES.flatMap(x=>x.nodes).length,34);
});
test("new save ranks are versioned, bounded and reject unknown nodes",()=>{
 const s=state({a_base_damage:8,a_critical_hit:5,b_biome_cost:-1,unknown:2});
 assert.equal(s.version,5);assert.equal(getSkillNodeLevel(s,"a_base_damage"),8);
 assert.equal(getSkillNodeLevel(s,"a_critical_hit"),1);assert.equal(getSkillNodeLevel(s,"b_biome_cost"),0);
 assert.equal(getSkillNodeLevel(createSkillTreeState({levels:{a_base_damage:3}}),"a_base_damage"),0);
});
test("legacy investment refunds use historical costs",()=>{
 assert.equal(getLegacySkillTreePointsSpent({levels:{strong_hands:2,steady_heat:1}}),3);
 assert.equal(getLegacySkillTreePointsSpent({levels:{strong_hands:3,lucky_break:2,field_notes:1,steady_heat:1}}),10);
});
test("flat damage prerequisites gate percentage upgrades",()=>{
 for(const id of ["a_base_damage_percent","a_block_damage_percent","a_mob_damage_percent"])assert.equal(getSkillUpgradeAvailability(state({}),999999,id).reason,"prerequisite");
});
test("Extra Loot has no prerequisite and activates only after Extra Drop Chance",()=>{
 assert.equal(getSkillUpgradeAvailability(state({}),10000,"b_extra_loot").canUpgrade,true);
 assert.equal(getSkillTreeBonuses(state({b_extra_loot:9})).extraLoot,0);
 assert.equal(getSkillTreeBonuses(state({b_extra_drop_chance:1,b_extra_loot:9})).extraLoot,10);
});
test("disabled passives and future mechanisms cannot be purchased",()=>{
 const s=state({a_block_damage:100,a_block_damage_percent:1000,a_mob_damage:100,a_mob_damage_percent:1000});
 for(const id of ["a_block_damage_prestige","a_mob_damage_prestige","c_keep_equipment","d_mob_spawn","d_buff_debuff"])assert.equal(getSkillUpgradeAvailability(s,999999,id).reason,"disabled");
});
test("damage bonuses and critical hit totals are additive and correctly scaled",()=>{
 const b=getSkillTreeBonuses(state({a_base_damage:100,a_base_damage_percent:260,a_block_damage:100,a_block_damage_percent:1000,a_critical_hit:1,a_critical_chance:59,a_critical_damage:50}));
 assert.equal(b.baseDamage,25);assert.equal(b.blockDamage,25);assert.equal(b.baseDamagePercent,2.6);
 assert.equal(b.blockDamagePercent,2.5);assert.equal(b.criticalChance,.6);assert.equal(b.criticalDamage,4);
});
test("Prestige passives scale from current Prestige and cap at 375 percent",()=>{
 const s=state({a_block_damage_prestige:1,a_mob_damage_prestige:1});
 assert.equal(getSkillTreeBonuses(s,5).blockDamagePercent,1.25);
 assert.equal(getSkillTreeBonuses(s,15).blockDamagePercent,3.75);
 assert.equal(getSkillTreeBonuses(s,20).mobDamagePercent,3.75);
});
test("utility upgrades reach all specified maximum effects",()=>{
 const s=state({b_extra_drop_chance:20,b_extra_loot:9,b_artifact_cooldown:50,b_artifact_uses:15,b_extra_fuel:40,b_smelt_time:38,b_liquid_yield:4,b_bucket_extraction:10,b_biome_cost:150,b_block_discovery:4,b_extra_prestige_sp:1});
 const b=getSkillTreeBonuses(s,5);
 assert.equal(b.bonusDropChance,1);assert.equal(b.extraLoot,10);assert.equal(b.artifactCooldownReduction,.5);
 assert.equal(b.artifactUseLimit,15);assert.equal(b.extraFuelSeconds,10);assert.equal(b.smeltTimeReduction,19);
 assert.equal(b.liquidYieldMultiplier,1.4);assert.equal(b.bucketExtractionBonus,10);assert.equal(b.biomeDiscount,.75);
 assert.equal(b.blockDiscoveryMultiplier,5);assert.equal(b.extraPrestigeSP,15);
});
test("Discovery multiplier starts at x1 and reaches x5 in four ranks",()=>{
 assert.equal(getSkillTreeBonuses(state({})).blockDiscoveryMultiplier,1);
 assert.equal(getSkillTreeBonuses(state({b_block_discovery:4})).blockDiscoveryMultiplier,5);
});
test("Prestige SP node immediately grants for previous levels and keeps future +15 rate",()=>{
 const n=SKILL_TREE_BRANCHES[1].nodes.find(x=>x.id==="b_extra_prestige_sp");
 assert.equal(getSkillNodeTotalEffect(n,1,5,state({b_extra_prestige_sp:1})),"+75 SP already granted · +15 per future Prestige");
 assert.equal(getSkillTreeBonuses(state({b_extra_prestige_sp:1}),12).extraPrestigeSP,15);
});
test("equipment and Furnace slot upgrades expose the requested increments",()=>{
 const b=getSkillTreeBonuses(state({c_tool_slots:2,c_sword_slots:2,c_furnace_slots:7}));
 assert.deepEqual([1+b.toolSlots,1+b.swordSlots,3+b.furnaceSlots],[3,3,10]);
});
test("SP price schedule preserves the approved progression costs",()=>{
 assert.equal(getSkillUpgradeCost("a_base_damage",1),5);assert.equal(getSkillUpgradeCost("a_base_damage",21),6);
 assert.equal(getSkillUpgradeCost("a_base_damage_percent",260),25);assert.equal(getSkillUpgradeCost("a_block_damage_percent",1000),22);
 assert.equal(getSkillUpgradeCost("b_extra_prestige_sp",1),1000);assert.equal(getSkillUpgradeCost("c_furnace_slots",7),852);assert.equal(getSkillUpgradeCost("c_keep_workbench_stations",1),1000);
 assert.equal(getSkillUpgradeCost("c_auto_craft_artifact",1),5);assert.equal(getSkillUpgradeCost("c_keep_artifacts",1),19);assert.equal(getSkillUpgradeCost("c_keep_artifacts",7),19);
});
test("Keep Artifacts unlocks Hotbar slots one rank at a time and Inventory at Rank 7",()=>{
 const empty=state({});
 const first=upgradeSkill(empty,133,"c_keep_artifacts");
 assert.equal(first.success,true);
 assert.equal(first.cost,19);
 assert.equal(first.level,1);
 assert.equal(getSkillTreeBonuses(first.skillTreeState).keepArtifactHotbarSlots,1);
 assert.equal(getSkillTreeBonuses(first.skillTreeState).keepArtifactsOnPrestige,false);
 assert.equal(getSkillNodeTotalEffect(SKILL_TREE_BRANCHES[2].nodes.find(node=>node.id==="c_keep_artifacts"),1,0,first.skillTreeState),"Keep Artifact Hotbar slot 1");

 let tree=first.skillTreeState, points=first.skillTreePoints;
 for(let rank=2;rank<=7;rank+=1){
  const result=upgradeSkill(tree,points,"c_keep_artifacts");
  assert.equal(result.success,true);
  assert.equal(result.cost,19);
  assert.equal(result.level,rank);
  assert.equal(getSkillTreeBonuses(result.skillTreeState).keepArtifactHotbarSlots,rank === 7 ? 6 : rank);
  assert.equal(getSkillTreeBonuses(result.skillTreeState).keepArtifactsOnPrestige,rank === 7);
  tree=result.skillTreeState;
  points=result.skillTreePoints;
 }
 assert.equal(points,0);
 assert.equal(getSkillNodeLevel(tree,"c_keep_artifacts"),7);
 assert.deepEqual(tree.paidCosts.c_keep_artifacts,[19,19,19,19,19,19,19]);
 assert.equal(getSkillTreePointsSpent(tree),133);
 assert.equal(getSkillTreeBonuses(tree).keepArtifactHotbarSlots,6);
 assert.equal(getSkillTreeBonuses(tree).keepArtifactsOnPrestige,true);
 assert.equal(getSkillNodeTotalEffect(SKILL_TREE_BRANCHES[2].nodes.find(node=>node.id==="c_keep_artifacts"),7,0,tree),"Keep all Artifacts in Inventory and all six Hotbar slots");
});

test("purchase deducts only the next rank price and stores versioned rank",()=>{
 const result=upgradeSkill(state({}),10,"a_base_damage");
 assert.equal(result.success,true);assert.equal(result.cost,5);assert.equal(result.skillTreePoints,5);
 assert.equal(getSkillNodeLevel(result.skillTreeState,"a_base_damage"),1);assert.equal(getSkillTreePointsSpent(result.skillTreeState),5);
});
test("upgrade total effects show accumulated rank values",()=>{
 assert.equal(getSkillNodeTotalEffect(SKILL_TREE_BRANCHES[0].nodes[0],100),"+25 Base Damage");
 assert.equal(getSkillNodeTotalEffect(SKILL_TREE_BRANCHES[1].nodes.find(x=>x.id==="b_block_discovery"),4),"×5 Discovery Points");
});

test("Skill Tree v2 reset preview refunds every current rank without changing lifetime earned SP",()=>{
 const investedTree=state({a_base_damage:2,b_extra_loot:1,b_extra_drop_chance:1});
 const invested=getSkillTreePointsSpent(investedTree);
 const preview=getSkillResetPreview(investedTree,17);
 assert.equal(preview.canReset,true);
 assert.equal(preview.totalRanks,4);
 assert.equal(preview.investedPoints,invested);
 assert.equal(preview.refundedPoints,invested);
 assert.equal(preview.resultingSkillPoints,17+invested);
 assert.deepEqual(new Set(preview.resetNodeIds),new Set(["a_base_damage","b_extra_loot","b_extra_drop_chance"]));
 const result=refundAllSkillPoints(investedTree,17);
 assert.equal(result.success,true);
 assert.equal(result.refundedPoints,invested);
 assert.equal(result.skillTreePoints,17+invested);
 assert.deepEqual(result.skillTreeState.levels,{});
 assert.equal(getSkillTreePointsSpent(result.skillTreeState),0);
});
test("Skill Tree reset handles legacy ranks and prevents unsafe SP overflow",()=>{
 const legacy={levels:{strong_hands:2,steady_heat:1}};
 assert.equal(getSkillResetPreview(legacy,4).investedPoints,3);
 assert.equal(refundAllSkillPoints(legacy,4).skillTreePoints,7);
 const overflow=getSkillResetPreview(state({a_base_damage:1}),Number.MAX_SAFE_INTEGER);
 assert.equal(overflow.canReset,false);
 assert.equal(overflow.reason,"points-overflow");
 assert.equal(refundAllSkillPoints(state({a_base_damage:1}),Number.MAX_SAFE_INTEGER).reason,"points-overflow");
});
test("reset with no investments does not manufacture Skill Points",()=>{
 const preview=getSkillResetPreview(state({}),12);
 assert.equal(preview.canReset,false);
 assert.equal(preview.investedPoints,0);
 assert.equal(preview.resultingSkillPoints,12);
 const result=refundAllSkillPoints(state({}),12);
 assert.equal(result.success,false);
 assert.equal(result.skillTreePoints,12);
});


test("v2 Skill Tree saves migrate ranks while preserving their original SP refund amounts",()=>{
 const oldSave={version:2,levels:{a_base_damage:2,b_extra_loot:1}};
 const migrated=createSkillTreeState(oldSave);
 assert.equal(migrated.version,5);
 assert.equal(getSkillNodeLevel(migrated,"a_base_damage"),2);
 assert.equal(getSkillTreePointsSpent(migrated),6+20);
 const preview=getSkillResetPreview(oldSave,0);
 assert.equal(preview.investedPoints,26);
 assert.equal(preview.refundedPoints,26);
});


test("v2/v3 Keep Artifacts purchases migrate to full Rank 7 while retaining their net 128 SP cost",()=>{
 for (const version of [2,3]) {
  const migrated=createSkillTreeState({version,levels:{c_keep_artifacts:1},paidCosts:{c_keep_artifacts:[256]}});
  assert.equal(migrated.version,5);
  assert.equal(getSkillNodeLevel(migrated,"c_keep_artifacts"),7);
  assert.deepEqual(migrated.paidCosts.c_keep_artifacts,[128,0,0,0,0,0,0]);
  assert.equal(getSkillTreePointsSpent(migrated),128);
  assert.equal(getSkillTreeBonuses(migrated).keepArtifactHotbarSlots,6);
  assert.equal(getSkillTreeBonuses(migrated).keepArtifactsOnPrestige,true);
 }
});

test("v4 Keep Artifacts saves without paid-cost metadata retain their historical 128 SP investment",()=>{
 const migrated=createSkillTreeState({version:4,levels:{c_keep_artifacts:1}});
 assert.equal(getSkillNodeLevel(migrated,"c_keep_artifacts"),7);
 assert.deepEqual(migrated.paidCosts.c_keep_artifacts,[128,0,0,0,0,0,0]);
 assert.equal(getSkillTreePointsSpent(migrated),128);
});

test("v4 Skill Tree reset previews still treat migrated upgrades as current nodes",()=>{
 const oldSave={version:4,levels:{c_keep_artifacts:1},paidCosts:{c_keep_artifacts:[128]}};
 const preview=getSkillResetPreview(oldSave,10);
 assert.equal(preview.canReset,true);
 assert.equal(preview.totalRanks,7);
 assert.equal(preview.investedPoints,128);
 assert.equal(preview.refundedPoints,128);
 assert.deepEqual(preview.resetNodeIds,["c_keep_artifacts"]);
});

test("v4 Keep Artifacts purchases are grandfathered at Rank 7 without changing their 128 SP investment",()=>{
 const migrated=createSkillTreeState({version:4,levels:{c_keep_artifacts:1},paidCosts:{c_keep_artifacts:[128]}});
 assert.equal(migrated.version,5);
 assert.equal(getSkillNodeLevel(migrated,"c_keep_artifacts"),7);
 assert.deepEqual(migrated.paidCosts.c_keep_artifacts,[128,0,0,0,0,0,0]);
 assert.equal(getSkillTreePointsSpent(migrated),128);
});
test("Act-split upgrades cap available ranks by the highest unlocked Act",()=>{
 const base=state({a_base_damage:100});
 const first=upgradeSkill(state({a_base_damage:100}),100000,"a_base_damage_percent",1);
 assert.equal(first.success,true);
 const atCap=state({a_base_damage:100,a_base_damage_percent:65});
 const locked=getSkillUpgradeAvailability(atCap,100000,"a_base_damage_percent",1);
 assert.equal(locked.canUpgrade,false);
 assert.equal(locked.reason,"act-locked");
 assert.equal(locked.requiredAct,2);
 assert.equal(locked.availableMaxLevel,65);
 assert.equal(upgradeSkill(atCap,100000,"a_base_damage_percent",1).reason,"act-locked");
 assert.equal(upgradeSkill(atCap,100000,"a_base_damage_percent",2).success,true);
});

test("Auto Equip upgrades unlock separately at five SP each and default inactive",()=>{
 const empty=state({});
 const bonuses=getSkillTreeBonuses(empty,1);
 assert.equal(bonuses.autoToolEquip,false);
 assert.equal(bonuses.autoSwordEquip,false);
 assert.equal(bonuses.autoCraftingArtifact,false);
 assert.equal(getSkillUpgradeCost("c_auto_tool_equip",1),5);
 assert.equal(getSkillUpgradeCost("c_auto_sword_equip",1),5);
 const tool=upgradeSkill(empty,5,"c_auto_tool_equip",1);
 assert.equal(tool.success,true);
 assert.equal(getSkillTreeBonuses(tool.skillTreeState,1).autoToolEquip,true);
 assert.equal(getSkillTreeBonuses(tool.skillTreeState,1).autoSwordEquip,false);
});

test("the rebalanced full Skill Tree budget targets approximately thirty Prestige cycles",()=>{
 const total=SKILL_TREE_BRANCHES.flatMap(branch=>branch.nodes).reduce((sum,node)=>{
   for(let rank=1;rank<=node.maxLevel;rank+=1) sum+=getSkillUpgradeCost(node.id,rank);
   return sum;
 },0);
 assert.equal(total,59247);
});

test("Keep Workbench Stations is a one-time 1,000 SP upgrade",()=>{
 const empty=state({});
 assert.equal(getSkillTreeBonuses(empty).keepWorkbenchStationsOnPrestige,false);
 assert.equal(getSkillUpgradeCost("c_keep_workbench_stations",1),1000);
 const purchased=upgradeSkill(empty,1000,"c_keep_workbench_stations");
 assert.equal(purchased.success,true);
 assert.equal(purchased.skillTreePoints,0);
 assert.equal(getSkillTreeBonuses(purchased.skillTreeState).keepWorkbenchStationsOnPrestige,true);
});


test("single-upgrade reset refunds only the selected node's recorded costs",()=>{
 const investedTree={
  version:SKILL_TREE_VERSION,
  levels:{a_base_damage:2,b_extra_fuel:1},
  paidCosts:{a_base_damage:[5,5],b_extra_fuel:[6]}
 };
 const preview=getSkillNodeResetPreview(investedTree,10,"a_base_damage");
 assert.equal(preview.canReset,true);
 assert.equal(preview.level,2);
 assert.equal(preview.investedPoints,10);
 assert.equal(preview.refundedPoints,10);
 assert.equal(preview.resultingSkillPoints,20);

 const result=refundSkillNodePoints(investedTree,10,"a_base_damage");
 assert.equal(result.success,true);
 assert.equal(result.skillTreePoints,20);
 assert.equal(result.refundedPoints,10);
 assert.equal(getSkillNodeLevel(result.skillTreeState,"a_base_damage"),0);
 assert.equal(getSkillNodeLevel(result.skillTreeState,"b_extra_fuel"),1);
 assert.deepEqual(result.skillTreeState.paidCosts,{b_extra_fuel:[6]});
 assert.equal(getSkillTreePointsSpent(result.skillTreeState),6);
});

test("single-upgrade reset cannot remove a prerequisite with purchased descendants",()=>{
 const investedTree=state({a_base_damage:1,a_base_damage_percent:1});
 const preview=getSkillNodeResetPreview(investedTree,100,"a_base_damage");
 assert.equal(preview.canReset,false);
 assert.equal(preview.reason,"dependent-upgrades");
 assert.deepEqual(preview.dependentNodeIds,["a_base_damage_percent"]);
 const result=refundSkillNodePoints(investedTree,100,"a_base_damage");
 assert.equal(result.success,false);
 assert.equal(result.reason,"dependent-upgrades");
 assert.equal(getSkillNodeLevel(result.skillTreeState,"a_base_damage"),1);
 assert.equal(getSkillNodeLevel(result.skillTreeState,"a_base_damage_percent"),1);
});

test("Auto-Activate is a one-time 20-SP upgrade that unlocks Artifact auto-use toggles", () => {
 const result=upgradeSkill(state({}),20,"b_auto_activate_artifact",1);
 assert.equal(result.success,true);
 assert.equal(result.cost,20);
 assert.equal(result.skillTreePoints,0);
 assert.equal(getSkillTreeBonuses(result.skillTreeState,1).autoActivateArtifact,true);
 assert.equal(getSkillUpgradeCost("b_auto_activate_artifact",1),20);
});

test("Auto Crafting Artifact is a five-SP one-time upgrade and unlocks its passive", () => {
 const result=upgradeSkill(state({}),5,"c_auto_craft_artifact",1);
 assert.equal(result.success,true);
 assert.equal(result.cost,5);
 assert.equal(getSkillTreeBonuses(result.skillTreeState,1).autoCraftingArtifact,true);
});
