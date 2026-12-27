import test from "node:test";
import assert from "node:assert/strict";
import {
  coolPlacedWater, extractLiquidSource, getLiquidSourceCoverageBounds, getLiquidSourceDisplayHeight,
  getLiquidSourcePercent, getLiquidSourceType, isPointWithinLiquidSourceArea,
  getWaterPuddleType, useOmnidrawSyringe, useWoodBucket, applyLiquidYieldMultiplier, WATER_COOLING_TIME,
} from "../src/liquid-system.js";

test("liquid source display height scales with remaining percentage", () => {
  assert.equal(getLiquidSourceDisplayHeight(48, 100), 48);
  assert.equal(getLiquidSourceDisplayHeight(48, 50), 24);
  assert.equal(getLiquidSourceDisplayHeight(48, 10), 4.8);
  assert.equal(getLiquidSourceDisplayHeight(48, 0), 0);
  assert.equal(getLiquidSourceDisplayHeight(48, 101), 48);
  assert.equal(getLiquidSourceDisplayHeight(48, null), 0);
});

test("liquid source interaction area keeps its full configured bounds as liquid is collected", () => {
  const stage = { left: 10, top: 20, width: 200, height: 100 };
  assert.deepEqual(getLiquidSourceCoverageBounds(stage, 48, 0), {
    left: 10, right: 210, top: 72, bottom: 120,
  });
  assert.equal(isPointWithinLiquidSourceArea(110, 96, stage, 48, 0), true);
  assert.equal(isPointWithinLiquidSourceArea(110, 71.99, stage, 48, 0), false);
  assert.equal(isPointWithinLiquidSourceArea(9.99, 96, stage, 48, 0), false);

  assert.deepEqual(getLiquidSourceCoverageBounds(stage, 48, 15), {
    left: 10, right: 210, top: 57, bottom: 105,
  });
  assert.equal(isPointWithinLiquidSourceArea(110, 80, stage, 48, 15), true);
  assert.equal(isPointWithinLiquidSourceArea(110, 110, stage, 48, 15), false);
  assert.equal(getLiquidSourceCoverageBounds(stage, 0, 0), null);
});

test("biome defaults define source amounts and liquid types", () => {
  assert.equal(getLiquidSourcePercent("plains"), 10);
  assert.equal(getLiquidSourcePercent("plains", "plains_river"), 25);
  assert.equal(getLiquidSourcePercent("tundra"), 35);
  assert.equal(getLiquidSourcePercent("jungle"), null);
  assert.equal(getLiquidSourcePercent("ocean"), 101);
  assert.equal(getLiquidSourcePercent("lava_fields"), 20);
  assert.equal(getLiquidSourceType("plains"), "water");
  assert.equal(getLiquidSourceType("plains", "plains_river"), "water");
  assert.equal(getLiquidSourceType("tundra"), "cold_water");
  assert.equal(getLiquidSourceType("jungle"), null);
  assert.equal(getLiquidSourceType("ocean"), "seawater");
  assert.equal(getLiquidSourceType("lava_fields"), "slag");
});

test("every Ocean block generates the unlimited Seawater liquid source", () => {
  for (const id of ["sea_sand_block","sea_rock_block","budding_prismarine_crystal","cobalt_ore","chromium_ore","sodium_ore","aquamarine_ore"]) {
    assert.equal(getWaterPuddleType({id}, "ocean", () => 0), "seawater");
  }
  const result = useWoodBucket({waterPuddle:true,waterPuddleType:"seawater",waterSourcePercent:101}, () => 0.5);
  assert.equal(result.success, true);
  assert.equal(result.itemId, "seawater");
  assert.equal(result.state.waterPuddleType, "seawater");
  assert.equal(result.state.waterSourcePercent, 101);
});


test("every Volcano block has a 25 percent chance to spawn Slag at 20 percent source level", () => {
  const blocks = [
    "tuff_block", "rose_quartz_block", "brimstone_block", "cinnabar_ore", "obsidian_block",
  ];
  for (const id of blocks) {
    assert.equal(getWaterPuddleType({ id }, "lava_fields", () => 0.249), "slag", id);
    assert.equal(getWaterPuddleType({ id }, "lava_fields", () => 0.25), null, id);
  }
  assert.equal(getLiquidSourcePercent("lava_fields"), 20);
});

test("Omnidraw Syringe takes 30 percent as three ten-percent portions", () => {
  const rolls = [0, 0.2, 0.999]; let index = 0;
  const result = useOmnidrawSyringe({ waterPuddle: true, waterPuddleType: "water", waterSourcePercent: 35 }, "omnidraw_syringe", () => rolls[index++]);
  assert.equal(result.success, true); assert.equal(result.itemId, "water"); assert.equal(result.amount, 8);
  assert.equal(result.percentTaken, 30); assert.equal(result.remainingPercent, 5); assert.equal(result.extractionUnits, 3);
  assert.equal(result.state.waterPuddle, true); assert.equal(result.state.waterSourcePercent, 5);
});

test("Omnidraw Syringe extracts Cold Water from Tundra", () => {
  const result = useOmnidrawSyringe({ waterPuddle: true, waterPuddleType: "cold_water", waterSourcePercent: 35 }, "omnidraw_syringe", () => 0.5);
  assert.equal(result.success, true); assert.equal(result.itemId, "cold_water"); assert.equal(result.amount, 9);
  assert.equal(result.state.waterSourcePercent, 5);
});

test("Wood Bucket takes one ten-percent portion and yields one to five items", () => {
  for (const [roll, expected] of [[0, 1], [0.25, 2], [0.5, 3], [0.999, 5]]) {
    const result = useWoodBucket({ waterPuddle: true, waterPuddleType: "water", waterSourcePercent: 25 }, () => roll);
    assert.equal(result.success, true); assert.equal(result.itemId, "water"); assert.equal(result.amount, expected);
    assert.equal(result.percentTaken, 10); assert.equal(result.remainingPercent, 15); assert.equal(result.state.waterPuddle, true);
  }
});

test("a source with only five percent remaining can still be collected once", () => {
  const result = useWoodBucket({ waterPuddle: true, waterPuddleType: "cold_water", waterSourcePercent: 5 }, () => 0.999);
  assert.equal(result.success, true); assert.equal(result.percentTaken, 5); assert.equal(result.amount, 5);
  assert.equal(result.state.waterPuddle, false); assert.equal(result.state.waterSourcePercent, 0);
  assert.equal(result.state.waterPuddleType, null); assert.equal(useWoodBucket(result.state, () => 0).success, false);
});

test("101-percent sources never lose their amount and stay active", () => {
  const source = { waterPuddle: true, waterPuddleType: "water", waterSourcePercent: 101 };
  const bucket = useWoodBucket(source, () => 0);
  assert.equal(bucket.success, true); assert.equal(bucket.amount, 1); assert.equal(bucket.state.waterPuddle, true); assert.equal(bucket.state.waterSourcePercent, 101);
  const syringe = useOmnidrawSyringe(source, "omnidraw_syringe", () => 0);
  assert.equal(syringe.success, true); assert.equal(syringe.amount, 3); assert.equal(syringe.percentTaken, 30); assert.equal(syringe.state.waterSourcePercent, 101);
});

test("empty and absent sources cannot be extracted", () => {
  assert.equal(extractLiquidSource({ waterPuddle: false, waterSourcePercent: 0 }, 10).success, false);
  const empty = { waterPuddle: true, waterPuddleType: "water", waterSourcePercent: 0 };
  assert.equal(extractLiquidSource(empty, 10).success, false);
  assert.deepEqual(extractLiquidSource(empty, 10).state, empty);
  assert.equal(useOmnidrawSyringe(empty, "other_item").success, false);
});

test("a missing legacy percentage is interpreted as a full finite source", () => {
  const result = useWoodBucket({ waterPuddle: true, waterPuddleType: "water" }, () => 0);
  assert.equal(result.success, true); assert.equal(result.remainingPercent, 90);
});

test("the same source can be collected repeatedly until it is empty", () => {
  const first = useOmnidrawSyringe({ waterPuddle: true, waterPuddleType: "water", waterSourcePercent: 35 }, "omnidraw_syringe", () => 0);
  assert.equal(first.remainingPercent, 5);
  const second = useWoodBucket(first.state, () => 0.5);
  assert.equal(second.success, true); assert.equal(second.remainingPercent, 0); assert.equal(second.state.waterPuddle, false);
});

test("Omnidraw Syringe can dismantle a Jungle Spike Trap and collect one to five Liquid Poison", () => {
  const trap = { block: { id: "spike_trap_block" }, hp: 1458, waterPuddle: false, waterPuddleType: null };
  for (const [roll, expected] of [[0, 1], [0.5, 3], [0.999, 5]]) {
    const result = useOmnidrawSyringe(trap, "omnidraw_syringe", () => roll);
    assert.equal(result.success, true); assert.equal(result.blockConsumed, true);
    assert.deepEqual(result.drops, [{ itemId: "liquid_poison", amount: expected }, { itemId: "raw_iron", amount: 1 }]);
  }
});

test("Wood Bucket can dismantle a Jungle Spike Trap and collect one to five Liquid Poison", () => {
  const trap = { block: { id: "spike_trap_block" }, hp: 1458, waterPuddle: false, waterPuddleType: null };
  const result = useWoodBucket(trap, () => 0.999);
  assert.equal(result.success, true); assert.equal(result.blockConsumed, true);
  assert.deepEqual(result.drops, [{ itemId: "liquid_poison", amount: 5 }, { itemId: "raw_iron", amount: 1 }]);
});

test("placed Water changes to Cold Water after ten seconds in Tundra", () => {
  const entry = { instanceId: 1, itemId: "water", stackCount: 1, placedAt: 1000, placedBiomeId: "tundra" };
  assert.equal(coolPlacedWater(entry, 1000 + WATER_COOLING_TIME - 1, "tundra"), entry);
  const cooled = coolPlacedWater(entry, 1000 + WATER_COOLING_TIME, "tundra");
  assert.equal(cooled.itemId, "cold_water"); assert.equal("placedAt" in cooled, false); assert.equal("placedBiomeId" in cooled, false);
});

test("placed Water does not freeze outside Tundra", () => {
  const entry = { itemId: "water", placedAt: 1000, placedBiomeId: "plains" };
  assert.equal(coolPlacedWater(entry, 20_000, "plains"), entry);
  assert.equal(coolPlacedWater({ ...entry, placedBiomeId: "tundra" }, 20_000, "plains").itemId, "water");
});

test("Liquid Affinity applies the same rounded-up yield to collected liquids", () => {
  assert.equal(applyLiquidYieldMultiplier(1, 1), 1);
  assert.equal(applyLiquidYieldMultiplier(1, 1.1), 2);
  assert.equal(applyLiquidYieldMultiplier(5, 1.1), 6);
  assert.equal(applyLiquidYieldMultiplier(3, 1.2), 4);
});

test("liquid yield multiplier handles invalid values safely", () => {
  assert.equal(applyLiquidYieldMultiplier(-2, 1.2), 0);
  assert.equal(applyLiquidYieldMultiplier(5, Number.NaN), 5);
});
