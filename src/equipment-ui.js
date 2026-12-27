const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char]);

function renderSlot(type, index, equipmentState, inventoryItems, bonuses) {
  const locked = (type === "tool" || type === "sword") && index > 0 && index >= 1 + (bonuses[type] || 0);
  const itemId = equipmentState[type]?.[index] ?? null;
  const item = itemId ? inventoryItems.find(entry => entry.id === itemId) : null;
  const label = type[0].toUpperCase() + type.slice(1);
  const classes = ["equipment-slot-card", "equipment-" + type];
  if (locked) classes.push("is-locked");
  const ariaLabel = locked ? label + " " + (index + 1) + " locked" : item ? "Unequip " + label + " " + (index + 1) + ": " + item.name : "Empty " + label + " " + (index + 1) + " slot";
  const content = locked ? "Locked" : item ? '<img src="' + escapeHtml(item.image) + '" alt="' + escapeHtml(item.name) + '">' : "";
  const slotButton = '<button type="button" class="' + classes.join(" ") + '" data-equipment-slot="' + type + '" data-slot-index="' + index + '"' +
    (locked ? " disabled" : "") +
    (item ? ' data-unequip-slot="' + type + '"' : "") +
    ' aria-label="' + escapeHtml(ariaLabel) + '" title="' + escapeHtml(ariaLabel) + '">' + content + "</button>";
  if (type !== "artifact" || !item) return slotButton;
  const pinned = equipmentState.artifactPinnedSlots?.[index] === true;
  return '<div class="equipment-artifact-slot-wrap">' + slotButton + '<button type="button" class="artifact-pin-toggle' + (pinned ? " is-pinned" : "") + '" data-artifact-pin-toggle="' + index + '" aria-pressed="' + pinned + '" aria-label="' + (pinned ? "Unpin" : "Pin") + " Artifact slot " + (index + 1) + '" title="' + (pinned ? "Unpin Artifact" : "Pin Artifact") + '">★</button></div>';
}

export function renderEquipmentSlots(equipmentState, inventoryItems, bonuses = {}) {
  const primary = ["tool", "sword"].map(type => '<div class="equipment-group-' + type + '">' + Array.from({ length: 3 }, (_, index) =>
    renderSlot(type, index, equipmentState, inventoryItems, bonuses)
  ).join("") + "</div>").join("");
  const artifacts = Array.from({ length: 6 }, (_, index) =>
    renderSlot("artifact", index, equipmentState, inventoryItems, bonuses)
  ).join("");
  return '<section class="equipment-group equipment-group-primary">' +
    '<div class="equipment-primary-headings"><h4>TOOL</h4><h4>SWORD</h4></div>' +
    '<div class="equipment-slot-grid equipment-primary-grid">' + primary + '</div></section>' +
    '<section class="equipment-group equipment-group-artifact"><h4>ARTIFACT</h4>' +
    '<div class="equipment-slot-grid equipment-artifact-grid">' + artifacts + '</div></section>';
}

export function getEquippedAbilities(equipmentState, inventoryItems) {
  return ["tool", "sword", "artifact"].flatMap(type =>
    (equipmentState[type] || []).flatMap(id => {
      if (!id) return [];
      const item = inventoryItems.find(entry => entry.id === id);
      return (item?.abilities || []).map(ability => typeof ability === "string" ? ability : ability?.description || ability?.name || "").filter(Boolean);
    })
  );
}

export function renderAbilityLog(equipmentState, inventoryItems) {
  const abilities = getEquippedAbilities(equipmentState, inventoryItems);
  if (!abilities.length) return "<li>No special abilities.</li>";
  return abilities.map(ability => "<li>" + escapeHtml(ability) + "</li>").join("");
}
