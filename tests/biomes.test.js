import test from "node:test";
import assert from "node:assert/strict";
import { BIOMES, getBiomeAction, getBiomeById, getBiomeUnlockCosts, getVisibleBiomes, getSubbiomes, getSubbiomeById, getSubbiomeUnlockCosts, canUnlockSubbiome } from "../src/biomes.js";

test("map includes Plains and Tundra with descriptive text", () => {
  assert.deepEqual(BIOMES.map(({ id }) => id), ["plains", "tundra", "cave", "deep_caverns", "desert", "jungle", "ocean", "lava_fields", "nether", "twilight_forest", "wasteland", "aether", "dwarven_mines", "the_end", "dragon_rift", "moon", "mars", "neptune", "death_star", "primal_earth", "sun", "cosmos"]);
  assert.ok(BIOMES.every(({ name, description }) => name && description.length > 20));
});

test("the current biome is marked Current", () => {
  assert.equal(getBiomeAction(getBiomeById("plains"), "plains"), "Current");
});

test("unlocked non-current biomes are marked Visit", () => {
  const biome = { id: "forest", unlocked: true, unlockCost: null };
  assert.equal(getBiomeAction(biome, "plains"), "Visit");
});

test("Tundra unlock costs the requested five materials", () => {
  assert.deepEqual(getBiomeById("tundra").unlockCost, [
    { itemId: "item_grass", amount: 60 },
    { itemId: "pumpkin", amount: 55 },
    { itemId: "wood_scrap", amount: 50 },
    { itemId: "cobble_rock", amount: 35 },
    { itemId: "emerald", amount: 10 },
  ]);
  assert.equal(getBiomeAction(getBiomeById("tundra"), "plains"), "Unlock");
});

test("locked biomes with a configured cost show that cost", () => {
  const biome = { id: "desert", unlocked: false, unlockCost: "250 Coins" };
  assert.equal(getBiomeAction(biome, "plains"), "250 Coins");
});

test("Desert unlocks with the requested material cost and retains its Prestige gate", () => {
  assert.deepEqual(getBiomeById("desert").unlockCost,[{itemId:"deepslate_item",amount:60},{itemId:"lapis_cube",amount:60},{itemId:"gold_bar",amount:45},{itemId:"tungsten_bar",amount:35},{itemId:"diamond",amount:8}]);
  assert.equal(getBiomeById("desert").requiredPrestige, 2);
  assert.equal(getBiomeAction(getBiomeById("desert"),"deep_caverns"),"Unlock");
});

test("planned biomes are grouped into Acts 1–3 and have no unlock costs", () => {
  const planned = BIOMES.filter((biome) => biome.planned);
  assert.equal(planned.length, 14);
  assert.deepEqual(planned.map(({ name, act }) => [name, act]), [
    ["Nether", 2], ["Twilight Forest", 2], ["Wasteland", 2], ["Aether", 2],
    ["Dwarven Mines", 2], ["The End", 2], ["Dragon Rift", 2],
    ["Moon", 3], ["Mars", 3], ["Neptune", 3], ["Death Planet", 3],
    ["Primal Earth", 3], ["Sun", 3], ["Cosmos", 3],
  ]);
  assert.equal(getBiomeById("death_star").name, "Death Planet");
  assert.ok(planned.every((biome) => biome.unlockCost === null && biome.unlocked === false));
});

test("Volcano retains its Prestige gate and uses the five requested unlock materials", () => {
  const volcano = getBiomeById("lava_fields");
  assert.equal(volcano.name, "Volcano");
  assert.equal(volcano.planned, undefined);
  assert.equal(volcano.requiredPrestige, 7);
  assert.deepEqual(getBiomeUnlockCosts(volcano), [{"itemId":"cobalt_ingot","amount":25},{"itemId":"chromium_plate","amount":25},{"itemId":"sodium","amount":20},{"itemId":"chromarine_ingot","amount":15},{"itemId":"abyssalite_plate","amount":5}]);
  assert.equal(getBiomeAction(volcano, "jungle"), "Unlock");
});

test("Sunken Sea retains its Prestige gate and uses the six requested unlock materials", () => {
  const ocean = getBiomeById("ocean");
  assert.equal(ocean.name, "Sunken Sea");
  assert.equal(ocean.planned, undefined);
  assert.equal(ocean.requiredPrestige, 5);
  assert.deepEqual(ocean.unlockCost, [
    { itemId: "jungle_wood", amount: 75 },
    { itemId: "nickel_rod", amount: 30 },
    { itemId: "jade", amount: 40 },
    { itemId: "titanium_bar", amount: 15 },
    { itemId: "manganese", amount: 15 },
    { itemId: "invar_plate", amount: 10 },
  ]);
});

test("unknown biome IDs return null", () => {
  assert.equal(getBiomeById("unknown"), null);
});

test("invalid biome values are rejected", () => {
  assert.throws(() => getBiomeAction(null, "plains"), TypeError);
});

test("Cave unlock costs the requested Sweet Berry, Snowball, Spruce Wood, and Sapphire", () => {
  assert.deepEqual(getBiomeById("cave").unlockCost, [
    { itemId: "sweet_berry", amount: 60 },
    { itemId: "snowball", amount: 40 },
    { itemId: "spruce_wood", amount: 20 },
    { itemId: "sapphire", amount: 18 },
    { itemId: "permafrost_core", amount: 18 },
    { itemId: "cthonic_ice_shards", amount: 8 },
  ]);
  assert.equal(getBiomeAction(getBiomeById("cave"), "tundra"), "Unlock");
});

test("Deep Caverns requires Prestige 1 without changing its unlock costs", () => {
  assert.equal(getBiomeById("deep_caverns").requiredPrestige, 1);
});
test("Deep Caverns unlock costs Stone and the requested refined materials", () => {
  assert.deepEqual(getBiomeById("deep_caverns").unlockCost, [
    { itemId: "stone_item", amount: 75 },
    { itemId: "coal", amount: 40 },
    { itemId: "copper_bar", amount: 35 },
    { itemId: "iron_bar", amount: 30 },
    { itemId: "lead_bar", amount: 30 },
  ]);
  assert.equal(getBiomeAction(getBiomeById("deep_caverns"), "cave"), "Unlock");
});


test("biome unlock costs support multiple required materials", () => {
  const biome = { id: "volcanic", unlockCost: [
    { itemId: "emerald", amount: 20 },
    { itemId: "raw_lead", amount: 5 },
    { itemId: "diamond", amount: 2 },
  ] };
  assert.deepEqual(getBiomeUnlockCosts(biome), biome.unlockCost);
  assert.equal(getBiomeAction({ ...biome, unlocked: false }, "plains"), "Unlock");
});

test("legacy single-material unlock costs remain supported", () => {
  const biome = { id: "forest", unlockCost: { itemId: "emerald", amount: 10 } };
  assert.deepEqual(getBiomeUnlockCosts(biome), [{ itemId: "emerald", amount: 10 }]);
});

test("upcoming biome visibility shows only the next locked biome by default", () => {
  const visible = getVisibleBiomes(BIOMES, new Set(["plains"]));
  assert.deepEqual(visible.map(({ id }) => id), ["plains", "tundra"]);
});

test("upcoming biome visibility advances after each biome is unlocked", () => {
  const visible = getVisibleBiomes(BIOMES, new Set(["plains", "tundra"]));
  assert.deepEqual(visible.map(({ id }) => id), ["plains", "tundra", "cave"]);
});

test("disabling upcoming biome hiding shows every biome", () => {
  assert.deepEqual(getVisibleBiomes(BIOMES, new Set(["plains"]), false), BIOMES);
});

test("previously unlocked biomes remain visible even if an earlier biome is locked", () => {
  const visible = getVisibleBiomes(BIOMES, new Set(["plains", "desert"]));
  assert.deepEqual(visible.map(({ id }) => id), ["plains", "tundra", "desert"]);
});

test("all biomes remain visible when every biome is unlocked", () => {
  assert.deepEqual(getVisibleBiomes(BIOMES, new Set(BIOMES.map(({ id }) => id))), BIOMES);
});

 
test("Jungle uses the requested five unlock materials and retains its Prestige gate", () => {
  const jungle = getBiomeById("jungle");
  assert.equal(jungle.planned, undefined);
  assert.equal(jungle.requiredPrestige, 3);
  assert.deepEqual(jungle.unlockCost, [
    { itemId: "item_sand", amount: 50 },
    { itemId: "item_cactus", amount: 50 },
    { itemId: "sand_pebble", amount: 30 },
    { itemId: "ancient_inscription", amount: 15 },
    { itemId: "topaz", amount: 5 },
  ]);
  assert.equal(getBiomeAction(jungle, "desert"), "Unlock");
});


test("available River sub-biome remains visible while Hide Upcoming Biomes is enabled", () => {
  assert.deepEqual(getSubbiomes("plains").map(entry => entry.name), ["River"]);
  assert.deepEqual(getSubbiomes("plains", true).map(entry => entry.name), ["River"]);
  assert.deepEqual(getSubbiomes("plains", false).map(entry => entry.name), ["River", "Forest", "Flower Field"]);
  assert.deepEqual(getSubbiomes("tundra", false).map(entry => entry.name), ["Frozen Cave", "Spruce Forest"]);
});

test("River unlocks for 45 Grass, 30 Wood Scrap and 5 Emerald", () => {
  const river = getSubbiomeById("plains_river");
  assert.equal(river.planned, false);
  assert.deepEqual(getSubbiomeUnlockCosts(river), [
    { itemId: "item_grass", amount: 45 },
    { itemId: "wood_scrap", amount: 30 },
    { itemId: "emerald", amount: 5 },
  ]);
  assert.equal(getSubbiomeById("missing"), null);
});

test("Forest and Flower Field remain preview-only planned sub-biomes", () => {
  const planned = getSubbiomes("plains", false).filter(entry => entry.planned);
  assert.deepEqual(planned.map(entry => entry.name), ["Forest", "Flower Field"]);
  assert.ok(planned.every(entry => entry.unlockCost === undefined && entry.unlocked === undefined));
});

test("Frozen Cave unlocks for the requested four materials after Tundra is unlocked", () => {
  const frozenCave = getSubbiomeById("tundra_frozen_cave");
  assert.equal(frozenCave.biomeId, "tundra");
  assert.equal(frozenCave.planned, false);
  assert.equal(frozenCave.unlocked, false);
  assert.deepEqual(getSubbiomeUnlockCosts(frozenCave), [
    { itemId: "sweet_berry", amount: 30 },
    { itemId: "snowball", amount: 45 },
    { itemId: "spruce_wood", amount: 15 },
    { itemId: "sapphire", amount: 10 },
  ]);
  assert.equal(canUnlockSubbiome(frozenCave, new Set()), false);
  assert.equal(canUnlockSubbiome(frozenCave, new Set(["tundra"])), true);
});

test("requested Tundra, Cave, Deep Caverns, Desert, Jungle, Sunken Sea, and Volcano sub-biomes are Coming Soon", () => {
  const expected = {
    tundra: ["Frozen Cave", "Spruce Forest"],
    cave: ["Stronghold"],
    deep_caverns: ["Trial Chamber", "Ancient City"],
    desert: ["Desert Pyramid", "Mesa", "Archaeological Site"],
    jungle: ["Jungle Temple"],
    ocean: ["Ocean", "Coral Reef Field", "Ocean Monument"],
    lava_fields: ["Lava Fields"],
  };

  for (const [biomeId, names] of Object.entries(expected)) {
    const subbiomes = getSubbiomes(biomeId, false);
    assert.deepEqual(subbiomes.map(entry => entry.name), names, biomeId);
    assert.ok(subbiomes.every(entry => biomeId === "tundra" && entry.id === "tundra_frozen_cave" ? entry.planned === false : entry.planned === true), biomeId);
    assert.ok(subbiomes.filter(entry => entry.planned).every(entry => entry.unlockCost === undefined || entry.unlockCost === null), biomeId);
    assert.deepEqual(getSubbiomes(biomeId).map(entry => entry.id), biomeId === "tundra" ? ["tundra_frozen_cave"] : [], biomeId + " only exposes active sub-biomes");
  }

  const oceanSubbiome = getSubbiomeById("sunken_sea_ocean");
  assert.equal(oceanSubbiome.biomeId, "ocean");
  assert.notEqual(oceanSubbiome.id, getBiomeById("ocean").id);
});

test("sub-biomes require their parent biome but have no Prestige threshold", () => {
  const river = getSubbiomeById("plains_river");
  assert.equal(canUnlockSubbiome(river, new Set()), false);
  assert.equal(canUnlockSubbiome(river, new Set(["plains"])), true);
  assert.equal(canUnlockSubbiome({ ...river, requiredPrestige: 99 }, new Set(["plains"])), true);
  assert.equal(canUnlockSubbiome({ ...river, planned: true }, new Set(["plains"])), false);
});
