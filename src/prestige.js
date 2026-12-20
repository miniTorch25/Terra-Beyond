export const MAX_PRESTIGE_LEVEL = 12;

export function canUnlockBiome(biome, prestigeLevel = 0) {
  const requiredPrestige = Number.isSafeInteger(biome?.requiredPrestige) && biome.requiredPrestige > 0 ? biome.requiredPrestige : 0;
  return Number.isSafeInteger(prestigeLevel) && prestigeLevel >= requiredPrestige;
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
