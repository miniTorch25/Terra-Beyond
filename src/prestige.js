export const MAX_PRESTIGE_LEVEL = 15;
export const MULTI_PRESTIGE_UNLOCK_LEVEL = 5;
export const MAX_MULTI_PRESTIGE_COUNT = 5;

/** Discovery reward multiplier granted by the most recent Multi-Prestige batch. */
export function getMultiPrestigeDiscoveryMultiplier(prestigeCount) {
  if (!Number.isSafeInteger(prestigeCount) || prestigeCount < 1) return 1;
  return Math.min(MAX_MULTI_PRESTIGE_COUNT, prestigeCount);
}

/**
 * Multi-Prestige Curse expiration depends on whether every released biome had
 * already been unlocked when the batch was started. In that case, completion
 * of the current Block Encyclopedia cycle replaces the target-biome trigger.
 */
export function shouldClearMultiPrestigeCurse({
  allBiomesUnlockedAtPrestige = false,
  penaltyBiomeUnlocked = false,
  encyclopediaComplete = false,
} = {}) {
  return allBiomesUnlockedAtPrestige
    ? encyclopediaComplete === true
    : penaltyBiomeUnlocked === true;
}

export function getMultiPrestigeMaxCount(biomes, unlockedBiomeIds, prestigeLevel = 0) {
  if (!Array.isArray(biomes) || !(unlockedBiomeIds instanceof Set)
    || !Number.isSafeInteger(prestigeLevel) || prestigeLevel < 0) {
    throw new TypeError("Valid biome progression data is required.");
  }
  if (prestigeLevel >= MAX_PRESTIGE_LEVEL) return 0;
  if (prestigeLevel < MULTI_PRESTIGE_UNLOCK_LEVEL) return 1;
  const remainingPrestige = MAX_PRESTIGE_LEVEL - prestigeLevel;
  // Include planned main biomes: Nether may be next after Volcano is unlocked.
  const nextLockedBiome = biomes.find(biome => biome && typeof biome.id === "string"
    && !unlockedBiomeIds.has(biome.id)) || null;
  const requiredPrestige = Number.isSafeInteger(nextLockedBiome?.requiredPrestige)
    && nextLockedBiome.requiredPrestige > 0 ? nextLockedBiome.requiredPrestige : 0;
  const biomeLimit = requiredPrestige > prestigeLevel
    ? requiredPrestige - prestigeLevel : MAX_MULTI_PRESTIGE_COUNT;
  return Math.max(1, Math.min(MAX_MULTI_PRESTIGE_COUNT, remainingPrestige, biomeLimit));
}

export function getPrestigePenaltyBiomeId(biomes, prestigeLevel = 0) {
  if (!Array.isArray(biomes) || !Number.isSafeInteger(prestigeLevel) || prestigeLevel < 0) {
    throw new TypeError("Valid biome progression data is required.");
  }
  const eligibleBiomes = biomes.filter(biome => !biome.planned
    && Number.isSafeInteger(biome.requiredPrestige)
    && biome.requiredPrestige > 0
    && biome.requiredPrestige <= prestigeLevel);
  return eligibleBiomes.length ? eligibleBiomes[eligibleBiomes.length - 1].id : null;
}

export function canUnlockBiome(biome, prestigeLevel = 0) {
  const requiredPrestige = Number.isSafeInteger(biome?.requiredPrestige) && biome.requiredPrestige > 0 ? biome.requiredPrestige : 0;
  return Number.isSafeInteger(prestigeLevel) && prestigeLevel >= requiredPrestige;
}

export function getPrestigeEligibility(biomes, unlockedBiomeIds, prestigeLevel = 0, options = {}) {
  if (!Array.isArray(biomes) || !(unlockedBiomeIds instanceof Set) || !Number.isSafeInteger(prestigeLevel) || prestigeLevel < 0) {
    throw new TypeError("Valid biome progression data is required.");
  }
  if (prestigeLevel >= MAX_PRESTIGE_LEVEL) {
    return { allowed: false, reason: "max-prestige-reached", nextBiome: null, encyclopedia: options.encyclopedia || null };
  }
  const progressionBiomes = biomes.filter((biome) => !biome.planned);
  const nextBiome = progressionBiomes.find((biome) => !unlockedBiomeIds.has(biome.id)) || null;
  let result;
  if (!nextBiome) result = { allowed: true, reason: "all-biomes-unlocked", nextBiome: null };
  else {
    const requiredPrestige = Number.isSafeInteger(nextBiome.requiredPrestige) ? nextBiome.requiredPrestige : 0;
    result = requiredPrestige > prestigeLevel
      ? { allowed: true, reason: "next-biome-requires-higher-prestige", nextBiome }
      : { allowed: false, reason: "unlock-next-biome", nextBiome };
  }
  const encyclopedia = options.encyclopedia || null;
  if (result.allowed && encyclopedia && encyclopedia.complete === false) {
    return { ...result, allowed: false, reason: "encyclopedia-incomplete", encyclopedia };
  }
  return { ...result, encyclopedia };
}

export function getPrestigeEncyclopediaProgress(
  biomes,
  blocksByBiome,
  blocksBySubbiome,
  subbiomes,
  discoveredBlockIds,
  unlockedBiomeIds,
  prestigeLevel = 0,
) {
  if (!Array.isArray(biomes) || !blocksByBiome || typeof blocksByBiome !== "object"
    || !blocksBySubbiome || typeof blocksBySubbiome !== "object"
    || !Array.isArray(subbiomes) || !(unlockedBiomeIds instanceof Set)
    || !Number.isSafeInteger(prestigeLevel) || prestigeLevel < 0) {
    throw new TypeError("Encyclopedia progress requires biome, block, sub-biome and progression data.");
  }
  const discovered = discoveredBlockIds instanceof Set
    ? discoveredBlockIds
    : new Set(Array.isArray(discoveredBlockIds) ? discoveredBlockIds : []);
  const entries = [];
  for (const biome of biomes) {
    if (biome.planned) continue;
    const requiredPrestige = Number.isSafeInteger(biome.requiredPrestige) ? biome.requiredPrestige : 0;
    if (!unlockedBiomeIds.has(biome.id) && requiredPrestige > prestigeLevel) continue;
    const mainBlocks = Array.isArray(blocksByBiome[biome.id]) ? blocksByBiome[biome.id] : [];
    if (!mainBlocks.length) continue;
    const uniqueBlocks = new Map(mainBlocks.filter(block => block?.id).map(block => [block.id, block]));
    for (const subbiome of subbiomes) {
      if (subbiome.planned || subbiome.biomeId !== biome.id) continue;
      const childBlocks = blocksBySubbiome[subbiome.id];
      if (!Array.isArray(childBlocks)) continue;
      for (const block of childBlocks) if (block?.id && !uniqueBlocks.has(block.id)) uniqueBlocks.set(block.id, block);
    }
    const blocks = [...uniqueBlocks.values()];
    const missingBlocks = blocks.filter(block => !discovered.has(block.id));
    entries.push({
      biomeId: biome.id,
      biomeName: biome.name,
      discovered: blocks.length - missingBlocks.length,
      total: blocks.length,
      complete: missingBlocks.length === 0,
      missingBlockIds: missingBlocks.map(block => block.id),
      missingBlockNames: missingBlocks.map(block => block.name || block.id),
    });
  }
  const total = entries.reduce((sum, entry) => sum + entry.total, 0);
  const discoveredCount = entries.reduce((sum, entry) => sum + entry.discovered, 0);
  const missingBiomeCount = entries.filter(entry => !entry.complete).length;
  return {
    complete: missingBiomeCount === 0,
    entries,
    total,
    discovered: discoveredCount,
    missing: total - discoveredCount,
    missingBiomeCount,
  };
}

export function createPrestigeBiomeReset() {
  return {
    currentBiomeId: "plains",
    unlockedBiomeIds: new Set(["plains"]),
  };
}
