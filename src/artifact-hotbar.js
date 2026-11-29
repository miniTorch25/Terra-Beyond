const SLOT_COUNT = 6;
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
export function renderEquipmentHotbar(equipmentState, inventoryItems) {
  const items = Array.isArray(inventoryItems) ? inventoryItems : [];
  return ["tool", "sword"].flatMap(type => Array.from({ length: 3 }, (_, index) => {
    const locked = index > 0;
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

export function renderArtifactHotbar(equipmentState, inventoryItems) {
  const equipped = Array.isArray(equipmentState?.artifact) ? equipmentState.artifact : [];
  const items = Array.isArray(inventoryItems) ? inventoryItems : [];
  return Array.from({ length: SLOT_COUNT }, (_, index) => {
    const itemId = equipped[index] ?? null;
    const item = itemId ? items.find(entry => entry.id === itemId) : null;
    if (!item) return '<button type="button" class="artifact-hotbar-slot is-empty" data-slot-index="' + index +
      '" disabled aria-label="Empty Artifact slot ' + (index + 1) + '" title="Empty Artifact slot ' + (index + 1) + '">' +
      '<span class="artifact-hotbar-index">' + (index + 1) + '</span><span class="artifact-hotbar-empty" aria-hidden="true">+</span></button>';
    return '<button type="button" class="artifact-hotbar-slot is-filled" data-artifact-use="' + escapeHtml(item.id) +
      '" data-slot-index="' + index + '" aria-label="Use Artifact slot ' + (index + 1) + ': ' + escapeHtml(item.name) +
      '" title="' + escapeHtml(item.name) + '"><span class="artifact-hotbar-index">' + (index + 1) +
      '</span><img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.name) + '"></button>';
  }).join("");
}
