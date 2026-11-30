import test from "node:test";
import assert from "node:assert/strict";
import {
  PICKING_GLOVES_COOLDOWN_MS,
  PICKING_GLOVES_MAX_USES,
  consumePickingGlovesUse,
  createArtifactAbilityState,
  getPickingGlovesStatus,
  refreshArtifactAbilityState,
  restoreArtifactAbilityState,
} from "../src/artifact-abilities.js";

test("Picking Gloves start with five uses and no cooldown", () => {
  const status = getPickingGlovesStatus(createArtifactAbilityState(), 1000);
  assert.deepEqual(status, {
    usesRemaining: PICKING_GLOVES_MAX_USES,
    maxUses: 5,
    onCooldown: false,
    cooldownRemainingMs: 0,
    cooldownSeconds: 0,
  });
});

test("the fifth successful use starts a sixty-second cooldown", () => {
  let state = createArtifactAbilityState();
  for (let use = 0; use < 4; use += 1) {
    const result = consumePickingGlovesUse(state, 10_000 + use);
    assert.equal(result.success, true);
    state = result.state;
  }
  assert.equal(getPickingGlovesStatus(state, 10_004).usesRemaining, 1);
  const fifth = consumePickingGlovesUse(state, 10_005);
  assert.equal(fifth.success, true);
  state = fifth.state;
  assert.deepEqual(state.picking_gloves, {
    usesRemaining: 0,
    cooldownEndsAt: 10_005 + PICKING_GLOVES_COOLDOWN_MS,
  });
  assert.equal(getPickingGlovesStatus(state, 10_006).onCooldown, true);
  assert.equal(getPickingGlovesStatus(state, 10_006).cooldownSeconds, 60);
  assert.equal(consumePickingGlovesUse(state, 20_000).success, false);
});

test("cooldown is restored across reload and refills all five uses when it expires", () => {
  const cooling = { picking_gloves: { usesRemaining: 0, cooldownEndsAt: 80_000 } };
  const restored = restoreArtifactAbilityState(cooling, 50_000);
  assert.deepEqual(restored, {
    picking_gloves: { usesRemaining: 0, cooldownEndsAt: 80_000 },
    wood_bucket: { cooldownEndsAt: null },
  });
  assert.equal(getPickingGlovesStatus(restored, 50_500).cooldownSeconds, 30);
  const refreshed = refreshArtifactAbilityState(restored, 80_000);
  assert.equal(getPickingGlovesStatus(refreshed, 80_000).usesRemaining, 5);
  assert.equal(getPickingGlovesStatus(refreshed, 80_000).onCooldown, false);
});

test("invalid or expired saved ability state safely resets to five uses", () => {
  assert.deepEqual(restoreArtifactAbilityState(null, 1000), createArtifactAbilityState());
  assert.deepEqual(restoreArtifactAbilityState({
    picking_gloves: { usesRemaining: 0, cooldownEndsAt: 999 },
  }, 1000), createArtifactAbilityState());
  assert.deepEqual(restoreArtifactAbilityState({
    picking_gloves: { usesRemaining: 8, cooldownEndsAt: null },
  }, 1000), createArtifactAbilityState());
});


test("Wood Bucket has no cooldown at first and starts a ten-second cooldown after use", async () => {
  const { WOOD_BUCKET_COOLDOWN_MS, consumeWoodBucketUse, getWoodBucketStatus } =
    await import("../src/artifact-abilities.js");
  const initial = createArtifactAbilityState();
  assert.deepEqual(getWoodBucketStatus(initial, 1000), {
    onCooldown: false, cooldownRemainingMs: 0, cooldownSeconds: 0,
  });
  const used = consumeWoodBucketUse(initial, 1000);
  assert.equal(used.success, true);
  assert.equal(used.state.wood_bucket.cooldownEndsAt, 1000 + WOOD_BUCKET_COOLDOWN_MS);
  assert.equal(getWoodBucketStatus(used.state, 1001).cooldownSeconds, 10);
  assert.equal(consumeWoodBucketUse(used.state, 2000).success, false);
  assert.equal(getWoodBucketStatus(used.state, 11_000).onCooldown, false);
});

test("Wood Bucket cooldown survives restoration and refreshes when it expires", async () => {
  const { getWoodBucketStatus, refreshArtifactAbilityState, restoreArtifactAbilityState } =
    await import("../src/artifact-abilities.js");
  const restored = restoreArtifactAbilityState({
    picking_gloves: { usesRemaining: 3, cooldownEndsAt: null },
    wood_bucket: { cooldownEndsAt: 20_000 },
  }, 10_000);
  assert.equal(getWoodBucketStatus(restored, 10_000).cooldownSeconds, 10);
  const ready = refreshArtifactAbilityState(restored, 20_000);
  assert.deepEqual(ready.wood_bucket, { cooldownEndsAt: null });
});

