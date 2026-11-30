import { test } from "node:test";
import assert from "node:assert/strict";
import { moveWorldItemsTowardMatching, WORLD_ITEM_MERGE_RADIUS } from "../src/world-item-physics.js";

const items = [
  { instanceId: 1, itemId: "grass" },
  { instanceId: 2, itemId: "grass" },
  { instanceId: 3, itemId: "stone" },
];

test("matching items inside magnet range move slowly toward each other", () => {
  const positions = {
    1: { x: 100, y: 100 },
    2: { x: 270, y: 100 },
    3: { x: 180, y: 100 },
  };
  const moved = moveWorldItemsTowardMatching(items, positions, 0.25);
  assert.ok(moved[1].x > positions[1].x);
  assert.ok(moved[2].x < positions[2].x);
  assert.equal(moved[1].y, 100);
  assert.equal(moved[2].y, 100);
  assert.equal(moved[3], undefined);
  assert.ok(Math.abs(moved[1].x - 100 - 10.5) < 0.001);
});

test("magnet moves nearly touching items safely inside the merge radius", () => {
  const positions = { 1: { x: 0, y: 0 }, 2: { x: 60, y: 0 } };
  const moved = moveWorldItemsTowardMatching(items.slice(0, 2), positions, 0.25);
  assert.ok(moved[1].x > 0);
  assert.ok(moved[2].x < 60);
  assert.ok(moved[2].x - moved[1].x < WORLD_ITEM_MERGE_RADIUS);
});

test("items outside magnet range or already inside merge range do not move", () => {
  const positions = {
    1: { x: 0, y: 0 },
    2: { x: 1000, y: 0 },
    3: { x: 20, y: 0 },
  };
  const moved = moveWorldItemsTowardMatching(items, positions, 0.25);
  assert.deepEqual(moved, {});
  assert.ok(WORLD_ITEM_MERGE_RADIUS > 0);
});

test("magnet respects excluded dragged items and unique item types", () => {
  const moved = moveWorldItemsTowardMatching(
    [{ instanceId: 1, itemId: "tool" }, { instanceId: 2, itemId: "tool" }],
    { 1: { x: 0, y: 0 }, 2: { x: 120, y: 0 } },
    1,
    { excludedIds: [1], uniqueIds: ["tool"] },
  );
  assert.deepEqual(moved, {});
});

test("magnet does not move anything for zero or invalid elapsed time", () => {
  const positions = { 1: { x: 0, y: 0 }, 2: { x: 120, y: 0 } };
  assert.deepEqual(moveWorldItemsTowardMatching(items.slice(0, 2), positions, 0), {});
  assert.deepEqual(moveWorldItemsTowardMatching(items.slice(0, 2), positions, Number.NaN), {});
});


test("Rock Hopper collects items in their final ten seconds and transformed items immediately", async () => {
  const { getRockHopperPickupIds, ROCK_HOPPER_PICKUP_WINDOW_MS } = await import("../src/world-item-physics.js");
  const now = 50_000;
  const entries = [
    { instanceId: 1, itemId: "wood_scrap", expiresAt: now + 1 },
    { instanceId: 2, itemId: "grass", expiresAt: now + ROCK_HOPPER_PICKUP_WINDOW_MS },
    { instanceId: 3, itemId: "stone", expiresAt: now + ROCK_HOPPER_PICKUP_WINDOW_MS + 1 },
    { instanceId: 4, itemId: "water", expiresAt: now + 30_000 },
    { instanceId: 5, itemId: "coal", expiresAt: now - 1 },
  ];
  assert.deepEqual(getRockHopperPickupIds(entries, now, { transformedIds: [4] }), [1,2,4]);
  assert.deepEqual(getRockHopperPickupIds(entries, now, { transformedIds: [4], excludedIds: [1] }), [2,4]);
});

