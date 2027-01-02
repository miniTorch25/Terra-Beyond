import { getSkillTreePointsSpent, getSkillTreeBonuses } from "./skill-tree.js?v=keep-artifacts-prestige-seven-ranks-20270102";

export const SKILL_POINT_SOURCE_LABELS = Object.freeze({
  prestige: "Prestige",
  encyclopedia: "Encyclopedia",
  biomeUnlock: "Biome Unlock",
  recovered: "Recovered SP",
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
  return { prestige, encyclopedia, biomeUnlock: 0, recovered: total - prestige - encyclopedia };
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

  const normalized = { prestige: 0, encyclopedia: 0, biomeUnlock: 0, recovered: 0 };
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
  if (!validSourceKey(source) || !validCount(amount) || amount === 0) return isRecord(sources) ? { ...sources } : { prestige: 0, encyclopedia: 0, biomeUnlock: 0, recovered: 0 };
  const current = isRecord(sources) ? sources : {};
  const existing = validCount(current[source]) ? current[source] : 0;
  const next = getSafeTotal([existing, amount]);
  const result = {
    prestige: validCount(current.prestige) ? current.prestige : 0,
    encyclopedia: validCount(current.encyclopedia) ? current.encyclopedia : 0,
    biomeUnlock: validCount(current.biomeUnlock) ? current.biomeUnlock : 0,
    recovered: validCount(current.recovered) ? current.recovered : 0,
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
 * Compare proven Prestige awards with the expected lifetime reward.
 * Recovered SP is treated as unclassified coverage so legacy points are never
 * granted twice. A ledger is trusted only when its complete total matches
 * Available + Invested SP.
 */
export function getSkillPointRecoveryPreview(sources, currentSkillPoints, skillTreeState, progression = {}) {
  const available = validCount(currentSkillPoints) ? currentSkillPoints : 0;
  const invested = getSkillTreePointsSpent(skillTreeState);
  const lifetimeTotal = getSafeTotal([available, invested]);
  const normalizedSources = createSkillPointSources(sources, available, skillTreeState, progression);
  const savedLedgerIsReliable = isRecord(sources)
    && !Object.hasOwn(sources, "legacy")
    && STANDARD_SOURCE_KEYS.every(key => validCount(sources[key]))
    && Object.values(sources).every(validCount)
    && lifetimeTotal !== null
    && getSafeTotal(Object.values(sources)) === lifetimeTotal;
  const expectedPrestigePoints = getExpectedPrestigeSkillPoints(progression.prestigeLevel, skillTreeState);
  const recordedPrestigePoints = validCount(normalizedSources.prestige) ? normalizedSources.prestige : 0;
  const recoveredPoints = validCount(normalizedSources.recovered) ? normalizedSources.recovered : 0;
  const coveredPrestigePoints = Math.min(
    expectedPrestigePoints,
    getSafeTotal([recordedPrestigePoints, recoveredPoints]) ?? Number.MAX_SAFE_INTEGER,
  );
  const missingPrestigePoints = savedLedgerIsReliable
    ? Math.max(0, expectedPrestigePoints - coveredPrestigePoints)
    : 0;
  const overflow = lifetimeTotal === null
    || missingPrestigePoints > Number.MAX_SAFE_INTEGER - available
    || missingPrestigePoints > Number.MAX_SAFE_INTEGER - lifetimeTotal;
  return {
    canRestore: savedLedgerIsReliable && missingPrestigePoints > 0 && !overflow,
    reason: overflow ? "points-overflow" : null,
    ledgerReliable: savedLedgerIsReliable,
    expectedPrestigePoints,
    recordedPrestigePoints,
    recoveredPoints,
    missingPrestigePoints,
    availableSkillPoints: available,
    investedSkillPoints: invested,
    resultingSkillPoints: overflow ? available : available + missingPrestigePoints,
    resultingSkillPointsAfterReset: overflow || lifetimeTotal === null
      ? available
      : lifetimeTotal + missingPrestigePoints,
    normalizedSources,
  };
}

/** Add only the provable Prestige shortfall; repeated calls are idempotent. */
export function restoreMissingPrestigeSkillPoints(sources, currentSkillPoints, skillTreeState, progression = {}) {
  const preview = getSkillPointRecoveryPreview(sources, currentSkillPoints, skillTreeState, progression);
  const available = validCount(currentSkillPoints) ? currentSkillPoints : 0;
  if (preview.reason) {
    return {
      success: false,
      reason: preview.reason,
      skillTreePoints: available,
      skillPointSources: preview.normalizedSources,
      restoredPoints: 0,
      preview,
    };
  }
  if (!preview.canRestore) {
    return {
      success: false,
      reason: null,
      skillTreePoints: available,
      skillPointSources: preview.normalizedSources,
      restoredPoints: 0,
      preview,
    };
  }
  return {
    success: true,
    reason: null,
    skillTreePoints: preview.resultingSkillPoints,
    skillPointSources: addSkillPointsToSource(preview.normalizedSources, "prestige", preview.missingPrestigePoints),
    restoredPoints: preview.missingPrestigePoints,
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
