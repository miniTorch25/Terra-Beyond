import { getBlockTags, BLOCK_TAGS } from "./block-tags.js?v=block-tags-20261225";

export const BASE_DAMAGE = 1;

// Damage bonuses belong to individual equipment. When multiple Tools or Swords
// are equipped, each item's contribution is added before Upgrade Center bonuses.
const BONUS = Object.freeze({
  sharp_stone: { baseDamage: 1 },
  oak_pick: { blockDamage: 1 },
  rock_pick: { blockDamage: 2 },
  emerald_pick: { blockDamage: 2 },
  reinforced_emerald_pick: { blockDamage: 2 },
  ice_pick: { blockDamage: 4 },
  shovel: { blockDamage: 4 },
  sapphire_pick: { blockDamage: 8 },
  permafrost_pick: { blockDamage: 8 },
  stone_pick: { blockDamage: 8 },
  copper_pick: { blockDamage: 9 },
  iron_pick: { blockDamage: 11 },
  lead_pick: { blockDamage: 11.25 },
  steel_pick: { blockDamage: 11.5 },
  gold_pick: { blockDamage: 12 },
  tungsten_pick: { blockDamage: 14 },
  diamond_pick: { blockDamage: 17 },
  cactus_pick: { blockDamage: 19 },
  sand_pick: { blockDamage: 22 },
  topaz_pick: { blockDamage: 24 },
  nickel_alloy_pick: { blockDamage: 37 },
  jade_pick: { blockDamage: 49 },
  titanium_pick: { blockDamage: 62 },
  prismarine_pick: { blockDamage: 74 },
  sodium_pick: { blockDamage: 87 },
  aquamarine_pick: { blockDamage: 99 },
  chromarine_pick: { blockDamage: 124 },
  tuff_pick: { blockDamage: 137 },
  rose_quartz_pick: { blockDamage: 149 },
  cinnabar_pick: { blockDamage: 162 },
  obsidian_pick: { blockDamage: 174 },
});

function normalizeEquipmentIds(id) {
  const ids = Array.isArray(id) ? id : [id];
  return ids.filter(itemId => typeof itemId === "string" && itemId.length > 0);
}

function getSingleItemDamageStats(id) {
  const bonus = BONUS[id] || {};
  return {
    baseDamage: BASE_DAMAGE + (bonus.baseDamage || 0),
    blockDamage: bonus.blockDamage || 0,
    mobDamage: bonus.mobDamage || 0,
  };
}

export function getPlayerDamageStats(id = null) {
  const ids = normalizeEquipmentIds(id);
  if (ids.length === 0) return { baseDamage: BASE_DAMAGE, blockDamage: 0, mobDamage: 0 };
  return ids.reduce((total, itemId) => {
    const stats = getSingleItemDamageStats(itemId);
    total.baseDamage += stats.baseDamage;
    total.blockDamage += stats.blockDamage;
    total.mobDamage += stats.mobDamage;
    return total;
  }, { baseDamage: 0, blockDamage: 0, mobDamage: 0 });
}

export function getBlockDamage(id, block, skillBonuses = {}) {
  const ids = normalizeEquipmentIds(id);
  let damage = ids.length === 0 ? BASE_DAMAGE : ids.reduce((total, itemId) => {
    const stats = getSingleItemDamageStats(itemId);
    let itemDamage = stats.baseDamage + stats.blockDamage;
    return total + itemDamage;
  }, 0);
  damage += (skillBonuses.baseDamage || 0) + (skillBonuses.blockDamage || 0);
  if (ids.includes("reinforced_emerald_pick") && !getBlockTags(block).includes(BLOCK_TAGS.GEM)) damage += 15;
  damage *= 1 + (skillBonuses.baseDamagePercent || 0) + (skillBonuses.blockDamagePercent || 0);
  return Math.max(0.1, damage);
}

export function applyCriticalDamage(damage, skillBonuses = {}, random = Math.random) {
  const critical = (skillBonuses.criticalChance || 0) > 0 && random() < skillBonuses.criticalChance;
  return { damage:critical ? damage * (1 + (skillBonuses.criticalDamage || 0)) : damage, critical };
}

export function getMobDamage(id = null, skillBonuses = {}) {
  const stats = getPlayerDamageStats(id);
  let damage = (stats.baseDamage + stats.mobDamage + (skillBonuses.baseDamage || 0) + (skillBonuses.mobDamage || 0)) * (1 + (skillBonuses.baseDamagePercent || 0) + (skillBonuses.mobDamagePercent || 0));
  if ((skillBonuses.criticalChance || 0) > 0 && Math.random() < skillBonuses.criticalChance) damage *= 1 + (skillBonuses.criticalDamage || 0);
  return damage;
}

export function formatDamage(value) {
  return Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));
}

// Keep block HP readable without changing the underlying floating-point HP.
// A positive remainder below the display precision stays visibly above zero.
export function formatHp(value) {
  if (!Number.isFinite(value)) return String(value);
  if (Number.isInteger(value)) return String(value);
  const rounded = Number(value.toFixed(3));
  if (value > 0 && rounded === 0) return "<0.001";
  if (value < 0 && rounded === 0) return "-<0.001";
  return String(rounded);
}

export function getNonZeroDamageStats(id = null) {
  const stats = getPlayerDamageStats(id);
  return [
    { key: "baseDamage", label: "Base Dmg", value: stats.baseDamage },
    { key: "blockDamage", label: "Block Dmg", value: stats.baseDamage + stats.blockDamage },
    { key: "mobDamage", label: "Mob Dmg", value: stats.mobDamage },
  ].filter((entry) => entry.key === "blockDamage" ? stats.blockDamage !== 0 : entry.value !== 0);
}


export function applyMultiPrestigeBlockDamagePenalty(damage, penaltyActive = false) {
  if (!Number.isFinite(damage) || damage <= 0) {
    throw new RangeError("Block damage must be a positive number.");
  }
  return penaltyActive ? damage * 0.75 : damage;
}
