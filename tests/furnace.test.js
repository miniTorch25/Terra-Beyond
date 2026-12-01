import test from "node:test";
import assert from "node:assert/strict";
import {
  FURNACE_CYCLE_SECONDS, FURNACE_FUEL_DURATIONS, FURNACE_RECIPES,
  createFurnaceState, insertFurnaceItem, removeFurnaceSlotItem, advanceFurnace, restoreFurnaceState,
} from "../src/furnace.js";
import { createInventoryState, addInventoryItem } from "../src/inventory-state.js";
import { INVENTORY_ITEMS } from "../src/inventory.js";

const inventory = (items) => Object.entries(items).reduce(
  (state, [id, count]) => addInventoryItem(state, id, count),
  createInventoryState(INVENTORY_ITEMS),
);

test("Furnace registers five ore recipes plus Sand-to-Glass smelting and fuel durations", () => {
  assert.deepEqual(FURNACE_RECIPES, {
    raw_copper: "copper_bar", raw_iron: "iron_bar", raw_lead: "lead_bar",
    raw_gold: "gold_bar", raw_tungsten: "tungsten_bar", raw_nickel: "nickel_ingot", raw_titanium: "titanium_bar", item_sand:"glass_shard",
    raw_cobalt: "cobalt_ingot", raw_chromium: "chromium_plate",
  });
  assert.deepEqual(FURNACE_FUEL_DURATIONS, { item_grass: 1, wood_scrap: 2, spruce_wood: 4, coal: 8, peat: 8, petrol_can: 20 });
  assert.equal(FURNACE_CYCLE_SECONDS, 20);
});

test("only the first two input slots are unlocked and only smeltable ores can be inserted", () => {
  let state = createFurnaceState();
  let inv = inventory({ raw_copper: 3, item_grass: 2, cobble_rock: 1 });
  let result = insertFurnaceItem(state, inv, "raw_copper", "input", 0);
  assert.equal(result.success, true);
  assert.equal(result.furnaceState.inputs[0].count, 3);
  assert.equal(result.inventoryState.counts.raw_copper, 0);
  result = insertFurnaceItem(result.furnaceState, result.inventoryState, "raw_copper", "input", 2);
  assert.equal(result.reason, "locked-slot");
  result = insertFurnaceItem(result.furnaceState, result.inventoryState, "cobble_rock", "input", 1);
  assert.equal(result.reason, "invalid-item");
});

test("fuel slots accept Grass, Wood Scrap, Spruce Wood and Coal only", () => {
  let result = insertFurnaceItem(createFurnaceState(), inventory({ item_grass: 4, raw_iron: 1 }), "item_grass", "fuel", 0);
  assert.equal(result.success, true);
  assert.equal(result.furnaceState.fuels[0].count, 4);
  assert.equal(insertFurnaceItem(result.furnaceState, result.inventoryState, "raw_iron", "fuel", 1).reason, "invalid-item");
});

test("a 20-second cycle consumes one item from every occupied input slot and returns bars", () => {
  let state = createFurnaceState();
  let inv = inventory({ raw_copper: 2, raw_gold: 1, wood_scrap: 10 });
  let result = insertFurnaceItem(state, inv, "raw_copper", "input", 0);
  result = insertFurnaceItem(result.furnaceState, result.inventoryState, "raw_gold", "input", 1);
  result = insertFurnaceItem(result.furnaceState, result.inventoryState, "wood_scrap", "fuel", 0);
  const tick = advanceFurnace(result.furnaceState, result.inventoryState, 20);
  assert.deepEqual(tick.completed.map(x => [x.slot, x.itemId]), [["A", "copper_bar"], ["B", "gold_bar"]]);
  assert.equal(tick.inventoryState.counts.copper_bar, 1);
  assert.equal(tick.inventoryState.counts.gold_bar, 1);
  assert.equal(tick.furnaceState.inputs[0].count, 1);
  assert.equal(tick.furnaceState.inputs[1], null);
  assert.equal(tick.furnaceState.progressSeconds, 0);
  assert.equal(tick.furnaceState.fuels[0], null);
});

test("fuel time is consumed from F first and G/H shift up after a stack is exhausted", () => {
  let result = insertFurnaceItem(createFurnaceState(), inventory({ raw_iron: 1, wood_scrap: 1, coal: 1, spruce_wood: 1 }), "raw_iron", "input", 0);
  result = insertFurnaceItem(result.furnaceState, result.inventoryState, "wood_scrap", "fuel", 0);
  result = insertFurnaceItem(result.furnaceState, result.inventoryState, "spruce_wood", "fuel", 1);
  result = insertFurnaceItem(result.furnaceState, result.inventoryState, "coal", "fuel", 2);
  let tick = advanceFurnace(result.furnaceState, result.inventoryState, 2);
  assert.equal(tick.furnaceState.fuels[0].itemId, "spruce_wood");
  assert.equal(tick.furnaceState.fuels[1].itemId, "coal");
  assert.equal(tick.furnaceState.fuelRemainingSeconds, 0);
  tick = advanceFurnace(tick.furnaceState, tick.inventoryState, 1);
  assert.equal(tick.furnaceState.fuelRemainingSeconds, 3);
});

test("progress drains by one second per second after fuel runs out", () => {
  let result = insertFurnaceItem(createFurnaceState(), inventory({ raw_copper: 1, wood_scrap: 1 }), "raw_copper", "input", 0);
  result = insertFurnaceItem(result.furnaceState, result.inventoryState, "wood_scrap", "fuel", 0);
  let tick = advanceFurnace(result.furnaceState, result.inventoryState, 5);
  assert.equal(tick.furnaceState.progressSeconds, 0);
  assert.equal(tick.furnaceState.fuelRemainingSeconds, 0);
  assert.equal(tick.furnaceState.fuels[0], null);
});

test("new fuel resumes remaining progress, but progress resets after reaching zero", () => {
  let result = insertFurnaceItem(createFurnaceState(), inventory({ raw_iron: 1, wood_scrap: 1, coal: 1 }), "raw_iron", "input", 0);
  result = insertFurnaceItem(result.furnaceState, result.inventoryState, "wood_scrap", "fuel", 0);
  let tick = advanceFurnace(result.furnaceState, result.inventoryState, 2);
  assert.equal(tick.furnaceState.progressSeconds, 2);
  tick = advanceFurnace(tick.furnaceState, tick.inventoryState, 1);
  assert.equal(tick.furnaceState.progressSeconds, 1);
  result = insertFurnaceItem(tick.furnaceState, inventory({ coal: 1 }), "coal", "fuel", 0);
  tick = advanceFurnace(result.furnaceState, result.inventoryState, 1);
  assert.equal(tick.furnaceState.progressSeconds, 2);
});

test("items can be returned from slots, but active fuel cannot be removed mid-burn", () => {
  let result = insertFurnaceItem(createFurnaceState(), inventory({ raw_lead: 2, coal: 1 }), "raw_lead", "input", 0);
  result = insertFurnaceItem(result.furnaceState, result.inventoryState, "coal", "fuel", 0);
  let tick = advanceFurnace(result.furnaceState, result.inventoryState, 1);
  assert.equal(removeFurnaceSlotItem(tick.furnaceState, tick.inventoryState, "fuel", 0).reason, "fuel-burning");
  result = removeFurnaceSlotItem(tick.furnaceState, tick.inventoryState, "input", 0);
  assert.equal(result.inventoryState.counts.raw_lead, 2);
  assert.equal(result.furnaceState.inputs[0], null);
});

test("furnace state restoration rejects invalid items and locked input slots", () => {
  const restored = restoreFurnaceState({
    inputs: [{ itemId: "raw_copper", count: 3 }, { itemId: "coal", count: 2 }, { itemId: "raw_iron", count: 1 }],
    fuels: [{ itemId: "wood_scrap", count: 2 }],
    progressSeconds: 40,
    fuelRemainingSeconds: 9,
  });
  assert.equal(restored.inputs[0].count, 3);
  assert.equal(restored.inputs[1], null);
  assert.equal(restored.inputs[2], null);
  assert.equal(restored.progressSeconds, 19);
  assert.equal(restored.fuelRemainingSeconds, 0);
});

test("each inventory transfer loads up to 20 matching items and leaves the remainder", () => {
  let state = createFurnaceState();
  let inv = inventory({ raw_copper: 45, coal: 23 });
  let result = insertFurnaceItem(state, inv, "raw_copper", "input", 0);
  assert.equal(result.furnaceState.inputs[0].count, 20);
  assert.equal(result.inventoryState.counts.raw_copper, 25);

  result = insertFurnaceItem(result.furnaceState, result.inventoryState, "raw_copper", "input", 1);
  assert.equal(result.furnaceState.inputs[1].count, 20);
  assert.equal(result.inventoryState.counts.raw_copper, 5);

  result = insertFurnaceItem(result.furnaceState, result.inventoryState, "raw_copper", "input", 0);
  assert.equal(result.furnaceState.inputs[0].count, 25);
  assert.equal(result.inventoryState.counts.raw_copper, 0);

  result = insertFurnaceItem(result.furnaceState, result.inventoryState, "coal", "fuel", 0);
  assert.equal(result.furnaceState.fuels[0].count, 20);
  assert.equal(result.inventoryState.counts.coal, 3);
  result = insertFurnaceItem(result.furnaceState, result.inventoryState, "coal", "fuel", 1);
  assert.equal(result.furnaceState.fuels[1].count, 3);
  assert.equal(result.inventoryState.counts.coal, 0);
});

test("explicit furnace transfer amounts are validated and can split one item type across slots", () => {
  const inv = inventory({ raw_iron: 12, spruce_wood: 8 });
  const state = createFurnaceState();
  let result = insertFurnaceItem(state, inv, "raw_iron", "input", 0, 7);
  assert.equal(result.furnaceState.inputs[0].count, 7);
  assert.equal(result.inventoryState.counts.raw_iron, 5);
  assert.equal(insertFurnaceItem(result.furnaceState, result.inventoryState, "raw_iron", "input", 1, 0).reason, "invalid-amount");
  result = insertFurnaceItem(result.furnaceState, result.inventoryState, "raw_iron", "input", 1, 5);
  assert.equal(result.furnaceState.inputs[1].count, 5);
  result = insertFurnaceItem(result.furnaceState, result.inventoryState, "spruce_wood", "fuel", 0, 3);
  assert.equal(result.furnaceState.fuels[0].count, 3);
  assert.equal(result.inventoryState.counts.spruce_wood, 5);
});

 
test("Peat burns for 8 seconds and Petrol Can burns for 20 seconds in the Furnace", () => {
  let result = insertFurnaceItem(createFurnaceState(), inventory({ raw_nickel: 1, peat: 1, petrol_can: 1 }), "raw_nickel", "input", 0);
  result = insertFurnaceItem(result.furnaceState, result.inventoryState, "peat", "fuel", 0);
  result = insertFurnaceItem(result.furnaceState, result.inventoryState, "petrol_can", "fuel", 1);
  assert.equal(result.success, true);
  assert.deepEqual(result.furnaceState.fuels, [{ itemId: "peat", count: 1 }, { itemId: "petrol_can", count: 1 }, null]);
  let tick = advanceFurnace(result.furnaceState, result.inventoryState, 8);
  assert.equal(tick.furnaceState.fuelRemainingSeconds, 0);
  assert.equal(tick.furnaceState.fuels[0].itemId, "petrol_can");
  tick = advanceFurnace(tick.furnaceState, tick.inventoryState, 1);
  assert.equal(tick.furnaceState.fuelRemainingSeconds, 19);
  assert.equal(tick.furnaceState.progressSeconds, 9);
  tick = advanceFurnace(tick.furnaceState, tick.inventoryState, 11);
  assert.equal(tick.inventoryState.counts.nickel_ingot, 1);
  assert.equal(tick.furnaceState.inputs[0], null);
  assert.equal(tick.furnaceState.fuelRemainingSeconds, 8);
});
