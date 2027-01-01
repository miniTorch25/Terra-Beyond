export const PICKING_GLOVES_MAX_USES = 5;
export const PICKING_GLOVES_COOLDOWN_MS = 30_000;
export const WOOD_BUCKET_MAX_USES = 5;
export const WOOD_BUCKET_COOLDOWN_MS = 10_000;
export const DYNAMITE_MAX_USES = 10;
export const DYNAMITE_USE_COOLDOWN_MS = 5_000;
export const DYNAMITE_COOLDOWN_MS = 70_000;
export const FLINT_AND_STEEL_COOLDOWN_MS = 10_000;

function isRecord(value) { return value !== null && typeof value === "object" && !Array.isArray(value); }

export function createArtifactAbilityState(maxUsesBonus = 0) {
  return {
    picking_gloves: { usesRemaining: PICKING_GLOVES_MAX_USES + maxUsesBonus, cooldownEndsAt: null },
    wood_bucket: { usesRemaining: WOOD_BUCKET_MAX_USES + maxUsesBonus, cooldownEndsAt: null },
    dynamite: { usesRemaining: DYNAMITE_MAX_USES + maxUsesBonus, cooldownEndsAt: null },
    flint_and_steel: { cooldownEndsAt: null },
  };
}

export function restoreArtifactAbilityState(saved, now = Date.now(), maxUsesBonus = 0) {
  const fallback = createArtifactAbilityState(maxUsesBonus);
  const gloves = isRecord(saved) && isRecord(saved.picking_gloves) ? saved.picking_gloves : null;
  let restoredGloves = fallback.picking_gloves;
  if (gloves && Number.isInteger(gloves.usesRemaining)
    && gloves.usesRemaining >= 0 && gloves.usesRemaining <= PICKING_GLOVES_MAX_USES + maxUsesBonus) {
    if (gloves.usesRemaining > 0) {
      restoredGloves = { usesRemaining: gloves.usesRemaining, cooldownEndsAt: null };
    } else if (Number.isFinite(gloves.cooldownEndsAt) && gloves.cooldownEndsAt > now) {
      restoredGloves = { usesRemaining: 0, cooldownEndsAt: Math.floor(gloves.cooldownEndsAt) };
    }
  }

  const bucket = isRecord(saved) && isRecord(saved.wood_bucket) ? saved.wood_bucket : null;
  let restoredBucket = fallback.wood_bucket;
  if (bucket && Number.isInteger(bucket.usesRemaining)
    && bucket.usesRemaining >= 0 && bucket.usesRemaining <= WOOD_BUCKET_MAX_USES + maxUsesBonus) {
    if (bucket.usesRemaining > 0) {
      restoredBucket = { usesRemaining: bucket.usesRemaining, cooldownEndsAt: null };
    } else if (Number.isFinite(bucket.cooldownEndsAt) && bucket.cooldownEndsAt > now) {
      restoredBucket = { usesRemaining: 0, cooldownEndsAt: Math.floor(bucket.cooldownEndsAt) };
    }
  } else if (bucket && Number.isFinite(bucket.cooldownEndsAt) && bucket.cooldownEndsAt > now) {
    // Migrate legacy saves that stored only a per-use cooldown.
    restoredBucket = { usesRemaining: 0, cooldownEndsAt: Math.floor(bucket.cooldownEndsAt) };
  }

  const dynamite = isRecord(saved) && isRecord(saved.dynamite) ? saved.dynamite : null;
  let restoredDynamite = fallback.dynamite;
  if (dynamite && Number.isInteger(dynamite.usesRemaining)
    && dynamite.usesRemaining >= 0 && dynamite.usesRemaining <= DYNAMITE_MAX_USES + maxUsesBonus) {
    if (dynamite.usesRemaining > 0) {
      restoredDynamite = {
        usesRemaining: dynamite.usesRemaining,
        cooldownEndsAt: Number.isFinite(dynamite.cooldownEndsAt) && dynamite.cooldownEndsAt > now
          ? Math.floor(dynamite.cooldownEndsAt) : null,
      };
    } else if (Number.isFinite(dynamite.cooldownEndsAt) && dynamite.cooldownEndsAt > now) {
      restoredDynamite = { usesRemaining: 0, cooldownEndsAt: Math.floor(dynamite.cooldownEndsAt) };
    }
  } else if (dynamite) {
    // Older saves did not record the ten-use cycle; preserve only a short active delay.
    restoredDynamite = {
      usesRemaining: DYNAMITE_MAX_USES,
      cooldownEndsAt: Number.isFinite(dynamite.cooldownEndsAt) && dynamite.cooldownEndsAt > now
        ? Math.min(Math.floor(dynamite.cooldownEndsAt), now + DYNAMITE_USE_COOLDOWN_MS) : null,
    };
  }

  const flint = isRecord(saved) && isRecord(saved.flint_and_steel) ? saved.flint_and_steel : null;
  const restoredFlint = flint && Number.isFinite(flint.cooldownEndsAt) && flint.cooldownEndsAt > now
    ? { cooldownEndsAt: Math.floor(flint.cooldownEndsAt) }
    : fallback.flint_and_steel;
  return { picking_gloves: restoredGloves, wood_bucket: restoredBucket, dynamite: restoredDynamite, flint_and_steel: restoredFlint };
}

export function getPickingGlovesStatus(state, now = Date.now(), maxUsesBonus = 0) {
  const gloves = restoreArtifactAbilityState(state, now, maxUsesBonus).picking_gloves;
  const cooldownRemainingMs = gloves.cooldownEndsAt === null ? 0 : Math.max(0, gloves.cooldownEndsAt - now);
  return { usesRemaining: gloves.usesRemaining, maxUses:PICKING_GLOVES_MAX_USES + maxUsesBonus, onCooldown: cooldownRemainingMs > 0,
    cooldownRemainingMs, cooldownSeconds: Math.ceil(cooldownRemainingMs / 1000) };
}

export function consumePickingGlovesUse(state, now = Date.now(), cooldownMultiplier = 1, maxUsesBonus = 0) {
  const current = restoreArtifactAbilityState(state, now, maxUsesBonus).picking_gloves;
  if (current.usesRemaining < 1) return { success: false, state: restoreArtifactAbilityState(state, now, maxUsesBonus) };
  const usesRemaining = current.usesRemaining - 1;
  return { success: true, state: {
    ...restoreArtifactAbilityState(state, now, maxUsesBonus),
    picking_gloves: { usesRemaining, cooldownEndsAt: usesRemaining === 0 ? now + PICKING_GLOVES_COOLDOWN_MS * cooldownMultiplier : null },
  } };
}

export function getWoodBucketStatus(state, now = Date.now(), maxUsesBonus = 0) {
  const bucket = restoreArtifactAbilityState(state, now, maxUsesBonus).wood_bucket;
  const cooldownRemainingMs = bucket.cooldownEndsAt === null ? 0 : Math.max(0, bucket.cooldownEndsAt - now);
  return {
    usesRemaining: bucket.usesRemaining,
    maxUses:WOOD_BUCKET_MAX_USES + maxUsesBonus,
    onCooldown: bucket.usesRemaining === 0 && cooldownRemainingMs > 0,
    cooldownRemainingMs,
    cooldownSeconds: Math.ceil(cooldownRemainingMs / 1000),
  };
}

export function consumeWoodBucketUse(state, now = Date.now(), cooldownMultiplier = 1, maxUsesBonus = 0) {
  const currentState = restoreArtifactAbilityState(state, now, maxUsesBonus);
  const status = getWoodBucketStatus(currentState, now, maxUsesBonus);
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
        cooldownEndsAt: usesRemaining === 0 ? now + WOOD_BUCKET_COOLDOWN_MS * cooldownMultiplier : null,
      },
    },
  };
}

export function getDynamiteStatus(state, now = Date.now(), maxUsesBonus = 0) {
  const dynamite = restoreArtifactAbilityState(state, now, maxUsesBonus).dynamite;
  const cooldownRemainingMs = dynamite.cooldownEndsAt === null ? 0 : Math.max(0, dynamite.cooldownEndsAt - now);
  return {
    usesRemaining: dynamite.usesRemaining,
    maxUses:DYNAMITE_MAX_USES + maxUsesBonus,
    onCooldown: cooldownRemainingMs > 0,
    cooldownRemainingMs,
    cooldownSeconds: Math.ceil(cooldownRemainingMs / 1000),
  };
}

export function consumeDynamiteUse(state, now = Date.now(), cooldownMultiplier = 1, maxUsesBonus = 0) {
  const currentState = restoreArtifactAbilityState(state, now, maxUsesBonus);
  const current = currentState.dynamite;
  if (current.usesRemaining < 1 || (current.cooldownEndsAt !== null && current.cooldownEndsAt > now)) {
    return { success: false, state: currentState };
  }
  const usesRemaining = current.usesRemaining - 1;
  return {
    success: true,
    state: {
      ...currentState,
      dynamite: {
        usesRemaining,
        cooldownEndsAt: now + (usesRemaining === 0 ? DYNAMITE_COOLDOWN_MS : DYNAMITE_USE_COOLDOWN_MS) * cooldownMultiplier,
      },
    },
  };
}

export function getFlintAndSteelStatus(state, now = Date.now()) {
  const flint = restoreArtifactAbilityState(state, now).flint_and_steel;
  const cooldownRemainingMs = flint.cooldownEndsAt === null ? 0 : Math.max(0, flint.cooldownEndsAt - now);
  return { onCooldown: cooldownRemainingMs > 0, cooldownRemainingMs, cooldownSeconds: Math.ceil(cooldownRemainingMs / 1000) };
}
export function consumeFlintAndSteelUse(state, now = Date.now(), cooldownMultiplier = 1) {
  const currentState = restoreArtifactAbilityState(state, now);
  if (getFlintAndSteelStatus(currentState, now).onCooldown) return { success: false, state: currentState };
  const multiplier = Number.isFinite(cooldownMultiplier) && cooldownMultiplier > 0 ? cooldownMultiplier : 1;
  return { success: true, state: { ...currentState, flint_and_steel: { cooldownEndsAt: now + FLINT_AND_STEEL_COOLDOWN_MS * multiplier } } };
}
export function refreshArtifactAbilityCooldowns(state, previousMultiplier = 1, nextMultiplier = 1, now = Date.now(), maxUsesBonus = 0) {
  const normalized = restoreArtifactAbilityState(state, now, maxUsesBonus);
  const from = Number.isFinite(previousMultiplier) && previousMultiplier > 0 ? Math.min(1, previousMultiplier) : 1;
  const to = Number.isFinite(nextMultiplier) && nextMultiplier > 0 ? Math.min(1, nextMultiplier) : 1;
  if (from === to) return normalized;

  const rescale = (ability, baseDuration) => {
    const deadline = ability.cooldownEndsAt;
    if (deadline === null || deadline <= now) return ability;
    // Saved cooldown deadlines are floored; subtract the floored old duration to recover the start tick.
    const startedAt = deadline - Math.floor(baseDuration * from);
    const nextDeadline = Math.round(startedAt + baseDuration * to);
    return { ...ability, cooldownEndsAt: nextDeadline > now ? nextDeadline : null };
  };

  const refreshed = {
    ...normalized,
    picking_gloves: rescale(normalized.picking_gloves, PICKING_GLOVES_COOLDOWN_MS),
    wood_bucket: rescale(normalized.wood_bucket, WOOD_BUCKET_COOLDOWN_MS),
    dynamite: rescale(
      normalized.dynamite,
      normalized.dynamite.usesRemaining === 0 ? DYNAMITE_COOLDOWN_MS : DYNAMITE_USE_COOLDOWN_MS,
    ),
    flint_and_steel: rescale(normalized.flint_and_steel, FLINT_AND_STEEL_COOLDOWN_MS),
  };
  return refreshArtifactAbilityState(refreshed, now, maxUsesBonus);
}

export function refreshArtifactAbilityState(state, now = Date.now(), maxUsesBonus = 0) {
  const normalized = restoreArtifactAbilityState(state, now, maxUsesBonus);
  const currentGloves = state?.picking_gloves;
  const currentBucket = state?.wood_bucket;
  const currentDynamite = state?.dynamite;
  const currentFlint = state?.flint_and_steel;
  const glovesMatch = currentGloves
    && currentGloves.usesRemaining === normalized.picking_gloves.usesRemaining
    && currentGloves.cooldownEndsAt === normalized.picking_gloves.cooldownEndsAt;
  const bucketMatch = currentBucket
    && currentBucket.usesRemaining === normalized.wood_bucket.usesRemaining
    && currentBucket.cooldownEndsAt === normalized.wood_bucket.cooldownEndsAt;
  const dynamiteMatch = currentDynamite
    && currentDynamite.usesRemaining === normalized.dynamite.usesRemaining
    && currentDynamite.cooldownEndsAt === normalized.dynamite.cooldownEndsAt;
  const flintMatch = currentFlint && currentFlint.cooldownEndsAt === normalized.flint_and_steel.cooldownEndsAt;
  return glovesMatch && bucketMatch && dynamiteMatch && flintMatch ? state : normalized;
}
