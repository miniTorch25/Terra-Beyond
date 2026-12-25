export const BUFF_DURATION_MS = Object.freeze({
  freezing: 20_000,
  hot: 20_000,
  peaceful: 10_000,
});

export const BUFF_ICONS = Object.freeze({
  curseOfRegressions: "☠️",
  warm: "🔥",
  heat: "🌡️",
  freezing: "❄️",
  hot: "☀️",
  suffocation: "💨",
  peaceful: "🕊️",
});

export const BUFF_DETAILS = Object.freeze({
  warm: Object.freeze({
    id: "warm", name: "Warm", icon: BUFF_ICONS.warm,
    description: "Furnace heat protects against Freezing.",
    condition: "The Furnace is actively processing a queued recipe with burning fuel.",
  }),
  heat: Object.freeze({
    id: "heat", name: "Heat", icon: BUFF_ICONS.heat,
    description: "Raises Hot's Block Damage penalty limit from 45% to 90%. Cold Water reduces the Hot penalty by 5 percentage points.",
    condition: "Warm and Hot are active together, except while in Tundra.",
  }),
  freezing: Object.freeze({
    id: "freezing", name: "Freezing", icon: BUFF_ICONS.freezing,
    description: "Increases Mining Cooldown by 0.25 seconds. Warm removes and prevents this effect.",
  }),
  hot: Object.freeze({
    id: "hot", name: "Hot", icon: BUFF_ICONS.hot,
    description: "Reduces Block Damage by 1 percentage point per second, up to 45% (or 90% while Heat is active). Outside Desert and Volcano, the penalty recovers by 1 percentage point per second.",
  }),
  suffocation: Object.freeze({
    id: "suffocation", name: "Suffocation", icon: BUFF_ICONS.suffocation,
    description: "Increases Mining Cooldown by 0.75 seconds. Air drains by 2.5 percentage points per second in Sunken Sea and regenerates by 1 percentage point every 0.25 seconds elsewhere. At 0% Air, you are moved to a random unlocked biome.",
  }),
  peaceful: Object.freeze({
    id: "peaceful", name: "Peaceful", icon: BUFF_ICONS.peaceful,
    description: "Increases Artifact cooldown speed by 25% for ten seconds. This effect is separate from Skill Tree bonuses.",
    duration: "10 seconds. It is not refreshed while active; a new 10-second Buff starts immediately after it expires while in Plains.",
  }),
});

const CURSE_OF_REGRESSIONS_LEVELS = Object.freeze(["I", "II", "III", "IV"]);

export function getCurseOfRegressionsBuff(multiPrestigeCount, penaltyBiome, unlockedBiomeIds = new Set()) {
  if (!Number.isSafeInteger(multiPrestigeCount) || multiPrestigeCount < 2
    || !penaltyBiome || typeof penaltyBiome.id !== "string"
    || (unlockedBiomeIds instanceof Set && unlockedBiomeIds.has(penaltyBiome.id))) {
    return null;
  }
  const levelIndex = Math.min(CURSE_OF_REGRESSIONS_LEVELS.length - 1, multiPrestigeCount - 2);
  return Object.freeze({
    id: "curse-of-regressions",
    name: "Curse of Regressions",
    level: CURSE_OF_REGRESSIONS_LEVELS[levelIndex],
    icon: BUFF_ICONS.curseOfRegressions,
    spMultiplier: multiPrestigeCount,
    targetBiomeId: penaltyBiome.id,
    targetBiomeName: penaltyBiome.name || penaltyBiome.id,
    description: "Block Damage -25%. Encyclopedia SP ×" + multiPrestigeCount + ".",
    condition: "Unlock " + (penaltyBiome.name || penaltyBiome.id) + " to remove this Buff.",
  });
}

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function createBuffState(saved = null) {
  const source = isRecord(saved) ? saved : {};
  return {
    freezingRemainingMs: Number.isFinite(source.freezingRemainingMs)
      ? clamp(source.freezingRemainingMs, 0, BUFF_DURATION_MS.freezing) : 0,
    hotPenaltyPercent: Number.isFinite(source.hotPenaltyPercent)
      ? clamp(source.hotPenaltyPercent, 0, 90) : 0,
    hotRemainingMs: Number.isFinite(source.hotRemainingMs)
      ? clamp(source.hotRemainingMs, 0, BUFF_DURATION_MS.hot) : 0,
    suffocationAirPercent: Number.isFinite(source.suffocationAirPercent)
      ? clamp(source.suffocationAirPercent, 0, 100) : null,
    peacefulRemainingMs: Number.isFinite(source.peacefulRemainingMs)
      ? clamp(source.peacefulRemainingMs, 0, BUFF_DURATION_MS.peaceful) : 0,
  };
}

export function isFurnaceWorking(furnaceState) {
  const activeIndex = furnaceState?.activeSlotIndex;
  return Number.isInteger(activeIndex)
    && Boolean(furnaceState?.queue?.[activeIndex])
    && typeof furnaceState?.burningFuelItemId === "string"
    && furnaceState.burningFuelItemId.length > 0
    && Number.isFinite(furnaceState?.fuelRemainingSeconds)
    && furnaceState.fuelRemainingSeconds > 0;
}

export function getActiveBuffs(buffState, furnaceState, biomeId, curseOfRegressions = null, equippedPickIds = []) {
  const state = createBuffState(buffState);
  const warm = isFurnaceWorking(furnaceState);
  const hot = state.hotPenaltyPercent > 0;
  const active = [];
  if (warm) active.push(BUFF_DETAILS.warm);
  if (warm && hot && biomeId !== "tundra") active.push(BUFF_DETAILS.heat);
  if (state.freezingRemainingMs > 0 && !warm && !equippedPickIds.includes("sapphire_pick")) active.push(BUFF_DETAILS.freezing);
  if (hot) active.push(BUFF_DETAILS.hot);
  if (state.suffocationAirPercent !== null && !equippedPickIds.includes("prismarine_pick")) active.push(BUFF_DETAILS.suffocation);
  if (state.peacefulRemainingMs > 0) active.push(BUFF_DETAILS.peaceful);
  if (curseOfRegressions) active.unshift(curseOfRegressions);
  return active;
}

export function getArtifactBuffCooldownMultiplier(buffState, furnaceState, biomeId) {
  return getActiveBuffs(buffState, furnaceState, biomeId).some(buff => buff.id === "peaceful") ? 0.75 : 1;
}

export function getMiningCooldownMs(buffState, furnaceState, equippedPickIds = []) {
  const active = getActiveBuffs(buffState, furnaceState, "plains", null, equippedPickIds);
  let cooldown = 0;
  if (active.some(buff => buff.id === "freezing")) cooldown += 250;
  if (active.some(buff => buff.id === "suffocation")) cooldown += 750;
  return cooldown;
}

export function getHotPenaltyPercent(buffState, furnaceState, biomeId = "plains") {
  const state = createBuffState(buffState);
  const maxPenalty = isFurnaceWorking(furnaceState) && biomeId !== "tundra" ? 90 : 45;
  return Math.min(maxPenalty, state.hotPenaltyPercent);
}

/**
 * Advance time-based Buffs. The caller handles the one-time teleport when
 * shouldTeleport becomes true, then calls this again using the new biome.
 */
export function advanceBuffState(buffState, {
  biomeId = "plains",
  furnaceState = null,
  elapsedMs = 0,
  equippedPickIds = [],
} = {}) {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) {
    throw new RangeError("Elapsed Buff time must be a non-negative number.");
  }
  const state = createBuffState(buffState);
  const elapsedSeconds = elapsedMs / 1000;
  const warm = isFurnaceWorking(furnaceState);
  const isHotBiome = biomeId === "desert" || biomeId === "lava_fields";
  const next = { ...state };

  if (equippedPickIds.includes("sapphire_pick")) {
    next.freezingRemainingMs = state.freezingRemainingMs;
  } else if (warm) {
    next.freezingRemainingMs = 0;
  } else if (biomeId === "tundra") {
    next.freezingRemainingMs = BUFF_DURATION_MS.freezing;
  } else {
    next.freezingRemainingMs = Math.max(0, state.freezingRemainingMs - elapsedMs);
  }

  // Heat is unavailable in Tundra, even when a Furnace is operating.
  const hotCap = warm && biomeId !== "tundra" ? 90 : 45;
  if (isHotBiome) {
    next.hotPenaltyPercent = clamp(
      Math.min(state.hotPenaltyPercent, hotCap) + elapsedSeconds,
      0,
      hotCap,
    );
    next.hotRemainingMs = BUFF_DURATION_MS.hot;
  } else {
    next.hotPenaltyPercent = Math.max(0, Math.min(state.hotPenaltyPercent, hotCap) - elapsedSeconds);
    next.hotRemainingMs = Math.max(0, state.hotRemainingMs - elapsedMs);
  }
  if (next.hotPenaltyPercent <= 0.000001) {
    next.hotPenaltyPercent = 0;
    next.hotRemainingMs = 0;
  }

  if (equippedPickIds.includes("prismarine_pick")) {
    next.suffocationAirPercent = state.suffocationAirPercent;
  } else if (biomeId === "ocean") {
    const startingAir = state.suffocationAirPercent === null ? 100 : state.suffocationAirPercent;
    next.suffocationAirPercent = clamp(startingAir - 2.5 * elapsedSeconds, 0, 100);
  } else if (state.suffocationAirPercent !== null) {
    const recoveredAir = clamp(state.suffocationAirPercent + 4 * elapsedSeconds, 0, 100);
    next.suffocationAirPercent = recoveredAir >= 100 ? null : recoveredAir;
  }

  if (state.peacefulRemainingMs > 0) {
    const remaining = state.peacefulRemainingMs - elapsedMs;
    next.peacefulRemainingMs = remaining > 0
      ? remaining
      : biomeId === "plains" ? BUFF_DURATION_MS.peaceful : 0;
  } else {
    next.peacefulRemainingMs = biomeId === "plains" ? BUFF_DURATION_MS.peaceful : 0;
  }

  return {
    state: createBuffState(next),
    shouldTeleport: biomeId === "ocean" && next.suffocationAirPercent === 0 && !equippedPickIds.includes("prismarine_pick"),
  };
}

/** Cold Water consumes five percentage points of the active Hot penalty. */
export function coolHotPenaltyWithColdWater(buffState, furnaceState, biomeId) {
  const state = createBuffState(buffState);
  const hasHeat = getActiveBuffs(state, furnaceState, biomeId).some(buff => buff.id === "heat");
  if (!hasHeat || state.hotPenaltyPercent <= 0) return { success: false, state };
  const nextPenalty = Math.max(0, state.hotPenaltyPercent - 5);
  return {
    success: true,
    state: createBuffState({
      ...state,
      hotPenaltyPercent: nextPenalty,
      hotRemainingMs: nextPenalty === 0 ? 0 : state.hotRemainingMs,
    }),
    reducedPercent: state.hotPenaltyPercent - nextPenalty,
  };
}
