import test from "node:test";
import assert from "node:assert/strict";
import {
  DYNAMITE_COOLDOWN_MS, DYNAMITE_MAX_USES, DYNAMITE_USE_COOLDOWN_MS, PICKING_GLOVES_COOLDOWN_MS, PICKING_GLOVES_MAX_USES, WOOD_BUCKET_COOLDOWN_MS, WOOD_BUCKET_MAX_USES,
  consumePickingGlovesUse, consumeWoodBucketUse, createArtifactAbilityState,
  getDynamiteStatus, consumeDynamiteUse, getPickingGlovesStatus, getWoodBucketStatus, getFlintAndSteelStatus, consumeFlintAndSteelUse, refreshArtifactAbilityState, refreshArtifactAbilityCooldowns, restoreArtifactAbilityState,
} from "../src/artifact-abilities.js";

test("Picking Gloves start with five uses and no cooldown", () => {
  assert.deepEqual(getPickingGlovesStatus(createArtifactAbilityState(), 1000), {
    usesRemaining: PICKING_GLOVES_MAX_USES, maxUses: 5, onCooldown: false, cooldownRemainingMs: 0, cooldownSeconds: 0,
  });
});

test("the fifth Picking Gloves use starts a thirty-second cooldown", () => {
  let state = createArtifactAbilityState();
  for (let use = 0; use < 4; use += 1) { const result = consumePickingGlovesUse(state, 10_000 + use); assert.equal(result.success, true); state = result.state; }
  assert.equal(getPickingGlovesStatus(state, 10_004).usesRemaining, 1);
  const fifth = consumePickingGlovesUse(state, 10_005); assert.equal(fifth.success, true); state = fifth.state;
  assert.deepEqual(state.picking_gloves, { usesRemaining: 0, cooldownEndsAt: 10_005 + PICKING_GLOVES_COOLDOWN_MS });
  assert.equal(getPickingGlovesStatus(state, 10_006).onCooldown, true);
  assert.equal(getPickingGlovesStatus(state, 10_006).cooldownSeconds, 30);
  assert.equal(consumePickingGlovesUse(state, 20_000).success, false);
});

test("cooldowns restore and Picking Gloves refill after thirty seconds", () => {
  const restored = restoreArtifactAbilityState({ picking_gloves: { usesRemaining: 0, cooldownEndsAt: 80_000 } }, 50_000);
  assert.deepEqual(restored, { picking_gloves: { usesRemaining: 0, cooldownEndsAt: 80_000 }, wood_bucket: { usesRemaining: 5, cooldownEndsAt: null }, dynamite: { usesRemaining: DYNAMITE_MAX_USES, cooldownEndsAt: null }, flint_and_steel: { cooldownEndsAt: null } });
  assert.equal(getPickingGlovesStatus(restored, 50_500).cooldownSeconds, 30);
  const refreshed = refreshArtifactAbilityState(restored, 80_000);
  assert.equal(getPickingGlovesStatus(refreshed, 80_000).usesRemaining, 5);
  assert.equal(getPickingGlovesStatus(refreshed, 80_000).onCooldown, false);
});

test("Flint and Steel stores a ten-second cooldown and restores it after reload",()=>{
 const state=createArtifactAbilityState();
 const used=consumeFlintAndSteelUse(state,5_000);
 assert.equal(used.success,true);
 assert.deepEqual(used.state.flint_and_steel,{cooldownEndsAt:15_000});
 assert.equal(getFlintAndSteelStatus(used.state,6_000).cooldownSeconds,9);
 assert.equal(consumeFlintAndSteelUse(used.state,6_000).success,false);
 const restored=restoreArtifactAbilityState(used.state,6_000);
 assert.deepEqual(restored.flint_and_steel,{cooldownEndsAt:15_000});
 assert.deepEqual(refreshArtifactAbilityState(restored,15_000).flint_and_steel,{cooldownEndsAt:null});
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


test("Dynamite starts with ten uses and requires no inventory resources", () => {
  const state = createArtifactAbilityState();
  assert.deepEqual(getDynamiteStatus(state, 1000), {
    usesRemaining: DYNAMITE_MAX_USES, maxUses: 10, onCooldown: false, cooldownRemainingMs: 0, cooldownSeconds: 0,
  });
  const first = consumeDynamiteUse(state, 1000);
  assert.equal(first.success, true);
  assert.deepEqual(first.state.dynamite, { usesRemaining: 9, cooldownEndsAt: 1000 + DYNAMITE_USE_COOLDOWN_MS });
  assert.equal(getDynamiteStatus(first.state, 1001).usesRemaining, 9);
  assert.equal(getDynamiteStatus(first.state, 1001).onCooldown, true);
  assert.equal(getDynamiteStatus(first.state, 1001).cooldownSeconds, 5);
  assert.equal(consumeDynamiteUse(first.state, 5_999).success, false);
  const ready = refreshArtifactAbilityState(first.state, 11_000);
  assert.equal(getDynamiteStatus(ready, 11_000).onCooldown, false);
  assert.equal(consumeDynamiteUse(ready, 11_000).success, true);
});

test("Dynamite applies a five-second delay after every use and a seventy-second recharge after use ten", () => {
  let state = createArtifactAbilityState();
  let now = 5000;
  for (let use = 1; use <= 9; use += 1) {
    const result = consumeDynamiteUse(state, now);
    assert.equal(result.success, true);
    state = result.state;
    assert.equal(getDynamiteStatus(state, now).usesRemaining, 10 - use);
    assert.equal(getDynamiteStatus(state, now).onCooldown, true);
    assert.equal(getDynamiteStatus(state, now).cooldownSeconds, 5);
    assert.equal(consumeDynamiteUse(state, now + DYNAMITE_USE_COOLDOWN_MS - 1).success, false);
    now += DYNAMITE_USE_COOLDOWN_MS;
  }
  const tenth = consumeDynamiteUse(state, now);
  assert.equal(tenth.success, true);
  state = tenth.state;
  assert.deepEqual(state.dynamite, { usesRemaining: 0, cooldownEndsAt: now + DYNAMITE_COOLDOWN_MS });
  assert.equal(getDynamiteStatus(state, now + 1).onCooldown, true);
  assert.equal(getDynamiteStatus(state, now + 1).cooldownSeconds, 70);
  assert.equal(consumeDynamiteUse(state, now + DYNAMITE_COOLDOWN_MS - 1).success, false);

  const restored = restoreArtifactAbilityState(state, now + 1000);
  assert.equal(getDynamiteStatus(restored, now + 1000).usesRemaining, 0);
  assert.equal(getDynamiteStatus(restored, now + 1000).cooldownSeconds, 69);
  const refreshed = refreshArtifactAbilityState(restored, now + DYNAMITE_COOLDOWN_MS);
  assert.equal(getDynamiteStatus(refreshed, now + DYNAMITE_COOLDOWN_MS).usesRemaining, 10);
  assert.equal(getDynamiteStatus(refreshed, now + DYNAMITE_COOLDOWN_MS).onCooldown, false);
});

test("Dynamite charges and its current per-use cooldown survive save restoration", () => {
  let state = createArtifactAbilityState();
  for (let use = 0; use < 4; use += 1) {
    state = consumeDynamiteUse(state, 20_000 + use * DYNAMITE_USE_COOLDOWN_MS).state;
  }
  const cooldownEndsAt = 20_000 + 4 * DYNAMITE_USE_COOLDOWN_MS;
  const restoredAt = cooldownEndsAt - 2_500;
  const restored = restoreArtifactAbilityState(state, restoredAt);
  assert.deepEqual(restored.dynamite, { usesRemaining: 6, cooldownEndsAt });
  assert.equal(getDynamiteStatus(restored, restoredAt).usesRemaining, 6);
  assert.equal(getDynamiteStatus(restored, restoredAt).onCooldown, true);
});



test("legacy Dynamite cooldown saves restore safely", () => {
  const legacy = restoreArtifactAbilityState({ dynamite: { cooldownEndsAt: 50_000 } }, 10_000);
  assert.deepEqual(legacy.dynamite, { usesRemaining: DYNAMITE_MAX_USES, cooldownEndsAt: 15_000 });
  const expired = restoreArtifactAbilityState({ dynamite: { cooldownEndsAt: 9_999 } }, 10_000);
  assert.deepEqual(expired.dynamite, { usesRemaining: 10, cooldownEndsAt: null });
});


test("removing Quick Recovery restores the remaining duration of active cooldowns", () => {
  const startedAt = 1_000;
  const now = 4_000;
  const oldMultiplier = 0.85;
  const state = createArtifactAbilityState();
  state.picking_gloves = {
    usesRemaining: 0,
    cooldownEndsAt: startedAt + PICKING_GLOVES_COOLDOWN_MS * oldMultiplier,
  };
  state.wood_bucket = {
    usesRemaining: 0,
    cooldownEndsAt: startedAt + WOOD_BUCKET_COOLDOWN_MS * oldMultiplier,
  };
  state.dynamite = {
    usesRemaining: 7,
    cooldownEndsAt: startedAt + DYNAMITE_USE_COOLDOWN_MS * oldMultiplier,
  };

  const refreshed = refreshArtifactAbilityCooldowns(state, oldMultiplier, 1, now);
  assert.equal(refreshed.picking_gloves.cooldownEndsAt, startedAt + PICKING_GLOVES_COOLDOWN_MS);
  assert.equal(refreshed.wood_bucket.cooldownEndsAt, startedAt + WOOD_BUCKET_COOLDOWN_MS);
  assert.equal(refreshed.dynamite.cooldownEndsAt, startedAt + DYNAMITE_USE_COOLDOWN_MS);
});

test("Quick Recovery refund refreshes Dynamite's full recharge duration", () => {
  const startedAt = 2_000;
  const now = 10_000;
  const oldMultiplier = 0.7;
  const state = createArtifactAbilityState();
  state.dynamite = {
    usesRemaining: 0,
    cooldownEndsAt: startedAt + DYNAMITE_COOLDOWN_MS * oldMultiplier,
  };
  const refreshed = refreshArtifactAbilityCooldowns(state, oldMultiplier, 1, now);
  assert.equal(refreshed.dynamite.cooldownEndsAt, startedAt + DYNAMITE_COOLDOWN_MS);
});

test("Artifact Use Limit adds charges to charge-based Artifacts without resetting current charges",()=>{
 const base=createArtifactAbilityState();
 const partial={...base,picking_gloves:{usesRemaining:2,cooldownEndsAt:null},wood_bucket:{usesRemaining:3,cooldownEndsAt:null},dynamite:{usesRemaining:4,cooldownEndsAt:null}};
 assert.deepEqual(getPickingGlovesStatus(partial,1000,3),{usesRemaining:2,maxUses:8,onCooldown:false,cooldownRemainingMs:0,cooldownSeconds:0});
 assert.equal(getWoodBucketStatus(partial,1000,3).maxUses,8);
 assert.equal(getDynamiteStatus(partial,1000,3).maxUses,13);
 const restored=restoreArtifactAbilityState(partial,1000,3);
 assert.equal(restored.picking_gloves.usesRemaining,2);
 assert.equal(restored.dynamite.usesRemaining,4);
 const full=restoreArtifactAbilityState(null,1000,3);
 assert.equal(getPickingGlovesStatus(full,1000,3).usesRemaining,8);
});
