import test from "node:test";
import assert from "node:assert/strict";
import { BLOCKS_BY_BIOME, BLOCKS_BY_SUBBIOME, mineBlock, randomBlock, detonateDynamite } from "../src/game.js";
import { getPickAbilityDamage, getPickHotDamageMultiplier, getPickSpawnRates, applyPickDropAbilities, canPickInstantlyBreak, hasPickBuffResistance, normalizeEquippedPickIds, PICK_ABILITY_DESCRIPTIONS } from "../src/pick-abilities.js";
import { advanceBuffState, getActiveBuffs, getMiningCooldownMs } from "../src/buffs.js";

test("Pick abilities can be combined across all equipped Pick slots", () => {
  const picks = ["sharp_stone", "oak_pick", "cactus_pick"];
  const wood = BLOCKS_BY_BIOME.plains.find(block => block.id === "oak_log");
  const plant = BLOCKS_BY_BIOME.plains.find(block => block.id === "pumpkin_block");
  assert.equal(getPickAbilityDamage(10, wood, picks, () => 0.99), 10 + wood.maxHp * 0.1);
  assert.equal(getPickAbilityDamage(10, plant, picks, () => 0.99), 20);
  assert.equal(getPickAbilityDamage(10, plant, ["cactus_pick"], () => 0), 15);
});

test("Sharp Stone applies to every Wood-tagged block, including non-Plains wood", () => {
  const spruce = BLOCKS_BY_BIOME.tundra.find(block => block.id === "spruce_log");
  const jungle = BLOCKS_BY_BIOME.jungle.find(block => block.id === "jungle_log");
  assert.equal(getPickAbilityDamage(2, spruce, ["sharp_stone"], () => 1), 2 + spruce.maxHp * 0.1);
  assert.equal(getPickAbilityDamage(2, jungle, ["sharp_stone"], () => 1), 2 + jungle.maxHp * 0.1);
});

test("Topaz Pick neutralizes Hot penalty and adds 175% Block Damage only while Hot is active", () => {
  assert.ok(normalizeEquippedPickIds(["topaz_pick"]).includes("topaz_pick"));
  assert.match(PICK_ABILITY_DESCRIPTIONS.topaz_pick, /Hot.*175%/);
  assert.equal(getPickHotDamageMultiplier(35, ["topaz_pick"]), 2.75);
  assert.equal(getPickHotDamageMultiplier(90, ["topaz_pick"]), 2.75);
  assert.equal(getPickHotDamageMultiplier(0, ["topaz_pick"]), 1);
  assert.equal(getPickHotDamageMultiplier(35, []), 0.65);
  assert.equal(getPickHotDamageMultiplier(90, []), 0.1);
});

test("Sapphire Pick shifts exactly ten spawn-rate points without changing total probability", () => {
  const rates = getPickSpawnRates(BLOCKS_BY_BIOME.tundra, ["sapphire_pick"]);
  assert.equal(rates.find(block => block.id === "berry_bush").spawnRate, 30);
  assert.equal(rates.find(block => block.id === "sapphire_ore").spawnRate, 15);
  assert.equal(rates.reduce((sum, block) => sum + block.spawnRate, 0), 100);
  assert.equal(randomBlock(() => 0.31, "tundra", null, ["sapphire_pick"]).id, "snow");
  assert.equal(randomBlock(() => 0.9, "tundra", null, ["sapphire_pick"]).id, "sapphire_ore");
});

test("Obsidian Pick shifts forty spawn-rate points from Tuff to Obsidian", () => {
  const rates = getPickSpawnRates(BLOCKS_BY_BIOME.lava_fields, ["obsidian_pick"]);
  assert.equal(rates.find(block => block.id === "tuff_block").spawnRate, 15);
  assert.equal(rates.find(block => block.id === "obsidian_block").spawnRate, 41);
  assert.equal(rates.reduce((sum, block) => sum + block.spawnRate, 0), 100);
  assert.equal(randomBlock(() => 0.2, "lava_fields", null, ["obsidian_pick"]).id, "rose_quartz_block");
});

test("Emerald Pick doubles Emerald drops and Diamond Pick multiplies every drop by four", () => {
  const drops = [{ itemId: "emerald", amount: 2 }, { itemId: "wood_scrap", amount: 3 }];
  assert.deepEqual(applyPickDropAbilities(drops, { id: "emerald_ore" }, "plains", ["emerald_pick"], () => 1), [
    { itemId: "emerald", amount: 4 }, { itemId: "wood_scrap", amount: 3 },
  ]);
  assert.deepEqual(applyPickDropAbilities(drops, { id: "oak_log" }, "plains", ["diamond_pick"], () => 1), [
    { itemId: "emerald", amount: 8 }, { itemId: "wood_scrap", amount: 12 },
  ]);
});

test("Stone Pick gives a 20% chance of triple drops only in Cave and Deep Caverns", () => {
  const drops = [{ itemId: "stone_item", amount: 2 }];
  assert.deepEqual(applyPickDropAbilities(drops, {}, "cave", ["stone_pick"], () => 0), [{ itemId: "stone_item", amount: 6 }]);
  assert.deepEqual(applyPickDropAbilities(drops, {}, "plains", ["stone_pick"], () => 0), drops);
  assert.deepEqual(applyPickDropAbilities(drops, {}, "deep_caverns", ["stone_pick"], () => 0.2), drops);
});

test("Iron Pick refines Copper, Iron, and Lead ore drops on a 5% proc", () => {
  for (const [blockId, rawId, refinedId] of [["copper_ore","raw_copper","copper_bar"],["iron_ore","raw_iron","iron_bar"],["lead_ore","raw_lead","lead_bar"]]) {
    assert.deepEqual(applyPickDropAbilities([{ itemId: rawId, amount: 1 }], { id: blockId }, "cave", ["iron_pick"], () => 0), [{ itemId: refinedId, amount: 1 }]);
  }
});

test("Chromarine Pick converts every specified Ocean resource", () => {
  const conversions = [["budding_prismarine_crystal","pearl"],["cobalt_ore","cobalt_ingot"],["chromium_ore","chromium_plate"],["sodium_ore","chromarine_ingot"],["aquamarine_ore","abyssalite_plate"]];
  for (const [blockId, itemId] of conversions) {
    assert.deepEqual(applyPickDropAbilities([{ itemId: "raw", amount: 2 }], { id: blockId }, "ocean", ["chromarine_pick"]), [{ itemId, amount: 2 }]);
  }
});

test("Ice, Nickel Alloy, and Obsidian Picks instantly break only their specified targets", () => {
  assert.equal(canPickInstantlyBreak({ id: "ice_block" }, "tundra", ["ice_pick"]), true);
  assert.equal(canPickInstantlyBreak({ id: "copper_ore", tags: ["Metal"] }, "cave", ["nickel_alloy_pick"]), true);
  assert.equal(canPickInstantlyBreak({ id: "cobalt_ore", tags: ["Metal"] }, "ocean", ["nickel_alloy_pick"]), false);
  assert.equal(canPickInstantlyBreak({ id: "obsidian_block" }, "lava_fields", ["obsidian_pick"]), true);
  assert.equal(canPickInstantlyBreak({ id: "tuff_block" }, "lava_fields", ["obsidian_pick"]), false);
});

test("Nickel Alloy instant mining works in Plains through Jungle including sub-biomes", () => {
  for (const biomeId of ["plains","tundra","cave","deep_caverns","desert","jungle"]) {
    assert.equal(canPickInstantlyBreak({ id: "metal", tags: ["Metal"] }, biomeId, ["nickel_alloy_pick"]), true);
  }
  assert.equal(canPickInstantlyBreak({ id: "metal", tags: ["Metal"] }, "ocean", ["nickel_alloy_pick"]), false);
  assert.ok(BLOCKS_BY_SUBBIOME.plains_river);
});

test("Buff resistance is conditional on the corresponding equipped Pick", () => {
  assert.equal(hasPickBuffResistance("freezing", ["sapphire_pick"]), true);
  assert.equal(hasPickBuffResistance("suffocation", ["prismarine_pick"]), true);
  assert.equal(hasPickBuffResistance("freezing", []), false);
  assert.equal(hasPickBuffResistance("suffocation", ["sapphire_pick"]), false);
});

test("Tungsten Pick only activates its instant break chance when equipped", () => {
  const block = BLOCKS_BY_BIOME.plains[0];
  const result = mineBlock({ block, hp: block.maxHp }, 1, () => 0, "plains", null, { equippedPickIds: ["tungsten_pick"], now: 1000 });
  assert.equal(result.tungstenTriggered, true);
  const noPick = mineBlock({ block, hp: block.maxHp }, 1, () => 0, "plains", null, { now: 1000 });
  assert.equal(noPick.tungstenTriggered, false);
});

test("Sapphire Pick prevents Freezing effects without clearing an existing Buff", () => {
  const existing = { freezingRemainingMs: 12000 };
  const protectedState = advanceBuffState(existing, { biomeId: "tundra", elapsedMs: 1000, equippedPickIds: ["sapphire_pick"] });
  assert.equal(protectedState.state.freezingRemainingMs, 12000);
  assert.equal(getActiveBuffs(protectedState.state, null, "tundra", null, ["sapphire_pick"]).some(buff => buff.id === "freezing"), true);
  assert.equal(getMiningCooldownMs(protectedState.state, null, ["sapphire_pick"]), 0);
  assert.equal(getMiningCooldownMs(protectedState.state, null, []), 250);
});

test("Shovel and Permafrost Pick instantly break their intended Tundra blocks", () => {
  const berry = BLOCKS_BY_BIOME.tundra.find(block => block.id === "berry_bush");
  const snow = BLOCKS_BY_BIOME.tundra.find(block => block.id === "snow");
  assert.equal(canPickInstantlyBreak(berry, "tundra", ["shovel"]), true);
  assert.equal(canPickInstantlyBreak(snow, "tundra", ["shovel"]), true);
  const frozenBlock = BLOCKS_BY_SUBBIOME.tundra_frozen_cave[0];
  assert.equal(canPickInstantlyBreak(frozenBlock, "tundra", ["permafrost_pick"]), true);
});

test("Reinforced Emerald Pick doubles all drops and Sapphire Pick only shifts main Tundra spawn rates", () => {
  assert.deepEqual(applyPickDropAbilities([{itemId:"stone_item",amount:2},{itemId:"emerald",amount:1}], {id:"stone_block"}, "tundra", ["reinforced_emerald_pick"]), [{itemId:"stone_item",amount:4},{itemId:"emerald",amount:2}]);
  const shifted = getPickSpawnRates(BLOCKS_BY_BIOME.tundra, ["sapphire_pick"]);
  assert.equal(shifted.find(block => block.id === "berry_bush").spawnRate, 30);
  assert.equal(shifted.find(block => block.id === "sapphire_ore").spawnRate, 15);
  const frozen = getPickSpawnRates(BLOCKS_BY_SUBBIOME.tundra_frozen_cave, ["sapphire_pick"]);
  assert.equal(frozen.find(block => block.id === "sapphire_ore_frozen").spawnRate, 18);
});

test("Permafrost Pick keeps Freezing visible but suppresses its Mining Cooldown penalty", () => {
  const state = { freezingRemainingMs: 12000 };
  assert.equal(getActiveBuffs(state, null, "tundra", null, ["permafrost_pick"]).some(buff => buff.id === "freezing"), true);
  assert.equal(getMiningCooldownMs(state, null, ["permafrost_pick"]), 0);
});

test("Prismarine Pick prevents Suffocation effects without clearing existing air state", () => {
  const existing = { suffocationAirPercent: 0 };
  const protectedState = advanceBuffState(existing, { biomeId: "ocean", elapsedMs: 1000, equippedPickIds: ["prismarine_pick"] });
  assert.equal(protectedState.state.suffocationAirPercent, 0);
  assert.equal(protectedState.shouldTeleport, false);
  assert.equal(getActiveBuffs(protectedState.state, null, "ocean", null, ["prismarine_pick"]).some(buff => buff.id === "suffocation"), false);
  assert.equal(getMiningCooldownMs(protectedState.state, null, ["prismarine_pick"]), 0);
  assert.equal(getMiningCooldownMs(protectedState.state, null, []), 750);
});

test("Drop abilities from three equipped Pick slots stack without overwriting one another", () => {
  const drops = [{ itemId: "raw_copper", amount: 2 }];
  const combined = applyPickDropAbilities(
    drops,
    { id: "copper_ore" },
    "cave",
    ["stone_pick", "iron_pick", "diamond_pick"],
    () => 0,
  );
  assert.deepEqual(combined, [{ itemId: "copper_bar", amount: 24 }]);
});

test("Dynamite does not activate Pick abilities even when a Pick is equipped", () => {
  const block = BLOCKS_BY_BIOME.plains.find(entry => entry.id === "oak_log");
  const result = detonateDynamite(
    { block, hp: block.maxHp },
    1,
    () => 0.99,
    "plains",
    "diamond_pick",
    { equippedPickIds: ["diamond_pick"] },
  );
  assert.deepEqual(result.drops, [{ itemId: "wood_scrap", amount: 2 }]);
});
