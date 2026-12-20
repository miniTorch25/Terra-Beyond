export const BASE_DAMAGE = 1;

// Bonuses are additive to the base hit. Mining Pick progression is tuned to
// reduce repeated clicks by roughly 20% while preserving the early-game pace.
// Diamond Pick retains its separate 2x bonus against Diamond Ore only.
const BONUS = Object.freeze({
  sharp_stone: { baseDamage: 1 },
  oak_pick: { blockDamage: 1 },
  rock_pick: { blockDamage: 2 },
  emerald_pick: { blockDamage: 2 },
  ice_pick: { blockDamage: 4 },
  sapphire_pick: { blockDamage: 8 },
  stone_pick: { blockDamage: 8 },
  copper_pick: { blockDamage: 9 },
  iron_pick: { blockDamage: 11 },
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

export function getPlayerDamageStats(id = null) {
  const bonus = BONUS[id] || {};
  return {
    baseDamage: BASE_DAMAGE + (bonus.baseDamage || 0),
    blockDamage: bonus.blockDamage || 0,
    mobDamage: bonus.mobDamage || 0,
  };
}

export function getBlockDamage(id, block, skillBonuses = {}) {
  const stats = getPlayerDamageStats(id);
  let damage = stats.baseDamage + stats.blockDamage;
  if (id === "sharp_stone" && block?.id === "oak_log") damage += 2;
  if (id === "oak_pick" && block?.id === "emerald_ore") damage -= 1;
  if (id === "diamond_pick" && block?.id === "diamond_ore") damage *= 2;
  damage += (skillBonuses.baseDamage || 0) + (skillBonuses.blockDamage || 0);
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

export function getNonZeroDamageStats(id = null) {
  const stats = getPlayerDamageStats(id);
  return [
    { key: "baseDamage", label: "Base Dmg", value: stats.baseDamage },
    { key: "blockDamage", label: "Block Dmg", value: stats.baseDamage + stats.blockDamage },
    { key: "mobDamage", label: "Mob Dmg", value: stats.mobDamage },
  ].filter((entry) => entry.key === "blockDamage" ? stats.blockDamage !== 0 : entry.value !== 0);
}
