export function formatRecipeDetailQuantity(perCraft, multiplier, total, owned, showMultiplier = false) {
  return showMultiplier
    ? String(perCraft) + ' (× ' + String(multiplier) + ' = ' + String(total) + ') / ' + String(owned)
    : String(perCraft) + ' / ' + String(owned);
}

export function renderRecipeCard(recipe, {
  can,
  status,
  materials = "",
  requirements = "",
  extraMaterialsCount = 0,
  craftAmount = 1,
}) {
  const isInsufficient = status === "Missing materials" || status === "Not enough materials";
  const stateClass = can ? "is-ready" : isInsufficient ? "is-insufficient" : "is-unavailable";
  const classes = "recipe-card " + stateClass;
  const disabled = can ? "" : " disabled aria-disabled=\"true\"";
  const amountLabel = "×" + craftAmount;
  const accessibleCraftLabel = "Craft " + recipe.name + " " + amountLabel + ". " + status;
  const nameLength = Array.from(String(recipe.name || "")).length;
  const titleFontSize = Math.max(8, Math.min(13.5, 13.5 - Math.max(0, nameLength - 10) * 0.36));
  const materialList = materials || '<span class="recipe-none">N/A</span>';
  const requirementList = requirements || '<span class="recipe-none">N/A</span>';
  const moreMaterials = extraMaterialsCount > 0
    ? '<button type="button" class="recipe-more-materials" data-recipe-info="' + recipe.id + '" aria-label="View all materials required to craft ' + recipe.name + '" title="View all ' + (extraMaterialsCount + 3) + ' materials">+' + extraMaterialsCount + '</button>'
    : '';

  return '<article class="' + classes + '" data-recipe="' + recipe.id + '" data-craft-amount="' + craftAmount + '" data-recipe-status="' + status + '">' +
    '<button type="button" class="recipe-card-action" data-recipe-craft="' + recipe.id + '" data-craft-amount="' + craftAmount + '"' + disabled + ' aria-label="' + accessibleCraftLabel + '" title="' + accessibleCraftLabel + '">' +
      '<img class="recipe-result-image" src="' + recipe.image + '" alt="">' +
    '</button>' +
    '<div class="recipe-card-content">' +
      '<strong class="recipe-card-title" style="font-size:' + titleFontSize + 'px">' + recipe.name + '</strong>' +
    '</div>' +
    '<div class="recipe-costs-row">' +
      '<div class="recipe-material-preview">' + materialList + moreMaterials + '</div>' +
      '<span class="recipe-cost-label">Req:</span>' +
      '<div class="recipe-requirement-preview">' + requirementList + '</div>' +
    '</div>' +
    '<button type="button" class="recipe-info-button" data-recipe-info="' + recipe.id + '" aria-label="View ' + recipe.name + ' recipe details" title="' + recipe.name + ' recipe details">?</button>' +
  '</article>';
}
