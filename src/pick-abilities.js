import { getBlockTags, BLOCK_TAGS } from "./block-tags.js?v=block-tags-20261225";

export const PICK_ABILITY_DESCRIPTIONS = Object.freeze({
  sharp_stone: "Deals bonus damage equal to 10% of a Wood block's maximum HP per hit.",
  oak_pick: "Deals 2× Block Damage to blocks tagged Plant.",
  emerald_pick: "Doubles Emerald drops.",
  ice_pick: "Instantly breaks Ice Blocks.",
  shovel: "Instantly breaks Berry Bushes and Snow.",
  sapphire_pick: "Freezing remains visible but adds no Mining Cooldown; shifts 10 spawn-rate points from Sweet Berry to Sapphire Ore.",
  permafrost_pick: "Instantly breaks all Tundra and sub-biome blocks; Freezing remains visible but adds no Mining Cooldown.",
  reinforced_emerald_pick: "Doubles all block drops and adds 15 Block Damage except against Gem-tagged blocks.",
  stone_pick: "20% chance for ×3 drops in Cave and Deep Caverns, including their sub-biomes.",
  iron_pick: "5% chance for Copper, Iron, or Lead Ore to drop its refined metal instead of raw ore.",
  tungsten_pick: "1% chance to instantly break a block; successful activations have a 5-second cooldown.",
  diamond_pick: "Multiplies every item drop by ×4.",
  cactus_pick: "35% chance to deal 50% extra damage.",
  topaz_pick: "While Hot is active, ignores its Block Damage penalty and increases Block Damage by 175% (×2.75).",
  nickel_alloy_pick: "Instantly breaks Metal-tagged blocks from Plains through Jungle, including sub-biomes.",
  prismarine_pick: "Prevents Suffocation.",
  chromarine_pick: "Converts Budding Prismarine Crystal to Pearl, Cobalt Ore to Cobalt Ingot, Chromium Ore to Chromium Plate, Sodium Ore to Chromarine Ingot, and Aquamarine Ore to Abyssalite Plate.",
  obsidian_pick: "Instantly breaks Obsidian Blocks and shifts 40 spawn-rate points from Tuff to Obsidian.",
});

export const PICK_ABILITY_IDS = Object.freeze(Object.keys(PICK_ABILITY_DESCRIPTIONS));
export const TUNGSTEN_PICK_COOLDOWN_MS = 5000;

export function normalizeEquippedPickIds(value) {
  const ids = Array.isArray(value) ? value : [value];
  return [...new Set(ids.filter(id => PICK_ABILITY_IDS.includes(id)))];
}

export function getPickHotDamageMultiplier(hotPenaltyPercent, equippedPickIds = []) {
  const penalty = Number.isFinite(hotPenaltyPercent) ? Math.max(0, hotPenaltyPercent) : 0;
  if (penalty > 0 && normalizeEquippedPickIds(equippedPickIds).includes("topaz_pick")) return 2.75;
  return Math.max(0.1, 1 - penalty / 100);
}

export function getPickAbilityDamage(baseDamage, block, equippedPickIds = [], random = Math.random) {
  const picks = normalizeEquippedPickIds(equippedPickIds);
  let damage = baseDamage;
  const tags = getBlockTags(block);
  if (picks.includes("sharp_stone") && tags.includes(BLOCK_TAGS.WOOD)) damage += Math.max(0, Number(block?.maxHp) || 0) * 0.1;
  if (picks.includes("oak_pick") && tags.includes(BLOCK_TAGS.PLANT)) damage *= 2;
  if (picks.includes("cactus_pick") && random() < 0.35) damage *= 1.5;
  return damage;
}

export function getPickSpawnRates(blocks, equippedPickIds = []) {
  const picks = normalizeEquippedPickIds(equippedPickIds);
  return blocks.map(block => {
    let spawnRate = block.spawnRate;
    if (picks.includes("sapphire_pick")) {
      if (block.id === "berry_bush") spawnRate -= 10;
      if (block.id === "sapphire_ore") spawnRate += 10;
    }
    if (picks.includes("obsidian_pick")) {
      if (block.id === "tuff_block") spawnRate -= 40;
      if (block.id === "obsidian_block") spawnRate += 40;
    }
    return { ...block, spawnRate };
  });
}

const REFINED_ORE_DROPS = Object.freeze({
  raw_copper: "copper_bar",
  raw_iron: "iron_bar",
  raw_lead: "lead_bar",
});
const CHROMARINE_DROPS = Object.freeze({
  budding_prismarine_crystal: "pearl",
  cobalt_ore: "cobalt_ingot",
  chromium_ore: "chromium_plate",
  sodium_ore: "chromarine_ingot",
  aquamarine_ore: "abyssalite_plate",
});
const EARLY_METAL_BIOMES = new Set(["plains", "tundra", "cave", "deep_caverns", "desert", "jungle"]);

export function applyPickDropAbilities(drops, block, biomeId, equippedPickIds = [], random = Math.random) {
  const picks = normalizeEquippedPickIds(equippedPickIds);
  let result = drops.map(drop => ({ ...drop }));
  if (picks.includes("emerald_pick")) {
    result = result.map(drop => drop.itemId === "emerald" ? { ...drop, amount: drop.amount * 2 } : drop);
  }
  if (picks.includes("reinforced_emerald_pick")) result = result.map(drop => ({ ...drop, amount: drop.amount * 2 }));
  if (picks.includes("stone_pick") && ["cave", "deep_caverns"].includes(biomeId) && random() < 0.2) {
    result = result.map(drop => ({ ...drop, amount: drop.amount * 3 }));
  }
  if (picks.includes("iron_pick") && ["copper_ore", "iron_ore", "lead_ore"].includes(block?.id) && random() < 0.05) {
    result = result.map(drop => ({ ...drop, itemId: REFINED_ORE_DROPS[drop.itemId] || drop.itemId }));
  }
  if (picks.includes("diamond_pick")) result = result.map(drop => ({ ...drop, amount: drop.amount * 4 }));
  if (picks.includes("chromarine_pick") && CHROMARINE_DROPS[block?.id]) {
    result = result.map(drop => ({ ...drop, itemId: CHROMARINE_DROPS[block.id] }));
  }
  return result;
}

export function canPickInstantlyBreak(block, biomeId, equippedPickIds = []) {
  const picks = normalizeEquippedPickIds(equippedPickIds);
  const tags = getBlockTags(block);
  return (picks.includes("ice_pick") && block?.id === "ice_block")
    || (picks.includes("shovel") && ["berry_bush", "snow"].includes(block?.id))
    || (picks.includes("permafrost_pick") && biomeId === "tundra")
    || (picks.includes("nickel_alloy_pick") && EARLY_METAL_BIOMES.has(biomeId) && tags.includes(BLOCK_TAGS.METAL))
    || (picks.includes("obsidian_pick") && block?.id === "obsidian_block");
}

export function hasPickBuffResistance(buffId, equippedPickIds = []) {
  const picks = normalizeEquippedPickIds(equippedPickIds);
  return (buffId === "freezing" && (picks.includes("sapphire_pick") || picks.includes("permafrost_pick")))
    || (buffId === "suffocation" && picks.includes("prismarine_pick"));
}
