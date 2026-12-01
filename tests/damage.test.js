import test from "node:test";
import assert from "node:assert/strict";
import { getPlayerDamageStats, getBlockDamage, getMobDamage, formatDamage, getNonZeroDamageStats } from "../src/damage.js";

test("default damage remains 1", () => {
  assert.deepEqual(getPlayerDamageStats(), { baseDamage: 1, blockDamage: 0, mobDamage: 0 });
  assert.equal(getBlockDamage(null, { id: "grass" }), 1);
  assert.equal(getMobDamage(), 1);
});

test("existing starter tools retain their special damage", () => {
  assert.equal(getPlayerDamageStats("sharp_stone").baseDamage, 2);
  assert.equal(getBlockDamage("sharp_stone", { id: "grass" }), 2);
  assert.equal(getBlockDamage("sharp_stone", { id: "oak_log" }), 4);
  assert.equal(getBlockDamage("oak_pick", { id: "grass" }), 2);
  assert.equal(getBlockDamage("oak_pick", { id: "emerald_ore" }), 1);
  assert.equal(getBlockDamage("rock_pick", { id: "grass" }), 2.5);
  assert.equal(getBlockDamage("emerald_pick", { id: "grass" }), 2.5);
});

test("pick progression has the agreed total Block Damage", () => {
  const values = {
    ice_pick: 4, sapphire_pick: 7, stone_pick: 7, copper_pick: 8,
    iron_pick: 9, gold_pick: 10, tungsten_pick: 12, diamond_pick: 14,
    cactus_pick:16,sand_pick:18,topaz_pick:20,
    nickel_alloy_pick:30,jade_pick:40,titanium_pick:50,
    prismarine_pick:60,sodium_pick:70,aquamarine_pick:80,chromarine_pick:100,
  };
  for (const [id, expected] of Object.entries(values)) {
    assert.equal(getBlockDamage(id, { id: "stone_block" }), expected, id);
  }
});

test("Diamond Pick doubles total Block Damage only against Diamond Ore", () => {
  assert.equal(getBlockDamage("diamond_pick", { id: "diamond_ore" }), 28);
  assert.equal(getBlockDamage("diamond_pick", { id: "tungsten_ore" }), 14);
});

test("damage formatter omits trailing zeroes", () => {
  assert.equal(formatDamage(2), "2");
  assert.equal(formatDamage(1.25), "1.25");
});

test("damage details list bonuses and omit zero stats", () => {
  assert.deepEqual(getNonZeroDamageStats("ice_pick"), [
    { key: "baseDamage", label: "Base Dmg", value: 1 },
    { key: "blockDamage", label: "Block Dmg", value: 4 },
  ]);
  assert.deepEqual(getNonZeroDamageStats("diamond_pick").map(entry => entry.label), ["Base Dmg", "Block Dmg"]);
  assert.deepEqual(getNonZeroDamageStats("stone_dagger"), [{ key: "baseDamage", label: "Base Dmg", value: 1 }]);
});
