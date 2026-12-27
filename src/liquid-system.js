export const LIQUID_SOURCE_PERCENTAGES = Object.freeze({
  plains: 10,
  plains_river: 25,
  tundra: 35,
  jungle: null,
  ocean: 101,
  lava_fields: 20,
});

export const LIQUID_SOURCE_TYPES = Object.freeze({
  plains: "water",
  plains_river: "water",
  tundra: "cold_water",
  jungle: null,
  ocean: "seawater",
  lava_fields: "slag",
});

export function getLiquidSourceType(biomeId, subBiomeId = null) {
  if (biomeId === "jungle") return null;
  if (subBiomeId === "plains_river") return LIQUID_SOURCE_TYPES.plains_river;
  return LIQUID_SOURCE_TYPES[biomeId] ?? null;
}

export function getLiquidSourceDisplayHeight(configuredHeight, sourcePercent) {
  const height = Number.isFinite(configuredHeight) ? Math.max(0, configuredHeight) : 0;
  const percent = Number.isFinite(sourcePercent) ? Math.max(0, Math.min(100, sourcePercent)) : 0;
  return height * percent / 100;
}

/**
 * Returns the full configured area that a liquid source can occupy.
 * This deliberately ignores the remaining liquid percentage so the
 * interaction target does not shrink as the source is collected.
 */
export function getLiquidSourceCoverageBounds(stageRect, configuredHeight, offsetPercent = 0) {
  const left = Number(stageRect?.left);
  const top = Number(stageRect?.top);
  const width = Number(stageRect?.width);
  const stageHeight = Number(stageRect?.height);
  if (![left, top, width, stageHeight].every(Number.isFinite) || width <= 0 || stageHeight <= 0) {
    return null;
  }

  const heightPercent = Number.isFinite(configuredHeight)
    ? Math.max(0, Math.min(100, configuredHeight))
    : 0;
  const offset = Number.isFinite(offsetPercent) ? offsetPercent : 0;
  const bottom = top + stageHeight - stageHeight * offset / 100;
  const coverageHeight = stageHeight * heightPercent / 100;
  if (coverageHeight <= 0) return null;

  return {
    left,
    right: left + width,
    top: bottom - coverageHeight,
    bottom,
  };
}

export function isPointWithinLiquidSourceArea(x, y, stageRect, configuredHeight, offsetPercent = 0) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
  const bounds = getLiquidSourceCoverageBounds(stageRect, configuredHeight, offsetPercent);
  return Boolean(bounds
    && x >= bounds.left && x <= bounds.right
    && y >= bounds.top && y <= bounds.bottom);
}

export function getLiquidSourcePercent(biomeId, subBiomeId = null) {
  if (biomeId === "jungle") return null;
  if (subBiomeId === "plains_river") return LIQUID_SOURCE_PERCENTAGES.plains_river;
  return LIQUID_SOURCE_PERCENTAGES[biomeId] ?? null;
}

export const WATER_PUDDLE_CHANCES = Object.freeze({
  plains: Object.freeze({ grass: 0.25 }),
  tundra: Object.freeze({ ice_block: 0.4 }),
  plains_river: Object.freeze({ grass: 0.75, sugar_cane_crops: 0.75, clay: 0.75, cobblestone: 0.75 }),
  ocean: Object.freeze({
    sea_sand_block: 1, sea_rock_block: 1, budding_prismarine_crystal: 1,
    cobalt_ore: 1, chromium_ore: 1, sodium_ore: 1, aquamarine_ore: 1,
  }),
  lava_fields: Object.freeze({
    tuff_block: 0.25, rose_quartz_block: 0.25, brimstone_block: 0.25, cinnabar_ore: 0.25, obsidian_block: 0.25,
  }),
});

export function getWaterPuddleType(block, biomeId, random = Math.random, subBiomeId = null) {
  if (typeof random !== "function") throw new TypeError("Random source must be a function.");
  const chance = subBiomeId === "plains_river"
    ? (biomeId === "plains" ? WATER_PUDDLE_CHANCES.plains_river?.[block?.id] ?? 0 : 0)
    : WATER_PUDDLE_CHANCES[biomeId]?.[block?.id] ?? 0;
  return chance > 0 && random() < chance ? getLiquidSourceType(biomeId, subBiomeId) : null;
}

function failExtraction(state) {
  return {
    success: false,
    state: state ? { ...state } : state,
    itemId: null,
    amount: 0,
    percentTaken: 0,
    remainingPercent: Number.isFinite(state?.waterSourcePercent) ? state.waterSourcePercent : 0,
  };
}

function rollLiquidItems(random, units) {
  let amount = 0;
  for (let index = 0; index < units; index += 1) {
    const value = Math.max(0, Math.min(0.999999999, Number(random()) || 0));
    amount += Math.floor(value * 5) + 1;
  }
  return amount;
}

export function applyLiquidYieldMultiplier(amount, multiplier = 1) {
  const safeAmount = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  const safeMultiplier = Number.isFinite(multiplier) ? Math.max(0, multiplier) : 1;
  return Math.ceil(safeAmount * safeMultiplier);
}

export function extractLiquidSource(state, requestedPercent, random = Math.random) {
  if (typeof random !== "function") throw new TypeError("Random source must be a function.");
  if (!Number.isFinite(requestedPercent) || requestedPercent <= 0) {
    throw new RangeError("Requested extraction percentage must be positive.");
  }
  if (state?.waterPuddle !== true) return failExtraction(state);

  // Older in-memory callers without a saved percentage are treated as a full source.
  const rawPercent = Number.isFinite(state.waterSourcePercent) ? state.waterSourcePercent : 100;
  const sourcePercent = rawPercent === 101 ? 101 : Math.max(0, Math.min(100, rawPercent));
  if (sourcePercent <= 0) return failExtraction(state);

  const percentTaken = sourcePercent === 101 ? requestedPercent : Math.min(sourcePercent, requestedPercent);
  const extractionUnits = Math.max(1, Math.ceil(percentTaken / 10));
  const amount = rollLiquidItems(random, extractionUnits);
  const remainingPercent = sourcePercent === 101 ? 101 : Math.max(0, sourcePercent - percentTaken);
  const stillActive = remainingPercent > 0;

  return {
    success: true,
    state: {
      ...state,
      waterPuddle: stillActive,
      waterPuddleType: stillActive ? (["water", "cold_water", "seawater", "slag"].includes(state.waterPuddleType) ? state.waterPuddleType : "water") : null,
      waterSourcePercent: remainingPercent,
    },
    itemId: ["water", "cold_water", "seawater", "slag"].includes(state.waterPuddleType) ? state.waterPuddleType : "water",
    amount,
    percentTaken,
    remainingPercent,
    extractionUnits,
  };
}

export function useOmnidrawSyringe(state, itemId, random = Math.random, requestedPercent = 30) {
  if (typeof random !== "function") throw new TypeError("Random source must be a function.");
  if (itemId !== "omnidraw_syringe") return { ...failExtraction(state), blockConsumed: false };

  // Jungle Spike Traps provide liquid directly from the block, not from a percentage source.
  if (state?.block?.id === "spike_trap_block") {
    return {
      success: true,
      state: { ...state, waterPuddle: false, waterPuddleType: null, waterSourcePercent: 0 },
      itemId: null,
      amount: 0,
      percentTaken: 0,
      remainingPercent: 0,
      blockConsumed: true,
      drops: [
        { itemId: "liquid_poison", amount: Math.floor(Math.max(0, Math.min(0.999999999, Number(random()) || 0)) * 5) + 1 },
        { itemId: "raw_iron", amount: 1 },
      ],
    };
  }

  return extractLiquidSource(state, requestedPercent, random);
}

export function useWoodBucket(state, random = Math.random, requestedPercent = 10) {
  if (typeof random !== "function") throw new TypeError("Random source must be a function.");

  // The Jungle Spike Trap is dismantled directly; it is not a percentage-based source.
  if (state?.block?.id === "spike_trap_block") {
    const roll = Math.max(0, Math.min(0.999999999, Number(random()) || 0));
    const amount = Math.floor(roll * 5) + 1;
    return {
      success: true,
      state: { ...state, waterPuddle: false, waterPuddleType: null, waterSourcePercent: 0 },
      itemId: null,
      amount: 0,
      percentTaken: 0,
      remainingPercent: 0,
      blockConsumed: true,
      drops: [
        { itemId: "liquid_poison", amount },
        { itemId: "raw_iron", amount: 1 },
      ],
    };
  }

  return extractLiquidSource(state, requestedPercent, random);
}

export const WATER_COOLING_TIME = 10_000;

export function coolPlacedWater(entry, now, biomeId) {
  if (!entry || entry.itemId !== "water" || !Number.isFinite(entry.placedAt)
    || now - entry.placedAt < WATER_COOLING_TIME || entry.placedBiomeId !== "tundra" || biomeId !== "tundra") {
    return entry;
  }
  const { placedAt, placedBiomeId, ...rest } = entry;
  return { ...rest, itemId: "cold_water" };
}
