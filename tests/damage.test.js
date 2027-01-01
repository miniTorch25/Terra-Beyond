import test from "node:test";
import assert from "node:assert/strict";
import { getPlayerDamageStats, getBlockDamage, getMobDamage, formatDamage, formatHp, getNonZeroDamageStats, applyMultiPrestigeBlockDamagePenalty } from "../src/damage.js";

test("default damage remains 1", () => {
  assert.deepEqual(getPlayerDamageStats(), { baseDamage: 1, blockDamage: 0, mobDamage: 0 });
  assert.equal(getBlockDamage(null, { id: "grass" }), 1);
  assert.equal(getMobDamage(), 1);
});

test("existing starter tools retain their special damage", () => {
  assert.equal(getPlayerDamageStats("sharp_stone").baseDamage, 2);
  assert.equal(getBlockDamage("sharp_stone", { id: "grass" }), 2);
  assert.equal(getBlockDamage("sharp_stone", { id: "oak_log" }), 2);
  assert.equal(getBlockDamage("oak_pick", { id: "grass" }), 2);
  assert.equal(getBlockDamage("oak_pick", { id: "emerald_ore" }), 2);
  assert.equal(getBlockDamage("rock_pick", { id: "grass" }), 3);
  assert.equal(getBlockDamage("emerald_pick", { id: "grass" }), 3);
});

test("pick progression has the agreed total Block Damage", () => {
  const values = {
    ice_pick: 5, shovel: 5, sapphire_pick: 9, permafrost_pick: 9, stone_pick: 9, copper_pick: 10,
    iron_pick: 12, lead_pick: 12.25, steel_pick: 12.5, gold_pick: 13, tungsten_pick: 15, diamond_pick: 18,
    cactus_pick: 20, sand_pick: 23, topaz_pick: 25,
    nickel_alloy_pick: 38, jade_pick: 50, titanium_pick: 63,
    prismarine_pick: 75, sodium_pick: 88, aquamarine_pick: 100, chromarine_pick: 125,
    tuff_pick: 138, rose_quartz_pick: 150, cinnabar_pick: 163, obsidian_pick: 175,
  };
  for (const [id, expected] of Object.entries(values)) {
    assert.equal(getBlockDamage(id, { id: "stone_block" }), expected, id);
  }
});

test("Reinforced Emerald Pick adds 15 flat damage except against Gem-tagged blocks", () => {
  assert.equal(getBlockDamage("reinforced_emerald_pick", {id:"stone_block"}), 18);
  assert.equal(getBlockDamage("reinforced_emerald_pick", {id:"sapphire_ore",tags:["Gem"]}), 3);
});

test("Diamond Pick retains its base Block Damage; drop multiplication is handled separately", () => {
  assert.equal(getBlockDamage("diamond_pick", { id: "diamond_ore" }), 18);
  assert.equal(getBlockDamage("diamond_pick", { id: "tungsten_ore" }), 18);
});

test("damage formatter omits trailing zeroes", () => {
  assert.equal(formatDamage(2), "2");
  assert.equal(formatDamage(1.25), "1.25");
});

test("block HP formatter displays no more than three decimal places without hiding tiny positive HP", () => {
  assert.equal(formatHp(100), "100");
  assert.equal(formatHp(12.34567), "12.346");
  assert.equal(formatHp(12.34), "12.34");
  assert.equal(formatHp(0.0014), "0.001");
  assert.equal(formatHp(0.0004), "<0.001");
  assert.equal(formatHp(0), "0");
});

test("damage details list bonuses and omit zero stats", () => {
  assert.deepEqual(getNonZeroDamageStats("ice_pick"), [
    { key: "baseDamage", label: "Base Dmg", value: 1 },
    { key: "blockDamage", label: "Block Dmg", value: 5 },
  ]);
  assert.deepEqual(getNonZeroDamageStats("diamond_pick").map(entry => entry.label), ["Base Dmg", "Block Dmg"]);
  assert.deepEqual(getNonZeroDamageStats("stone_dagger"), [{ key: "baseDamage", label: "Base Dmg", value: 1 }]);
});


test("equipped Pick and Sword damage stacks additively", () => {
  const equipped = ["ice_pick", "sapphire_pick", "stone_dagger"];
  assert.deepEqual(getPlayerDamageStats(equipped), {
    baseDamage: 3,
    blockDamage: 12,
    mobDamage: 0,
  });
  assert.equal(getBlockDamage(equipped, { id: "stone_block" }), 15);
  assert.equal(getMobDamage(["stone_dagger", "sapphire_dagger"]), 2);
});

test("special Pick damage effects apply to their own stacked contribution", () => {
  assert.equal(getBlockDamage(["diamond_pick", "ice_pick"], { id: "diamond_ore" }), 23);
  assert.equal(getBlockDamage(["sharp_stone", "oak_pick"], { id: "oak_log" }), 4);
  assert.equal(getBlockDamage(["oak_pick", "ice_pick"], { id: "emerald_ore" }), 7);
});

test("Upgrade Center flat and percentage bonuses apply once after equipment damage stacks", () => {
  const bonuses = {
    baseDamage: 0.25,
    blockDamage: 0.25,
    baseDamagePercent: 0.01,
    blockDamagePercent: 0.0025,
  };
  assert.ok(Math.abs(getBlockDamage(["ice_pick", "sapphire_pick"], { id: "stone_block" }, bonuses) - 14.68125) < 1e-10);
});


test("Multi-Prestige reduces regular block damage by exactly 25% while active", () => {
  const normalDamage = getBlockDamage("iron_pick", { id: "stone_block" });
  assert.equal(applyMultiPrestigeBlockDamagePenalty(normalDamage, false), normalDamage);
  assert.equal(applyMultiPrestigeBlockDamagePenalty(normalDamage, true), normalDamage * 0.75);
  assert.equal(getMobDamage("stone_dagger"), 1);
});
