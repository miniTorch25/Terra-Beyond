export const STARTING_IC = 150;
export const DUPLICATE_COST = 1;
export const DUPLICATE_AMOUNT = 10;
export const IC_BALANCE_NORMALIZATION_THRESHOLD = 80_000_000;
export const NORMALIZED_IC_BALANCE = 9_999;

const DUPLICATE_COST_BY_BIOME = Object.freeze({
  plains: 1,
  tundra: 2,
  cave: 3,
  deep_caverns: 4,
  desert: 5,
  jungle: 6,
  ocean: 7,
  lava_fields: 8,
});

export function getDuplicateCost(biomeId = "plains") {
  return Object.hasOwn(DUPLICATE_COST_BY_BIOME, biomeId) ? DUPLICATE_COST_BY_BIOME[biomeId] : 8;
}

export function normalizeCatalystBalance(balance) {
  const validBalance = Number.isFinite(balance) && Number.isInteger(balance) && balance >= 0
    ? balance
    : STARTING_IC;
  return validBalance > IC_BALANCE_NORMALIZATION_THRESHOLD
    ? NORMALIZED_IC_BALANCE
    : validBalance;
}

export function duplicateItem(balance, inventoryState, itemId, biomeId = "plains") {
  if (!Object.hasOwn(inventoryState.counts, itemId)) {
    return { success: false, reason: "unknown-item", balance, inventoryState };
  }
  const owned = Math.max(0, Math.floor(inventoryState.counts[itemId] ?? 0));
  if (owned < 1) {
    return { success: false, reason: "missing-prototype", balance, inventoryState };
  }
  const cost = getDuplicateCost(biomeId);
  if (!Number.isSafeInteger(balance) || balance < cost) {
    return { success: false, reason: "insufficient-ic", balance, inventoryState, cost };
  }
  return {
    success: true,
    balance: balance - cost,
    inventoryState: {
      ...inventoryState,
      counts: {
        ...inventoryState.counts,
        [itemId]: owned + DUPLICATE_AMOUNT,
      },
    },
    amount: DUPLICATE_AMOUNT,
    cost,
  };
}
