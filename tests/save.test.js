import test from "node:test";
import assert from "node:assert/strict";
import { INVENTORY_ITEMS } from "../src/inventory.js";
import { createInitialState, BLOCKS_BY_SUBBIOME } from "../src/game.js";
import { createInventoryState } from "../src/inventory-state.js";
import { createEquipmentState } from "../src/equipment.js";
import { createWorkbenchState } from "../src/workbench.js";
import { createFurnaceState, FURNACE_ALL_RECIPES } from "../src/furnace.js";
import { STARTING_IC, NORMALIZED_IC_BALANCE } from "../src/economy.js";
import { GAME_SAVE_STORAGE_KEY, GAME_SAVE_VERSION, SUBBIOME_UNLOCK_VERSION, loadGameProgress, saveGameProgress } from "../src/save.js";
import { createSkillTreeState, getSkillTreePointsSpent, getSkillTreeBonuses } from "../src/skill-tree.js";
import { getSkillPointBreakdown } from "../src/skill-points.js";

function createStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
  };
}

function createProgress(overrides = {}) {
  const inventoryState = createInventoryState(INVENTORY_ITEMS);
  inventoryState.counts.emerald = 85;
  inventoryState.counts.ice_pick = 1;
  const workbenchState = createWorkbenchState();
  workbenchState.unlockedStations.add("crafting_table");
  workbenchState.craftedRecipes.add("ice_pick");
  const equipmentState = createEquipmentState();
  equipmentState.tool[0] = "ice_pick";
  return {
    state: { block: { id: "ice_block" }, hp: 12.5 },
    currentBiomeId: "tundra",
    unlockedBiomeIds: new Set(["plains", "tundra"]),
    inventoryState,
    catalystBalance: 9876,
    workbenchState,
    equipmentState,
    savedAt: 1234,
    skillTreeState: createSkillTreeState(),
    destroyedBlockCounts: { grass: 2, emerald_ore: 1 },
    ...overrides,
  };
}

test("save and load restore mining, inventory, biome, economy, workbench and equipment progress", () => {
  const storage = createStorage();
  assert.equal(saveGameProgress(storage, createProgress()), true);
  const raw = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  assert.equal(raw.version, GAME_SAVE_VERSION);
  assert.equal(raw.workbenchUnlockPolicyVersion, 2);
  const restored = loadGameProgress(storage, INVENTORY_ITEMS, 1000);
  assert.equal(restored.currentBiomeId, "tundra");
  assert.equal(restored.state.block.id, "ice_block");
  assert.equal(restored.state.hp, 12.5);
  assert.equal(restored.inventoryState.counts.emerald, 85);
  assert.equal(restored.catalystBalance, 9876);
  assert.ok(restored.unlockedBiomeIds.has("tundra"));
  assert.ok(restored.workbenchState.unlockedStations.has("crafting_table"));
  assert.ok(restored.workbenchState.craftedRecipes.has("ice_pick"));
  assert.equal(restored.equipmentState.tool[0], "ice_pick");
  assert.deepEqual(restored.skillTreeState.levels, {});
  assert.equal(restored.skillTreePoints,0);
  assert.equal(restored.skillTreeRefundedPoints,0);
  assert.equal(restored.skillTreeMigrationPending,false);
  assert.equal(getSkillPointBreakdown(restored.skillPointSources, restored.skillTreePoints, restored.skillTreeState).currentBalance, 0);
});



test("Daily Quest state round-trips through Local and Cloud-compatible game saves", () => {
  const storage = createStorage();
  const dailyQuestState = {
    version: 2,
    dayKey: "2027-01-01",
    rerollsUsed: 2,
    pendingRewardIC: 4,
    quests: [{
      id: "block:plains:grass",
      type: "block",
      sourceId: "plains",
      sourceName: "Plains",
      blockId: "grass",
      blockName: "Grass",
      targetCount: 30,
      progress: 12,
      rewardIC: 3,
      completed: false,
    }],
  };
  saveGameProgress(storage, createProgress({ dailyQuestState }));
  const raw = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  assert.deepEqual(raw.dailyQuestState, dailyQuestState);
  const restored = loadGameProgress(storage, INVENTORY_ITEMS, 1000);
  assert.deepEqual(restored.dailyQuestState, dailyQuestState);
});

test("legacy saves without Daily Quest data remain compatible", () => {
  const storage = createStorage();
  saveGameProgress(storage, createProgress());
  const raw = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  delete raw.dailyQuestState;
  storage.setItem(GAME_SAVE_STORAGE_KEY, JSON.stringify(raw));
  assert.equal(loadGameProgress(storage, INVENTORY_ITEMS, 1000).dailyQuestState, null);
});

test("legacy saves revoke the Furnace unlock previously granted automatically", () => {
  const storage = createStorage();
  saveGameProgress(storage, createProgress());
  const legacySave = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  delete legacySave.workbenchUnlockPolicyVersion;
  legacySave.unlockedStations.push("furnace");
  storage.setItem(GAME_SAVE_STORAGE_KEY, JSON.stringify(legacySave));

  const restored = loadGameProgress(storage, INVENTORY_ITEMS, 1000);
  assert.equal(restored.workbenchState.unlockedStations.has("furnace"), false);
  assert.equal(restored.workbenchState.unlockedStations.has("crafting_table"), true);
  assert.equal(restored.currentBiomeId, "tundra");
  assert.equal(restored.inventoryState.counts.emerald, 85);
});

test("current saves preserve a Furnace unlock purchased under the new policy", () => {
  const storage = createStorage();
  const progress = createProgress();
  progress.workbenchState.unlockedStations.add("furnace");
  saveGameProgress(storage, progress);

  const saved = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  assert.equal(saved.workbenchUnlockPolicyVersion, 2);
  const restored = loadGameProgress(storage, INVENTORY_ITEMS, 1000);
  assert.equal(restored.workbenchState.unlockedStations.has("furnace"), true);
});

test("Item Hotbar assignments round-trip even when the matching Inventory count is zero", () => {
  const storage = createStorage();
  const progress = createProgress({ itemHotbarState: ["emerald", "water", "coal", null, null, null] });
  progress.inventoryState.counts.emerald = 0;
  progress.inventoryState.counts.water = 0;
  saveGameProgress(storage, progress);
  const raw = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  assert.deepEqual(raw.itemHotbar, ["emerald", "water", "coal", null, null, null]);
  const restored = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.deepEqual(restored.itemHotbarState, ["emerald", "water", "coal", null, null, null]);
  assert.equal(restored.inventoryState.counts.emerald, 0);
  assert.equal(restored.inventoryState.counts.water, 0);
});

test("legacy saves default to six empty Item Hotbar slots and invalid assignments are cleared", () => {
  const storage = createStorage();
  saveGameProgress(storage, createProgress());
  const raw = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  delete raw.itemHotbar;
  storage.setItem(GAME_SAVE_STORAGE_KEY, JSON.stringify(raw));
  assert.deepEqual(loadGameProgress(storage, INVENTORY_ITEMS).itemHotbarState, [null, null, null, null, null, null]);

  raw.itemHotbar = ["ice_pick", "missing_item", "water", "water", "dynamite", null];
  storage.setItem(GAME_SAVE_STORAGE_KEY, JSON.stringify(raw));
  assert.deepEqual(loadGameProgress(storage, INVENTORY_ITEMS).itemHotbarState, [null, null, "water", null, null, null]);
});

test("legacy Skill Tree refunds preserve lifetime SP and do not refund twice", () => {
  const storage = createStorage();
  const progress = createProgress({
    skillTreePoints: 6,
    skillTreeState: createSkillTreeState({ levels: { strong_hands: 2, steady_heat: 1 } }),
  });
  saveGameProgress(storage,progress);
  const old=JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  old.skillTree={levels:{strong_hands:2,steady_heat:1}};
  storage.setItem(GAME_SAVE_STORAGE_KEY,JSON.stringify(old));

  const migrated=loadGameProgress(storage,INVENTORY_ITEMS);
  assert.equal(migrated.skillTreeRefundedPoints,3);
  assert.equal(migrated.skillTreeMigrationPending,true);
  assert.equal(migrated.skillTreePoints, 9);
  assert.deepEqual(migrated.skillTreeState.levels, {});
  const breakdown = getSkillPointBreakdown(migrated.skillPointSources, migrated.skillTreePoints, migrated.skillTreeState);
  assert.equal(breakdown.totalEarned, 9);
  assert.equal(breakdown.pointsUsed, 0);
  assert.equal(breakdown.currentBalance, 9);

  saveGameProgress(storage, createProgress({
    skillTreePoints: migrated.skillTreePoints,
    skillTreeState: migrated.skillTreeState,
    skillPointSources: migrated.skillPointSources,
  }));
  const loadedAgain = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.equal(loadedAgain.skillTreeRefundedPoints,0);
  assert.equal(loadedAgain.skillTreeMigrationPending,false);
  assert.equal(loadedAgain.skillTreePoints, 9);
  assert.deepEqual(loadedAgain.skillTreeState.levels, {});
});


test("v4 Keep Artifacts purchases migrate to Rank 7 without changing SP or creating a refund",()=>{
 const storage=createStorage();
 saveGameProgress(storage,createProgress());
 const old=JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
 old.skillTree={version:4,levels:{c_keep_artifacts:1},paidCosts:{c_keep_artifacts:[128]}};
 old.skillTreePoints=0;
 old.skillPointSources={prestige:0,encyclopedia:0,biomeUnlock:0,recovered:128};
 storage.setItem(GAME_SAVE_STORAGE_KEY,JSON.stringify(old));

 const migrated=loadGameProgress(storage,INVENTORY_ITEMS);
 assert.equal(migrated.skillTreePoints,0);
 assert.equal(migrated.skillTreeRefundedPoints,0);
 assert.equal(migrated.skillTreeMigrationPending,false);
 assert.equal(migrated.skillTreeState.version,5);
 assert.equal(migrated.skillTreeState.levels.c_keep_artifacts,7);
 assert.deepEqual(migrated.skillTreeState.paidCosts.c_keep_artifacts,[128,0,0,0,0,0,0]);
 assert.equal(getSkillTreePointsSpent(migrated.skillTreeState),128);
 assert.equal(getSkillTreeBonuses(migrated.skillTreeState).keepArtifactsOnPrestige,true);

 saveGameProgress(storage,createProgress({
  skillTreePoints:migrated.skillTreePoints,
  skillTreeState:migrated.skillTreeState,
  skillPointSources:migrated.skillPointSources,
 }));
 const loadedAgain=loadGameProgress(storage,INVENTORY_ITEMS);
 assert.equal(loadedAgain.skillTreeState.levels.c_keep_artifacts,7);
 assert.equal(loadedAgain.skillTreePoints,0);
 assert.equal(loadedAgain.skillTreeRefundedPoints,0);
});

test("Keep Artifacts price migration refunds 128 SP exactly once",()=>{
 for (const version of [2,3]) {
  const storage=createStorage();
  saveGameProgress(storage,createProgress());
  const old=JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  old.skillTree={version,levels:{c_keep_artifacts:1},paidCosts:{c_keep_artifacts:[256]}};
  old.skillTreePoints=0;
  old.skillPointSources={prestige:0,encyclopedia:0,biomeUnlock:0,recovered:256};
  storage.setItem(GAME_SAVE_STORAGE_KEY,JSON.stringify(old));
  const migrated=loadGameProgress(storage,INVENTORY_ITEMS);
  assert.equal(migrated.skillTreePoints,128);
  assert.equal(migrated.skillTreeRefundedPoints,128);
  assert.equal(migrated.skillTreeMigrationPending,true);
  assert.equal(migrated.skillTreeState.version,5);
  assert.deepEqual(migrated.skillTreeState.paidCosts.c_keep_artifacts,[128,0,0,0,0,0,0]);
  assert.equal(getSkillPointBreakdown(migrated.skillPointSources,migrated.skillTreePoints,migrated.skillTreeState).totalEarned,256);
  saveGameProgress(storage,createProgress({skillTreePoints:migrated.skillTreePoints,skillTreeState:migrated.skillTreeState,skillPointSources:migrated.skillPointSources}));
  const again=loadGameProgress(storage,INVENTORY_ITEMS);
  assert.equal(again.skillTreePoints,128);
  assert.equal(again.skillTreeRefundedPoints,0);
  assert.equal(again.skillTreeMigrationPending,false);
  assert.deepEqual(again.skillTreeState.paidCosts.c_keep_artifacts,[128,0,0,0,0,0,0]);
 }
});

test("world drops survive reload with remaining lifetime and unique instance IDs", () => {
  const storage = createStorage();
  const progress = createProgress();
  progress.inventoryState.detached = [
    { instanceId: 4, itemId: "emerald", stackCount: 3, expiresAt: 9000 },
    { instanceId: 5, itemId: "wood_scrap", stackCount: 2, expiresAt: 8000 },
    { instanceId: 6, itemId: "coal", stackCount: 1, expiresAt: 500 },
  ];
  progress.inventoryState.nextId = 6;
  saveGameProgress(storage, progress);
  const restored = loadGameProgress(storage, INVENTORY_ITEMS, 1000);
  assert.deepEqual(restored.inventoryState.detached.map((item) => item.instanceId), [4, 5]);
  assert.equal(restored.inventoryState.nextId, 6);
});

test("expired, unknown and malformed world drops are ignored", () => {
  const storage = createStorage();
  const progress = createProgress();
  progress.inventoryState.detached = [
    { instanceId: 1, itemId: "missing_item", stackCount: 1, expiresAt: 9000 },
    { instanceId: 2, itemId: "emerald", stackCount: 1, expiresAt: 9000 },
    { instanceId: 3, itemId: "coal", stackCount: 0, expiresAt: 9000 },
  ];
  saveGameProgress(storage, progress);
  const restored = loadGameProgress(storage, INVENTORY_ITEMS, 1000);
  assert.deepEqual(restored.inventoryState.detached.map((item) => item.instanceId), [2]);
});

test("locked biomes cannot be selected as the active biome and Plains is always unlocked", () => {
  const storage = createStorage();
  saveGameProgress(storage, createProgress({ currentBiomeId: "cave", unlockedBiomeIds: new Set(["plains"]) }));
  const restored = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.equal(restored.currentBiomeId, "plains");
  assert.deepEqual([...restored.unlockedBiomeIds], ["plains"]);
});

test("unknown block IDs fall back to the first block in the saved biome", () => {
  const storage = createStorage();
  const progress = createProgress({ state: { block: { id: "invalid_block" }, hp: 4 } });
  saveGameProgress(storage, progress);
  const restored = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.equal(restored.state.block.id, "berry_bush");
  assert.equal(restored.state.hp, 15);
});

test("equipment is restored only for owned items in valid unlocked slots", () => {
  const storage = createStorage();
  const progress = createProgress();
  progress.equipmentState.tool[1] = "ice_pick";
  progress.equipmentState.sword[0] = "ice_pick";
  progress.inventoryState.counts.ice_pick = 0;
  saveGameProgress(storage, progress);
  const restored = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.equal(restored.equipmentState.tool[0], null);
  assert.equal(restored.equipmentState.tool[1], null);
  assert.equal(restored.equipmentState.sword[0], null);
});

test("invalid currency data falls back to the normal starting balance", () => {
  const storage = createStorage();
  saveGameProgress(storage, createProgress({ catalystBalance: -1 }));
  assert.equal(loadGameProgress(storage, INVENTORY_ITEMS).catalystBalance, STARTING_IC);
});

test("IC balances above 80 million normalize to 9,999 and are persisted in the save", () => {
  const storage = createStorage();
  saveGameProgress(storage, createProgress({ catalystBalance: 80_000_001 }));
  const saved = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  assert.equal(saved.catalystBalance, NORMALIZED_IC_BALANCE);
  assert.equal(loadGameProgress(storage, INVENTORY_ITEMS).catalystBalance, NORMALIZED_IC_BALANCE);
  assert.equal(JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY)).catalystBalance, NORMALIZED_IC_BALANCE);
});

test("loading a legacy save above the IC threshold rewrites its stored balance", () => {
  const storage = createStorage();
  saveGameProgress(storage, createProgress({ catalystBalance: 150 }));
  const legacy = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  legacy.catalystBalance = 100_000_000;
  storage.setItem(GAME_SAVE_STORAGE_KEY, JSON.stringify(legacy));

  const restored = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.equal(restored.catalystBalance, NORMALIZED_IC_BALANCE);
  assert.equal(JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY)).catalystBalance, NORMALIZED_IC_BALANCE);
});

test("an IC balance of exactly 80 million is preserved", () => {
  const storage = createStorage();
  saveGameProgress(storage, createProgress({ catalystBalance: 80_000_000 }));
  assert.equal(loadGameProgress(storage, INVENTORY_ITEMS).catalystBalance, 80_000_000);
});

test("unsupported save versions and corrupt JSON are ignored", () => {
  const storage = createStorage({ [GAME_SAVE_STORAGE_KEY]: JSON.stringify({ version: 999 }) });
  assert.equal(loadGameProgress(storage, INVENTORY_ITEMS), null);
  storage.setItem(GAME_SAVE_STORAGE_KEY, "{broken");
  assert.equal(loadGameProgress(storage, INVENTORY_ITEMS), null);
});

test("save failures are handled without interrupting gameplay", () => {
  const storage = { setItem() { throw new Error("quota exceeded"); } };
  assert.equal(saveGameProgress(storage, createProgress()), false);
});

test("missing save data leaves a new game untouched", () => {
  assert.equal(loadGameProgress(createStorage(), INVENTORY_ITEMS), null);
  assert.equal(createInitialState(() => 0, "plains").block.id, "grass");
});


test("Plains Water and Tundra Cold Water pool states are saved and restored", () => {
  const storage = createStorage();
  const progress = createProgress({ currentBiomeId: "plains", unlockedBiomeIds: new Set(["plains"]), state: { block: { id: "grass" }, hp: 3, waterPuddle: true } });
  saveGameProgress(storage, progress);
  const raw = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  assert.equal(raw.waterPuddle, true);
  assert.equal(raw.waterSourcePercent, 10);
  assert.equal(loadGameProgress(storage, INVENTORY_ITEMS).state.waterPuddle, true);
  assert.equal(loadGameProgress(storage, INVENTORY_ITEMS).state.waterSourcePercent, 10);

  const nonGrass = createProgress({ state: { block: { id: "ice_block" }, hp: 12, waterPuddle: true } });
  saveGameProgress(storage, nonGrass);
  const restoredTundra = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.equal(restoredTundra.state.waterPuddle, true);
  assert.equal(restoredTundra.state.waterPuddleType, "cold_water");
  assert.equal(restoredTundra.state.waterSourcePercent, 35);
});

test("partially collected Liquid Source percentages survive reload", () => {
  const storage = createStorage();
  const progress = createProgress({
    currentBiomeId: "plains",
    unlockedBiomeIds: new Set(["plains"]),
    state: { block: { id: "grass" }, hp: 3, waterPuddle: true, waterPuddleType: "water", waterSourcePercent: 5 },
  });
  saveGameProgress(storage, progress);
  const restored = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.equal(restored.state.waterPuddle, true);
  assert.equal(restored.state.waterSourcePercent, 5);
});

test("Furnace slots, fuel countdown and smelting progress survive reload", () => {
  const storage = createStorage();
  const furnaceState = createFurnaceState();
  furnaceState.queue[0] = { recipe: FURNACE_ALL_RECIPES.find(recipe => recipe.id === "copper_bar"), count: 3 };
  furnaceState.queue[1] = { recipe: FURNACE_ALL_RECIPES.find(recipe => recipe.id === "gold_bar"), count: 1 };
  furnaceState.activeSlotIndex = 0;
  furnaceState.progressSeconds = 12;
  furnaceState.fuels[0] = { itemId: "coal", count: 2 };
  furnaceState.fuels[1] = { itemId: "wood_scrap", count: 4 };
  furnaceState.burningFuelItemId = "coal";
  furnaceState.fuelRemainingSeconds = 6;
  saveGameProgress(storage, createProgress({ furnaceState }));
  const restored = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.equal(restored.furnaceState.queue[0].recipe.id, "copper_bar");
  assert.equal(restored.furnaceState.queue[0].count, 3);
  assert.equal(restored.furnaceState.queue[1].recipe.id, "gold_bar");
  assert.equal(restored.furnaceState.queue[1].count, 1);
  assert.equal(restored.furnaceState.activeSlotIndex, 0);
  assert.deepEqual(restored.furnaceState.fuels[0], { itemId: "coal", count: 2 });
  assert.deepEqual(restored.furnaceState.fuels[1], { itemId: "wood_scrap", count: 4 });
  assert.equal(restored.furnaceState.burningFuelItemId, "coal");
  assert.equal(restored.furnaceState.progressSeconds, 12);
  assert.equal(restored.furnaceState.fuelRemainingSeconds, 6);
});


test("Tundra Cold Water pools and placed Water timers survive reload", () => {
  const storage = createStorage();
  const progress = createProgress({
    state: { block: { id: "ice_block" }, hp: 18, waterPuddle: true, waterPuddleType: "cold_water" },
    inventoryState: {
      ...createInventoryState(INVENTORY_ITEMS),
      detached: [{ instanceId: 9, itemId: "water", stackCount: 1, expiresAt: 50_000, placedAt: 1_000, placedBiomeId: "tundra" }],
      nextId: 10,
    },
  });
  saveGameProgress(storage, progress);
  const raw = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  assert.equal(raw.waterPuddleType, "cold_water");
  const restored = loadGameProgress(storage, INVENTORY_ITEMS, 2_000);
  assert.equal(restored.state.waterPuddle, true);
  assert.equal(restored.state.waterPuddleType, "cold_water");
  assert.deepEqual(restored.inventoryState.detached[0], {
    instanceId: 9, itemId: "water", stackCount: 1, expiresAt: 32_000, placedAt: 1_000, placedBiomeId: "tundra",
  });
});


test("crafted Omnidraw Syringe is restored when a legacy save consumed its single use", () => {
  const storage = createStorage();
  const progress = createProgress();
  progress.workbenchState.craftedRecipes.add("omnidraw_syringe");
  progress.inventoryState.counts.omnidraw_syringe = 0;
  saveGameProgress(storage, progress);
  const restored = loadGameProgress(storage, INVENTORY_ITEMS, 1000);
  assert.equal(restored.inventoryState.counts.omnidraw_syringe, 1);
  assert.ok(restored.workbenchState.craftedRecipes.has("omnidraw_syringe"));
});

test("legacy save does not duplicate an Omnidraw Syringe already dropped in the world", () => {
  const storage = createStorage();
  const progress = createProgress();
  progress.workbenchState.craftedRecipes.add("omnidraw_syringe");
  progress.inventoryState.counts.omnidraw_syringe = 0;
  progress.inventoryState.detached = [{ instanceId: 8, itemId: "omnidraw_syringe", stackCount: 1, expiresAt: 9000 }];
  saveGameProgress(storage, progress);
  const restored = loadGameProgress(storage, INVENTORY_ITEMS, 1000);
  assert.equal(restored.inventoryState.counts.omnidraw_syringe, 0);
  assert.equal(restored.inventoryState.detached[0].itemId, "omnidraw_syringe");
});

test("Prestige level and available Skill Tree Points include refunded upgrades", () => {
  const storage = createStorage();
  saveGameProgress(storage,createProgress({prestigeLevel:3,skillTreePoints:15}));
  const old=JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));old.skillTree={levels:{strong_hands:2,steady_heat:1}};storage.setItem(GAME_SAVE_STORAGE_KEY,JSON.stringify(old));
  const restored=loadGameProgress(storage,INVENTORY_ITEMS);
  assert.equal(restored.prestigeLevel, 3);
  assert.equal(restored.skillTreePoints, 18);
});

test("legacy saves without Prestige fields recover invested SP from the Tree", () => {
  const storage = createStorage();
  saveGameProgress(storage,createProgress());
  const saved=JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  saved.skillTree={levels:{strong_hands:2,steady_heat:1}};
  delete saved.prestigeLevel;
  delete saved.skillTreePoints;
  storage.setItem(GAME_SAVE_STORAGE_KEY, JSON.stringify(saved));
  const restored = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.equal(restored.prestigeLevel, 0);
  assert.equal(restored.skillTreePoints, 3);
});

 
test("Jungle progress, extracted liquids and Jungle Furnace fuel survive save and reload", () => {
  const storage = createStorage();
  const furnaceState = createFurnaceState();
  furnaceState.queue[0] = { recipe: FURNACE_ALL_RECIPES.find(recipe => recipe.id === "nickel_ingot"), count: 2 };
  furnaceState.activeSlotIndex = 0;
  furnaceState.progressSeconds = 12;
  furnaceState.fuels[0] = { itemId: "petrol_can", count: 1 };
  furnaceState.burningFuelItemId = "peat";
  furnaceState.fuelRemainingSeconds = 5;
  const progress = createProgress({
    state: { block: { id: "spike_trap_block" }, hp: 777, waterPuddle: false },
    currentBiomeId: "jungle",
    unlockedBiomeIds: new Set(["plains","tundra","cave","deep_caverns","desert","jungle"]),
    prestigeLevel: 1,
    furnaceState,
  });
  progress.inventoryState.counts.peat = 3;
  progress.inventoryState.counts.petrol_can = 1;
  progress.inventoryState.counts.liquid_poison = 1;
  progress.inventoryState.counts.raw_iron = 1;
  assert.equal(saveGameProgress(storage, progress), true);
  const restored = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.equal(restored.currentBiomeId, "jungle");
  assert.equal(restored.state.block.id, "spike_trap_block");
  assert.equal(restored.state.hp, 777);
  assert.equal(restored.inventoryState.counts.liquid_poison, 1);
  assert.equal(restored.inventoryState.counts.raw_iron, 1);
  assert.equal(restored.furnaceState.queue[0].recipe.id, "nickel_ingot");
  assert.equal(restored.furnaceState.queue[0].count, 2);
  assert.equal(restored.furnaceState.activeSlotIndex, 0);
  assert.deepEqual(restored.furnaceState.fuels[0], { itemId: "petrol_can", count: 1 });
  assert.equal(restored.furnaceState.burningFuelItemId, "peat");
  assert.equal(restored.furnaceState.progressSeconds, 12);
  assert.equal(restored.furnaceState.fuelRemainingSeconds, 5);
});


test("legacy Fuel inventory, world drops and Alloy Smelter queues migrate to Petrol Can", () => {
  const storage = createStorage();
  saveGameProgress(storage, createProgress());
  const legacySave = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  legacySave.inventoryCounts.fuel = 3;
  legacySave.inventoryCounts.petrol_can = 2;
  legacySave.detachedItems = [
    { instanceId: 12, itemId: "fuel", stackCount: 2, expiresAt: 9000 },
  ];
  legacySave.alloySmelterState = {
    queue: [{
      recipe: {
        id: "fuel", name: "Fuel", itemId: "fuel", image: "./sprites/liquid_fuel.png",
        materials: { coal: 1, peat: 3 }, fuel: {}, durationSeconds: 12,
      },
      count: 2,
    }],
    activeSlotIndex: 0,
    progressSeconds: 4,
  };
  storage.setItem(GAME_SAVE_STORAGE_KEY, JSON.stringify(legacySave));

  const restored = loadGameProgress(storage, INVENTORY_ITEMS, 1000);
  assert.equal(restored.inventoryState.counts.petrol_can, 5);
  assert.equal(Object.hasOwn(restored.inventoryState.counts, "fuel"), false);
  assert.deepEqual(restored.inventoryState.detached, [
    { instanceId: 12, itemId: "petrol_can", stackCount: 2, expiresAt: 9000 },
  ]);
  assert.equal(restored.furnaceState.queue[0].recipe.id, "petrol_can");
  assert.equal(restored.furnaceState.queue[0].recipe.itemId, "petrol_can");
  assert.equal(restored.furnaceState.progressSeconds, 4);
  assert.equal(Object.hasOwn(restored, "alloySmelterState"), false);
});


test("River unlock and active sub-biome, current block and Water source survive saving", () => {
  const storage = createStorage();
  const riverBlock = BLOCKS_BY_SUBBIOME.plains_river.find(block => block.id === "sugar_cane_crops");
  const riverState = { ...createInitialState(() => 0.5, "plains", "plains_river"), block: riverBlock, hp: riverBlock.maxHp };
  const progress = createProgress({
    state: riverState,
    currentBiomeId: "plains",
    currentSubbiomeId: "plains_river",
    unlockedBiomeIds: new Set(["plains"]),
    unlockedSubbiomeIds: new Set(["plains_river"]),
  });
  assert.equal(saveGameProgress(storage, progress), true);
  const saved = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  assert.equal(saved.currentSubbiomeId, "plains_river");
  assert.deepEqual(saved.unlockedSubbiomeIds, ["plains_river"]);
  const restored = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.equal(restored.currentBiomeId, "plains");
  assert.equal(restored.currentSubbiomeId, "plains_river");
  assert.ok(restored.unlockedSubbiomeIds.has("plains_river"));
  assert.equal(restored.state.block.id, "sugar_cane_crops");
  assert.equal(restored.state.hp, 6);
  assert.equal(restored.state.waterPuddle, true);
  assert.equal(restored.state.waterPuddleType, "water");
});

test("legacy saves without sub-biome progress load into the parent biome", () => {
  const storage = createStorage();
  saveGameProgress(storage, createProgress());
  const saved = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  delete saved.currentSubbiomeId;
  delete saved.unlockedSubbiomeIds;
  storage.setItem(GAME_SAVE_STORAGE_KEY, JSON.stringify(saved));
  const restored = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.equal(restored.currentSubbiomeId, null);
  assert.deepEqual([...restored.unlockedSubbiomeIds], []);
});

test("legacy saves clear the free Frozen Cave unlock while versioned unlocks survive", () => {
  const legacyStorage = createStorage();
  saveGameProgress(legacyStorage, createProgress({
    unlockedSubbiomeIds: new Set(["plains_river", "tundra_frozen_cave"]),
  }));
  const legacySave = JSON.parse(legacyStorage.getItem(GAME_SAVE_STORAGE_KEY));
  delete legacySave.subbiomeUnlockVersion;
  legacyStorage.setItem(GAME_SAVE_STORAGE_KEY, JSON.stringify(legacySave));

  const migrated = loadGameProgress(legacyStorage, INVENTORY_ITEMS);
  assert.equal(migrated.unlockedSubbiomeIds.has("tundra_frozen_cave"), false);
  assert.equal(migrated.unlockedSubbiomeIds.has("plains_river"), true);

  const currentStorage = createStorage();
  saveGameProgress(currentStorage, createProgress({
    unlockedSubbiomeIds: new Set(["tundra_frozen_cave"]),
  }));
  const currentSave = JSON.parse(currentStorage.getItem(GAME_SAVE_STORAGE_KEY));
  assert.equal(currentSave.subbiomeUnlockVersion, SUBBIOME_UNLOCK_VERSION);

  const current = loadGameProgress(currentStorage, INVENTORY_ITEMS);
  assert.equal(current.unlockedSubbiomeIds.has("tundra_frozen_cave"), true);
});

test("River cannot be restored as active without being unlocked", () => {
  const storage = createStorage();
  const riverState = createInitialState(() => 0, "plains", "plains_river");
  saveGameProgress(storage, createProgress({
    state: riverState,
    currentBiomeId: "plains",
    currentSubbiomeId: "plains_river",
    unlockedSubbiomeIds: new Set(),
  }));
  const restored = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.equal(restored.currentSubbiomeId, null);
});

test("Picking Gloves uses and cooldown survive saving and loading", () => {
  const storage = createStorage();
  const progress = createProgress({
    artifactAbilityState: { picking_gloves: { usesRemaining: 0, cooldownEndsAt: 61_000 } },
  });
  assert.equal(saveGameProgress(storage, progress), true);
  const restored = loadGameProgress(storage, INVENTORY_ITEMS, 31_000);
  assert.deepEqual(restored.artifactAbilityState, {
    picking_gloves: { usesRemaining: 0, cooldownEndsAt: 61_000 },
    wood_bucket: { usesRemaining: 5, cooldownEndsAt: null },
    dynamite: { usesRemaining: 10, cooldownEndsAt: null },
    flint_and_steel: { cooldownEndsAt: null },
  });
  const recharged = loadGameProgress(storage, INVENTORY_ITEMS, 61_000);
  assert.deepEqual(recharged.artifactAbilityState, {
    picking_gloves: { usesRemaining: 5, cooldownEndsAt: null },
    wood_bucket: { usesRemaining: 5, cooldownEndsAt: null },
    dynamite: { usesRemaining: 10, cooldownEndsAt: null },
    flint_and_steel: { cooldownEndsAt: null },
  });
});

test("Flint and Steel's burning block marker survives a save but is cleared for another block",()=>{
 const storage=createStorage();
 assert.equal(saveGameProgress(storage,createProgress({burningBlockId:"ice_block"})),true);
 const restored=loadGameProgress(storage,INVENTORY_ITEMS,1_000);
 assert.equal(restored.burningBlockId,"ice_block");
 const raw=JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
 raw.blockId="snow";
 storage.setItem(GAME_SAVE_STORAGE_KEY,JSON.stringify(raw));
 assert.equal(loadGameProgress(storage,INVENTORY_ITEMS,1_000).burningBlockId,null);
});

test("legacy saves without Artifact ability state receive five Picking Gloves uses", () => {
  const storage = createStorage();
  saveGameProgress(storage, createProgress());
  const saved = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  delete saved.artifactAbilityState;
  storage.setItem(GAME_SAVE_STORAGE_KEY, JSON.stringify(saved));
  const restored = loadGameProgress(storage, INVENTORY_ITEMS, 1000);
  assert.deepEqual(restored.artifactAbilityState, {
    picking_gloves: { usesRemaining: 5, cooldownEndsAt: null },
    wood_bucket: { usesRemaining: 5, cooldownEndsAt: null },
    dynamite: { usesRemaining: 10, cooldownEndsAt: null },
    flint_and_steel: { cooldownEndsAt: null },
  });
});


test("Wood Bucket cooldown survives save and load", () => {
  const storage = createStorage();
  const progress = createProgress({
    artifactAbilityState: {
      picking_gloves: { usesRemaining: 5, cooldownEndsAt: null },
      wood_bucket: { cooldownEndsAt: 20_000 },
    },
  });
  assert.equal(saveGameProgress(storage, progress), true);
  const restored = loadGameProgress(storage, INVENTORY_ITEMS, 10_000);
  assert.deepEqual(restored.artifactAbilityState.wood_bucket, { usesRemaining: 0, cooldownEndsAt: 20_000 });
  const ready = loadGameProgress(storage, INVENTORY_ITEMS, 20_000);
  assert.deepEqual(ready.artifactAbilityState.wood_bucket, { usesRemaining: 5, cooldownEndsAt: null });
});



test("destroyed block discovery counts persist across saves and ignore malformed entries", () => {
  const storage = createStorage();
  const progress = createProgress({
    destroyedBlockCounts: {
      grass: 4,
      emerald_ore: 2,
      missing_block: 99,
      oak_log: -1,
      cobblestone: 1.5,
    },
  });
  assert.equal(saveGameProgress(storage, progress), true);
  const raw = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  assert.equal(raw.destroyedBlockCounts.grass, 4);
  assert.equal(raw.destroyedBlockCounts.emerald_ore, 2);
  assert.equal(raw.destroyedBlockCounts.missing_block, undefined);
  assert.equal(raw.destroyedBlockCounts.oak_log, 0);
  assert.equal(raw.destroyedBlockCounts.cobblestone, 0);

  const restored = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.equal(restored.destroyedBlockCounts.grass, 4);
  assert.equal(restored.destroyedBlockCounts.emerald_ore, 2);
  assert.equal(restored.destroyedBlockCounts.oak_log, 0);
});

test("legacy saves at Prestige 1 or higher start with locked Encyclopedia images", () => {
  const storage = createStorage();
  saveGameProgress(storage, createProgress({
    prestigeLevel: 1,
    destroyedBlockCounts: { grass: 12, emerald_ore: 5 },
  }));
  const legacy = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  delete legacy.discoveredBlockIds;
  storage.setItem(GAME_SAVE_STORAGE_KEY, JSON.stringify(legacy));

  const restored = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.deepEqual([...restored.discoveredBlockIds], []);
  assert.equal(restored.destroyedBlockCounts.grass, 12);
  assert.equal(restored.destroyedBlockCounts.emerald_ore, 5);
});

test("older save data without destroyed block counts starts encyclopedia discoveries at zero", () => {
  const storage = createStorage();
  const progress = createProgress();
  delete progress.destroyedBlockCounts;
  saveGameProgress(storage, progress);
  const raw = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  delete raw.destroyedBlockCounts;
  storage.setItem(GAME_SAVE_STORAGE_KEY, JSON.stringify(raw));

  const restored = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.equal(restored.destroyedBlockCounts.grass, 0);
  assert.equal(restored.destroyedBlockCounts.diamond_ore, 0);
});


test("Multi-Prestige Discovery multiplier survives save and load", () => {
  const storage = createStorage();
  const progress = createProgress({ prestigeLevel: 12, multiPrestigePenaltyBiomeId: "lava_fields", multiPrestigeDiscoveryMultiplier: 5 });
  assert.equal(saveGameProgress(storage, progress), true);
  const raw = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  assert.equal(raw.multiPrestigeDiscoveryMultiplier, 5);
  const restored = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.equal(restored.multiPrestigeDiscoveryMultiplier, 5);
});

test("legacy Multi-Prestige saves recover the recorded x5 batch multiplier", () => {
  const storage = createStorage();
  saveGameProgress(storage, createProgress({ prestigeLevel: 12, multiPrestigePenaltyBiomeId: "lava_fields" }));
  const raw = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  // Simulate the old save shape before multiplier normalization: it retained
  // the penalty target marker but did not serialize the selected batch size.
  raw.multiPrestigePenaltyBiomeId = "lava_fields";
  delete raw.multiPrestigeDiscoveryMultiplier;
  storage.setItem(GAME_SAVE_STORAGE_KEY, JSON.stringify(raw));
  assert.equal(loadGameProgress(storage, INVENTORY_ITEMS).multiPrestigeDiscoveryMultiplier, 5);
});

test("Encyclopedia discoveries are saved separately from lifetime destroyed block counts", () => {
  const storage = createStorage();
  const progress = createProgress({
    prestigeLevel: 1,
    destroyedBlockCounts: { grass: 8, jungle_log: 4 },
    discoveredBlockIds: new Set(["jungle_log"]),
  });
  assert.equal(saveGameProgress(storage, progress), true);
  const raw = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  assert.deepEqual(raw.discoveredBlockIds, ["jungle_log"]);
  assert.equal(raw.destroyedBlockCounts.grass, 8);
  assert.equal(raw.destroyedBlockCounts.jungle_log, 4);

  const restored = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.deepEqual([...restored.discoveredBlockIds], ["jungle_log"]);
  assert.equal(restored.destroyedBlockCounts.grass, 8);
  assert.equal(restored.destroyedBlockCounts.jungle_log, 4);
});

test("Prestige can clear Encyclopedia discoveries without clearing destroyed counts", () => {
  const storage = createStorage();
  const progress = createProgress({
    prestigeLevel: 1,
    destroyedBlockCounts: { grass: 8, emerald_ore: 3 },
    discoveredBlockIds: new Set(),
  });
  saveGameProgress(storage, progress);
  const restored = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.deepEqual([...restored.discoveredBlockIds], []);
  assert.equal(restored.destroyedBlockCounts.grass, 8);
  assert.equal(restored.destroyedBlockCounts.emerald_ore, 3);
});

test("legacy saves without current-cycle discoveries do not reuse lifetime destroyed block counts", () => {
  const storage = createStorage();
  saveGameProgress(storage, createProgress({
    destroyedBlockCounts: { grass: 2, emerald_ore: 1 },
  }));
  const legacy = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  delete legacy.discoveredBlockIds;
  storage.setItem(GAME_SAVE_STORAGE_KEY, JSON.stringify(legacy));

  const restored = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.deepEqual([...restored.discoveredBlockIds], []);
  assert.equal(restored.destroyedBlockCounts.grass, 2);
  assert.equal(restored.destroyedBlockCounts.emerald_ore, 1);
});


test("Dynamite per-use cooldown and remaining charges survive saving and loading", () => {
  const storage = createStorage();
  const progress = createProgress({
    artifactAbilityState: {
      dynamite: { usesRemaining: 7, cooldownEndsAt: 45_000 },
    },
  });
  assert.equal(saveGameProgress(storage, progress), true);
  const restored = loadGameProgress(storage, INVENTORY_ITEMS, 40_000);
  assert.deepEqual(restored.artifactAbilityState.dynamite, {
    usesRemaining: 7, cooldownEndsAt: 45_000,
  });
  const ready = loadGameProgress(storage, INVENTORY_ITEMS, 45_000);
  assert.deepEqual(ready.artifactAbilityState.dynamite, {
    usesRemaining: 7, cooldownEndsAt: null,
  });
});


test("older saves without a source ledger are automatically recovered on load", () => {
  const storage = createStorage();
  const progress = createProgress({
    prestigeLevel: 1,
    skillTreePoints: 7,
    skillTreeState: createSkillTreeState(),
    discoveredBlockIds: new Set(["grass", "emerald_ore"]),
  });
  saveGameProgress(storage, progress);

  // Simulate a cloud save created before Skill Point sources were recorded.
  const legacySave = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  delete legacySave.skillPointSources;
  storage.setItem(GAME_SAVE_STORAGE_KEY, JSON.stringify(legacySave));

  const restored = loadGameProgress(storage, INVENTORY_ITEMS, 1000);
  assert.deepEqual(restored.skillPointSources, {
    prestige: 5,
    encyclopedia: 2,
    biomeUnlock: 0,
    recovered: 0,
    contentCompensation: 0,
  });
});


test("legacy Alloy Smelter queue is migrated into Furnace and omitted from new saves", () => {
  const storage = createStorage();
  saveGameProgress(storage, createProgress());
  const raw = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  raw.unlockedStations.push("alloy_smelter");
  raw.alloySmelterState = {
    queue: [{
      recipe: {
        id: "cupronickel_ingot",
        name: "Cupronickel Ingot",
        itemId: "cupronickel_ingot",
        image: "./sprites/cupronickel_ingot.png",
        materials: { raw_copper: 1, nickel_rod: 1 },
        fuel: { petrol_can: 1 },
        durationSeconds: 18
      },
      count: 2
    }],
    activeSlotIndex: 0,
    progressSeconds: 5
  };
  raw.inventoryCounts.raw_copper = 0;
  raw.inventoryCounts.nickel_rod = 0;
  raw.inventoryCounts.petrol_can = 0;
  storage.setItem(GAME_SAVE_STORAGE_KEY, JSON.stringify(raw));

  const migrated = loadGameProgress(storage, INVENTORY_ITEMS, 1000);
  assert.equal(migrated.furnaceState.queue[0].recipe.id, "cupronickel_ingot");
  assert.equal(migrated.furnaceState.queue[0].count, 2);
  assert.equal(migrated.furnaceState.progressSeconds, 5);
  assert.equal(migrated.workbenchState.unlockedStations.has("alloy_smelter"), false);
  assert.equal(migrated.inventoryState.counts.raw_copper, 0);
  assert.equal(migrated.inventoryState.counts.nickel_rod, 0);
  assert.equal(migrated.inventoryState.counts.petrol_can, 0);

  saveGameProgress(storage, {
    ...createProgress(),
    furnaceState: migrated.furnaceState,
  });
  const newSave = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  assert.equal(Object.hasOwn(newSave, "alloySmelterState"), false);
});


test("saved world drops with more than 30 seconds remaining are capped on restore", () => {
  const storage = createStorage();
  const progress = createProgress();
  progress.inventoryState.detached = [
    { instanceId: 4, itemId: "emerald", stackCount: 1, expiresAt: 91_000 },
  ];
  saveGameProgress(storage, progress);
  const restored = loadGameProgress(storage, INVENTORY_ITEMS, 1_000);
  assert.equal(restored.inventoryState.detached.length, 1);
  assert.equal(restored.inventoryState.detached[0].expiresAt, 31_000);
});

test("duplicate block IDs restore the block definition from the active region", () => {
  const plainsStorage = createStorage();
  saveGameProgress(plainsStorage, createProgress({
    state: { block: { id: "cobblestone" }, hp: 7 },
    currentBiomeId: "plains",
    currentSubbiomeId: null,
    unlockedBiomeIds: new Set(["plains"]),
  }));
  const restoredPlains = loadGameProgress(plainsStorage, INVENTORY_ITEMS);
  assert.equal(restoredPlains.state.block.name, "Cobblestone");
  assert.equal(restoredPlains.state.hp, 7);

  const riverStorage = createStorage();
  saveGameProgress(riverStorage, createProgress({
    state: { block: { id: "cobblestone" }, hp: 7 },
    currentBiomeId: "plains",
    currentSubbiomeId: "plains_river",
    unlockedBiomeIds: new Set(["plains"]),
    unlockedSubbiomeIds: new Set(["plains_river"]),
  }));
  const restoredRiver = loadGameProgress(riverStorage, INVENTORY_ITEMS);
  assert.equal(restoredRiver.state.block.name, "Cobble Rock");
  assert.equal(restoredRiver.state.hp, 7);
});

test("per-slot Artifact Auto-Activate preferences survive save/load and empty slots reset to off", () => {
 const storage=createStorage();
 const progress=createProgress();
 progress.inventoryState.counts.wood_bucket=1;
 progress.equipmentState.artifact[2]="wood_bucket";
 progress.equipmentState.artifactAutoUseSlots[2]=true;
 progress.equipmentState.artifactAutoUseSlots[3]=true;
 assert.equal(saveGameProgress(storage,progress),true);
 const restored=loadGameProgress(storage,INVENTORY_ITEMS,1000);
 assert.equal(restored.equipmentState.artifact[2],"wood_bucket");
 assert.deepEqual(restored.equipmentState.artifactAutoUseSlots,[false,false,true,false,false,false]);
});

test("pinned equipped Artifacts survive save/load without remaining usable inventory", () => {
 const storage=createStorage();
 const progress=createProgress();
 progress.inventoryState.counts.wood_bucket=0;
 progress.equipmentState.artifact[2]="wood_bucket";
 progress.equipmentState.artifactPinnedSlots[2]=true;
 assert.equal(saveGameProgress(storage,progress),true);
 const restored=loadGameProgress(storage,INVENTORY_ITEMS,1000);
 assert.equal(restored.equipmentState.artifact[2],"wood_bucket");
 assert.equal(restored.equipmentState.artifactPinnedSlots[2],true);
 assert.equal(restored.inventoryState.counts.wood_bucket,0);
});


test("Curse of Regressions x2–x5 persists while its target biome remains locked", () => {
  const storage = createStorage();
  const inactive = createProgress({
    prestigeLevel: 6,
    multiPrestigePenaltyBiomeId: "lava_fields",
    multiPrestigeDiscoveryMultiplier: 1,
  });
  saveGameProgress(storage, inactive);
  let saved = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  assert.equal(saved.multiPrestigePenaltyBiomeId, null);
  assert.equal(saved.multiPrestigeDiscoveryMultiplier, 1);

  for (const multiplier of [2, 3, 4, 5]) {
    const active = createProgress({
      prestigeLevel: 7 + multiplier,
      multiPrestigePenaltyBiomeId: "lava_fields",
      multiPrestigeDiscoveryMultiplier: multiplier,
    });
    saveGameProgress(storage, active);
    saved = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
    assert.equal(saved.multiPrestigePenaltyBiomeId, "lava_fields");
    assert.equal(saved.multiPrestigeDiscoveryMultiplier, multiplier);
    const restored = loadGameProgress(storage, INVENTORY_ITEMS, 1000);
    assert.equal(restored.multiPrestigePenaltyBiomeId, "lava_fields");
    assert.equal(restored.multiPrestigeDiscoveryMultiplier, multiplier);
  }

  const unlocked = createProgress({
    prestigeLevel: 12,
    unlockedBiomeIds: new Set(["plains", "tundra", "cave", "deep_caverns", "desert", "jungle", "ocean", "lava_fields"]),
    multiPrestigePenaltyBiomeId: "lava_fields",
    multiPrestigeDiscoveryMultiplier: 5,
  });
  saveGameProgress(storage, unlocked);
  saved = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  assert.equal(saved.multiPrestigePenaltyBiomeId, null);
  assert.equal(saved.multiPrestigeDiscoveryMultiplier, 1);
});

 
test("all-biomes-unlocked Curse mode survives save/load even after its target biome is unlocked", () => {
  const storage = createStorage();
  const progress = createProgress({
    prestigeLevel: 12,
    unlockedBiomeIds: new Set(["plains", "tundra", "cave", "deep_caverns", "desert", "jungle", "ocean", "lava_fields"]),
    multiPrestigePenaltyBiomeId: "lava_fields",
    multiPrestigeDiscoveryMultiplier: 5,
    multiPrestigeAllBiomesUnlockedAtPrestige: true,
  });
  assert.equal(saveGameProgress(storage, progress), true);
  const saved = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  assert.equal(saved.multiPrestigePenaltyBiomeId, "lava_fields");
  assert.equal(saved.multiPrestigeDiscoveryMultiplier, 5);
  assert.equal(saved.multiPrestigeAllBiomesUnlockedAtPrestige, true);

  const restored = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.equal(restored.multiPrestigePenaltyBiomeId, "lava_fields");
  assert.equal(restored.multiPrestigeDiscoveryMultiplier, 5);
  assert.equal(restored.multiPrestigeAllBiomesUnlockedAtPrestige, true);
});

test("ordinary target-biome Curse saves keep the original unlock condition", () => {
  const storage = createStorage();
  const progress = createProgress({
    prestigeLevel: 12,
    multiPrestigePenaltyBiomeId: "lava_fields",
    multiPrestigeDiscoveryMultiplier: 5,
    multiPrestigeAllBiomesUnlockedAtPrestige: false,
  });
  assert.equal(saveGameProgress(storage, progress), true);
  const saved = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  assert.equal(saved.multiPrestigeAllBiomesUnlockedAtPrestige, false);
  const restored = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.equal(restored.multiPrestigeAllBiomesUnlockedAtPrestige, false);
});


test("Prestige cycle history and content compensation claims round-trip through game saves", () => {
  const storage = createStorage();
  const history = {
    version: 1,
    nextCycleId: 2,
    completedCycles: [{
      id: "cycle-1",
      contentVersion: 1,
      prestigeLevel: 5,
      eligibleBiomeIds: ["plains", "deep_caverns"],
      discoveryMultiplier: 2,
      blockDiscoveryMultiplier: 3,
      estimated: false,
    }],
  };
  const claims = new Set(["block:new_plains_block:cycle:cycle-1"]);
  const cycleContext = {
    contentVersion: 1,
    discoveryMultiplier: 5,
    blockDiscoveryMultiplier: 3,
    curseExpiredEarly: true,
  };
  assert.equal(saveGameProgress(storage, createProgress({
    prestigeLevel: 5,
    prestigeCycleHistory: history,
    prestigeCycleContext: cycleContext,
    contentCompensationClaims: claims,
  })), true);

  const raw = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  assert.deepEqual(raw.prestigeCycleHistory, { ...history, completedCycles: history.completedCycles.map(cycle => ({ ...cycle, discoveredBlockIds: [] })) });
  assert.deepEqual(raw.prestigeCycleContext, cycleContext);
  assert.deepEqual(raw.contentCompensationClaims, [...claims]);
  const restored = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.deepEqual(restored.prestigeCycleHistory, raw.prestigeCycleHistory);
  assert.deepEqual(restored.prestigeCycleContext, cycleContext);
  assert.deepEqual([...restored.contentCompensationClaims], [...claims]);
});

test("legacy Prestige 10 saves receive a conservative completed-cycle baseline", () => {
  const storage = createStorage();
  assert.equal(saveGameProgress(storage, createProgress({ prestigeLevel: 10 })), true);
  const legacy = JSON.parse(storage.getItem(GAME_SAVE_STORAGE_KEY));
  delete legacy.prestigeCycleHistory;
  delete legacy.prestigeCycleContext;
  delete legacy.contentCompensationClaims;
  storage.setItem(GAME_SAVE_STORAGE_KEY, JSON.stringify(legacy));

  const restored = loadGameProgress(storage, INVENTORY_ITEMS);
  assert.deepEqual(
    restored.prestigeCycleHistory.completedCycles.map(cycle => cycle.prestigeLevel),
    [1, 2, 3, 4, 5, 7],
  );
  assert.equal(restored.prestigeCycleHistory.completedCycles.every(cycle => cycle.estimated), true);
  assert.deepEqual([...restored.contentCompensationClaims], []);
});
