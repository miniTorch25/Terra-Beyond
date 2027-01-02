import test from "node:test";
import assert from "node:assert/strict";
import { hasItemTag } from "../src/item-tags.js";
import {
  createItemHotbarState,
  isItemHotbarItem,
  normalizeItemHotbarState,
  setItemHotbarSlot,
  removeItemHotbarSlot,
  getNextAutoItemHotbarSlotIndex,
  renderItemHotbar,
} from "../src/item-hotbar.js";

const items = [
  { id: "emerald", name: "Emerald", image: "./emerald.png" },
  { id: "water", name: "Water", image: "./water.png", category: "liquid" },
  { id: "ice_pick", name: "Ice Pick", image: "./ice_pick.png", category: "tool" },
  { id: "dynamite", name: "Dynamite", image: "./dynamite.png", category: "artifact" },
];

test("Item Hotbar starts with six empty slots", () => {
  assert.deepEqual(createItemHotbarState(), [null, null, null, null, null, null]);
});

test("only ordinary Items and Liquids can be assigned", () => {
  assert.equal(isItemHotbarItem(items[0]), true);
  assert.equal(isItemHotbarItem(items[1]), true);
  assert.equal(isItemHotbarItem(items[2]), false);
  assert.equal(isItemHotbarItem(items[3]), false);
  assert.equal(setItemHotbarSlot(createItemHotbarState(), "ice_pick", items, 0).success, false);
  assert.equal(setItemHotbarSlot(createItemHotbarState(), "dynamite", items, 0).success, false);
});

test("slot assignment replaces its reference without changing any inventory values", () => {
  const counts = { emerald: 7, water: 2 };
  const assigned = setItemHotbarSlot(createItemHotbarState(), "emerald", items, 0);
  const replaced = setItemHotbarSlot(assigned.state, "water", items, 0);
  assert.equal(assigned.success, true);
  assert.equal(replaced.success, true);
  assert.deepEqual(replaced.state, ["water", null, null, null, null, null]);
  assert.deepEqual(counts, { emerald: 7, water: 2 });
  assert.equal(replaced.replacedItemId, "emerald");
});

test("the same item is kept in one slot when it is assigned elsewhere", () => {
  const state = ["emerald", null, "water", null, null, null];
  const result = setItemHotbarSlot(state, "emerald", items, 2);
  assert.deepEqual(result.state, [null, null, "emerald", null, null, null]);
});

test("removing an Item Hotbar slot clears only its assignment", () => {
  const state = ["emerald", "water", null, null, null, null];
  const result = removeItemHotbarSlot(state, 0, items);
  assert.equal(result.success, true);
  assert.equal(result.removedItemId, "emerald");
  assert.deepEqual(result.state, [null, "water", null, null, null, null]);
  assert.equal(removeItemHotbarSlot(result.state, 0, items).success, false);
});

test("Gear rendering exposes unequip actions even when inventory count is zero", () => {
  const state = ["emerald", "water", null, null, null, null];
  const html = renderItemHotbar(state, items, { emerald: 0, water: 2 }, "gear");
  assert.match(html, /data-item-hotbar-unequip="emerald"/);
  assert.match(html, /data-item-hotbar-unequip="water"/);
  assert.doesNotMatch(html, /data-item-hotbar-use=/);
  assert.doesNotMatch(html, /aria-disabled="true"[^>]*data-item-hotbar-item="emerald"/);
});

test("the in-game Item Hotbar does not expose an unequip action", () => {
  const state = ["emerald", null, null, null, null, null];
  const html = renderItemHotbar(state, items, { emerald: 4 }, "game");
  assert.match(html, /data-item-hotbar-use="emerald"/);
  assert.doesNotMatch(html, /data-item-hotbar-unequip=/);
});

test("automatic equip chooses the first empty slot and falls back to slot one", () => {
  assert.equal(getNextAutoItemHotbarSlotIndex(createItemHotbarState()), 0);
  assert.equal(getNextAutoItemHotbarSlotIndex(["emerald", null, "water", null, null, null]), 1);
  assert.equal(getNextAutoItemHotbarSlotIndex(["emerald", "water", "emerald", "water", "emerald", "water"]), 0);
});

test("zero-count assignments remain visible, show zero and fade instead of clearing", () => {
  const state = ["emerald", "water", null, null, null, null];
  const html = renderItemHotbar(state, items, { emerald: 0, water: 2 });
  assert.equal((html.match(/class="item-hotbar-slot/g) || []).length, 6);
  assert.match(html, /class="item-hotbar-slot is-filled is-unavailable"[^>]*data-item-hotbar-item="emerald"/);
  assert.match(html, /item-hotbar-count">0</);
  assert.match(html, /aria-disabled="true"/);
  assert.match(html, /data-item-hotbar-use="water"/);
  assert.match(html, /item-hotbar-count">2</);
  assert.match(html, /Empty Item Hotbar slot 6/);
});

test("saved slot normalization ignores unknown, disallowed and duplicate items", () => {
  assert.deepEqual(
    normalizeItemHotbarState(["ice_pick", "water", "missing", "water", "emerald", "dynamite"], items),
    [null, "water", null, null, "emerald", null],
  );
});

test("explicit Tags override legacy category fallback when assigning Item Hotbar slots",()=>{
 const explicitItem={id:"explicit_item",tags:["Item"] ,image:"./item.png",name:"Explicit Item",category:"tool"};
 const explicitArtifact={id:"explicit_artifact",tags:["Artifact"],image:"./artifact.png",name:"Explicit Artifact",category:"item"};
 assert.equal(isItemHotbarItem(explicitItem),true);
 assert.equal(isItemHotbarItem(explicitArtifact),false);
});
