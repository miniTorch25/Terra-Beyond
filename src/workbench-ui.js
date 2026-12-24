export function renderRecipeCard(recipe, { can, status, craftAmount = 1 }) {
  const classes = "recipe-card " + (can ? "is-ready" : "is-unavailable");
  const disabled = can ? "" : " disabled aria-disabled=\"true\"";
  const amountLabel = "×" + craftAmount;
  const accessibleCraftLabel = "Craft " + recipe.name + " " + amountLabel + ". " + status;
  return '<article class="' + classes + '" data-recipe="' + recipe.id + '" data-craft-amount="' + craftAmount + '" data-recipe-status="' + status + '" aria-disabled="' + String(!can) + '">' +
    '<button type="button" class="recipe-card-action" data-recipe-craft="' + recipe.id + '" data-craft-amount="' + craftAmount + '"' + disabled + ' aria-label="' + accessibleCraftLabel + '" title="' + accessibleCraftLabel + '">' +
      '<img class="recipe-result-image" src="' + recipe.image + '" alt="">' +
    '</button>' +
    '<button type="button" class="recipe-info-button" data-recipe-info="' + recipe.id + '" aria-label="View ' + recipe.name + ' recipe details" title="' + recipe.name + ' recipe details">?</button>' +
  '</article>';
}
