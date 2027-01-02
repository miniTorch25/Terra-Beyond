import { getSkillTreePointsSpent, getSkillTreeBonuses } from "./skill-tree.js?v=keep-artifacts-prestige-seven-ranks-20270102";

export const SKILL_POINT_SOURCE_LABELS = Object.freeze({
  prestige: "Prestige",
  encyclopedia: "Encyclopedia",
  biomeUnlock: "Biome Unlock",
  recovered: "Recovered SP",
  contentCompensation: "Content Compensation",
});

const STANDARD_SOURCE_KEYS = Object.keys(SKILL_POINT_SOURCE_LABELS);

function isRecord(value) { return value !== null && typeof value === "object" && !Array.isArray(value); }
function validCount(value) { return Number.isSafeInteger(value) && value >= 0; }
function validSourceKey(value) {
  return typeof value === "string" && /^[a-z][a-zA-Z0-9_]*$/.test(value)
    && !["__proto__", "constructor", "prototype", "legacy"].includes(value);
}
function getSafeTotal(values) {
  let total = 0;
  for (const value of values) {
    if (!validCount(value) || !Number.isSafeInteger(total + value)) return null;
    total += value;
  }
  return total;
}
function getDiscoveredBlockCount(value) {
  const ids = value instanceof Set ? [...value] : Array.isArray(value) ? value : [];
  return new Set(ids.filter(id => typeof id === "string" && id.length > 0)).size;
}

/**
 * Reconstruct what older saves can prove, then preserve every remaining point.
 * Prestige stores its level; the discovery set is cleared on each Prestige,
 * so current post-Prestige discoveries can be counted exactly at their base rate.
 * Historical skill-bonus levels and past biome unlock events were not saved,
 * and therefore remain in Recovered SP rather than being guessed.
 */
export function recoverLegacySkillPointSources(totalEarned, progression = {}) {
  const total = validCount(totalEarned) ? totalEarned : 0;
  const prestigeLevel = validCount(progression.prestigeLevel) ? progression.prestigeLevel : 0;
  const prestige = Math.min(total, prestigeLevel > total / 5 ? total : prestigeLevel * 5);
  const discoveredCount = prestigeLevel >= 1 ? getDiscoveredBlockCount(progression.discoveredBlockIds) : 0;
  const encyclopedia = Math.min(Math.max(0, total - prestige), discoveredCount);
  return { prestige, encyclopedia, biomeUnlock: 0, recovered: total - prestige - encyclopedia, contentCompensation: 0 };
}

/**
 * Normalize a source ledger to the current lifetime total (available + invested).
 * Legacy ledgers are automatically recovered and rewritten to the new categories.
 */
export function createSkillPointSources(savedSources, currentSkillPoints, skillTreeState, progression = {}) {
  const available = validCount(currentSkillPoints) ? currentSkillPoints : 0;
  const invested = getSkillTreePointsSpent(skillTreeState);
  const expectedTotal = getSafeTotal([available, invested]) ?? Number.MAX_SAFE_INTEGER;
  const recovered = () => recoverLegacySkillPointSources(expectedTotal, progression);
  if (!isRecord(savedSources)) return recovered();

  const normalized = { prestige: 0, encyclopedia: 0, biomeUnlock: 0, recovered: 0, contentCompensation: 0 };
  for (const [key, value] of Object.entries(savedSources)) {
    if (key === "legacy" || !validSourceKey(key) || !validCount(value)) continue;
    normalized[key] = value;
  }
  const legacyValue = validCount(savedSources.legacy) ? savedSources.legacy : 0;
  const sourceTotal = getSafeTotal(Object.values(normalized));
  const legacyTotal = sourceTotal === null ? null : getSafeTotal([sourceTotal, legacyValue]);

  if (legacyTotal === expectedTotal) {
    const hasClassifiedHistory = Object.entries(normalized).some(([key, value]) => key !== "recovered" && value > 0);
    if (legacyValue > 0 && !hasClassifiedHistory) return recovered();
    normalized.recovered = (normalized.recovered || 0) + legacyValue;
    return normalized;
  }
  if (sourceTotal === expectedTotal && legacyValue === 0) return normalized;
  return recovered();
}

/** Add only the points actually awarded to the matching source. */
export function addSkillPointsToSource(sources, source, amount) {
  if (!validSourceKey(source) || !validCount(amount) || amount === 0) return isRecord(sources) ? { ...sources } : { prestige: 0, encyclopedia: 0, biomeUnlock: 0, recovered: 0, contentCompensation: 0 };
  const current = isRecord(sources) ? sources : {};
  const existing = validCount(current[source]) ? current[source] : 0;
  const next = getSafeTotal([existing, amount]);
  const result = {
    prestige: validCount(current.prestige) ? current.prestige : 0,
    encyclopedia: validCount(current.encyclopedia) ? current.encyclopedia : 0,
    biomeUnlock: validCount(current.biomeUnlock) ? current.biomeUnlock : 0,
    recovered: validCount(current.recovered) ? current.recovered : 0,
    contentCompensation: validCount(current.contentCompensation) ? current.contentCompensation : 0,
    ...Object.fromEntries(Object.entries(current).filter(([key, value]) =>
      key !== "legacy" && validSourceKey(key) && !STANDARD_SOURCE_KEYS.includes(key) && validCount(value)
    )),
  };
  result[source] = next ?? Number.MAX_SAFE_INTEGER;
  return result;
}


/** Expected lifetime Prestige rewards, including the current/future Prestige bonus. */
export function getExpectedPrestigeSkillPoints(prestigeLevel, skillTreeState) {
  const prestige = validCount(prestigeLevel) ? Math.min(15, prestigeLevel) : 0;
  const bonus = getSkillTreeBonuses(skillTreeState, prestige).extraPrestigeSP;
  const pointsPerPrestige = 5 + (validCount(bonus) ? bonus : 0);
  const expected = prestige * pointsPerPrestige;
  return Number.isSafeInteger(expected) ? expected : Number.MAX_SAFE_INTEGER;
}

/**
 * Calculate one-time rewards for blocks that were added after a saved
 * Encyclopedia cycle had already been completed.
 */
export function getContentCompensationPreview(blockCatalog, prestigeCycleHistory, claimedIds) {
  const claimed = claimedIds instanceof Set
    ? claimedIds
    : new Set(Array.isArray(claimedIds) ? claimedIds.filter(id => typeof id === "string") : []);
  if (!Array.isArray(blockCatalog) || !isRecord(prestigeCycleHistory)
    || !Array.isArray(prestigeCycleHistory.completedCycles)) {
    return { pendingClaims: [], pendingClaimIds: [], pendingPoints: 0 };
  }

  const pendingClaims = [];
  const seenBlocks = new Set();
  for (const block of blockCatalog) {
    if (!isRecord(block)
      || typeof block.id !== "string" || !block.id
      || typeof block.biomeId !== "string" || !block.biomeId
      || !validCount(block.contentVersion) || block.contentVersion < 1
      || seenBlocks.has(block.id)) continue;
    seenBlocks.add(block.id);

    for (const cycle of prestigeCycleHistory.completedCycles) {
      if (!isRecord(cycle)
        || typeof cycle.id !== "string"
        || !validCount(cycle.contentVersion) || cycle.contentVersion < 1
        || block.contentVersion <= cycle.contentVersion
        || !Array.isArray(cycle.eligibleBiomeIds)
        || !cycle.eligibleBiomeIds.includes(block.biomeId)) continue;

      const claimId = "block:" + encodeURIComponent(block.id) + ":cycle:" + encodeURIComponent(cycle.id);
      if (claimed.has(claimId)) continue;
      if (Array.isArray(cycle.discoveredBlockIds) && cycle.discoveredBlockIds.includes(block.id)) continue;
      const discoveryMultiplier = validCount(cycle.discoveryMultiplier)
        ? Math.max(1, Math.min(5, cycle.discoveryMultiplier)) : 1;
      const blockDiscoveryMultiplier = validCount(cycle.blockDiscoveryMultiplier)
        ? Math.max(1, Math.min(5, cycle.blockDiscoveryMultiplier)) : 1;
      const points = discoveryMultiplier * blockDiscoveryMultiplier;
      if (!validCount(points) || points < 1) continue;
      pendingClaims.push({
        id: claimId,
        blockId: block.id,
        cycleId: cycle.id,
        points,
        estimated: cycle.estimated === true,
      });
    }
  }

  const pendingPoints = getSafeTotal(pendingClaims.map(claim => claim.points));
  return {
    pendingClaims,
    pendingClaimIds: pendingClaims.map(claim => claim.id),
    pendingPoints: pendingPoints ?? Number.MAX_SAFE_INTEGER,
  };
}

/**
 * Compare proven Prestige awards and pending content compensation with the
 * lifetime ledger. Recovered SP is a single shared pool: it may cover an
 * unclassified shortfall once, never once per source.
 */
export function getSkillPointRecoveryPreview(sources, currentSkillPoints, skillTreeState, progression = {}) {
  const available = validCount(currentSkillPoints) ? currentSkillPoints : 0;
  const invested = getSkillTreePointsSpent(skillTreeState);
  const lifetimeTotal = getSafeTotal([available, invested]);
  const normalizedSources = createSkillPointSources(sources, available, skillTreeState, progression);
  const legacyRequiredKeys = ["prestige", "encyclopedia", "biomeUnlock", "recovered"];
  const savedLedgerIsReliable = isRecord(sources)
    && !Object.hasOwn(sources, "legacy")
    && legacyRequiredKeys.every(key => validCount(sources[key]))
    && Object.values(sources).every(validCount)
    && lifetimeTotal !== null
    && getSafeTotal(Object.values(sources)) === lifetimeTotal;

  const expectedPrestigePoints = getExpectedPrestigeSkillPoints(progression.prestigeLevel, skillTreeState);
  const recordedPrestigePoints = validCount(normalizedSources.prestige) ? normalizedSources.prestige : 0;
  const recoveredPoints = validCount(normalizedSources.recovered) ? normalizedSources.recovered : 0;
  const rawMissingPrestigePoints = Math.max(0, expectedPrestigePoints - recordedPrestigePoints);
  const recoveredForPrestige = Math.min(recoveredPoints, rawMissingPrestigePoints);
  const missingPrestigePoints = savedLedgerIsReliable
    ? rawMissingPrestigePoints - recoveredForPrestige
    : 0;

  const contentPreview = getContentCompensationPreview(
    progression.blockCatalog,
    progression.prestigeCycleHistory,
    progression.contentCompensationClaims,
  );
  const recoveredAfterPrestige = recoveredPoints - recoveredForPrestige;
  const recoveredForContent = Math.min(recoveredAfterPrestige, contentPreview.pendingPoints);
  const missingContentCompensationPoints = savedLedgerIsReliable
    ? contentPreview.pendingPoints - recoveredForContent
    : 0;
  const missingSkillPoints = getSafeTotal([missingPrestigePoints, missingContentCompensationPoints]);
  const overflow = lifetimeTotal === null
    || missingSkillPoints === null
    || missingSkillPoints > Number.MAX_SAFE_INTEGER - available
    || missingSkillPoints > Number.MAX_SAFE_INTEGER - lifetimeTotal;

  return {
    canRestore: savedLedgerIsReliable && missingSkillPoints > 0 && !overflow,
    reason: overflow ? "points-overflow" : null,
    ledgerReliable: savedLedgerIsReliable,
    expectedPrestigePoints,
    recordedPrestigePoints,
    recoveredPoints,
    recoveredForPrestige,
    recoveredForContent,
    missingPrestigePoints,
    pendingContentCompensationPoints: contentPreview.pendingPoints,
    missingContentCompensationPoints,
    pendingContentCompensationClaims: contentPreview.pendingClaimIds,
    missingSkillPoints: overflow ? 0 : missingSkillPoints,
    availableSkillPoints: available,
    investedSkillPoints: invested,
    resultingSkillPoints: overflow ? available : available + missingSkillPoints,
    resultingSkillPointsAfterReset: overflow || lifetimeTotal === null
      ? available
      : lifetimeTotal + missingSkillPoints,
    normalizedSources,
  };
}

/** Add only proven shortfalls; claim IDs and source totals make this idempotent. */
export function restoreMissingPrestigeSkillPoints(sources, currentSkillPoints, skillTreeState, progression = {}) {
  const preview = getSkillPointRecoveryPreview(sources, currentSkillPoints, skillTreeState, progression);
  const available = validCount(currentSkillPoints) ? currentSkillPoints : 0;
  const currentClaims = progression.contentCompensationClaims instanceof Set
    ? progression.contentCompensationClaims
    : new Set(Array.isArray(progression.contentCompensationClaims)
      ? progression.contentCompensationClaims.filter(id => typeof id === "string") : []);

  if (preview.reason) {
    return {
      success: false,
      reason: preview.reason,
      skillTreePoints: available,
      skillPointSources: preview.normalizedSources,
      contentCompensationClaims: new Set(currentClaims),
      restoredPoints: 0,
      restoredPrestigePoints: 0,
      restoredContentCompensationPoints: 0,
      preview,
    };
  }
  if (!preview.canRestore) {
    return {
      success: false,
      reason: null,
      skillTreePoints: available,
      skillPointSources: preview.normalizedSources,
      contentCompensationClaims: new Set(currentClaims),
      restoredPoints: 0,
      restoredPrestigePoints: 0,
      restoredContentCompensationPoints: 0,
      preview,
    };
  }

  let nextSources = preview.normalizedSources;
  if (preview.missingPrestigePoints > 0) {
    nextSources = addSkillPointsToSource(nextSources, "prestige", preview.missingPrestigePoints);
  }
  if (preview.missingContentCompensationPoints > 0) {
    nextSources = addSkillPointsToSource(
      nextSources,
      "contentCompensation",
      preview.missingContentCompensationPoints,
    );
  }
  const nextClaims = new Set(currentClaims);
  if (preview.missingContentCompensationPoints > 0) {
    for (const claimId of preview.pendingContentCompensationClaims) nextClaims.add(claimId);
  }

  return {
    success: true,
    reason: null,
    skillTreePoints: preview.resultingSkillPoints,
    skillPointSources: nextSources,
    contentCompensationClaims: nextClaims,
    restoredPoints: preview.missingSkillPoints,
    restoredPrestigePoints: preview.missingPrestigePoints,
    restoredContentCompensationPoints: preview.missingContentCompensationPoints,
    preview,
  };
}

/** Build the source rows and exact total-minus-spent balance for the UI. */
export function getSkillPointBreakdown(sources, currentSkillPoints, skillTreeState, progression = {}) {
  const normalized = createSkillPointSources(sources, currentSkillPoints, skillTreeState, progression);
  const rows = STANDARD_SOURCE_KEYS.map(key => ({ key, label: SKILL_POINT_SOURCE_LABELS[key], points: normalized[key] || 0 }));
  const otherSources = Object.entries(normalized)
    .filter(([key]) => !STANDARD_SOURCE_KEYS.includes(key))
    .reduce((total, [, value]) => total + value, 0);
  const totalEarned = getSafeTotal(Object.values(normalized)) ?? Number.MAX_SAFE_INTEGER;
  const pointsUsed = getSkillTreePointsSpent(skillTreeState);
  return { sources: rows, otherSources, totalEarned, pointsUsed, currentBalance: Math.max(0, totalEarned - pointsUsed) };
}
