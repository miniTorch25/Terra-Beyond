import test from "node:test";
import assert from "node:assert/strict";
import { createEquipmentState, equipItem, getEquippedItem, getEquipmentSlot, getNextAutoEquipSlotIndex, isEquippableItem, isEquipmentSlotUnlocked, reorderArtifactSlots, setAutoEquipment, getActiveEquippedArtifactIds, getPrestigeArtifactRetention } from "../src/equipment.js";
import { createInventoryState, addInventoryItem } from "../src/inventory-state.js";
import { INVENTORY_ITEMS } from "../src/inventory.js";
import { hasItemTag } from "../src/item-tags.js";
import { advanceBuffState, createBuffState, BUFF_DURATION_MS } from "../src/buffs.js";
const owned = (...ids) => ids.reduce((state, id) => addInventoryItem(state, id, 1), createInventoryState(INVENTORY_ITEMS));
test("equipment state creates 3 Tool, 3 Sword and 6 Artifact slots", () => {
  const state = createEquipmentState();
  assert.equal(state.tool.length, 3); assert.equal(state.sword.length, 3); assert.equal(state.artifact.length, 6);
  assert.deepEqual(state.tool, [null, null, null]);
});
test("Tool, Sword and Artifact categories map to their own slots", () => {
  assert.equal(getEquipmentSlot(INVENTORY_ITEMS.find(x => x.id === "sharp_stone")), "tool");
  assert.equal(getEquipmentSlot(INVENTORY_ITEMS.find(x => x.id === "stone_dagger")), "sword");
  assert.equal(getEquipmentSlot({ category: "artifact" }), "artifact");
  assert.equal(isEquippableItem(INVENTORY_ITEMS.find(x => x.id === "wood_scrap")), false);
});
test("only first Tool and Sword slots are unlocked; all Artifact slots are unlocked", () => {
  assert.equal(isEquipmentSlotUnlocked("tool", 0), true);
  assert.equal(isEquipmentSlotUnlocked("tool", 1), false);
  assert.equal(isEquipmentSlotUnlocked("sword", 2), false);
  assert.equal(isEquipmentSlotUnlocked("artifact", 5), true);
});
test("equipping requires ownership", () => assert.equal(equipItem(createEquipmentState(), "sharp_stone", createInventoryState(INVENTORY_ITEMS), INVENTORY_ITEMS).reason, "not-owned"));
test("Tool and Sword can be equipped simultaneously", () => {
  let state = createEquipmentState();
  const inventory = owned("sharp_stone", "stone_dagger");
  state = equipItem(state, "sharp_stone", inventory, INVENTORY_ITEMS).equipmentState;
  state = equipItem(state, "stone_dagger", inventory, INVENTORY_ITEMS).equipmentState;
  assert.deepEqual(state.tool, ["sharp_stone", null, null]);
  assert.deepEqual(state.sword, ["stone_dagger", null, null]);
  assert.equal(getEquippedItem(state.tool[0], INVENTORY_ITEMS).name, "Sharp Stone");
});
test("locked Tool and Sword slots reject equipment", () => {
  const inventory = owned("sharp_stone", "stone_dagger");
  assert.equal(equipItem(createEquipmentState(), "sharp_stone", inventory, INVENTORY_ITEMS, 1).reason, "locked-slot");
  assert.equal(equipItem(createEquipmentState(), "stone_dagger", inventory, INVENTORY_ITEMS, 2).reason, "locked-slot");
});
test("equipping into Artifact slots works independently", () => {
  const artifact = { id: "test_artifact", category: "artifact" };
  const inventory = { counts: { test_artifact: 1 } };
  const result = equipItem(createEquipmentState(), artifact.id, inventory, [artifact], 5);
  assert.equal(result.success, true);
  assert.equal(result.equipmentState.artifact[5], artifact.id);
});
test("equipping same item toggles off only its own slot", () => {
  const inventory = owned("sharp_stone", "stone_dagger");
  let state = { ...createEquipmentState(), tool: ["sharp_stone", null, null], sword: ["stone_dagger", null, null] };
  state = equipItem(state, "sharp_stone", inventory, INVENTORY_ITEMS).equipmentState;
  assert.deepEqual(state.tool, [null, null, null]);
  assert.deepEqual(state.sword, ["stone_dagger", null, null]);
});
test("natural resources cannot be equipped", () => assert.equal(equipItem(createEquipmentState(), "wood_scrap", owned("wood_scrap"), INVENTORY_ITEMS).reason, "not-equippable"));

test("the same Artifact cannot occupy multiple unlocked Artifact slots", () => {
  const artifact = { id: "test_artifact", category: "artifact" };
  const inventory = { counts: { test_artifact: 1 } };
  const equipped = equipItem(createEquipmentState(), artifact.id, inventory, [artifact], 0);
  assert.equal(equipItem(equipped.equipmentState, artifact.id, inventory, [artifact], 1).reason, "already-equipped");
});

test("disabled Artifacts cannot be equipped",()=>{
 const artifact={id:"omnidraw_syringe",category:"artifact",disabled:true};
 const inventory={counts:{omnidraw_syringe:1}};
 assert.equal(getEquipmentSlot(artifact),null);
 assert.equal(isEquippableItem(artifact),false);
 assert.equal(equipItem(createEquipmentState(),artifact.id,inventory,[artifact]).reason,"not-equippable");
});

test("auto-equip chooses the first empty unlocked slot, then falls back to the first unlocked slot", () => {
  const empty = createEquipmentState();
  assert.equal(getNextAutoEquipSlotIndex(empty, "tool"), 0);
  assert.equal(getNextAutoEquipSlotIndex(empty, "artifact"), 0);

  const partiallyFilled = { ...empty, artifact: ["wood_bucket", null, "rock_hopper", null, null, null] };
  assert.equal(getNextAutoEquipSlotIndex(partiallyFilled, "artifact"), 1);

  const fullArtifacts = { ...empty, artifact: ["wood_bucket", "rock_hopper", "picking_gloves", "dynamite", "omnidraw_syringe", "wood_bucket"] };
  assert.equal(getNextAutoEquipSlotIndex(fullArtifacts, "artifact"), 0);

  const fullTool = { ...empty, tool: ["ice_pick", null, null] };
  assert.equal(getNextAutoEquipSlotIndex(fullTool, "tool"), 0);
  assert.equal(getNextAutoEquipSlotIndex(empty, "invalid"), -1);
});

test("Tool and Sword upgrade ranks unlock their additional equipment slots",()=>{
 const inventory=owned("sharp_stone","stone_dagger");
 const state=createEquipmentState();
 assert.equal(isEquipmentSlotUnlocked("tool",1),false);
 assert.equal(isEquipmentSlotUnlocked("tool",1,{tool:1}),true);
 assert.equal(isEquipmentSlotUnlocked("sword",2,{sword:1}),false);
 assert.equal(isEquipmentSlotUnlocked("sword",2,{sword:2}),true);
 assert.equal(getNextAutoEquipSlotIndex(state,"tool",{tool:2}),0);
 assert.equal(equipItem(state,"sharp_stone",inventory,INVENTORY_ITEMS,1,{tool:1}).success,true);
});


test("equipItem auto-selects the first empty unlocked slot and replaces the first unlocked slot when full", () => {
  const inventory = owned("sharp_stone", "rock_pick", "emerald_pick");
  let state = { ...createEquipmentState(), tool: ["sharp_stone", null, null] };

  let result = equipItem(state, "rock_pick", inventory, INVENTORY_ITEMS, undefined, { tool: 1 });
  assert.equal(result.success, true);
  assert.equal(result.slotIndex, 1);
  assert.deepEqual(result.equipmentState.tool, ["sharp_stone", "rock_pick", null]);

  result = equipItem(result.equipmentState, "emerald_pick", inventory, INVENTORY_ITEMS, undefined, { tool: 1 });
  assert.equal(result.success, true);
  assert.equal(result.slotIndex, 0);
  assert.deepEqual(result.equipmentState.tool, ["emerald_pick", "rock_pick", null]);
});

test("equipItem without a target slot toggles off the item already equipped", () => {
  const inventory = owned("sharp_stone");
  const state = { ...createEquipmentState(), tool: ["sharp_stone", null, null] };
  const result = equipItem(state, "sharp_stone", inventory, INVENTORY_ITEMS);
  assert.equal(result.success, true);
  assert.equal(result.slotIndex, 0);
  assert.deepEqual(result.equipmentState.tool, [null, null, null]);
});
test("setPrimaryEquipment selects the requested best owned item and preserves the previous primary",async()=>{
 const {setPrimaryEquipment}=await import("../src/equipment.js");
 const state={...createEquipmentState(),tool:["iron_pick","diamond_pick",null]};
 const result=setPrimaryEquipment(state,"tool","diamond_pick");
 assert.equal(result.success,true);
 assert.equal(result.changed,true);
 assert.deepEqual(result.equipmentState.tool,["diamond_pick","iron_pick",null]);
 const same=setPrimaryEquipment(result.equipmentState,"tool","diamond_pick");
 assert.equal(same.changed,false);
});

test("Auto Equip fills unlocked Tool and Sword slots in ranked order without duplicates", () => {
  const initial = {
    ...createEquipmentState(),
    tool: ["old_pick", null, "locked_pick"],
    sword: ["old_sword", null, "locked_sword"],
  };
  const tools = setAutoEquipment(initial, "tool", ["best_pick", "second_pick", "third_pick"], { tool: 2 });
  assert.equal(tools.success, true);
  assert.equal(tools.changed, true);
  assert.deepEqual(tools.equipmentState.tool, ["best_pick", "second_pick", "third_pick"]);

  const swords = setAutoEquipment(tools.equipmentState, "sword", ["best_sword", "second_sword", "third_sword"], { sword: 2 });
  assert.equal(swords.success, true);
  assert.deepEqual(swords.equipmentState.sword, ["best_sword", "second_sword", "third_sword"]);
});

test("Auto Equip respects locked slots, clears missing ranked items, and removes duplicates", () => {
  const initial = { ...createEquipmentState(), tool: ["old_pick", "old_second", "locked_pick"] };
  const result = setAutoEquipment(initial, "tool", ["best_pick", "best_pick"], { tool: 1 });
  assert.equal(result.success, true);
  assert.deepEqual(result.equipmentState.tool, ["best_pick", null, "locked_pick"]);
  const unchanged = setAutoEquipment(result.equipmentState, "tool", ["best_pick", "best_pick"], { tool: 1 });
  assert.equal(unchanged.changed, false);
  assert.equal(unchanged.equipmentState, result.equipmentState);
});


test("Auto Equip changes only the selected unlocked slots and preserves other assignments", () => {
  const initial = { ...createEquipmentState(), tool: ["kept_pick", "replace_pick", "locked_pick"] };
  const result = setAutoEquipment(initial, "tool", ["best_pick"], { tool: 1 }, [1]);
  assert.equal(result.success, true);
  assert.deepEqual(result.equipmentState.tool, ["kept_pick", "best_pick", "locked_pick"]);
  const none = setAutoEquipment(result.equipmentState, "tool", [], { tool: 1 }, []);
  assert.equal(none.changed, false);
  assert.equal(none.equipmentState, result.equipmentState);
});

test("equipment slot selection follows explicit Tags even when legacy category metadata disagrees",()=>{
 assert.equal(getEquipmentSlot({id:"tagged_sword",category:"artifact",tags:["Sword"]}),"sword");
 assert.equal(getEquipmentSlot({id:"tagged_artifact",category:"sword",tags:["Artifact"]}),"artifact");
 assert.equal(getEquipmentSlot({id:"tagged_item",category:"tool",tags:["Item"]}),null);
 assert.ok(hasItemTag(INVENTORY_ITEMS.find(item=>item.id==="dynamite"),"Artifact"));
});


test("Artifact Auto-Activate preferences move with their Artifact during slot reordering", () => {
 const initial = {
  ...createEquipmentState(),
  artifact:["wood_bucket", "rock_hopper", null, null, null, null],
  artifactAutoUseSlots:[true, false, false, false, false, false],
 };
 const result = reorderArtifactSlots(initial, 0, 1);
 assert.deepEqual(result.equipmentState.artifact, ["rock_hopper", "wood_bucket", null, null, null, null]);
 assert.deepEqual(result.equipmentState.artifactAutoUseSlots, [false, true, false, false, false, false]);
});

test("Artifact slots can move to an empty slot and carry their Pin state", () => {
  const initial = {
    ...createEquipmentState(),
    artifact:["wood_bucket", null, "rock_hopper", null, null, null],
    artifactPinnedSlots:[true, false, false, false, false, false],
    artifactAutoUseSlots:[true, false, false, false, false, false],
  };
  const result = reorderArtifactSlots(initial, 0, 4);
  assert.equal(result.success, true);
  assert.equal(result.changed, true);
  assert.deepEqual(result.equipmentState.artifact, [null, null, "rock_hopper", null, "wood_bucket", null]);
  assert.deepEqual(result.equipmentState.artifactPinnedSlots, [false, false, false, false, true, false]);
  assert.deepEqual(result.equipmentState.artifactAutoUseSlots, [false, false, false, false, true, false]);
  assert.deepEqual(initial.artifact, ["wood_bucket", null, "rock_hopper", null, null, null]);
});

test("Artifact slots swap occupied Artifacts together with their Pin states", () => {
  const initial = {
    ...createEquipmentState(),
    artifact:["wood_bucket", "rock_hopper", null, null, null, null],
    artifactPinnedSlots:[true, false, false, false, false, false],
    artifactAutoUseSlots:[true, false, false, false, false, false],
  };
  const result = reorderArtifactSlots(initial, 0, 1);
  assert.equal(result.success, true);
  assert.equal(result.changed, true);
  assert.equal(result.sourceItemId, "wood_bucket");
  assert.equal(result.targetItemId, "rock_hopper");
  assert.deepEqual(result.equipmentState.artifact, ["rock_hopper", "wood_bucket", null, null, null, null]);
  assert.deepEqual(result.equipmentState.artifactPinnedSlots, [false, true, false, false, false, false]);
  assert.deepEqual(result.equipmentState.artifactAutoUseSlots, [false, true, false, false, false, false]);
});

test("Artifact slot reordering rejects empty sources and invalid indices", () => {
  const initial = createEquipmentState();
  assert.equal(reorderArtifactSlots(initial, 0, 1).reason, "empty-source");
  assert.equal(reorderArtifactSlots(initial, -1, 1).reason, "invalid-slot");
  assert.equal(reorderArtifactSlots(initial, 0, 6).reason, "invalid-slot");
  const same = reorderArtifactSlots(initial, 0, 0);
  assert.equal(same.success, true);
  assert.equal(same.changed, false);
});


test("Keep Artifacts ranks 1–6 retain only their matching owned slots while Pin preserves an inactive placeholder", () => {
  const source = {
    ...createEquipmentState(),
    artifact: ["a", "b", "c", "d", "e", "f"],
    artifactPinnedSlots: [false, false, false, true, false, false],
  };

  for (let rank = 1; rank <= 6; rank += 1) {
    const result = getPrestigeArtifactRetention(source, rank, false);
    const expectedSlots = Array(6).fill(null);
    for (let index = 0; index < rank; index += 1) expectedSlots[index] = source.artifact[index];
    if (rank < 4) expectedSlots[3] = "d";

    assert.deepEqual(result.artifact, expectedSlots, `Rank ${rank} equipped slots`);
    assert.deepEqual(
      [...result.retainedInventoryIds],
      source.artifact.slice(0, rank),
      `Rank ${rank} retained Inventory ownership`,
    );

    const inventoryCounts = Object.fromEntries([...result.retainedInventoryIds].map(id => [id, 1]));
    const active = getActiveEquippedArtifactIds(result, inventoryCounts);
    assert.deepEqual(active, source.artifact.slice(0, rank), `Rank ${rank} active Artifacts`);
    assert.equal(result.artifactPinnedSlots[3], true, `Rank ${rank} Pin marker remains attached to its slot`);
  }
});

test("a pinned Artifact becomes active again only after it is re-crafted", () => {
  const source = {
    ...createEquipmentState(),
    artifact: ["a", "b", "c", "permafrost_pendant", null, null],
    artifactPinnedSlots: [false, false, false, true, false, false],
  };
  const result = getPrestigeArtifactRetention(source, 3, false);
  const inventoryCounts = { a: 1, b: 1, c: 1, permafrost_pendant: 0 };

  const inactiveIds = getActiveEquippedArtifactIds(result, inventoryCounts);
  assert.deepEqual(inactiveIds, ["a", "b", "c"]);
  const inactiveBuffs = advanceBuffState(createBuffState(), {
    biomeId: "plains",
    elapsedMs: 250,
    equippedArtifactIds: inactiveIds,
  });
  assert.equal(inactiveBuffs.state.freezingRemainingMs, 0);

  inventoryCounts.permafrost_pendant = 1;
  const recraftedIds = getActiveEquippedArtifactIds(result, inventoryCounts);
  assert.deepEqual(recraftedIds, ["a", "b", "c", "permafrost_pendant"]);
  const activeBuffs = advanceBuffState(createBuffState(), {
    biomeId: "plains",
    elapsedMs: 250,
    equippedArtifactIds: recraftedIds,
  });
  assert.equal(activeBuffs.state.freezingRemainingMs, BUFF_DURATION_MS.freezing);
});

test("Keep Artifacts Rank 7 retains every equipped Artifact as active", () => {
  const source = {
    ...createEquipmentState(),
    artifact: ["a", "b", "c", "d", "e", "f"],
    artifactPinnedSlots: [false, false, false, true, false, false],
  };
  const result = getPrestigeArtifactRetention(source, 6, true);
  assert.deepEqual(result.artifact, source.artifact);
  assert.deepEqual([...result.retainedInventoryIds], source.artifact);
  assert.deepEqual(getActiveEquippedArtifactIds(result, Object.fromEntries(source.artifact.map(id => [id, 1]))), source.artifact);
});
