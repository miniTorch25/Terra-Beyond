import test from "node:test";
import assert from "node:assert/strict";
import {
  DYNAMITE_COOLDOWN_MS, DYNAMITE_COST, PICKING_GLOVES_COOLDOWN_MS, PICKING_GLOVES_MAX_USES, WOOD_BUCKET_COOLDOWN_MS, WOOD_BUCKET_MAX_USES,
  consumePickingGlovesUse, consumeWoodBucketUse, createArtifactAbilityState,
  getDynamiteStatus, consumeDynamiteUse, getPickingGlovesStatus, getWoodBucketStatus, refreshArtifactAbilityState, restoreArtifactAbilityState,
} from "../src/artifact-abilities.js";

test("Picking Gloves start with five uses and no cooldown", () => {
  assert.deepEqual(getPickingGlovesStatus(createArtifactAbilityState(), 1000), {
    usesRemaining: PICKING_GLOVES_MAX_USES, maxUses: 5, onCooldown: false, cooldownRemainingMs: 0, cooldownSeconds: 0,
  });
});

test("the fifth Picking Gloves use starts a sixty-second cooldown", () => {
  let state = createArtifactAbilityState();
  for (let use = 0; use < 4; use += 1) { const result = consumePickingGlovesUse(state, 10_000 + use); assert.equal(result.success, true); state = result.state; }
  assert.equal(getPickingGlovesStatus(state, 10_004).usesRemaining, 1);
  const fifth = consumePickingGlovesUse(state, 10_005); assert.equal(fifth.success, true); state = fifth.state;
  assert.deepEqual(state.picking_gloves, { usesRemaining: 0, cooldownEndsAt: 10_005 + PICKING_GLOVES_COOLDOWN_MS });
  assert.equal(getPickingGlovesStatus(state, 10_006).onCooldown, true);
  assert.equal(getPickingGlovesStatus(state, 10_006).cooldownSeconds, 60);
  assert.equal(consumePickingGlovesUse(state, 20_000).success, false);
});

test("cooldowns restore and Picking Gloves refill after sixty seconds", () => {
  const restored = restoreArtifactAbilityState({ picking_gloves: { usesRemaining: 0, cooldownEndsAt: 80_000 } }, 50_000);
  assert.deepEqual(restored, { picking_gloves: { usesRemaining: 0, cooldownEndsAt: 80_000 }, wood_bucket: { usesRemaining: 5, cooldownEndsAt: null }, dynamite: { cooldownEndsAt: null } });
  assert.equal(getPickingGlovesStatus(restored, 50_500).cooldownSeconds, 30);
  const refreshed = refreshArtifactAbilityState(restored, 80_000);
  assert.equal(getPickingGlovesStatus(refreshed, 80_000).usesRemaining, 5);
  assert.equal(getPickingGlovesStatus(refreshed, 80_000).onCooldown, false);
});

test("invalid or expired saved ability state safely resets to full uses", () => {
  assert.deepEqual(restoreArtifactAbilityState(null, 1000), createArtifactAbilityState());
  assert.deepEqual(restoreArtifactAbilityState({ picking_gloves: { usesRemaining: 0, cooldownEndsAt: 999 } }, 1000), createArtifactAbilityState());
  assert.deepEqual(restoreArtifactAbilityState({ picking_gloves: { usesRemaining: 8, cooldownEndsAt: null } }, 1000), createArtifactAbilityState());
});

test("Wood Bucket starts with five uses and cools down for ten seconds after the fifth use", () => {
  let state = createArtifactAbilityState();
  assert.deepEqual(getWoodBucketStatus(state, 1000), { usesRemaining: 5, maxUses: WOOD_BUCKET_MAX_USES, onCooldown: false, cooldownRemainingMs: 0, cooldownSeconds: 0 });
  for (let use = 1; use <= 4; use += 1) {
    const result = consumeWoodBucketUse(state, 1000 + use); assert.equal(result.success, true); state = result.state;
    assert.equal(getWoodBucketStatus(state, 1000 + use).usesRemaining, 5 - use);
    assert.equal(getWoodBucketStatus(state, 1000 + use).onCooldown, false);
  }
  const fifth = consumeWoodBucketUse(state, 2000); assert.equal(fifth.success, true); state = fifth.state;
  assert.deepEqual(state.wood_bucket, { usesRemaining: 0, cooldownEndsAt: 2000 + WOOD_BUCKET_COOLDOWN_MS });
  assert.equal(getWoodBucketStatus(state, 2001).onCooldown, true);
  assert.equal(getWoodBucketStatus(state, 2001).cooldownSeconds, 10);
  assert.equal(consumeWoodBucketUse(state, 3000).success, false);
  assert.equal(getWoodBucketStatus(state, 12_000).usesRemaining, 5);
  assert.equal(getWoodBucketStatus(state, 12_000).onCooldown, false);
});

test("Wood Bucket charges and cooldown persist through restoration", () => {
  const partial = restoreArtifactAbilityState({
    picking_gloves: { usesRemaining: 3, cooldownEndsAt: null }, wood_bucket: { usesRemaining: 2, cooldownEndsAt: null },
  }, 10_000);
  assert.equal(getWoodBucketStatus(partial, 10_000).usesRemaining, 2);
  const cooling = restoreArtifactAbilityState({ wood_bucket: { usesRemaining: 0, cooldownEndsAt: 20_000 } }, 10_000);
  assert.equal(getWoodBucketStatus(cooling, 10_000).cooldownSeconds, 10);
  assert.deepEqual(refreshArtifactAbilityState(cooling, 20_000).wood_bucket, { usesRemaining: 5, cooldownEndsAt: null });
});

test("legacy single-use cooldown saves restore to an empty bucket until expiry", () => {
  assert.deepEqual(restoreArtifactAbilityState({ wood_bucket: { cooldownEndsAt: 20_000 } }, 10_000).wood_bucket, { usesRemaining: 0, cooldownEndsAt: 20_000 });
  assert.deepEqual(restoreArtifactAbilityState({ wood_bucket: { cooldownEndsAt: null } }, 10_000).wood_bucket, { usesRemaining: 5, cooldownEndsAt: null });
});


test("Dynamite uses are calculated from all three required resources", () => {
  const state = createArtifactAbilityState();
  assert.equal(getDynamiteStatus(state, { coal: 20, sulfer_dust: 15, slag: 3 }, 1000).usesAvailable, 3);
  assert.equal(getDynamiteStatus(state, { coal: 4, sulfer_dust: 50, slag: 50 }, 1000).usesAvailable, 0);
  assert.deepEqual(DYNAMITE_COST, { coal: 5, sulfer_dust: 5, slag: 1 });
});

test("Dynamite starts a twenty-second cooldown after each use and persists it", () => {
  const first = consumeDynamiteUse(createArtifactAbilityState(), 5000);
  assert.equal(first.success, true);
  assert.equal(first.state.dynamite.cooldownEndsAt, 5000 + DYNAMITE_COOLDOWN_MS);
  assert.equal(getDynamiteStatus(first.state, { coal: 5, sulfer_dust: 5, slag: 1 }, 5001).onCooldown, true);
  assert.equal(consumeDynamiteUse(first.state, 6000).success, false);
  const restored = restoreArtifactAbilityState(first.state, 6000);
  assert.equal(getDynamiteStatus(restored, { coal: 5, sulfer_dust: 5, slag: 1 }, 6000).cooldownSeconds, 19);
  assert.equal(getDynamiteStatus(restored, { coal: 5, sulfer_dust: 5, slag: 1 }, 25_000).onCooldown, false);
});
