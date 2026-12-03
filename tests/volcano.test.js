import test from "node:test";
import assert from "node:assert/strict";
import { BLOCKS_BY_BIOME, createInitialState, getBlockDrops, detonateDynamite } from "../src/game.js";
import { getLiquidSourcePercent, getLiquidSourceType, getWaterPuddleType, extractLiquidSource } from "../src/liquid-system.js";
import { getBlockDamage } from "../src/damage.js";
import { RECIPES, createWorkbenchState, craftRecipe } from "../src/workbench.js";
import { INVENTORY_ITEMS, VOLCANO_INVENTORY, LIQUID_INVENTORY } from "../src/inventory.js";
import { createInventoryState, addInventoryItem } from "../src/inventory-state.js";
import { createEquipmentState } from "../src/equipment.js";
import { createGameSave, loadGameProgress } from "../src/save.js";

test("Volcano blocks spawn in the specified order and probabilities", () => {
  const blocks = BLOCKS_BY_BIOME.lava_fields;
  assert.deepEqual(blocks.map(({ id, spawnRate }) => [id, spawnRate]), [
    ["tuff_block", 55], ["rose_quartz_block", 15], ["brimstone_block", 15],
    ["cinnabar_ore", 14], ["obsidian_block", 1],
  ]);
  assert.equal(blocks.reduce((sum, block) => sum + block.spawnRate, 0), 100);
  assert.deepEqual(blocks.map(block => block.name), [
    "Tuff Block", "Rose Quartz Block", "Brimstone Block", "Cinnabar Ore", "Obsidian Block",
  ]);
});

test("Volcano blocks drop the five matching natural resources in order", () => {
  const expected = ["tuff_rock", "rose_quartz", "brimstone", "cinnabar_crystal", "obsidian_shards"];
  assert.deepEqual(BLOCKS_BY_BIOME.lava_fields.map(block => getBlockDrops(block)[0].itemId), expected);
});

test("every Volcano block has a 25 percent Slag source chance with 20 percent liquid", () => {
  assert.equal(getLiquidSourceType("lava_fields"), "slag");
  assert.equal(getLiquidSourcePercent("lava_fields"), 20);
  for (const block of BLOCKS_BY_BIOME.lava_fields) {
    assert.equal(getWaterPuddleType(block, "lava_fields", () => 0.249), "slag", block.id);
    assert.equal(getWaterPuddleType(block, "lava_fields", () => 0.25), null, block.id);
  }
  const state = createInitialState(() => 0, "lava_fields");
  assert.equal(state.waterPuddle, true);
  assert.equal(state.waterPuddleType, "slag");
  assert.equal(state.waterSourcePercent, 20);
});

test("Slag extraction yields Slag and reduces the 20 percent source by the amount collected", () => {
  const state = createInitialState(() => 0, "lava_fields");
  const result = extractLiquidSource(state, 10, () => 0);
  assert.equal(result.success, true);
  assert.equal(result.itemId, "slag");
  assert.equal(result.state.waterPuddleType, "slag");
  assert.equal(result.state.waterSourcePercent, 10);
  assert.ok(result.amount >= 1 && result.amount <= 5);
  assert.equal(LIQUID_INVENTORY.find(item => item.id === "slag").biomeId, "lava_fields");
});

test("Sulfer Dust uses exactly three Brimstone and one Tuff Rock", () => {
  const recipe = RECIPES.item.find(entry => entry.id === "sulfer_dust");
  assert.ok(recipe);
  assert.equal(recipe.name, "Sulfer Dust");
  assert.deepEqual(recipe.materials, { brimstone: 3, tuff_rock: 1 });
  const workbench = createWorkbenchState();
  workbench.unlockedStations.add("crafting_table");
  let inventory = createInventoryState(INVENTORY_ITEMS);
  inventory = addInventoryItem(inventory, "brimstone", 3);
  inventory = addInventoryItem(inventory, "tuff_rock", 1);
  const result = craftRecipe(workbench, inventory, "sulfer_dust", new Set(["plains", "ocean", "lava_fields"]));
  assert.equal(result.success, true);
  assert.equal(result.inventoryState.counts.brimstone, 0);
  assert.equal(result.inventoryState.counts.tuff_rock, 0);
  assert.equal(result.inventoryState.counts.sulfer_dust, 1);
});

test("Volcano pick recipes match the requested costs and Block Damage values", () => {
  const expected = [
    ["tuff_pick", { deepslate_item: 6, titanium_bar: 6, sea_rock: 6, tuff_rock: 50 }, 138],
    ["rose_quartz_pick", { deepslate_item: 7, titanium_bar: 6, sea_rock: 6, rose_quartz: 16 }, 150],
    ["cinnabar_pick", { deepslate_item: 8, titanium_bar: 7, sea_rock: 6, cinnabar_crystal: 24 }, 163],
    ["obsidian_pick", { deepslate_item: 8, titanium_bar: 8, sea_rock: 7, obsidian_shards: 14 }, 175],
  ];
  for (const [id, materials, damage] of expected) {
    const recipe = RECIPES.tool.find(entry => entry.id === id);
    assert.ok(recipe, id);
    assert.deepEqual(recipe.materials, materials, id);
    assert.deepEqual(recipe.requirements, {}, id);
    assert.equal(getBlockDamage(id), damage, id);
  }
  assert.deepEqual(VOLCANO_INVENTORY.tool.Crafted.map(item => item.id), expected.map(([id]) => id));
});

test("Volcano swords and Dynamite are catalogued without unrequested recipes", () => {
  assert.deepEqual(VOLCANO_INVENTORY.sword.Crafted.map(item => item.id), [
    "tuff_sword", "rose_quartz_sword", "cinnabar_sword", "obsidian_sword",
  ]);
  assert.equal(RECIPES.tool.some(recipe => recipe.id.endsWith("_sword")), false);
  assert.equal(RECIPES.item.some(recipe => recipe.id === "dynamite"), false);
  assert.equal(INVENTORY_ITEMS.find(item => item.id === "dynamite").image, "./sprites/artifact/dynamite.png");
});

test("Volcano Slag sources preserve their liquid type through save and reload", () => {
  const state = createInitialState(() => 0, "lava_fields");
  const progress = {
    state,
    currentBiomeId: "lava_fields",
    unlockedBiomeIds: new Set(["plains", "ocean", "lava_fields"]),
    inventoryState: createInventoryState(INVENTORY_ITEMS),
    catalystBalance: 100,
    workbenchState: createWorkbenchState(),
    equipmentState: createEquipmentState(),
    prestigeLevel: 1,
  };
  const saved = createGameSave(progress);
  assert.equal(saved.waterPuddleType, "slag");
  const restored = loadGameProgress({ getItem: () => JSON.stringify(saved) }, INVENTORY_ITEMS);
  assert.equal(restored.currentBiomeId, "lava_fields");
  assert.equal(restored.state.waterPuddle, true);
  assert.equal(restored.state.waterPuddleType, "slag");
  assert.equal(restored.state.waterSourcePercent, 20);

  // Migrate existing saves from the previous unlimited 101% Slag configuration.
  const legacyState = { ...state, waterSourcePercent: 101 };
  const legacySave = createGameSave({ ...progress, state: legacyState });
  assert.equal(legacySave.waterSourcePercent, 20);
  const restoredLegacy = loadGameProgress(
    { getItem: () => JSON.stringify({ ...legacySave, waterSourcePercent: 101 }) },
    INVENTORY_ITEMS,
  );
  assert.equal(restoredLegacy.state.waterPuddleType, "slag");
  assert.equal(restoredLegacy.state.waterSourcePercent, 20);
});


test("Dynamite destroys exactly ten successive blocks and aggregates their drops", () => {
  const initial = createInitialState(() => 0.9, "lava_fields");
  const result = detonateDynamite(initial, 10, () => 0.9, "lava_fields");
  assert.equal(result.destroyedCount, 10);
  assert.equal(result.destroyedBlocks.length, 10);
  assert.ok(result.state.block);
  assert.ok(result.drops.length > 0);
  assert.ok(result.drops.every(drop => Number.isInteger(drop.amount) && drop.amount > 0));
  const expected = new Map();
  for (const block of result.destroyedBlocks) {
    for (const drop of getBlockDrops(block)) expected.set(drop.itemId, (expected.get(drop.itemId) || 0) + drop.amount);
  }
  assert.deepEqual(result.drops, [...expected].map(([itemId, amount]) => ({ itemId, amount })));
});
