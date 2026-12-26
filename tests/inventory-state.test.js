import test from "node:test";
import assert from "node:assert/strict";
import { createInventoryState, getInventoryCount, addInventoryItem, takeInventoryItem, returnInventoryItem, expireInventoryItem, mergeDetachedItems, isInventoryDropTarget, WORLD_ITEM_LIMIT, INVENTORY_UI_STORAGE_KEY, loadInventoryUiState, saveInventoryUiState } from "../src/inventory-state.js";

test("taking an item decreases its inventory count and creates a 30-second world item", () => {
  const initial = createInventoryState([{ id: "emerald", count: 3 }]);
  const result = takeInventoryItem(initial, "emerald", 1000);
  assert.equal(getInventoryCount(result.state, "emerald"), 2);
  assert.equal(result.detachedItem.expiresAt, 31000);
});

test("the world item can be returned and restores its own item type", () => {
  let state = createInventoryState([{ id: "emerald", count: 2 }, { id: "water", count: 1 }]);
  const taken = takeInventoryItem(state, "emerald", 0);
  state = returnInventoryItem(taken.state, taken.detachedItem.instanceId);
  assert.equal(getInventoryCount(state, "emerald"), 2);
  assert.equal(getInventoryCount(state, "water"), 1);
  assert.equal(state.detached.length, 0);
});

test("up to 32 detached world items can exist at once", () => {
  let state = createInventoryState([{ id: "stone", count: 40 }]);
  for (let i = 0; i < 32; i++) state = takeInventoryItem(state, "stone").state;
  const blocked = takeInventoryItem(state, "stone");
  assert.equal(blocked.detachedItem, null);
  assert.equal(blocked.state.detached.length, 32);
  assert.equal(WORLD_ITEM_LIMIT, 32);
});

test("items cannot be taken when inventory count is empty", () => {
  const state = createInventoryState([{ id: "stone", count: 0 }]);
  assert.equal(takeInventoryItem(state, "stone").detachedItem, null);
});

test("detached items expire after their lifetime", () => {
  const taken = takeInventoryItem(createInventoryState([{ id: "berry", count: 1 }]), "berry", 500);
  const beforeExpiry = expireInventoryItem(taken.state, taken.detachedItem.instanceId, 30499);
  assert.equal(beforeExpiry.detached.length, 1);
  const expired = expireInventoryItem(beforeExpiry, taken.detachedItem.instanceId, 30500);
  assert.equal(expired.detached.length, 0);
  assert.equal(getInventoryCount(expired, "berry"), 0);
});

test("returning or expiring an unknown item instance is safe", () => {
  const state = createInventoryState([]);
  assert.equal(returnInventoryItem(state, 99), state);
  assert.equal(expireInventoryItem(state, 99), state);
});

test("an open inventory accepts drops on item slots", () => {
  assert.equal(isInventoryDropTarget({ overSlot: true, inventoryOpen: true }), true);
});

test("a closed inventory rejects drops on hidden item slots", () => {
  assert.equal(isInventoryDropTarget({ overSlot: true, inventoryOpen: false }), false);
});

test("the Inventory navigation button accepts drops even while its panel is closed", () => {
  assert.equal(isInventoryDropTarget({ overInventoryButton: true, inventoryOpen: false }), true);
});

test("unrelated UI targets do not accept returned items", () => {
  assert.equal(isInventoryDropTarget({ inventoryOpen: false }), false);
});

test("adding a mined drop increases the matching inventory item count", () => {
  const initial = createInventoryState([{ id: "item_grass", count: 0 }]);
  const updated = addInventoryItem(initial, "item_grass", 1);
  assert.equal(getInventoryCount(updated, "item_grass"), 1);
  assert.equal(getInventoryCount(initial, "item_grass"), 0);
});

test("adding an invalid amount or unknown item is rejected", () => {
  const state = createInventoryState([{ id: "item_grass", count: 0 }]);
  assert.throws(() => addInventoryItem(state, "item_grass", 0), RangeError);
  assert.throws(() => addInventoryItem(state, "unknown", 1), RangeError);
});

test("unique tools and swords cannot be acquired more than once", () => {
  const state = createInventoryState([{ id: "stone_dagger", count: 0, unique: true }]);
  const first = addInventoryItem(state, "stone_dagger");
  const duplicate = addInventoryItem(first, "stone_dagger");
  assert.equal(getInventoryCount(duplicate, "stone_dagger"), 1);
});

test("matching detached items merge into one stack and reset its expiry", () => {
 let state=createInventoryState([{id:"stone",count:3}]);
 const a=takeInventoryItem(state,"stone",1000); state=a.state;
 const b=takeInventoryItem(state,"stone",2000); state=b.state;
 const merged=mergeDetachedItems(state,a.detachedItem.instanceId,b.detachedItem.instanceId,2500);
 assert.equal(merged.state.detached.length,1);
 assert.equal(merged.mergedItem.stackCount,2);
 assert.equal(merged.mergedItem.expiresAt,32500);
});
test("different item types cannot be merged", () => {
 let state=createInventoryState([{id:"stone",count:1},{id:"berry",count:1}]);
 const a=takeInventoryItem(state,"stone",0); state=a.state;
 const b=takeInventoryItem(state,"berry",0); state=b.state;
 const merged=mergeDetachedItems(state,a.detachedItem.instanceId,b.detachedItem.instanceId,100);
 assert.equal(merged.mergedItem,null);
 assert.equal(merged.state.detached.length,2);
});
test("returning a stack restores its full quantity", () => {
 let state=createInventoryState([{id:"stone",count:2}]);
 const a=takeInventoryItem(state,"stone",0); state=a.state;
 const b=takeInventoryItem(state,"stone",100); state=b.state;
 state=mergeDetachedItems(state,a.detachedItem.instanceId,b.detachedItem.instanceId,100).state;
 state=returnInventoryItem(state,a.detachedItem.instanceId);
 assert.equal(getInventoryCount(state,"stone"),2);
 assert.equal(state.detached.length,0);
});
test("a stack loses one item after 30 seconds and restarts its timer", () => {
 let state=createInventoryState([{id:"stone",count:2}]);
 const a=takeInventoryItem(state,"stone",1000); state=a.state;
 const b=takeInventoryItem(state,"stone",1000); state=b.state;
 state=mergeDetachedItems(state,a.detachedItem.instanceId,b.detachedItem.instanceId,1000).state;
 state=expireInventoryItem(state,a.detachedItem.instanceId,31000);
 assert.equal(state.detached[0].stackCount,1);
 assert.equal(state.detached[0].expiresAt,61000);
 state=expireInventoryItem(state,a.detachedItem.instanceId,61000);
 assert.equal(state.detached.length,0);
});

test("matching detached items merge automatically when their positions are within range", async () => {
 const { mergeNearbyDetachedItems } = await import("../src/inventory-state.js");
 let state=createInventoryState([{id:"stone",count:2}]);
 const a=takeInventoryItem(state,"stone",1000); state=a.state;
 const b=takeInventoryItem(state,"stone",1000); state=b.state;
 const result=mergeNearbyDetachedItems(state,{
  [a.detachedItem.instanceId]:{x:100,y:100},
  [b.detachedItem.instanceId]:{x:150,y:100},
 },58,2000);
 assert.equal(result.state.detached.length,1);
 assert.equal(result.state.detached[0].stackCount,2);
 assert.deepEqual(result.removedIds,[b.detachedItem.instanceId]);
 assert.equal(result.state.detached[0].expiresAt,32000);
});

test("automatic nearby merge tolerates subpixel rounding at the merge boundary", async () => {
 const { mergeNearbyDetachedItems } = await import("../src/inventory-state.js");
 let state=createInventoryState([{id:"stone",count:2}]);
 const a=takeInventoryItem(state,"stone",1000); state=a.state;
 const b=takeInventoryItem(state,"stone",1000); state=b.state;
 const result=mergeNearbyDetachedItems(state,{
  [a.detachedItem.instanceId]:{x:100,y:100},
  [b.detachedItem.instanceId]:{x:158.25,y:100},
 },58,2000);
 assert.equal(result.state.detached.length,1);
 assert.equal(result.state.detached[0].stackCount,2);
});

test("automatic nearby merge ignores different types, distant items, and unique items", async () => {
 const { mergeNearbyDetachedItems } = await import("../src/inventory-state.js");
 let state=createInventoryState([{id:"stone",count:1},{id:"berry",count:1},{id:"unique_tool",count:1,unique:true}]);
 const a=takeInventoryItem(state,"stone",0); state=a.state;
 const b=takeInventoryItem(state,"berry",0); state=b.state;
 const c=takeInventoryItem(state,"unique_tool",0); state=c.state;
 const result=mergeNearbyDetachedItems(state,{
  [a.detachedItem.instanceId]:{x:0,y:0},
  [b.detachedItem.instanceId]:{x:5,y:0},
  [c.detachedItem.instanceId]:{x:2,y:0},
 },58,100);
 assert.equal(result.removedIds.length,0);
 assert.equal(result.state.detached.length,3);
});


test("merging Water world items preserves the earliest Tundra placement time", () => {
 const state=createInventoryState([{id:"water",count:0,unique:false}]);
 state.detached=[
  {instanceId:1,itemId:"water",stackCount:1,expiresAt:90000},
  {instanceId:2,itemId:"water",stackCount:1,expiresAt:90000,placedAt:1200,placedBiomeId:"tundra"},
 ];
 state.nextId=3;
 const result=mergeDetachedItems(state,1,2,5000);
 assert.equal(result.mergedItem.stackCount,2);
 assert.equal(result.mergedItem.placedAt,1200);
 assert.equal(result.mergedItem.placedBiomeId,"tundra");
});


function createInventoryUiStorage(initial = {}) {
 const values = new Map(Object.entries(initial));
 return {
  getItem(key) { return values.has(key) ? values.get(key) : null; },
  setItem(key, value) { values.set(key, String(value)); },
 };
}

test("Inventory UI preference defaults to Item and Drop when no previous selection exists", () => {
 const storage = createInventoryUiStorage();
 assert.deepEqual(loadInventoryUiState(storage), { category: "item", action: "drop", actionsByCategory: {} });
});

test("Inventory UI preference saves and restores the last category and Click Mode", () => {
 const storage = createInventoryUiStorage();
 assert.equal(saveInventoryUiState(storage, { category: "tool", action: "equip" }), true);
 assert.deepEqual(loadInventoryUiState(storage), { category: "tool", action: "equip", actionsByCategory: { tool: "equip" } });
});

test("invalid Inventory UI preferences fall back to a safe mode", () => {
 const storage = createInventoryUiStorage({
  [INVENTORY_UI_STORAGE_KEY]: JSON.stringify({ category: "tool", action: "drop" }),
 });
 assert.deepEqual(loadInventoryUiState(storage), { category: "tool", action: "info", actionsByCategory: {} });
 storage.setItem(INVENTORY_UI_STORAGE_KEY, "{invalid");
 assert.deepEqual(loadInventoryUiState(storage), { category: "item", action: "drop", actionsByCategory: {} });
});

test("invalid Inventory UI preferences cannot overwrite a valid selection", () => {
 const storage = createInventoryUiStorage();
 assert.equal(saveInventoryUiState(storage, { category: "tool", action: "equip" }), true);
 assert.equal(saveInventoryUiState(storage, { category: "tool", action: "drop" }), false);
 assert.deepEqual(loadInventoryUiState(storage), { category: "tool", action: "equip", actionsByCategory: { tool: "equip" } });
});


test("Inventory stores an independent Click Mode for each remaining page", () => {
  const storage = createInventoryUiStorage();
  let saved = loadInventoryUiState(storage);
  assert.equal(saveInventoryUiState(storage, { category: "tool", action: "equip", actionsByCategory: saved.actionsByCategory }), true);
  saved = loadInventoryUiState(storage);
  assert.equal(saveInventoryUiState(storage, { category: "artifact", action: "drag", actionsByCategory: saved.actionsByCategory }), true);
  saved = loadInventoryUiState(storage);
  assert.equal(saveInventoryUiState(storage, { category: "item", action: "info", actionsByCategory: saved.actionsByCategory }), true);
  saved = loadInventoryUiState(storage);
  assert.deepEqual(saved, {
   category: "item",
   action: "info",
   actionsByCategory: { tool: "equip", artifact: "drag", item: "info" },
  });
  assert.equal(saveInventoryUiState(storage, { category: "tool", action: saved.actionsByCategory.tool, actionsByCategory: saved.actionsByCategory }), true);
  assert.deepEqual(loadInventoryUiState(storage).actionsByCategory, { tool: "equip", artifact: "drag", item: "info" });
});

test("Inventory migrates removed Liquid and Sword pages while preserving the selected Click Mode", () => {
  const liquidStorage = createInventoryUiStorage({
   [INVENTORY_UI_STORAGE_KEY]: JSON.stringify({ category: "liquid", action: "duplicate", actionsByCategory: { item:"drop", liquid:"duplicate", tool:"info" } }),
  });
  assert.deepEqual(loadInventoryUiState(liquidStorage), {
   category:"item", action:"duplicate", actionsByCategory:{item:"duplicate",tool:"info"},
  });
  const swordStorage = createInventoryUiStorage({
   [INVENTORY_UI_STORAGE_KEY]: JSON.stringify({ category: "sword", action: "drag", actionsByCategory: { tool:"equip", sword:"drag" } }),
  });
  assert.deepEqual(loadInventoryUiState(swordStorage), {
   category:"tool", action:"drag", actionsByCategory:{tool:"drag"},
  });
});

test("Inventory migrates the previous single-category Click Mode preference", () => {
 const storage = createInventoryUiStorage({
  [INVENTORY_UI_STORAGE_KEY]: JSON.stringify({ category: "tool", action: "drag" }),
 });
 assert.deepEqual(loadInventoryUiState(storage), {
  category: "tool",
  action: "drag",
  actionsByCategory: { tool: "drag" },
 });
});

test("invalid saved category modes are ignored without affecting valid categories", () => {
 const storage = createInventoryUiStorage({
  [INVENTORY_UI_STORAGE_KEY]: JSON.stringify({
   category: "tool",
   actionsByCategory: { tool: "equip", sword: "drop", unknown: "info" },
  }),
 });
 assert.deepEqual(loadInventoryUiState(storage), {
  category: "tool",
  action: "equip",
  actionsByCategory: { tool: "equip" },
 });
});
