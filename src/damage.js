export const BASE_DAMAGE = 1;

// Values are bonuses added to Base Damage. The resulting total hit damage
// matches the pick progression: Ice 4, Sapphire 7, Stone 7, Copper 8,
// Iron 9, Gold 10, Tungsten 12, and Diamond 14.
const BONUS = Object.freeze({
  sharp_stone: { baseDamage: 1 },
  oak_pick: { blockDamage: 1 },
  rock_pick: { blockDamage: 1.5 },
  emerald_pick: { blockDamage: 1.5 },
  ice_pick: { blockDamage: 3 },
  sapphire_pick: { blockDamage: 6 },
  stone_pick: { blockDamage: 6 },
  copper_pick: { blockDamage: 7 },
  iron_pick: { blockDamage: 8 },
  gold_pick: { blockDamage: 9 },
  tungsten_pick: { blockDamage: 11 },
  diamond_pick: { blockDamage: 13 },
  cactus_pick: { blockDamage: 15 },
  sand_pick: { blockDamage: 17 },
  topaz_pick: { blockDamage: 19 },
  nickel_alloy_pick: { blockDamage: 29 },
  jade_pick: { blockDamage: 39 },
  titanium_pick: { blockDamage: 49 },
  prismarine_pick: { blockDamage: 59 },
  sodium_pick: { blockDamage: 69 },
  aquamarine_pick: { blockDamage: 79 },
  chromarine_pick: { blockDamage: 99 },
  tuff_pick: { blockDamage: 109 },
  rose_quartz_pick: { blockDamage: 119 },
  cinnabar_pick: { blockDamage: 129 },
  obsidian_pick: { blockDamage: 139 },
});

export function getPlayerDamageStats(id = null) {
  const bonus = BONUS[id] || {};
  return {
    baseDamage: BASE_DAMAGE + (bonus.baseDamage || 0),
    blockDamage: bonus.blockDamage || 0,
    mobDamage: bonus.mobDamage || 0,
  };
}

export function getBlockDamage(id, block) {
  const stats = getPlayerDamageStats(id);
  let damage = stats.baseDamage + stats.blockDamage;
  if (id === "sharp_stone" && block?.id === "oak_log") damage += 2;
  if (id === "oak_pick" && block?.id === "emerald_ore") damage -= 1;
  if (id === "diamond_pick" && block?.id === "diamond_ore") damage *= 2;
  return Math.max(0.1, damage);
}

export function getMobDamage(id = null) {
  const stats = getPlayerDamageStats(id);
  return stats.baseDamage + stats.mobDamage;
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
