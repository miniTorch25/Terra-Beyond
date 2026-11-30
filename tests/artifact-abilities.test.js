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
  assert.deepEqual(restored, cooling);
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
