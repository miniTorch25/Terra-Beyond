export const PICKING_GLOVES_MAX_USES = 5;
export const PICKING_GLOVES_COOLDOWN_MS = 60_000;
function isRecord(value) { return value !== null && typeof value === "object" && !Array.isArray(value); }
export function createArtifactAbilityState() {
  return { picking_gloves: { usesRemaining: PICKING_GLOVES_MAX_USES, cooldownEndsAt: null } };
}
export function restoreArtifactAbilityState(saved, now = Date.now()) {
  const fallback = createArtifactAbilityState();
  const gloves = isRecord(saved) && isRecord(saved.picking_gloves) ? saved.picking_gloves : null;
  if (!gloves || !Number.isInteger(gloves.usesRemaining)
    || gloves.usesRemaining < 0 || gloves.usesRemaining > PICKING_GLOVES_MAX_USES) return fallback;
  if (gloves.usesRemaining === 0) {
    if (!Number.isFinite(gloves.cooldownEndsAt) || gloves.cooldownEndsAt <= now) return fallback;
    return { picking_gloves: { usesRemaining: 0, cooldownEndsAt: Math.floor(gloves.cooldownEndsAt) } };
  }
  return { picking_gloves: { usesRemaining: gloves.usesRemaining, cooldownEndsAt: null } };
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
  return { success: true, state: { picking_gloves: { usesRemaining,
    cooldownEndsAt: usesRemaining === 0 ? now + PICKING_GLOVES_COOLDOWN_MS : null } } };
}
export function refreshArtifactAbilityState(state, now = Date.now()) {
  const normalized = restoreArtifactAbilityState(state, now);
  const current = state?.picking_gloves;
  if (current && current.usesRemaining === normalized.picking_gloves.usesRemaining
    && current.cooldownEndsAt === normalized.picking_gloves.cooldownEndsAt) return state;
  return normalized;
}
