export const WATER_PUDDLE_CHANCES = Object.freeze({
  plains: Object.freeze({ grass: 0.25 }),
  tundra: Object.freeze({ ice_block: 0.4 }),
});

export function getWaterPuddleType(block, biomeId, random = Math.random) {
  if (typeof random !== "function") throw new TypeError("Random source must be a function.");
  const chance = WATER_PUDDLE_CHANCES[biomeId]?.[block?.id] ?? 0;
  return chance > 0 && random() < chance ? (biomeId === "tundra" ? "cold_water" : "water") : null;
}

export function useOmnidrawSyringe(state, itemId, random = Math.random) {
  if (typeof random !== "function") throw new TypeError("Random source must be a function.");
  if (itemId !== "omnidraw_syringe" || state?.waterPuddle !== true) {
    return { success: false, state: state ? { ...state } : state, itemId: null, amount: 0 };
  }
  const amount = Math.floor(Math.min(0.999999999, Math.max(0, random())) * 9) + 1;
  const liquidItemId = state.waterPuddleType === "cold_water" ? "cold_water" : "water";
  return {
    success: true,
    state: { ...state, waterPuddle: false, waterPuddleType: null },
    itemId: liquidItemId,
    amount,
  };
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
