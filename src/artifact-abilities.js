export const PICKING_GLOVES_MAX_USES = 5;
export const PICKING_GLOVES_COOLDOWN_MS = 60_000;
export const WOOD_BUCKET_MAX_USES = 5;
export const WOOD_BUCKET_COOLDOWN_MS = 10_000;

function isRecord(value) { return value !== null && typeof value === "object" && !Array.isArray(value); }

export function createArtifactAbilityState() {
  return {
    picking_gloves: { usesRemaining: PICKING_GLOVES_MAX_USES, cooldownEndsAt: null },
    wood_bucket: { usesRemaining: WOOD_BUCKET_MAX_USES, cooldownEndsAt: null },
  };
}

export function restoreArtifactAbilityState(saved, now = Date.now()) {
  const fallback = createArtifactAbilityState();
  const gloves = isRecord(saved) && isRecord(saved.picking_gloves) ? saved.picking_gloves : null;
  let restoredGloves = fallback.picking_gloves;
  if (gloves && Number.isInteger(gloves.usesRemaining)
    && gloves.usesRemaining >= 0 && gloves.usesRemaining <= PICKING_GLOVES_MAX_USES) {
    if (gloves.usesRemaining > 0) {
      restoredGloves = { usesRemaining: gloves.usesRemaining, cooldownEndsAt: null };
    } else if (Number.isFinite(gloves.cooldownEndsAt) && gloves.cooldownEndsAt > now) {
      restoredGloves = { usesRemaining: 0, cooldownEndsAt: Math.floor(gloves.cooldownEndsAt) };
    }
  }

  const bucket = isRecord(saved) && isRecord(saved.wood_bucket) ? saved.wood_bucket : null;
  let restoredBucket = fallback.wood_bucket;
  if (bucket && Number.isInteger(bucket.usesRemaining)
    && bucket.usesRemaining >= 0 && bucket.usesRemaining <= WOOD_BUCKET_MAX_USES) {
    if (bucket.usesRemaining > 0) {
      restoredBucket = { usesRemaining: bucket.usesRemaining, cooldownEndsAt: null };
    } else if (Number.isFinite(bucket.cooldownEndsAt) && bucket.cooldownEndsAt > now) {
      restoredBucket = { usesRemaining: 0, cooldownEndsAt: Math.floor(bucket.cooldownEndsAt) };
    }
  } else if (bucket && Number.isFinite(bucket.cooldownEndsAt) && bucket.cooldownEndsAt > now) {
    // Migrate legacy saves that stored only a per-use cooldown.
    restoredBucket = { usesRemaining: 0, cooldownEndsAt: Math.floor(bucket.cooldownEndsAt) };
  }

  return { picking_gloves: restoredGloves, wood_bucket: restoredBucket };
}

export function getPickingGlovesStatus(state, now = Date.now()) {
  const gloves = restoreArtifactAbilityState(state, now).picking_gloves;
  const cooldownRemainingMs = gloves.cooldownEndsAt === null ? 0 : Math.max(0, gloves.cooldownEndsAt - now);
  return { usesRemaining: gloves.usesRemaining, maxUses: PICKING_GLOVES_MAX_USES, onCooldown: cooldownRemainingMs > 0,
    cooldownRemainingMs, cooldownSeconds: Math.ceil(cooldownRemainingMs / 1000) };
}

export function consumePickingGlovesUse(state, now = Date.now()) {
  const current = restoreArtifactAbilityState(state, now).picking_gloves;
  if (current.usesRemaining < 1) return { success: false, state: restoreArtifactAbilityState(state, now) };
  const usesRemaining = current.usesRemaining - 1;
  return { success: true, state: {
    ...restoreArtifactAbilityState(state, now),
    picking_gloves: { usesRemaining, cooldownEndsAt: usesRemaining === 0 ? now + PICKING_GLOVES_COOLDOWN_MS : null },
  } };
}

export function getWoodBucketStatus(state, now = Date.now()) {
  const bucket = restoreArtifactAbilityState(state, now).wood_bucket;
  const cooldownRemainingMs = bucket.cooldownEndsAt === null ? 0 : Math.max(0, bucket.cooldownEndsAt - now);
  return {
    usesRemaining: bucket.usesRemaining,
    maxUses: WOOD_BUCKET_MAX_USES,
    onCooldown: bucket.usesRemaining === 0 && cooldownRemainingMs > 0,
    cooldownRemainingMs,
    cooldownSeconds: Math.ceil(cooldownRemainingMs / 1000),
  };
}

export function consumeWoodBucketUse(state, now = Date.now()) {
  const currentState = restoreArtifactAbilityState(state, now);
  const status = getWoodBucketStatus(currentState, now);
  if (status.onCooldown || status.usesRemaining < 1) {
    return { success: false, state: currentState };
  }
  const usesRemaining = status.usesRemaining - 1;
  return {
    success: true,
    state: {
      ...currentState,
      wood_bucket: {
        usesRemaining,
        cooldownEndsAt: usesRemaining === 0 ? now + WOOD_BUCKET_COOLDOWN_MS : null,
      },
    },
  };
}

export function refreshArtifactAbilityState(state, now = Date.now()) {
  const normalized = restoreArtifactAbilityState(state, now);
  const currentGloves = state?.picking_gloves;
  const currentBucket = state?.wood_bucket;
  const glovesMatch = currentGloves
    && currentGloves.usesRemaining === normalized.picking_gloves.usesRemaining
    && currentGloves.cooldownEndsAt === normalized.picking_gloves.cooldownEndsAt;
  const bucketMatch = currentBucket
    && currentBucket.usesRemaining === normalized.wood_bucket.usesRemaining
    && currentBucket.cooldownEndsAt === normalized.wood_bucket.cooldownEndsAt;
  return glovesMatch && bucketMatch ? state : normalized;
}
