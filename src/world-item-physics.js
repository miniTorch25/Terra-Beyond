export const WORLD_ITEM_MERGE_RADIUS = 58;
export const WORLD_ITEM_MAGNET_RANGE = 220;
export const WORLD_ITEM_MAGNET_SPEED = 42;
export const ROCK_HOPPER_PICKUP_WINDOW_MS = 10_000;

export function getRockHopperPickupIds(entries, now = Date.now(), {
  transformedIds = [],
  excludedIds = [],
} = {}) {
  const transformed = new Set(transformedIds);
  const excluded = new Set(excludedIds);
  return entries
    .filter(entry => !excluded.has(entry.instanceId) && (
      transformed.has(entry.instanceId) ||
      (Number.isFinite(entry.expiresAt) && entry.expiresAt > now
        && entry.expiresAt - now <= ROCK_HOPPER_PICKUP_WINDOW_MS)
    ))
    .map(entry => entry.instanceId);
}

export function moveWorldItemsTowardMatching(entries, positions, deltaSeconds, {
  range = WORLD_ITEM_MAGNET_RANGE,
  speed = WORLD_ITEM_MAGNET_SPEED,
  mergeRadius = WORLD_ITEM_MERGE_RADIUS,
  excludedIds = [],
  uniqueIds = [],
} = {}) {
  if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return {};
  const excluded = new Set(excludedIds);
  const unique = new Set(uniqueIds);
  const snapshot = new Map(entries.map(entry => [entry.instanceId, positions?.[entry.instanceId]]));
  const nextPositions = {};

  for (const entry of entries) {
    if (excluded.has(entry.instanceId) || unique.has(entry.itemId)) continue;
    const position = snapshot.get(entry.instanceId);
    if (!position || !Number.isFinite(position.x) || !Number.isFinite(position.y)) continue;

    let nearest = null;
    let nearestDistance = Infinity;
    for (const candidate of entries) {
      if (candidate.instanceId === entry.instanceId || candidate.itemId !== entry.itemId) continue;
      const candidatePosition = snapshot.get(candidate.instanceId);
      if (!candidatePosition || !Number.isFinite(candidatePosition.x) || !Number.isFinite(candidatePosition.y)) continue;
      const distance = Math.hypot(candidatePosition.x - position.x, candidatePosition.y - position.y);
      if (distance < nearestDistance) {
        nearest = candidatePosition;
        nearestDistance = distance;
      }
    }
    if (!nearest || nearestDistance <= mergeRadius || nearestDistance > range) continue;

    const dx = nearest.x - position.x;
    const dy = nearest.y - position.y;
    const safeStep = Math.max(0, (nearestDistance - mergeRadius + 1) / 2);
    const step = Math.min(speed * deltaSeconds, safeStep);
    if (step <= 0) continue;
    nextPositions[entry.instanceId] = {
      x: position.x + (dx / nearestDistance) * step,
      y: position.y + (dy / nearestDistance) * step,
    };
  }
  return nextPositions;
}
