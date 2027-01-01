import test from "node:test";
import assert from "node:assert/strict";
import {
  STARTING_IC,
  DUPLICATE_COST,
  DUPLICATE_AMOUNT,
  IC_BALANCE_NORMALIZATION_THRESHOLD,
  NORMALIZED_IC_BALANCE,
  getDuplicateCost,
  normalizeCatalystBalance,
  duplicateItem,
} from "../src/economy.js";
import { createInventoryState, getInventoryCount } from "../src/inventory-state.js";

test("Infinity Catalyst starts at 150 and normalizes legacy balances above 80 million", () => {
  assert.equal(STARTING_IC, 150);
  assert.equal(DUPLICATE_COST, 1);
  assert.equal(DUPLICATE_AMOUNT, 10);
  assert.equal(IC_BALANCE_NORMALIZATION_THRESHOLD, 80_000_000);
  assert.equal(NORMALIZED_IC_BALANCE, 9_999);
  assert.equal(normalizeCatalystBalance(150), 150);
  assert.equal(normalizeCatalystBalance(80_000_000), 80_000_000);
  assert.equal(normalizeCatalystBalance(80_000_001), 9_999);
  assert.equal(normalizeCatalystBalance(100_000_000), 9_999);
  assert.equal(normalizeCatalystBalance(Number.MAX_SAFE_INTEGER + 10), 9_999);
  assert.equal(normalizeCatalystBalance(-1), 150);
});

test("Duplicate IC cost increases by source biome and unknown biomes use the highest cost", () => {
  assert.deepEqual(
    ["plains", "tundra", "cave", "deep_caverns", "desert", "jungle", "ocean", "lava_fields"].map(getDuplicateCost),
    [1, 2, 3, 4, 5, 6, 7, 8],
  );
  assert.equal(getDuplicateCost("future_biome"), 8);
  assert.equal(getDuplicateCost("__proto__"), 8);
  assert.equal(getDuplicateCost(), 1);
});

test("duplicate consumes 1 Plains IC and grants 10 items when a prototype exists", () => {
  const state = createInventoryState([{ id: "item_grass", count: 1 }]);
  const result = duplicateItem(STARTING_IC, state, "item_grass", "plains");
  assert.equal(result.success, true);
  assert.equal(result.balance, 149);
  assert.equal(result.amount, 10);
  assert.equal(result.cost, 1);
  assert.equal(getInventoryCount(result.inventoryState, "item_grass"), 11);
  assert.equal(getInventoryCount(state, "item_grass"), 1);
});

test("Tundra duplicate consumes 2 IC and grants 10 items", () => {
  const state = createInventoryState([{ id: "sweet_berry", count: 1 }]);
  const result = duplicateItem(2, state, "sweet_berry", "tundra");
  assert.equal(result.success, true);
  assert.equal(result.balance, 0);
  assert.equal(result.cost, 2);
  assert.equal(getInventoryCount(result.inventoryState, "sweet_berry"), 11);
});

test("duplicate is blocked without an owned prototype and does not charge IC", () => {
  const state = createInventoryState([{ id: "item_grass", count: 0 }]);
  const result = duplicateItem(STARTING_IC, state, "item_grass", "plains");
  assert.equal(result.success, false);
  assert.equal(result.reason, "missing-prototype");
  assert.equal(result.balance, STARTING_IC);
  assert.equal(getInventoryCount(result.inventoryState, "item_grass"), 0);
});

test("duplicate is blocked when IC is insufficient for the source biome", () => {
  const state = createInventoryState([{ id: "sweet_berry", count: 1 }]);
  const result = duplicateItem(1, state, "sweet_berry", "tundra");
  assert.equal(result.success, false);
  assert.equal(result.reason, "insufficient-ic");
  assert.equal(result.cost, 2);
  assert.equal(getInventoryCount(result.inventoryState, "sweet_berry"), 1);
});

test("unknown item IDs cannot be duplicated", () => {
  const result = duplicateItem(STARTING_IC, createInventoryState([]), "unknown");
  assert.equal(result.success, false);
  assert.equal(result.reason, "unknown-item");
});

test("the same duplicate economy supports liquid prototypes", () => {
  const state = createInventoryState([{ id: "water", count: 2 }]);
  const result = duplicateItem(5, state, "water");
  assert.equal(result.success, true);
  assert.equal(result.balance, 4);
  assert.equal(result.amount, 10);
  assert.equal(getInventoryCount(result.inventoryState, "water"), 12);
});
