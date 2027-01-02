import { BLOCK_TAGS } from "./block-tags.js?v=block-tags-20261225";
import { getPickSpawnRates, normalizeEquippedPickIds, applyPickDropAbilities, canPickInstantlyBreak, TUNGSTEN_PICK_COOLDOWN_MS } from "./pick-abilities.js?v=pick-special-abilities-20261225";
import { getWaterPuddleType, getLiquidSourcePercent } from "./liquid-system.js?v=liquid-yield-sync-20261202";

export const PLAYER_DAMAGE = 1;

/**
 * Increment this when adding new Encyclopedia blocks. New block definitions
 * must also set contentVersion to that release so older completed cycles can
 * receive a one-time discovery reward for content that did not exist then.
 * Existing blocks without metadata belong to the original content baseline.
 */
export const BLOCK_CONTENT_VERSION = 2;
export const LEGACY_BLOCK_CONTENT_VERSION = 1;

export function getBlockContentVersion(block) {
  return Number.isSafeInteger(block?.contentVersion) && block.contentVersion >= 1
    ? block.contentVersion
    : LEGACY_BLOCK_CONTENT_VERSION;
}

export const BLOCK_DROPS = Object.freeze({
  grass: Object.freeze([{ itemId: "item_grass", amount: 1 }]),
  pumpkin_block: Object.freeze([{ itemId: "pumpkin", amount: 1 }]),
  oak_log: Object.freeze([{ itemId: "wood_scrap", amount: 2 }]),
  cobblestone: Object.freeze([{ itemId: "cobble_rock", amount: 1 }]),
  sugar_cane_crops: Object.freeze([{ itemId: "sugar_cane", amount: 1 }]),
  clay: Object.freeze([{ itemId: "clay_ball", amount: 4 }]),
  emerald_ore: Object.freeze([{ itemId: "emerald", amount: 1 }]),
  berry_bush: Object.freeze([{ itemId: "sweet_berry", amount: 2 }]),
  snow: Object.freeze([{ itemId: "snowball", amount: 2 }]),
  ice_block: Object.freeze([{ itemId: "ice_shard", amount: 1 }]),
  spruce_log: Object.freeze([{ itemId: "spruce_wood", amount: 2 }]),
  sapphire_ore: Object.freeze([{ itemId: "sapphire", amount: 1 }]),
  sapphire_ore_frozen: Object.freeze([{ itemId: "sapphire", amount: 2 }]),
  budding_permafrost: Object.freeze([{ itemId: "permafrost_shards", amount: 1 }]),
  frozen_cobblestone: Object.freeze([{ itemId: "frozen_cobble_rock", amount: 1 }]),
  permafrost_core_ore: Object.freeze([{ itemId: "permafrost_core", amount: 1 }]),
  cthonic_ice_ore: Object.freeze([{ itemId: "cthonic_ice_shards", amount: 1 }]),
  gravel: Object.freeze([{ itemId: "flint", amount: 1 }]),
  stone_block: Object.freeze([{ itemId: "stone_item", amount: 1 }]),
  coal_ore: Object.freeze([{ itemId: "coal", amount: 1 }]),
  copper_ore: Object.freeze([{ itemId: "raw_copper", amount: 1 }]),
  iron_ore: Object.freeze([{ itemId: "raw_iron", amount: 1 }]),
  lead_ore: Object.freeze([{ itemId: "raw_lead", amount: 1 }]),
  deepslate_block: Object.freeze([{ itemId: "deepslate_item", amount: 1 }]),
  lapis_ore: Object.freeze([{ itemId: "lapis_cube", amount: 1 }]),
  gold_ore: Object.freeze([{ itemId: "raw_gold", amount: 1 }]),
  tungsten_ore: Object.freeze([{ itemId: "raw_tungsten", amount: 1 }]),
  diamond_ore: Object.freeze([{ itemId: "diamond", amount: 1 }]),
  sand_block: Object.freeze([{ itemId: "item_sand", amount: 1 }]),
  cactus_block: Object.freeze([{ itemId: "item_cactus", amount: 1 }]),
  sandstone_block: Object.freeze([{ itemId: "sand_pebble", amount: 1 }]),
  suspicious_sand: Object.freeze([{ itemId: "ancient_inscription", amount: 1 }]),
  topaz_ore: Object.freeze([{ itemId: "topaz", amount: 1 }]),
  jungle_log: Object.freeze([{ itemId: "jungle_wood", amount: 1 }]),
  spike_trap_block: Object.freeze([{ itemId: "poison_spike", amount: 1 }]),
  peat_block: Object.freeze([{ itemId: "peat", amount: 1 }]),
  nickel_ore: Object.freeze([{ itemId: "raw_nickel", amount: 1 }]),
  jade_ore: Object.freeze([{ itemId: "jade", amount: 1 }]),
  titanium_ore: Object.freeze([{ itemId: "raw_titanium", amount: 1 }]),
  manganese_ore: Object.freeze([{ itemId: "manganese", amount: 1 }]),
  sea_sand_block: Object.freeze([{ itemId: "sea_sand", amount: 1 }]),
  sea_rock_block: Object.freeze([{ itemId: "sea_rock", amount: 1 }]),
  budding_prismarine_crystal: Object.freeze([{ itemId: "prismarine_crystal", amount: 1 }]),
  cobalt_ore: Object.freeze([{ itemId: "raw_cobalt", amount: 1 }]),
  chromium_ore: Object.freeze([{ itemId: "raw_chromium", amount: 1 }]),
  sodium_ore: Object.freeze([{ itemId: "sodium", amount: 1 }]),
  aquamarine_ore: Object.freeze([{ itemId: "aquamarine", amount: 1 }]),
  tuff_block: Object.freeze([{ itemId: "tuff_rock", amount: 1 }]),
  rose_quartz_block: Object.freeze([{ itemId: "rose_quartz", amount: 1 }]),
  brimstone_block: Object.freeze([{ itemId: "brimstone", amount: 1 }]),
  cinnabar_ore: Object.freeze([{ itemId: "cinnabar_crystal", amount: 1 }]),
  obsidian_block: Object.freeze([{ itemId: "obsidian_shards", amount: 1 }]),
});

export function getBlockDrops(block) {
  return (BLOCK_DROPS[block?.id] || []).map((drop) => ({ ...drop }));
}

export const WATER_PUDDLE_CHANCE = 0.25;

const RAW_BLOCKS_BY_BIOME = Object.freeze({
  plains: Object.freeze([
    Object.freeze({ id: "grass", name: "Grass", tags: [BLOCK_TAGS.GROUND], maxHp: 5, spawnRate: 40, image: "./sprites/block/plains/grass.png" }),
    Object.freeze({ id: "pumpkin_block", name: "Pumpkin Block", tags: [BLOCK_TAGS.PLANT], maxHp: 8, spawnRate: 10, image: "./sprites/block/plains/pumpkin_block.png" }),
    Object.freeze({ id: "oak_log", name: "Oak Log", tags: [BLOCK_TAGS.WOOD], maxHp: 7, spawnRate: 25, image: "./sprites/block/plains/oak_log.png" }),
    Object.freeze({ id: "cobblestone", name: "Cobblestone", tags: [BLOCK_TAGS.ROCK], maxHp: 10, spawnRate: 20, image: "./sprites/block/plains/cobblestone.png" }),
    Object.freeze({ id: "emerald_ore", name: "Emerald Ore", tags: [BLOCK_TAGS.GEM], maxHp: 15, spawnRate: 5, image: "./sprites/block/plains/emerald_ore.png" }),
  ]),
  tundra: Object.freeze([
    Object.freeze({ id: "berry_bush", name: "Berry Bush", tags: [BLOCK_TAGS.PLANT], maxHp: 15, spawnRate: 40, image: "./sprites/block/tundra/berry_bush.png" }),
    Object.freeze({ id: "snow", name: "Snow", tags: [BLOCK_TAGS.GROUND], maxHp: 21, spawnRate: 25, image: "./sprites/block/tundra/snow.png" }),
    Object.freeze({ id: "ice_block", name: "Ice Block", tags: [BLOCK_TAGS.NONE], maxHp: 30, spawnRate: 20, image: "./sprites/block/tundra/ice_block.png" }),
    Object.freeze({ id: "spruce_log", name: "Spruce Log", tags: [BLOCK_TAGS.WOOD], maxHp: 36, spawnRate: 10, image: "./sprites/block/tundra/spruce_log.png" }),
    Object.freeze({ id: "sapphire_ore", name: "Sapphire Ore", tags: [BLOCK_TAGS.GEM], maxHp: 45, spawnRate: 5, image: "./sprites/block/tundra/sapphire_ore.png" }),
  ]),
  cave: Object.freeze([
    Object.freeze({ id: "gravel", name: "Gravel", contentVersion: 2, tags: [BLOCK_TAGS.GROUND], maxHp: 36, spawnRate: 30, image: "./sprites/block/cave/gravel.png" }),
    Object.freeze({ id: "stone_block", name: "Stone", tags: [BLOCK_TAGS.ROCK], maxHp: 45, spawnRate: 30, image: "./sprites/block/cave/stone_block.png" }),
    Object.freeze({ id: "coal_ore", name: "Coal Ore", tags: [BLOCK_TAGS.ROCK], maxHp: 63, spawnRate: 18, image: "./sprites/block/cave/coal_ore.png" }),
    Object.freeze({ id: "copper_ore", name: "Copper Ore", tags: [BLOCK_TAGS.METAL], maxHp: 90, spawnRate: 12, image: "./sprites/block/cave/copper_ore.png" }),
    Object.freeze({ id: "iron_ore", name: "Iron Ore", tags: [BLOCK_TAGS.METAL], maxHp: 108, spawnRate: 7, image: "./sprites/block/cave/iron_ore.png" }),
    Object.freeze({ id: "lead_ore", name: "Lead Ore", tags: [BLOCK_TAGS.METAL], maxHp: 135, spawnRate: 3, image: "./sprites/block/cave/lead_ore.png" }),
  ]),
  deep_caverns: Object.freeze([
    Object.freeze({ id: "deepslate_block", name: "Deepslate", tags: [BLOCK_TAGS.ROCK], maxHp: 135, spawnRate: 40, image: "./sprites/block/deep_caverns/deepslate_block.png" }),
    Object.freeze({ id: "lapis_ore", name: "Lapis Ore", tags: [BLOCK_TAGS.ROCK], maxHp: 189, spawnRate: 25, image: "./sprites/block/deep_caverns/lapis_ore.png" }),
    Object.freeze({ id: "gold_ore", name: "Gold Ore", tags: [BLOCK_TAGS.METAL], maxHp: 270, spawnRate: 18, image: "./sprites/block/deep_caverns/gold_ore.png" }),
    Object.freeze({ id: "tungsten_ore", name: "Tungsten Ore", tags: [BLOCK_TAGS.METAL], maxHp: 324, spawnRate: 12, image: "./sprites/block/deep_caverns/tungsten_ore.png" }),
    Object.freeze({ id: "diamond_ore", name: "Diamond Ore", tags: [BLOCK_TAGS.GEM], maxHp: 405, spawnRate: 5, image: "./sprites/block/deep_caverns/diamond_ore.png" }),
  ]),
  desert: Object.freeze([
    Object.freeze({ id:"sand_block",name:"Sand", tags: [BLOCK_TAGS.GROUND], maxHp:405,spawnRate:40,image:"./sprites/block/desert/sand.png" }),
    Object.freeze({ id:"cactus_block",name:"Cactus", tags: [BLOCK_TAGS.PLANT], maxHp:567,spawnRate:25,image:"./sprites/block/desert/cactus.png" }),
    Object.freeze({ id:"sandstone_block",name:"Sandstone", tags: [BLOCK_TAGS.ROCK], maxHp:810,spawnRate:18,image:"./sprites/block/desert/sandstone_block.png" }),
    Object.freeze({ id:"suspicious_sand",name:"Sus Sand", tags: [BLOCK_TAGS.GROUND], maxHp:972,spawnRate:12,image:"./sprites/block/desert/suspicious_sand.png" }),
    Object.freeze({ id:"topaz_ore",name:"Topaz Ore", tags: [BLOCK_TAGS.GEM], maxHp:1215,spawnRate:5,image:"./sprites/block/desert/topaz_ore.png" }),
  ]),
  jungle: Object.freeze([
    Object.freeze({ id:"jungle_log",name:"Jungle Log", tags: [BLOCK_TAGS.WOOD], maxHp:1215,spawnRate:28,image:"./sprites/block/jungle/jungle_log.png" }),
    Object.freeze({ id:"spike_trap_block",name:"Spike Trap Block", tags: [BLOCK_TAGS.METAL], maxHp:1458,spawnRate:22,image:"./sprites/block/jungle/spike_trap_block.png" }),
    Object.freeze({ id:"peat_block",name:"Peat Block", tags: [BLOCK_TAGS.GROUND], maxHp:1701,spawnRate:14,image:"./sprites/block/jungle/peat_block.png" }),
    Object.freeze({ id:"nickel_ore",name:"Nickel Ore", tags: [BLOCK_TAGS.METAL], maxHp:2187,spawnRate:11,image:"./sprites/block/jungle/nickel_ore.png" }),
    Object.freeze({ id:"jade_ore",name:"Jade Ore", tags: [BLOCK_TAGS.ROCK], maxHp:2430,spawnRate:9,image:"./sprites/block/jungle/jade_ore.png" }),
    Object.freeze({ id:"titanium_ore",name:"Titanium Ore", tags: [BLOCK_TAGS.METAL], maxHp:2916,spawnRate:9,image:"./sprites/block/jungle/titanium_ore.png" }),
    Object.freeze({ id:"manganese_ore",name:"Manganese Ore", tags: [BLOCK_TAGS.METAL], maxHp:3645,spawnRate:7,image:"./sprites/block/jungle/manganese_ore.png" }),
  ]),
  ocean: Object.freeze([
    Object.freeze({ id:"sea_sand_block",name:"Sea Sand Block", tags: [BLOCK_TAGS.GROUND], maxHp:3645,spawnRate:28,image:"./sprites/block/ocean/sea_sand_block.png" }),
    Object.freeze({ id:"sea_rock_block",name:"Sea Rock Block", tags: [BLOCK_TAGS.ROCK], maxHp:4374,spawnRate:22,image:"./sprites/block/ocean/sea_rock_block.png" }),
    Object.freeze({ id:"budding_prismarine_crystal",name:"Budding Prismarine Crystal", tags: [BLOCK_TAGS.GEM], maxHp:5103,spawnRate:14,image:"./sprites/block/ocean/budding_prismarine_crystal.png" }),
    Object.freeze({ id:"cobalt_ore",name:"Cobalt Ore", tags: [BLOCK_TAGS.METAL], maxHp:6561,spawnRate:11,image:"./sprites/block/ocean/cobalt_ore.png" }),
    Object.freeze({ id:"chromium_ore",name:"Chromium Ore", tags: [BLOCK_TAGS.METAL], maxHp:7290,spawnRate:9,image:"./sprites/block/ocean/chromium_ore.png" }),
    Object.freeze({ id:"sodium_ore",name:"Sodium Ore", tags: [BLOCK_TAGS.METAL], maxHp:8748,spawnRate:9,image:"./sprites/block/ocean/sodium_ore.png" }),
    Object.freeze({ id:"aquamarine_ore",name:"Aquamarine Ore", tags: [BLOCK_TAGS.GEM], maxHp:10935,spawnRate:7,image:"./sprites/block/ocean/aquamarine_ore.png" }),
  ]),
  lava_fields: Object.freeze([
    Object.freeze({ id:"tuff_block",name:"Tuff Block", tags: [BLOCK_TAGS.ROCK], maxHp:12000,spawnRate:55,image:"./sprites/block/lava_fields/tuff_block.png" }),
    Object.freeze({ id:"rose_quartz_block",name:"Rose Quartz Block", tags: [BLOCK_TAGS.GEM], maxHp:13500,spawnRate:15,image:"./sprites/block/lava_fields/rose_quartz_block.png" }),
    Object.freeze({ id:"brimstone_block",name:"Brimstone Block", tags: [BLOCK_TAGS.ROCK], maxHp:15000,spawnRate:15,image:"./sprites/block/lava_fields/brimstone_block.png" }),
    Object.freeze({ id:"cinnabar_ore",name:"Cinnabar Ore", tags: [BLOCK_TAGS.ROCK], maxHp:18000,spawnRate:14,image:"./sprites/block/lava_fields/cinnabar_ore.png" }),
    Object.freeze({ id:"obsidian_block",name:"Obsidian Block", tags: [BLOCK_TAGS.ROCK], maxHp:22500,spawnRate:1,image:"./sprites/block/lava_fields/obsidian_block.png" }),
  ]),
});

export const BLOCKS_BY_BIOME = Object.freeze(Object.fromEntries(
  Object.entries(RAW_BLOCKS_BY_BIOME).map(([biomeId, blocks]) => [
    biomeId,
    Object.freeze(blocks.map(block => Object.freeze({ ...block, biomeTags:Object.freeze([biomeId]) }))),
  ]),
));

// Keep the legacy "ocean" key for save compatibility; this biome is now named Sunken Sea.
export const SUNKEN_SEA_BLOCKS = BLOCKS_BY_BIOME.ocean;
export const BLOCKS = BLOCKS_BY_BIOME.plains;

// River is a Plains sub-biome. Its exclusive textures stay in the shared Plains sprite folder.
const PLAINS_BLOCKS_BY_ID = new Map(BLOCKS_BY_BIOME.plains.map(block => [block.id, block]));
export const BLOCKS_BY_SUBBIOME = Object.freeze({
  plains_river: Object.freeze([
    Object.freeze({ ...PLAINS_BLOCKS_BY_ID.get("grass"), biomeTags:["plains","plains_river"], spawnRate: 45 }),
    Object.freeze({ id: "sugar_cane_crops", name: "Sugar Cane Crops", tags: [BLOCK_TAGS.PLANT], biomeTags:["plains_river"], maxHp: 6, spawnRate: 25, image: "./sprites/block/plains/sugar_cane_crops.png" }),
    Object.freeze({ id: "clay", name: "Clay", tags: [BLOCK_TAGS.GROUND], biomeTags:["plains_river"], maxHp: 8, spawnRate: 20, image: "./sprites/block/plains/clay.png" }),
    Object.freeze({ ...PLAINS_BLOCKS_BY_ID.get("cobblestone"), name: "Cobble Rock", biomeTags:["plains","plains_river"], spawnRate: 10 }),
  ]),
  tundra_frozen_cave: Object.freeze([
    Object.freeze({ id:"budding_permafrost", name:"Budding Permafrost", contentVersion:2, tags:[BLOCK_TAGS.ROCK], biomeTags:["tundra_frozen_cave"], maxHp:45, spawnRate:40, image:"./sprites/block/tundra/budding_permafrost.png" }),
    Object.freeze({ id:"frozen_cobblestone", name:"Frozen Cobblestone", contentVersion:2, tags:[BLOCK_TAGS.ROCK], biomeTags:["tundra_frozen_cave"], maxHp:63, spawnRate:25, image:"./sprites/block/tundra/frozen_cobblestone.png" }),
    Object.freeze({ id:"sapphire_ore_frozen", name:"Sapphire Ore", contentVersion:2, tags:[BLOCK_TAGS.GEM], biomeTags:["tundra_frozen_cave"], maxHp:45, spawnRate:18, image:"./sprites/block/tundra/sapphire_ore_frozen.png" }),
    Object.freeze({ id:"permafrost_core_ore", name:"Permafrost Core Ore", contentVersion:2, tags:[BLOCK_TAGS.ROCK], biomeTags:["tundra_frozen_cave"], maxHp:90, spawnRate:12, image:"./sprites/block/tundra/permafrost_core_ore.png" }),
    Object.freeze({ id:"cthonic_ice_ore", name:"Cthonic Ice Ore", contentVersion:2, tags:[BLOCK_TAGS.ROCK], biomeTags:["tundra_frozen_cave"], maxHp:135, spawnRate:5, image:"./sprites/block/tundra/cthonic_ice_ore.png" }),
  ]),
});
export const BLOCK_DESCRIPTIONS = Object.freeze({
  "grass": "The classic starter block. It looks harmless because it knows you have not got a decent Pick yet.",
  "pumpkin_block": "A pumpkin wearing a very thick disguise. Somehow it counts as architecture.",
  "oak_log": "A tree's final form before becoming somebody else's crafting problem.",
  "cobblestone": "Several rocks have agreed to become one slightly more annoying rock.",
  "emerald_ore": "A green payday hiding inside a rock. It has a strict no-visitors policy.",
  "berry_bush": "A berry bush in the Tundra. It is friendly until you try to steal all its snacks.",
  "snow": "A fluffy layer of winter. Looks soft, mines like it has a secret.",
  "ice_block": "A frozen wall that believes it is invincible. One particular Pick disagrees.",
  "spruce_log": "A cold-weather tree trunk with excellent posture and a very thick winter coat.",
  "sapphire_ore": "Blue treasure buried under the snow. It is playing hard to get.",
  "sapphire_ore_frozen": "Sapphire Ore preserved in the deepest frozen tunnels. This deposit yields extra Sapphire.",
  "budding_permafrost": "A growing formation of ancient permafrost, packed with frozen mineral shards.",
  "frozen_cobblestone": "Cobblestone locked in layers of ancient ice.",
  "permafrost_core_ore": "A dense ore holding a concentrated Permafrost Core.",
  "cthonic_ice_ore": "A rare deposit of deep-earth ice, colder than the tunnels around it.",
  "gravel": "Loose Cave stone with small flint fragments hidden inside.",
  "stone_block": "Cave stone: the dependable background character of underground life.",
  "coal_ore": "A dark little fuel deposit. It is about to become everybody's favourite Furnace snack.",
  "copper_ore": "Copper hiding in stone. It has not decided what shape it wants to be yet.",
  "iron_ore": "Iron Ore with a strong work ethic and a dusty uniform.",
  "lead_ore": "A heavy underground deposit. It seems to be taking the phrase weighty subject literally.",
  "deepslate_block": "Deepslate: darker, denser, and clearly trying to look mysterious.",
  "lapis_ore": "A blue mineral deposit. The Cave's interior decorator has excellent taste.",
  "gold_ore": "Gold hiding underground like it is avoiding taxes.",
  "tungsten_ore": "A stubborn deposit that looks like it would refuse to budge even with a written request.",
  "diamond_ore": "A very rare payday protected by a very large amount of rock.",
  "sand_block": "A block of Desert sand. It gets into your boots, your inventory, and your life choices.",
  "cactus_block": "A cactus block. It is not a hug station. We repeat: not a hug station.",
  "sandstone_block": "Sand that decided to become architecture. The Desert is full of ambitious grains.",
  "suspicious_sand": "Sand behaving suspiciously. It definitely knows something and is not telling.",
  "topaz_ore": "A golden-orange treasure tucked away in the Desert. It has excellent camouflage for something so shiny.",
  "jungle_log": "A Jungle tree trunk. It has probably heard a parrot yelling at someone nearby.",
  "spike_trap_block": "A trap with a very direct approach to visitor feedback. Look, do not hug.",
  "peat_block": "A dense patch of organic fuel. It looks like dirt with a promising career path.",
  "nickel_ore": "Nickel waiting underground for its Furnace appointment. It is running a little late.",
  "jade_ore": "A green gemstone deposit. The Jungle has hidden its jewellery box again.",
  "titanium_ore": "A strong mineral deposit. Even the rock looks like it has been working out.",
  "manganese_ore": "Manganese Ore. The name is a tongue-twister; the deposit is a patience-twister.",
  "sea_sand_block": "The ocean floor's version of sand. Same grainy attitude, much more water.",
  "sea_rock_block": "A dense rock shaped by the sea. It has been pushed around for ages and is now quite solid.",
  "budding_prismarine_crystal": "A growing Prismarine formation. Please do not ask it when the rest of the crystals are arriving.",
  "cobalt_ore": "Cobalt hiding below the waves. It is currently enjoying its deep-sea privacy.",
  "chromium_ore": "A metallic deposit with a naturally polished attitude.",
  "sodium_ore": "A reactive mineral deposit. It has requested that nobody startle it.",
  "aquamarine_ore": "A blue gemstone deposit in the Sunken Sea. The lighting down here is doing it favours.",
  "tuff_block": "A rough volcanic block. It has been through a lot and refuses to become softer about it.",
  "rose_quartz_block": "A pink mineral block. Even the Volcano has a delicate side, apparently.",
  "brimstone_block": "A sulphurous volcanic block. The mountain's kitchen is clearly having a day.",
  "cinnabar_ore": "A vivid red deposit that looks expensive and mildly suspicious.",
  "obsidian_block": "Dark volcanic glass with a very rare drop rate and a very strong sense of superiority.",
  "sugar_cane_crops": "A tall crop beside the River. It grows quietly while you do all the hard work.",
  "clay": "A soft River deposit with big crafting dreams and absolutely no shape yet."
});

const SUBBIOME_PARENT_BIOME_IDS = Object.freeze({ plains_river: "plains", tundra_frozen_cave: "tundra" });

export function randomBlock(random = Math.random, biomeId = "plains", subBiomeId = null, equippedPickIds = []) {
  if (typeof random !== "function") throw new TypeError("Random source must be a function.");
  const blocks = subBiomeId
    ? SUBBIOME_PARENT_BIOME_IDS[subBiomeId] === biomeId ? BLOCKS_BY_SUBBIOME[subBiomeId] : null
    : BLOCKS_BY_BIOME[biomeId];
  if (!blocks) throw new RangeError(`Unknown biome or sub-biome: ${subBiomeId || biomeId}`);
  const weightedBlocks = getPickSpawnRates(blocks, equippedPickIds);
  const roll = Math.min(99.999999999, Math.max(0, random() * 100));
  let cumulativeRate = 0;
  for (const block of weightedBlocks) {
    cumulativeRate += block.spawnRate;
    if (roll < cumulativeRate) return block;
  }
  return weightedBlocks[weightedBlocks.length - 1];
}

function createBlockState(block, random, biomeId, subBiomeId = null) {
  const waterPuddleType = getWaterPuddleType(block, biomeId, random, subBiomeId);
  const waterPuddle = waterPuddleType !== null;
  return {
    block,
    hp: block.maxHp,
    waterPuddle,
    waterPuddleType,
    waterSourcePercent: waterPuddle ? (getLiquidSourcePercent(biomeId, subBiomeId) ?? 0) : 0,
  };
}

export function createInitialState(random = Math.random, biomeId = "plains", subBiomeId = null, equippedPickIds = []) {
  const block = randomBlock(random, biomeId, subBiomeId, equippedPickIds);
  return createBlockState(block, random, biomeId, subBiomeId);
}

export function reactWaterWithSlag(state, itemId, biomeId) {
  if (biomeId !== "lava_fields"
    || !["water", "cold_water"].includes(itemId)
    || state?.waterPuddle !== true
    || state.waterPuddleType !== "slag") {
    return { reacted: false, state };
  }

  const obsidian = BLOCKS_BY_BIOME.lava_fields.find(block => block.id === "obsidian_block");
  if (!obsidian) return { reacted: false, state };

  return {
    reacted: true,
    consumedItem: true,
    state: {
      ...state,
      block: obsidian,
      hp: obsidian.maxHp,
      waterPuddle: false,
      waterPuddleType: null,
      waterSourcePercent: 0,
    },
  };
}


/**
 * Dynamite uses the liquid-source area when one is active. Without a source,
 * the regular block stage becomes the valid drop target instead.
 */
export function canDropDynamiteAtTarget({ hasLiquidSource, overLiquidSourceArea, overBlock } = {}) {
  return Boolean(overLiquidSourceArea || (!hasLiquidSource && overBlock));
}

export function detonateDynamite(state, blockCount = 10, random = Math.random, biomeId = "plains", equippedToolId = null, options = {}) {
  if (!Number.isInteger(blockCount) || blockCount < 1) throw new RangeError("Dynamite block count must be a positive integer.");
  let currentState = state;
  const destroyedBlocks = [];
  const dropCounts = new Map();
  for (let index = 0; index < blockCount; index += 1) {
    if (!currentState?.block || !Number.isFinite(currentState.hp)) break;
    const block = currentState.block;
    const result = mineBlock(currentState, Math.max(1, currentState.hp, block.maxHp || 0), random, biomeId, null, { ...options, equippedPickIds: [] });
    if (!result.broken) break;
    destroyedBlocks.push(block);
    for (const drop of result.drops) dropCounts.set(drop.itemId, (dropCounts.get(drop.itemId) || 0) + drop.amount);
    currentState = result.state;
  }
  return {
    state: currentState,
    destroyedBlocks,
    destroyedCount: destroyedBlocks.length,
    drops: [...dropCounts].map(([itemId, amount]) => ({ itemId, amount })),
  };
}

export function mineBlock(state, damage = PLAYER_DAMAGE, random = Math.random, biomeId = "plains", equippedToolId = null, options = {}) {
  if (!state || !state.block || !Number.isFinite(state.hp)) throw new TypeError("A valid mining state is required.");
  if (!Number.isFinite(damage) || damage <= 0) throw new RangeError("Damage must be a positive number.");

  const protectLiquidSources = options?.protectLiquidSources === true;
  if (protectLiquidSources && state.waterPuddle === true && state.waterSourcePercent !== 101) {
    return { state: { ...state }, broken: false, drops: [], blockedByLiquid: true };
  }

  const picks = normalizeEquippedPickIds(options?.equippedPickIds || equippedToolId);
  const now = Number.isFinite(options?.now) ? options.now : Date.now();
  const tungstenReadyAt = Number.isFinite(options?.tungstenReadyAt) ? options.tungstenReadyAt : 0;
  const guaranteedInstantBreak = canPickInstantlyBreak(state.block, biomeId, picks);
  let tungstenTriggered = false;
  if (picks.includes("tungsten_pick") && !guaranteedInstantBreak && state.hp > damage && now >= tungstenReadyAt && random() < 0.01) tungstenTriggered = true;

  const instantBreak = guaranteedInstantBreak || tungstenTriggered;
  const remainingHp = instantBreak ? 0 : Math.max(0, state.hp - damage);
  if (remainingHp > 0) return { state: { ...state, hp: remainingHp }, broken: false, drops: [], tungstenTriggered: false };

  const subBiomeId = options?.subBiomeId || null;
  const nextBlock = randomBlock(random, biomeId, subBiomeId, picks);
  const nextState = createBlockState(nextBlock, random, biomeId, subBiomeId);
  let drops = getBlockDrops(state.block);
  drops = applyPickDropAbilities(drops, state.block, biomeId, picks, random);
  const nextTungstenReadyAt = tungstenTriggered ? now + TUNGSTEN_PICK_COOLDOWN_MS : tungstenReadyAt;
  return {
    state: nextState,
    broken: true,
    drops,
    tungstenTriggered,
    tungstenReadyAt: nextTungstenReadyAt,
  };
}
