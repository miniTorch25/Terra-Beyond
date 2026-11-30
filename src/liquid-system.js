export const WATER_PUDDLE_CHANCES = Object.freeze({
  plains: Object.freeze({ grass: 0.25 }),
  tundra: Object.freeze({ ice_block: 0.4 }),
  plains_river: Object.freeze({ grass: 0.75, cobblestone: 0.75, emerald_ore: 0.75 }),
});

export function getWaterPuddleType(block, biomeId, random = Math.random, subBiomeId = null) {
  if (typeof random !== "function") throw new TypeError("Random source must be a function.");
  const chance = subBiomeId === "plains_river"
    ? (biomeId === "plains" ? WATER_PUDDLE_CHANCES.plains_river?.[block?.id] ?? 0 : 0)
    : WATER_PUDDLE_CHANCES[biomeId]?.[block?.id] ?? 0;
  return chance > 0 && random() < chance ? (biomeId === "tundra" ? "cold_water" : "water") : null;
}

export function useOmnidrawSyringe(state, itemId, random = Math.random) {
  if (typeof random !== "function") throw new TypeError("Random source must be a function.");
  if (itemId !== "omnidraw_syringe") {
    return { success: false, state: state ? { ...state } : state, itemId: null, amount: 0 };
  }

  // A Spike Trap is harvested as a fixed two-item drop and is removed by the caller.
  if (state?.block?.id === "spike_trap_block") {
    return {
      success: true,
      state: { ...state, waterPuddle: false, waterPuddleType: null },
      itemId: null,
      amount: 0,
      blockConsumed: true,
      drops: [
        { itemId: "liquid_poison", amount: 1 },
        { itemId: "raw_iron", amount: 1 },
      ],
    };
  }

  if (state?.waterPuddle !== true) {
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

export function useWoodBucket(state, random = Math.random) {
  if (typeof random !== "function") throw new TypeError("Random source must be a function.");
  const roll = Math.max(0, Math.min(0.999999999, Number(random()) || 0));
  const amount = Math.floor(roll * 4) + 1;

  // Like the Omnidraw Syringe, the bucket can also dismantle a Jungle Spike Trap.
  if (state?.block?.id === "spike_trap_block") {
    return {
      success: true,
      state: { ...state, waterPuddle: false, waterPuddleType: null },
      itemId: null,
      amount: 0,
      blockConsumed: true,
      drops: [
        { itemId: "liquid_poison", amount },
        { itemId: "raw_iron", amount: 1 },
      ],
    };
  }

  if (state?.waterPuddle !== true) {
    return { success: false, state: state ? { ...state } : state, itemId: null, amount: 0 };
  }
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
