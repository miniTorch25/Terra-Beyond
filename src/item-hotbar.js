import { hasAnyItemTag } from "./item-tags.js?v=item-tags-system-20261224";

export const ITEM_HOTBAR_SLOT_COUNT = 6;

const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
})[char]);

export function createItemHotbarState() {
  return Array(ITEM_HOTBAR_SLOT_COUNT).fill(null);
}

export function isItemHotbarItem(item) {
  return Boolean(item && item.disabled !== true && hasAnyItemTag(item,["Item","Liquid"]));
}

export function normalizeItemHotbarState(savedSlots, inventoryItems = []) {
  const normalized = createItemHotbarState();
  if (!Array.isArray(savedSlots)) return normalized;
  const knownItems = new Map(inventoryItems.map(item => [item.id, item]));
  const used = new Set();
  for (let index = 0; index < ITEM_HOTBAR_SLOT_COUNT; index += 1) {
    const itemId = savedSlots[index];
    const item = typeof itemId === "string" ? knownItems.get(itemId) : null;
    if (!item || !isItemHotbarItem(item) || used.has(itemId)) continue;
    normalized[index] = itemId;
    used.add(itemId);
  }
  return normalized;
}

export function setItemHotbarSlot(itemHotbarState, itemId, inventoryItems, slotIndex) {
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= ITEM_HOTBAR_SLOT_COUNT) {
    return { success: false, reason: "invalid-slot", state: normalizeItemHotbarState(itemHotbarState, inventoryItems) };
  }
  const item = inventoryItems.find(entry => entry.id === itemId);
  if (!isItemHotbarItem(item)) {
    return { success: false, reason: "not-allowed", state: normalizeItemHotbarState(itemHotbarState, inventoryItems) };
  }
  const next = normalizeItemHotbarState(itemHotbarState, inventoryItems);
  const replacedItemId = next[slotIndex];
  for (let index = 0; index < next.length; index += 1) {
    if (next[index] === itemId) next[index] = null;
  }
  next[slotIndex] = itemId;
  return { success: true, state: next, slotIndex, replacedItemId };
}

export function removeItemHotbarSlot(itemHotbarState, slotIndex, inventoryItems = []) {
  if (!Number.isInteger(slotIndex) || slotIndex < 0 || slotIndex >= ITEM_HOTBAR_SLOT_COUNT) {
    return { success: false, reason: "invalid-slot", state: normalizeItemHotbarState(itemHotbarState, inventoryItems) };
  }
  const next = normalizeItemHotbarState(itemHotbarState, inventoryItems);
  const removedItemId = next[slotIndex];
  if (!removedItemId) return { success: false, reason: "empty-slot", state: next };
  next[slotIndex] = null;
  return { success: true, state: next, slotIndex, removedItemId };
}

export function getNextAutoItemHotbarSlotIndex(itemHotbarState) {
  const slots = Array.isArray(itemHotbarState) ? itemHotbarState : createItemHotbarState();
  for (let index = 0; index < ITEM_HOTBAR_SLOT_COUNT; index += 1) {
    if (!slots[index]) return index;
  }
  return 0;
}

export function renderItemHotbar(itemHotbarState, inventoryItems, inventoryCounts = {}, context = "game") {
  const slots = normalizeItemHotbarState(itemHotbarState, inventoryItems);
  const items = Array.isArray(inventoryItems) ? inventoryItems : [];
  return Array.from({ length: ITEM_HOTBAR_SLOT_COUNT }, (_, index) => {
    const itemId = slots[index] ?? null;
    const item = itemId ? items.find(entry => entry.id === itemId) : null;
    const rawCount = item ? Number(inventoryCounts?.[itemId] ?? 0) : 0;
    const count = Number.isFinite(rawCount) ? Math.max(0, Math.floor(rawCount)) : 0;
    const unavailable = Boolean(item && count === 0);
    const classes = ["item-hotbar-slot", item ? "is-filled" : "is-empty"];
    if (unavailable) classes.push("is-unavailable");
    const gearContext = context === "gear";
    const slotLabel = item
      ? gearContext
        ? "Unequip " + item.name + " from Item Hotbar slot " + (index + 1)
        : "Item Hotbar slot " + (index + 1) + ": " + item.name + ", " + count.toLocaleString("en-US") + " in Inventory" + (unavailable ? ", unavailable" : "")
      : "Empty Item Hotbar slot " + (index + 1);
    const content = item
      ? '<img src="' + escapeHtml(item.image) + '" alt=""><span class="item-hotbar-count">' + count.toLocaleString("en-US") + '</span>'
      : '<span class="item-hotbar-empty" aria-hidden="true">+</span>';
    const action = item && gearContext
      ? ' data-item-hotbar-unequip="' + escapeHtml(item.id) + '"'
      : item && !unavailable
        ? ' data-item-hotbar-use="' + escapeHtml(item.id) + '"'
        : ' aria-disabled="true"';
    return '<button type="button" class="' + classes.join(" ") + '" data-item-hotbar-slot="' + index +
      '" data-item-hotbar-context="' + escapeHtml(context) + '"' +
      (item ? ' data-item-hotbar-item="' + escapeHtml(item.id) + '"' : "") + action +
      ' aria-label="' + escapeHtml(slotLabel) + '" title="' + escapeHtml(slotLabel) + '">' +
      '<span class="item-hotbar-index">' + (index + 1) + '</span>' + content + '</button>';
  }).join("");
}
