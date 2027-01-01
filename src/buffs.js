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
    description: "Increases Mining Cooldown by 0.25 seconds. Sapphire Pick and Permafrost Pick suppress only the cooldown penalty; Permafrost Pendant overrides Warm.",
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

export const BUFF_ENCYCLOPEDIA = Object.freeze([
  Object.freeze({id:"warm",name:"Warm",icon:BUFF_ICONS.warm,summary:"Prevents Freezing",status:"available",effect:"Protects the player from Freezing.",mechanics:"Warm is active only while the Furnace is processing a queued recipe and has burning fuel with remaining burn time. While active, it removes existing Freezing and prevents Freezing from being applied. Warm also contributes to Heat when Hot is active outside Tundra.",condition:"Keep the Furnace actively processing a recipe while fuel is burning.",biomes:Object.freeze(["All biomes"])}),
  Object.freeze({id:"heat",name:"Heat",icon:BUFF_ICONS.heat,summary:"Raises Hot penalty cap to 90%",status:"available",effect:"Raises the maximum Hot Block Damage penalty from 45% to 90%. Cold Water can reduce the active Hot penalty by 5 percentage points.",mechanics:"Heat exists only when Warm and Hot are active together, and is disabled in Tundra. Cold Water reduction is available only while Heat is active; it subtracts up to 5 percentage points from the current Hot penalty.",condition:"Operate a fueled Furnace while Hot is active, outside Tundra.",biomes:Object.freeze(["All biomes except Tundra"])}),
  Object.freeze({id:"freezing",name:"Freezing",icon:BUFF_ICONS.freezing,summary:"+0.25s Mining Cooldown",status:"available",effect:"Adds 0.25 seconds to Mining Cooldown unless a resistant Pick is equipped.",mechanics:"Freezing remains visible while Sapphire Pick or Permafrost Pick is equipped, but its Mining Cooldown penalty is suppressed. Permafrost Pendant refreshes Freezing in every biome and overrides Furnace Warm.",condition:"Enter or remain in Tundra, or equip Permafrost Pendant.",biomes:Object.freeze(["All biomes while Permafrost Pendant is equipped"])}),
  Object.freeze({id:"hot",name:"Hot",icon:BUFF_ICONS.hot,summary:"Block Damage penalty",status:"available",effect:"Reduces Block Damage by 1 percentage point per second, up to 45%; the cap becomes 90% while Heat is active.",mechanics:"Hot penalty builds in Desert and Volcano. Outside those hot biomes it recovers by 1 percentage point per second. The penalty affects Block Damage, while Warm and Heat can raise its cap. Cold Water only reduces it when Heat is active.",condition:"Remain in Desert or Volcano to build the penalty. Leave those biomes to recover.",biomes:Object.freeze(["Desert","Volcano; recovery occurs outside both"])}),
  Object.freeze({id:"suffocation",name:"Suffocation",icon:BUFF_ICONS.suffocation,summary:"+0.75s Mining Cooldown",status:"available",effect:"Adds 0.75 seconds to Mining Cooldown while the Air meter is active.",mechanics:"Entering Sunken Sea without Prismarine Pick activates the Air meter at 100% and drains it by 2.5 percentage points per second. Outside Sunken Sea it regenerates by 1 percentage point every 0.25 seconds; the Suffocation state clears when Air returns to 100%. At 0% Air the player is moved to a random unlocked biome. Equipping Prismarine Pick prevents Air loss and this effect.",condition:"Enter Sunken Sea without Prismarine Pick. The effect begins when the Air meter activates and ends after Air fully recovers outside Sunken Sea.",biomes:Object.freeze(["Sunken Sea; Air recovers outside it"])}),
  Object.freeze({id:"peaceful",name:"Peaceful",icon:BUFF_ICONS.peaceful,summary:"-25% Artifact Cooldown",status:"available",effect:"Increases Artifact cooldown speed by 25% for 10 seconds.",mechanics:"Peaceful is a separate multiplier from Skill Tree bonuses. Its 10-second duration is not refreshed while already active. While the player remains in Plains, a new 10-second duration starts immediately after the previous one expires.",condition:"Remain in Plains; the effect starts again after each completed duration.",biomes:Object.freeze(["Plains"])}),
  Object.freeze({id:"curse-of-regressions",name:"Curse of Regressions",icon:BUFF_ICONS.curseOfRegressions,summary:"-25% Block Damage",status:"conditional",effect:"Reduces Block Damage by 25% and multiplies Encyclopedia Skill Point rewards by the current Multi-Prestige count.",mechanics:"The curse is assigned after using Multi-Prestige and targets a biome that remains locked. Its level progresses from I to IV as Multi-Prestige count rises from ×2 to ×5. Unlocking its target biome removes the curse. The affected target and multiplier are dynamic.",condition:"Reach Multi-Prestige ×2 or higher while a penalty biome remains locked. Unlock the target biome to remove the curse.",biomes:Object.freeze(["The locked penalty biome selected by Multi-Prestige"])}),
]);

// Display-only fixtures for testing the Buff Display. They never enter gameplay state.
export const BUFF_SAMPLE_ITEMS = Object.freeze([
  Object.freeze({
    id: "sample-1", name: "Sample", icon: "✧", isSample: true,
    sampleMetric: "90%", sampleTimeLabel: "12s",
  }),
  Object.freeze({
    id: "sample-2", name: "Sample", icon: "◇", isSample: true,
    sampleMetric: "SAFE", sampleTimeLabel: "",
  }),
  Object.freeze({
    id: "sample-3", name: "Sample", icon: "◆", isSample: true,
    sampleMetric: "", sampleTimeLabel: "8s",
  }),
  Object.freeze({
    id: "sample-4", name: "Sample", icon: "✦", isSample: true,
    sampleMetric: "", sampleTimeLabel: "",
  }),
]);

export function getBuffDisplayItems(activeBuffs, includeSamples = false) {
  const active = Array.isArray(activeBuffs) ? activeBuffs : [];
  return includeSamples ? [...active, ...BUFF_SAMPLE_ITEMS] : [...active];
}

const CURSE_OF_REGRESSIONS_LEVELS = Object.freeze(["I", "II", "III", "IV"]);

export function getCurseOfRegressionsBuff(
  multiPrestigeCount,
  penaltyBiome,
  unlockedBiomeIds = new Set(),
  persistUntilEncyclopediaComplete = false,
) {
  if (!Number.isSafeInteger(multiPrestigeCount) || multiPrestigeCount < 2
    || !penaltyBiome || typeof penaltyBiome.id !== "string"
    || (!persistUntilEncyclopediaComplete && unlockedBiomeIds instanceof Set && unlockedBiomeIds.has(penaltyBiome.id))) {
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

export function getActiveBuffs(buffState, furnaceState, biomeId, curseOfRegressions = null, equippedPickIds = [], equippedArtifactIds = []) {
  const state = createBuffState(buffState);
  const warm = isFurnaceWorking(furnaceState);
  const hot = state.hotPenaltyPercent > 0;
  const permafrostPendantEquipped = equippedArtifactIds.includes("permafrost_pendant");
  const active = [];
  if (warm && !permafrostPendantEquipped) active.push(BUFF_DETAILS.warm);
  if (warm && hot && biomeId !== "tundra" && !permafrostPendantEquipped) active.push(BUFF_DETAILS.heat);
  if (state.freezingRemainingMs > 0 && (!warm || permafrostPendantEquipped)) active.push(BUFF_DETAILS.freezing);
  if (hot) active.push(BUFF_DETAILS.hot);
  if (state.suffocationAirPercent !== null && !equippedPickIds.includes("prismarine_pick")) active.push(BUFF_DETAILS.suffocation);
  if (state.peacefulRemainingMs > 0) active.push(BUFF_DETAILS.peaceful);
  if (curseOfRegressions) active.unshift(curseOfRegressions);
  return active;
}

export function getArtifactBuffCooldownMultiplier(buffState, furnaceState, biomeId) {
  return getActiveBuffs(buffState, furnaceState, biomeId).some(buff => buff.id === "peaceful") ? 0.75 : 1;
}

export function getMiningCooldownMs(buffState, furnaceState, equippedPickIds = [], equippedArtifactIds = []) {
  const active = getActiveBuffs(buffState, furnaceState, "plains", null, equippedPickIds, equippedArtifactIds);
  let cooldown = 0;
  if (active.some(buff => buff.id === "freezing") && !equippedPickIds.includes("sapphire_pick") && !equippedPickIds.includes("permafrost_pick")) cooldown += 250;
  if (active.some(buff => buff.id === "suffocation")) cooldown += 750;
  return cooldown;
}

export function getHotPenaltyPercent(buffState, furnaceState, biomeId = "plains") {
  const state = createBuffState(buffState);
  const maxPenalty = isFurnaceWorking(furnaceState) && biomeId !== "tundra" ? 90 : 45;
  return Math.min(maxPenalty, state.hotPenaltyPercent);
}

export const BUFF_DISPLAY_EXPANDED_DURATION_MS = 5_000;

/** Compact top-left value rendered on each active Buff tile. */
export function getBuffDisplayMetric(buffId, buffState, furnaceState, biomeId = "plains", curseMultiplier = 1) {
  const state = createBuffState(buffState);
  switch (buffId) {
    case "hot":
      return "-" + Math.round(getHotPenaltyPercent(state, furnaceState, biomeId)) + "%";
    case "suffocation":
      return Math.round(state.suffocationAirPercent ?? 100) + "%";
    case "curse-of-regressions":
      return "-25%";
    case "freezing":
      return "+0.25s";
    case "peaceful":
      return "-25%";
    case "heat":
      return "90%";
    case "warm":
      return "SAFE";
    default:
      return curseMultiplier > 1 ? "×" + curseMultiplier : "";
  }
}

/** Milliseconds until the current timed effect ends or its meter reaches safety. */
export function getBuffDisplayCountdownMs(buffId, buffState, biomeId = "plains") {
  const state = createBuffState(buffState);
  switch (buffId) {
    case "freezing":
      return state.freezingRemainingMs > 0 ? state.freezingRemainingMs : null;
    case "hot":
      if (state.hotPenaltyPercent <= 0) return null;
      if (biomeId === "desert" || biomeId === "lava_fields") return Infinity;
      return Math.ceil(state.hotPenaltyPercent * 1_000);
    case "suffocation":
      if (state.suffocationAirPercent === null) return null;
      return biomeId === "ocean"
        ? Math.ceil(state.suffocationAirPercent / 2.5 * 1_000)
        : Math.ceil((100 - state.suffocationAirPercent) / 4 * 1_000);
    case "peaceful":
      return state.peacefulRemainingMs > 0 ? state.peacefulRemainingMs : null;
    default:
      return null;
  }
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
  equippedArtifactIds = [],
} = {}) {
  if (!Number.isFinite(elapsedMs) || elapsedMs < 0) {
    throw new RangeError("Elapsed Buff time must be a non-negative number.");
  }
  const state = createBuffState(buffState);
  const elapsedSeconds = elapsedMs / 1000;
  const warm = isFurnaceWorking(furnaceState);
  const isHotBiome = biomeId === "desert" || biomeId === "lava_fields";
  const next = { ...state };

  if (equippedArtifactIds.includes("permafrost_pendant")) {
    next.freezingRemainingMs = BUFF_DURATION_MS.freezing;
  } else if (warm) {
    next.freezingRemainingMs = 0;
  } else if (equippedPickIds.includes("sapphire_pick") || equippedPickIds.includes("permafrost_pick")) {
    next.freezingRemainingMs = state.freezingRemainingMs;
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
  if (state.hotPenaltyPercent <= 0) return { success: false, state };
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
