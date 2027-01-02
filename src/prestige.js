export const MAX_PRESTIGE_LEVEL = 15;
export const MULTI_PRESTIGE_UNLOCK_LEVEL = 5;
export const MAX_MULTI_PRESTIGE_COUNT = 5;

export const PRESTIGE_CYCLE_HISTORY_VERSION = 1;
export const LEGACY_PRESTIGE_CONTENT_VERSION = 1;
const MAX_PRESTIGE_CYCLE_HISTORY_ENTRIES = 64;

/** Released main biomes in the original cycle-history migration baseline. */
export const LEGACY_PRESTIGE_BIOME_IDS = Object.freeze([
  "plains", "tundra", "cave", "deep_caverns", "desert", "jungle", "ocean", "lava_fields",
]);

/** Reward context captured when the current Encyclopedia cycle begins. */
export function createPrestigeCycleContext(savedContext, fallbackContentVersion = LEGACY_PRESTIGE_CONTENT_VERSION) {
  const fallbackVersion = validCount(fallbackContentVersion) && fallbackContentVersion >= 1
    ? fallbackContentVersion : LEGACY_PRESTIGE_CONTENT_VERSION;
  if (!isRecord(savedContext)) {
    return {
      contentVersion: fallbackVersion,
      discoveryMultiplier: 1,
      blockDiscoveryMultiplier: 1,
      curseExpiredEarly: false,
    };
  }
  return {
    contentVersion: validCount(savedContext.contentVersion) && savedContext.contentVersion >= 1
      ? savedContext.contentVersion : fallbackVersion,
    discoveryMultiplier: validCount(savedContext.discoveryMultiplier)
      ? Math.max(1, Math.min(5, savedContext.discoveryMultiplier)) : 1,
    blockDiscoveryMultiplier: validCount(savedContext.blockDiscoveryMultiplier)
      ? Math.max(1, Math.min(5, savedContext.blockDiscoveryMultiplier)) : 1,
    curseExpiredEarly: savedContext.curseExpiredEarly === true,
  };
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validCount(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function getEligibleBiomeIdsAtPrestige(biomes, prestigeLevel) {
  return biomes
    .filter(biome => biome && typeof biome.id === "string"
      && LEGACY_PRESTIGE_BIOME_IDS.includes(biome.id)
      && !biome.planned
      && (!Number.isSafeInteger(biome.requiredPrestige) || biome.requiredPrestige <= prestigeLevel))
    .map(biome => biome.id);
}

/**
 * Rebuild only the minimum completed Encyclopedia cycles that old saves can
 * prove from their Prestige level. The simulation uses the largest legal
 * Multi-Prestige batches and base discovery rewards because historical batch
 * and Skill Tree multipliers were not persisted.
 */
export function createLegacyPrestigeCycleHistory(prestigeLevel, biomes) {
  if (!validCount(prestigeLevel) || !Array.isArray(biomes)) {
    return { version: PRESTIGE_CYCLE_HISTORY_VERSION, nextCycleId: 1, completedCycles: [] };
  }

  const targetLevel = Math.min(MAX_PRESTIGE_LEVEL, prestigeLevel);
  const completedCycles = [];
  let level = 0;

  while (level < targetLevel && completedCycles.length < MAX_PRESTIGE_CYCLE_HISTORY_ENTRIES) {
    const unlockedAtLevel = new Set(getEligibleBiomeIdsAtPrestige(biomes, level));
    const maxBatch = getMultiPrestigeMaxCount(biomes, unlockedAtLevel, level);
    if (!validCount(maxBatch) || maxBatch < 1) break;

    const nextLevel = Math.min(targetLevel, level + maxBatch);
    if (nextLevel <= level) break;

    // The final cycle is active in the current save and has not yet been
    // completed by a subsequent Prestige action.
    if (nextLevel < targetLevel) {
      completedCycles.push({
        id: "legacy-" + (completedCycles.length + 1),
        contentVersion: LEGACY_PRESTIGE_CONTENT_VERSION,
        prestigeLevel: nextLevel,
        eligibleBiomeIds: getEligibleBiomeIdsAtPrestige(biomes, nextLevel),
        discoveryMultiplier: 1,
        blockDiscoveryMultiplier: 1,
        estimated: true,
      });
    }
    level = nextLevel;
  }

  return {
    version: PRESTIGE_CYCLE_HISTORY_VERSION,
    nextCycleId: 1,
    completedCycles,
  };
}

/** Validate and normalize saved cycle snapshots without inventing missing data. */
export function normalizePrestigeCycleHistory(savedHistory) {
  if (!isRecord(savedHistory)
    || savedHistory.version !== PRESTIGE_CYCLE_HISTORY_VERSION
    || !Array.isArray(savedHistory.completedCycles)) return null;

  const completedCycles = [];
  const seenIds = new Set();
  for (const cycle of savedHistory.completedCycles.slice(-MAX_PRESTIGE_CYCLE_HISTORY_ENTRIES)) {
    if (!isRecord(cycle)
      || typeof cycle.id !== "string"
      || !/^[a-zA-Z0-9:_-]{1,128}$/.test(cycle.id)
      || seenIds.has(cycle.id)
      || !validCount(cycle.contentVersion) || cycle.contentVersion < 1
      || !validCount(cycle.prestigeLevel) || cycle.prestigeLevel < 1
      || !validCount(cycle.discoveryMultiplier) || cycle.discoveryMultiplier < 1 || cycle.discoveryMultiplier > 5
      || !validCount(cycle.blockDiscoveryMultiplier) || cycle.blockDiscoveryMultiplier < 1 || cycle.blockDiscoveryMultiplier > 5
      || !Array.isArray(cycle.eligibleBiomeIds)) continue;

    const eligibleBiomeIds = [...new Set(cycle.eligibleBiomeIds.filter(id =>
      typeof id === "string" && /^[a-zA-Z0-9_-]{1,96}$/.test(id)
    ))];
    const discoveredBlockIds = Array.isArray(cycle.discoveredBlockIds)
      ? [...new Set(cycle.discoveredBlockIds.filter(id => typeof id === "string" && /^[a-zA-Z0-9_-]{1,96}$/.test(id)))]
      : [];
    seenIds.add(cycle.id);
    completedCycles.push({
      id: cycle.id,
      contentVersion: cycle.contentVersion,
      prestigeLevel: cycle.prestigeLevel,
      eligibleBiomeIds,
      discoveredBlockIds,
      discoveryMultiplier: cycle.discoveryMultiplier,
      blockDiscoveryMultiplier: cycle.blockDiscoveryMultiplier,
      estimated: cycle.estimated === true,
    });
  }

  const minimumNextId = completedCycles.reduce((max, cycle) => {
    const match = /^cycle-(\d+)$/.exec(cycle.id);
    return match ? Math.max(max, Number(match[1]) + 1) : max;
  }, 1);
  const nextCycleId = validCount(savedHistory.nextCycleId)
    ? Math.max(minimumNextId, savedHistory.nextCycleId)
    : minimumNextId;

  return { version: PRESTIGE_CYCLE_HISTORY_VERSION, nextCycleId, completedCycles };
}

/**
 * Preserve precise saved snapshots, but backfill provable completed cycles that
 * older saves may have omitted. An empty or partial history must not suppress
 * the legacy migration for Prestige levels already completed.
 */
export function createPrestigeCycleHistory(savedHistory, prestigeLevel, biomes) {
  const normalized = normalizePrestigeCycleHistory(savedHistory);
  if (!normalized) return createLegacyPrestigeCycleHistory(prestigeLevel, biomes);

  const legacy = createLegacyPrestigeCycleHistory(prestigeLevel, biomes);
  if (!legacy.completedCycles.length) return normalized;

  const savedPrestigeLevels = new Set(normalized.completedCycles.map(cycle => cycle.prestigeLevel));
  const missingLegacyCycles = legacy.completedCycles.filter(cycle =>
    !savedPrestigeLevels.has(cycle.prestigeLevel)
  );
  if (!missingLegacyCycles.length) return normalized;

  const completedCycles = [...normalized.completedCycles, ...missingLegacyCycles]
    .sort((a, b) => a.prestigeLevel - b.prestigeLevel)
    .slice(-MAX_PRESTIGE_CYCLE_HISTORY_ENTRIES);
  return {
    ...normalized,
    completedCycles,
  };
}

/** Store the Encyclopedia cycle that has just been completed by a Prestige action. */
export function appendPrestigeCycleHistory(savedHistory, cycleSnapshot, prestigeLevel, biomes) {
  const history = createPrestigeCycleHistory(savedHistory, prestigeLevel, biomes);
  if (!isRecord(cycleSnapshot)
    || !validCount(cycleSnapshot.contentVersion) || cycleSnapshot.contentVersion < 1
    || !validCount(cycleSnapshot.prestigeLevel) || cycleSnapshot.prestigeLevel < 1) {
    return history;
  }

  const cycleId = "cycle-" + history.nextCycleId;
  const eligibleBiomeIds = Array.isArray(cycleSnapshot.eligibleBiomeIds)
    ? [...new Set(cycleSnapshot.eligibleBiomeIds.filter(id =>
      typeof id === "string" && /^[a-zA-Z0-9_-]{1,96}$/.test(id)
    ))]
    : [];
  const discoveredBlockIds = Array.isArray(cycleSnapshot.discoveredBlockIds)
    ? [...new Set(cycleSnapshot.discoveredBlockIds.filter(id =>
      typeof id === "string" && /^[a-zA-Z0-9_-]{1,96}$/.test(id)
    ))]
    : [];
  const record = {
    id: cycleId,
    contentVersion: cycleSnapshot.contentVersion,
    prestigeLevel: cycleSnapshot.prestigeLevel,
    eligibleBiomeIds,
    discoveredBlockIds,
    discoveryMultiplier: Number.isSafeInteger(cycleSnapshot.discoveryMultiplier)
      ? Math.max(1, Math.min(5, cycleSnapshot.discoveryMultiplier)) : 1,
    blockDiscoveryMultiplier: Number.isSafeInteger(cycleSnapshot.blockDiscoveryMultiplier)
      ? Math.max(1, Math.min(5, cycleSnapshot.blockDiscoveryMultiplier)) : 1,
    estimated: false,
  };

  return {
    version: PRESTIGE_CYCLE_HISTORY_VERSION,
    nextCycleId: history.nextCycleId + 1,
    completedCycles: [...history.completedCycles, record].slice(-MAX_PRESTIGE_CYCLE_HISTORY_ENTRIES),
  };
}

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
