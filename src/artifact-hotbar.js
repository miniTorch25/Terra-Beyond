import { isEquipmentSlotUnlocked } from "./equipment.js?v=item-tags-system-20261224";

import { getPickingGlovesStatus, getWoodBucketStatus, getDynamiteStatus, getFlintAndSteelStatus } from "./artifact-abilities.js?v=artifact-flint-and-steel-20270101";

const SLOT_COUNT = 6;
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
export function renderEquipmentHotbar(equipmentState, inventoryItems, bonuses = {}) {
  const items = Array.isArray(inventoryItems) ? inventoryItems : [];
  return ["tool", "sword"].flatMap(type => Array.from({ length: 3 }, (_, index) => {
    const locked = !isEquipmentSlotUnlocked(type, index, bonuses);
    const itemId = equipmentState?.[type]?.[index] ?? null;
    const item = itemId ? items.find(entry => entry.id === itemId) : null;
    const label = type === "tool" ? "Tool" : "Weapon";
    const slotNumber = index + 1;
    const classes = ["equipment-hotbar-slot", "equipment-hotbar-" + type];
    if (locked) classes.push("is-locked");
    if (item) classes.push("is-filled");
    const content = item
      ? '<img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.name) + '">'
      : locked ? '<span class="equipment-hotbar-lock">Locked</span>' : '<span class="equipment-hotbar-empty">+</span>';
    return '<div class="' + classes.join(" ") + '" role="img" aria-label="' +
      escapeHtml(item ? label + " slot " + slotNumber + ": " + item.name : locked ? label + " slot " + slotNumber + " locked" : "Empty " + label + " slot") +
      '"><span class="equipment-hotbar-index">' + (type === "tool" ? slotNumber : slotNumber + 3) +
      '</span>' + content + '</div>';
  })).join("");
}

export function renderArtifactHotbar(equipmentState, inventoryItems, artifactAbilityState = null, now = Date.now(), inventoryCounts = {}, maxUsesBonus = 0) {
  const equipped = Array.isArray(equipmentState?.artifact) ? equipmentState.artifact : [];
  const items = Array.isArray(inventoryItems) ? inventoryItems : [];
  return Array.from({ length: SLOT_COUNT }, (_, index) => {
    const itemId = equipped[index] ?? null;
    const item = itemId ? items.find(entry => entry.id === itemId) : null;
    if (!item) return '<button type="button" class="artifact-hotbar-slot is-empty" data-slot-index="' + index +
      '" disabled aria-label="Empty Artifact slot ' + (index + 1) + '" title="Empty Artifact slot ' + (index + 1) + '">' +
      '<span class="artifact-hotbar-index">' + (index + 1) + '</span><span class="artifact-hotbar-empty" aria-hidden="true">+</span></button>';

    const uses = item.id === "picking_gloves" ? getPickingGlovesStatus(artifactAbilityState, now, maxUsesBonus) : null;
    const bucket = item.id === "wood_bucket" ? getWoodBucketStatus(artifactAbilityState, now, maxUsesBonus) : null;
    const dynamite = item.id === "dynamite" ? getDynamiteStatus(artifactAbilityState, now, maxUsesBonus) : null;
    const flint = item.id === "flint_and_steel" ? getFlintAndSteelStatus(artifactAbilityState, now) : null;
    const cooldown = uses || bucket || dynamite || flint;
    const chargeStatus = uses || bucket || dynamite;
    const cooling = Boolean(cooldown?.onCooldown);
    const owned = (inventoryCounts?.[item.id] ?? 0) > 0;
    const unavailable = !owned;
    const stateLabel = chargeStatus ? ', ' + chargeStatus.usesRemaining + ' of ' + chargeStatus.maxUses + ' uses remaining' : '';
    const cooldownLabel = cooling ? ', cooldown ' + cooldown.cooldownSeconds + ' seconds' : '';
    const unavailableLabel = unavailable ? ', unavailable until re-crafted' : '';
    return '<button type="button" class="artifact-hotbar-slot is-filled' + (cooling ? ' is-cooldown' : '') + (unavailable ? ' is-unavailable' : '') + '" data-artifact-use="' + escapeHtml(item.id) +
      '" data-slot-index="' + index + '"' + (cooling || unavailable ? ' disabled' : '') + ' aria-label="Use Artifact slot ' + (index + 1) + ': ' + escapeHtml(item.name) + escapeHtml(stateLabel + cooldownLabel + unavailableLabel) +
      '" title="' + escapeHtml(item.name) + (chargeStatus ? ' · ' + chargeStatus.usesRemaining + '/' + chargeStatus.maxUses : '') + cooldownLabel + (unavailable ? ' · Unavailable until re-crafted' : '') + '">' +
      '<span class="artifact-hotbar-index">' + (index + 1) + '</span><img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.name) + '">' +
      (chargeStatus ? '<span class="artifact-hotbar-count" aria-hidden="true">' + chargeStatus.usesRemaining + '/' + chargeStatus.maxUses + '</span>' : '') +
      (cooling ? '<span class="artifact-hotbar-cooldown" aria-live="off" aria-hidden="true">' + cooldown.cooldownSeconds + '</span>' : '') +
      '</button>';
  }).join("");
}
