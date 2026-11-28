const SLOT_COUNT = 6;
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
})[char]);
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
