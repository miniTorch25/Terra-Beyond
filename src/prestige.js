export const MAX_PRESTIGE_LEVEL = 3;

export function canUnlockBiome(biome, prestigeLevel = 0, unlockedBiomeIds = null) {
  const requiredPrestige = Number.isSafeInteger(biome?.requiredPrestige) && biome.requiredPrestige > 0 ? biome.requiredPrestige : 0;
  if (!Number.isSafeInteger(prestigeLevel) || prestigeLevel < requiredPrestige) return false;
  if (!biome?.requiredBiomeId) return true;
  const unlocked = unlockedBiomeIds instanceof Set ? unlockedBiomeIds
    : Array.isArray(unlockedBiomeIds) ? new Set(unlockedBiomeIds) : null;
  return Boolean(unlocked?.has(biome.requiredBiomeId));
}

export function getPrestigeEligibility(biomes, unlockedBiomeIds, prestigeLevel = 0) {
  if (!Array.isArray(biomes) || !(unlockedBiomeIds instanceof Set) || !Number.isSafeInteger(prestigeLevel) || prestigeLevel < 0) {
    throw new TypeError("Valid biome progression data is required.");
  }
  if (prestigeLevel >= MAX_PRESTIGE_LEVEL) return { allowed: false, reason: "max-prestige-reached", nextBiome: null };
  const progressionBiomes = biomes.filter((biome) => !biome.planned);
  const nextBiome = progressionBiomes.find((biome) => !unlockedBiomeIds.has(biome.id)) || null;
  if (!nextBiome) return { allowed: true, reason: "all-biomes-unlocked", nextBiome: null };
  const requiredPrestige = Number.isSafeInteger(nextBiome.requiredPrestige) ? nextBiome.requiredPrestige : 0;
  if (requiredPrestige > prestigeLevel) return { allowed: true, reason: "next-biome-requires-higher-prestige", nextBiome };
  return { allowed: false, reason: "unlock-next-biome", nextBiome };
}

 
export function createPrestigeBiomeReset() {
  return {
    currentBiomeId: "plains",
    unlockedBiomeIds: new Set(["plains"]),
  };
}
