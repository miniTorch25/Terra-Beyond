import { hasItemTag } from "./item-tags.js?v=item-tags-system-20261224";

export const EQUIPMENT_SLOT_COUNTS = Object.freeze({ tool: 3, sword: 3, artifact: 6 });

/** Return equipped Artifacts that are currently owned and therefore active. */
export function getActiveEquippedArtifactIds(equipmentState, inventoryCounts = {}) {
  const slots = Array.isArray(equipmentState?.artifact) ? equipmentState.artifact : [];
  return slots.filter(itemId => typeof itemId === "string"
    && Number.isFinite(inventoryCounts?.[itemId])
    && inventoryCounts[itemId] > 0);
}

/**
 * Preserve eligible Artifact slots across Prestige.
 * Pin keeps a slot assignment visible, but does not retain the actual item.
 * Only the Keep Artifacts ranks (or Rank 7's full-retention effect) retain
 * Inventory ownership and allow those equipped Artifacts to remain active.
 */
export function getPrestigeArtifactRetention(equipmentState, keepArtifactHotbarSlots = 0, keepAllArtifacts = false) {
  const slots = Array.from({ length: EQUIPMENT_SLOT_COUNTS.artifact }, (_, index) =>
    typeof equipmentState?.artifact?.[index] === "string" ? equipmentState.artifact[index] : null
  );
  const pinned = Array.from({ length: EQUIPMENT_SLOT_COUNTS.artifact }, (_, index) =>
    equipmentState?.artifactPinnedSlots?.[index] === true
  );
  const keepSlots = Number.isSafeInteger(keepArtifactHotbarSlots)
    ? Math.max(0, Math.min(EQUIPMENT_SLOT_COUNTS.artifact, keepArtifactHotbarSlots))
    : 0;
  const artifact = slots.map((itemId, index) =>
    itemId && (keepAllArtifacts === true || index < keepSlots || pinned[index]) ? itemId : null
  );
  const artifactPinnedSlots = slots.map((itemId, index) =>
    Boolean(itemId && artifact[index] && pinned[index])
  );
  const retainedInventoryIds = new Set(
    (keepAllArtifacts === true ? slots : slots.slice(0, keepSlots)).filter(Boolean)
  );
  return { artifact, artifactPinnedSlots, retainedInventoryIds };
}
export function createEquipmentState() {
  return { ...Object.fromEntries(Object.entries(EQUIPMENT_SLOT_COUNTS).map(([type, count]) => [type, Array(count).fill(null)])), artifactPinnedSlots: Array(EQUIPMENT_SLOT_COUNTS.artifact).fill(false), artifactAutoUseSlots: Array(EQUIPMENT_SLOT_COUNTS.artifact).fill(false) };
}
export function getEquipmentSlot(item) {
  if(item?.disabled===true)return null;
  for(const tag of ["Tool","Sword","Artifact"])if(hasItemTag(item,tag))return tag.toLowerCase();
  return null;
}
export function isEquippableItem(item) { return getEquipmentSlot(item) !== null; }
export function isEquipmentSlotUnlocked(type, index, bonuses = {}) {
  if (!Object.hasOwn(EQUIPMENT_SLOT_COUNTS, type) || !Number.isInteger(index) || index < 0 || index >= EQUIPMENT_SLOT_COUNTS[type]) return false;
  return type === "artifact" || index === 0 || (type === "tool" && index < 1 + (bonuses.tool || 0)) || (type === "sword" && index < 1 + (bonuses.sword || 0));
}
export function getNextAutoEquipSlotIndex(equipmentState, type, bonuses = {}) {
  const slotCount = EQUIPMENT_SLOT_COUNTS[type];
  if (!slotCount) return -1;
  const slots = equipmentState?.[type] || [];
  for (let index = 0; index < slotCount; index += 1) {
    if (isEquipmentSlotUnlocked(type, index, bonuses) && (slots[index] ?? null) === null) return index;
  }
  for (let index = 0; index < slotCount; index += 1) {
    if (isEquipmentSlotUnlocked(type, index)) return index;
  }
  return -1;
}
export function equipItem(equipmentState, itemId, inventoryState, inventoryItems, slotIndex = null, bonuses = {}) {
  const item = inventoryItems.find(entry => entry.id === itemId);
  const slot = getEquipmentSlot(item);
  if (!slot) return { success: false, reason: "not-equippable", equipmentState };
  if ((inventoryState.counts[itemId] ?? 0) < 1) return { success: false, reason: "not-owned", equipmentState };

  const slots = Array.isArray(equipmentState?.[slot]) ? equipmentState[slot] : createEquipmentState()[slot];
  const alreadyEquippedIndex = slots.indexOf(itemId);
  const targetIndex = Number.isInteger(slotIndex)
    ? slotIndex
    : alreadyEquippedIndex >= 0
      ? alreadyEquippedIndex
      : getNextAutoEquipSlotIndex(equipmentState, slot, bonuses);

  if (targetIndex < 0 || !isEquipmentSlotUnlocked(slot, targetIndex, bonuses)) {
    return { success: false, reason: "locked-slot", equipmentState };
  }
  const current = slots[targetIndex] ?? null;
  if (current !== itemId && slots.some((equippedId, index) => index !== targetIndex && equippedId === itemId)) {
    return { success: false, reason: "already-equipped", equipmentState };
  }
  const nextSlots = [...slots];
  nextSlots[targetIndex] = current === itemId ? null : itemId;
  return { success: true, slot, slotIndex: targetIndex, equipmentState: { ...createEquipmentState(), ...equipmentState, [slot]: nextSlots } };
}

/**
 * Move an equipped Artifact to another Artifact slot, swapping with its occupant
 * when necessary. Pin and Auto-Activate state follow the Artifact rather than staying in its old slot.
 */
export function reorderArtifactSlots(equipmentState, fromIndex, toIndex) {
  const slotCount = EQUIPMENT_SLOT_COUNTS.artifact;
  if (
    !Number.isInteger(fromIndex) || !Number.isInteger(toIndex) ||
    fromIndex < 0 || toIndex < 0 || fromIndex >= slotCount || toIndex >= slotCount
  ) {
    return { success:false, changed:false, reason:"invalid-slot", equipmentState };
  }
  if (fromIndex === toIndex) {
    return { success:true, changed:false, reason:null, equipmentState };
  }

  const currentSlots = Array.isArray(equipmentState?.artifact) ? equipmentState.artifact : [];
  const sourceItemId = currentSlots[fromIndex] ?? null;
  if (!sourceItemId) {
    return { success:false, changed:false, reason:"empty-source", equipmentState };
  }

  const nextSlots = Array.from({ length:slotCount }, (_, index) => currentSlots[index] ?? null);
  const nextPinnedSlots = Array.from(
    { length:slotCount },
    (_, index) => equipmentState.artifactPinnedSlots?.[index] === true
  );
  const nextAutoUseSlots = Array.from(
    { length:slotCount },
    (_, index) => equipmentState.artifactAutoUseSlots?.[index] === true
  );
  const targetItemId = nextSlots[toIndex];
  nextSlots[fromIndex] = targetItemId;
  nextSlots[toIndex] = sourceItemId;
  [nextPinnedSlots[fromIndex], nextPinnedSlots[toIndex]] = [nextPinnedSlots[toIndex], nextPinnedSlots[fromIndex]];
  [nextAutoUseSlots[fromIndex], nextAutoUseSlots[toIndex]] = [nextAutoUseSlots[toIndex], nextAutoUseSlots[fromIndex]];

  return {
    success:true,
    changed:true,
    reason:null,
    sourceItemId,
    targetItemId,
    equipmentState:{
      ...createEquipmentState(),
      ...equipmentState,
      artifact:nextSlots,
      artifactPinnedSlots:nextPinnedSlots,
      artifactAutoUseSlots:nextAutoUseSlots,
    },
  };
}

/**
 * Fill every unlocked Tool or Sword slot with the supplied ranked item IDs.
 * IDs are assigned in order (best first); locked slots are left untouched.
 */
export function setAutoEquipment(equipmentState, type, rankedItemIds, bonuses = {}, selectedSlotIndices = null) {
  if (!["tool", "sword"].includes(type) || !Array.isArray(rankedItemIds)) {
    return { success:false, changed:false, reason:"invalid-equipment", equipmentState };
  }
  const slots = Array.isArray(equipmentState?.[type]) ? equipmentState[type] : createEquipmentState()[type];
  const nextSlots = [...slots];
  const targets = Array.isArray(selectedSlotIndices)
    ? [...new Set(selectedSlotIndices)].filter(index => Number.isInteger(index) && isEquipmentSlotUnlocked(type,index,bonuses)).sort((a,b)=>a-b)
    : Array.from({length:EQUIPMENT_SLOT_COUNTS[type]},(_,index)=>index).filter(index=>isEquipmentSlotUnlocked(type,index,bonuses));
  const targetSet = new Set(targets);
  const seen = new Set(nextSlots.filter((itemId,index)=>itemId && !targetSet.has(index)));
  let rankedIndex = 0;
  for (const index of targets) {
    const itemId = rankedItemIds[rankedIndex++];
    nextSlots[index] = typeof itemId === "string" && itemId.length > 0 && !seen.has(itemId) ? itemId : null;
    if (nextSlots[index]) seen.add(nextSlots[index]);
  }
  const changed = nextSlots.some((itemId, index) => itemId !== slots[index]);
  return {
    success:true,
    changed,
    reason:null,
    equipmentState:changed ? { ...createEquipmentState(), ...equipmentState, [type]:nextSlots } : equipmentState,
  };
}

export function getEquippedItem(id, items) { return items.find(item => item.id === id) ?? null; }


/**
 * Put the chosen owned Tool or Sword in its primary slot. If it was already
 * in a secondary slot, preserve the previous primary item by swapping them.
 */
export function setPrimaryEquipment(equipmentState, type, itemId) {
  if (!["tool", "sword"].includes(type) || typeof itemId !== "string" || !itemId) {
    return { success:false, changed:false, reason:"invalid-equipment", equipmentState };
  }
  const slots = Array.isArray(equipmentState?.[type]) ? equipmentState[type] : createEquipmentState()[type];
  if (slots[0] === itemId) return { success:true, changed:false, reason:null, equipmentState };
  const nextSlots = [...slots];
  const existingIndex = nextSlots.indexOf(itemId);
  const previousPrimary = nextSlots[0] ?? null;
  nextSlots[0] = itemId;
  if (existingIndex > 0) nextSlots[existingIndex] = previousPrimary;
  return {
    success:true,
    changed:true,
    reason:null,
    equipmentState:{ ...createEquipmentState(), ...equipmentState, [type]:nextSlots },
  };
}
