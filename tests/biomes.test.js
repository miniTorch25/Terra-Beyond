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

test("Tundra unlock costs 100 Grass, 75 Wood Scrap, 50 Cobble Rock, and 16 Emerald", () => {
  assert.deepEqual(getBiomeById("tundra").unlockCost, [
    { itemId: "item_grass", amount: 100 },
    { itemId: "wood_scrap", amount: 75 },
    { itemId: "cobble_rock", amount: 50 },
    { itemId: "emerald", amount: 16 },
  ]);
  assert.equal(getBiomeAction(getBiomeById("tundra"), "plains"), "Unlock");
});

test("locked biomes with a configured cost show that cost", () => {
  const biome = { id: "desert", unlocked: false, unlockCost: "250 Coins" };
  assert.equal(getBiomeAction(biome, "plains"), "250 Coins");
});

test("Desert unlocks with the updated material cost and still requires Prestige 1", () => {
  assert.deepEqual(getBiomeById("desert").unlockCost,[{itemId:"deepslate_item",amount:64},{itemId:"lapis_cube",amount:75},{itemId:"gold_bar",amount:50},{itemId:"tungsten_bar",amount:25},{itemId:"diamond",amount:8}]);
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

test("Volcano requires Prestige 1 and the six specified unlock materials without an Ocean prerequisite", () => {
  const volcano = getBiomeById("lava_fields");
  assert.equal(volcano.name, "Volcano");
  assert.equal(volcano.planned, undefined);
  assert.equal(volcano.requiredPrestige, 7);
  assert.deepEqual(getBiomeUnlockCosts(volcano), [{"itemId":"cobalt_ingot","amount":50},{"itemId":"chromium_plate","amount":50},{"itemId":"pearl","amount":30},{"itemId":"inconel_plate","amount":25},{"itemId":"chromarine_ingot","amount":25},{"itemId":"abyssalite_plate","amount":5}]);
  assert.equal(getBiomeAction(volcano, "jungle"), "Unlock");
});

test("Sunken Sea requires Prestige 1 and the five specified unlock materials", () => {
  const ocean = getBiomeById("ocean");
  assert.equal(ocean.name, "Sunken Sea");
  assert.equal(ocean.planned, undefined);
  assert.equal(ocean.requiredPrestige, 5);
  assert.deepEqual(ocean.unlockCost, [
    { itemId: "jade", amount: 80 },
    { itemId: "manganese", amount: 60 },
    { itemId: "titanium_bar", amount: 30 },
    { itemId: "cupronickel_ingot", amount: 30 },
    { itemId: "invar_plate", amount: 30 },
  ]);
});

test("unknown biome IDs return null", () => {
  assert.equal(getBiomeById("unknown"), null);
});

test("invalid biome values are rejected", () => {
  assert.throws(() => getBiomeAction(null, "plains"), TypeError);
});

test("Cave unlock costs 75 Sweet Berry, 75 Snowball, 75 Ice Shard, and 24 Sapphire", () => {
  assert.deepEqual(getBiomeById("cave").unlockCost, [
    { itemId: "sweet_berry", amount: 75 },
    { itemId: "snowball", amount: 75 },
    { itemId: "ice_shard", amount: 75 },
    { itemId: "sapphire", amount: 24 },
  ]);
  assert.equal(getBiomeAction(getBiomeById("cave"), "tundra"), "Unlock");
});

test("Deep Caverns requires Prestige 1 without changing its unlock costs", () => {
  assert.equal(getBiomeById("deep_caverns").requiredPrestige, 1);
});
test("Deep Caverns unlock costs 50 Coal, Copper Bar, Iron Bar, and Lead Bar each", () => {
  assert.deepEqual(getBiomeById("deep_caverns").unlockCost, [
    { itemId: "coal", amount: 50 },
    { itemId: "copper_bar", amount: 50 },
    { itemId: "iron_bar", amount: 50 },
    { itemId: "lead_bar", amount: 50 },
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

 
test("Jungle unlocks after Prestige 1 for Cactus, Ancient Inscription and Topaz", () => {
  const jungle = getBiomeById("jungle");
  assert.equal(jungle.planned, undefined);
  assert.equal(jungle.requiredPrestige, 1);
  assert.deepEqual(jungle.unlockCost, [
    { itemId: "item_cactus", amount: 100 },
    { itemId: "ancient_inscription", amount: 50 },
    { itemId: "topaz", amount: 16 },
  ]);
  assert.equal(getBiomeAction(jungle, "desert"), "Unlock");
});


test("available River sub-biome remains visible while Hide Upcoming Biomes is enabled", () => {
  assert.deepEqual(getSubbiomes("plains").map(entry => entry.name), ["River"]);
  assert.deepEqual(getSubbiomes("plains", true).map(entry => entry.name), ["River"]);
  assert.deepEqual(getSubbiomes("plains", false).map(entry => entry.name), ["River", "Forest", "Flower Field"]);
  assert.deepEqual(getSubbiomes("tundra", false).map(entry => entry.name), ["Frozen Cave", "Spruce Forest"]);
});

test("River unlocks for 60 Grass, 40 Wood Scrap and 5 Emerald", () => {
  const river = getSubbiomeById("plains_river");
  assert.equal(river.planned, false);
  assert.deepEqual(getSubbiomeUnlockCosts(river), [
    { itemId: "item_grass", amount: 60 },
    { itemId: "wood_scrap", amount: 40 },
    { itemId: "emerald", amount: 5 },
  ]);
  assert.equal(getSubbiomeById("missing"), null);
});

test("Forest and Flower Field remain preview-only planned sub-biomes", () => {
  const planned = getSubbiomes("plains", false).filter(entry => entry.planned);
  assert.deepEqual(planned.map(entry => entry.name), ["Forest", "Flower Field"]);
  assert.ok(planned.every(entry => entry.unlockCost === undefined && entry.unlocked === undefined));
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
    assert.ok(subbiomes.every(entry => entry.planned === true), biomeId);
    assert.ok(subbiomes.every(entry => entry.unlockCost === undefined), biomeId);
    assert.deepEqual(getSubbiomes(biomeId), [], `${biomeId} hides upcoming sub-biomes by default`);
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
