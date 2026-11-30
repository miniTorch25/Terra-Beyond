import test from "node:test";
import assert from "node:assert/strict";
import { coolPlacedWater, useOmnidrawSyringe, WATER_COOLING_TIME } from "../src/liquid-system.js";

test("Omnidraw Syringe extracts 1 to 9 ordinary Water from a Plains pool", () => {
  for (const [roll, expected] of [[0,1],[0.22,2],[0.5,5],[0.999,9]]) {
    const result = useOmnidrawSyringe({ waterPuddle: true, waterPuddleType: "water" }, "omnidraw_syringe", () => roll);
    assert.equal(result.success, true);
    assert.equal(result.itemId, "water");
    assert.equal(result.amount, expected);
    assert.equal(result.state.waterPuddle, false);
    assert.equal(result.state.waterPuddleType, null);
  }
});

test("Omnidraw Syringe extracts Cold Water from a Tundra pool", () => {
  const result = useOmnidrawSyringe({ waterPuddle: true, waterPuddleType: "cold_water" }, "omnidraw_syringe", () => 0.4);
  assert.equal(result.success, true);
  assert.equal(result.itemId, "cold_water");
  assert.equal(result.amount, 4);
});

test("Omnidraw Syringe cannot extract from an absent pool or another item", () => {
  assert.equal(useOmnidrawSyringe({ waterPuddle: false }, "omnidraw_syringe").success, false);
  assert.equal(useOmnidrawSyringe({ waterPuddle: true }, "other_item").success, false);
});

test("placed Water changes to Cold Water after ten seconds in Tundra", () => {
  const entry = { instanceId: 1, itemId: "water", stackCount: 1, placedAt: 1000, placedBiomeId: "tundra" };
  assert.equal(coolPlacedWater(entry, 1000 + WATER_COOLING_TIME - 1, "tundra"), entry);
  const cooled = coolPlacedWater(entry, 1000 + WATER_COOLING_TIME, "tundra");
  assert.equal(cooled.itemId, "cold_water");
  assert.equal("placedAt" in cooled, false);
  assert.equal("placedBiomeId" in cooled, false);
});

test("placed Water does not freeze outside Tundra", () => {
  const entry = { itemId: "water", placedAt: 1000, placedBiomeId: "plains" };
  assert.equal(coolPlacedWater(entry, 20_000, "plains"), entry);
  assert.equal(coolPlacedWater({ ...entry, placedBiomeId: "tundra" }, 20_000, "plains").itemId, "water");
});


test("the same Omnidraw Syringe can extract from multiple separate pools", () => {
  const first = useOmnidrawSyringe(
    { waterPuddle: true, waterPuddleType: "cold_water" },
    "omnidraw_syringe",
    () => 0.5,
  );
  assert.equal(first.success, true);
  assert.equal(first.amount, 5);
  const second = useOmnidrawSyringe(
    { ...first.state, waterPuddle: true, waterPuddleType: "water" },
    "omnidraw_syringe",
    () => 0.5,
  );
  assert.equal(second.success, true);
  assert.equal(second.itemId, "water");
  assert.equal(second.amount, 5);
  assert.equal(second.state.waterPuddle, false);
});

 
test("Omnidraw Syringe extracts Liquid Poison and Raw Iron from a Jungle Spike Trap Block", () => {
  const trap = { block: { id: "spike_trap_block" }, hp: 1458, waterPuddle: false, waterPuddleType: null };
  const result = useOmnidrawSyringe(trap, "omnidraw_syringe", () => 0.5);
  assert.equal(result.success, true);
  assert.equal(result.blockConsumed, true);
  assert.deepEqual(result.drops, [
    { itemId: "liquid_poison", amount: 1 },
    { itemId: "raw_iron", amount: 1 },
  ]);
  assert.equal(result.state.block.id, "spike_trap_block");
  assert.equal(result.state.waterPuddle, false);
});


test("Wood Bucket extracts one to four units from Water or Cold Water sources", async () => {
  const { useWoodBucket } = await import("../src/liquid-system.js");
  for (const [roll, expected] of [[0,1],[0.25,2],[0.5,3],[0.999,4]]) {
    const result = useWoodBucket({ waterPuddle: true, waterPuddleType: "water" }, () => roll);
    assert.equal(result.success, true);
    assert.equal(result.itemId, "water");
    assert.equal(result.amount, expected);
    assert.equal(result.state.waterPuddle, false);
  }
  const cold = useWoodBucket({ waterPuddle: true, waterPuddleType: "cold_water" }, () => 0.75);
  assert.equal(cold.itemId, "cold_water");
  assert.equal(cold.amount, 4);
});

test("Wood Bucket does not consume or change an absent liquid source", async () => {
  const { useWoodBucket } = await import("../src/liquid-system.js");
  const source = { waterPuddle: false, waterPuddleType: null };
  const result = useWoodBucket(source, () => 0.5);
  assert.equal(result.success, false);
  assert.deepEqual(result.state, source);
  assert.equal(result.amount, 0);
});


test("Wood Bucket can dismantle a Spike Trap and collect one to four Liquid Poison plus Raw Iron", async () => {
  const { useWoodBucket } = await import("../src/liquid-system.js");
  const trap = { block: { id: "spike_trap_block" }, hp: 1458, waterPuddle: false, waterPuddleType: null };
  const result = useWoodBucket(trap, () => 0.5);
  assert.equal(result.success, true);
  assert.equal(result.blockConsumed, true);
  assert.deepEqual(result.drops, [
    { itemId: "liquid_poison", amount: 3 },
    { itemId: "raw_iron", amount: 1 },
  ]);
  assert.equal(result.state.waterPuddle, false);
});
