export function renderRecipeCard(recipe, { can, status, materials, requirements, extraMaterialsCount = 0, craftAmount = 1 }) {
  const unavailable = !can && !["Already crafted", "Biome locked"].includes(status);
  const disabled = can ? "" : " disabled aria-disabled=\"true\"";
  const classes = "recipe-card" + (unavailable ? " is-unavailable" : "");
  const amountLabel = "×" + craftAmount;
  const moreMaterials = extraMaterialsCount > 0
    ? '<button type="button" class="recipe-more-materials" data-recipe-info="' + recipe.id + '" aria-label="View all recipe materials for ' + recipe.name + '" title="View all materials">+' + extraMaterialsCount + '</button>'
    : "";
  return '<article class="' + classes + '" data-recipe="' + recipe.id + '" data-craft-amount="' + craftAmount + '" aria-disabled="' + String(!can) + '">' +
    '<button type="button" class="recipe-info-button" data-recipe-info="' + recipe.id + '" aria-label="View ' + recipe.name + ' recipe details" title="Recipe details">?</button>' +
    '<button type="button" class="recipe-card-action" data-recipe-craft="' + recipe.id + '" data-craft-amount="' + craftAmount + '"' + disabled + ' aria-label="Craft ' + recipe.name + ' ' + amountLabel + '. ' + status + '">' +
      '<span class="recipe-card-heading"><img class="recipe-result-image" src="' + recipe.image + '" alt=""><span class="recipe-card-title"><strong>' + recipe.name + '</strong><small class="recipe-status">' + status + '</small></span></span>' +
      '<span class="recipe-craft-amount">' + amountLabel + '</span>' +
    '</button>' +
    '<div class="recipe-material-preview" aria-label="Crafting materials">' +
      '<span class="recipe-material-items">' + (materials || '<span class="recipe-none">No materials</span>') + '</span>' +
      moreMaterials +
      '<span class="recipe-requirements-preview"><strong>Req</strong>' + (requirements || '<span class="recipe-none">None</span>') + '</span>' +
    '</div>' +
  '</article>';
}
