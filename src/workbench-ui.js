export function renderRecipeCard(recipe, { can, status, craftAmount = 1 }) {
  const isInsufficient = status === "Missing materials" || status === "Not enough materials";
  const stateClass = can ? "is-ready" : isInsufficient ? "is-insufficient" : "is-unavailable";
  const classes = "recipe-card " + stateClass;
  const disabled = can ? "" : " disabled aria-disabled=\"true\"";
  const amountLabel = "×" + craftAmount;
  const accessibleCraftLabel = "Craft " + recipe.name + " " + amountLabel + ". " + status;
  return '<article class="' + classes + '" data-recipe="' + recipe.id + '" data-craft-amount="' + craftAmount + '" data-recipe-status="' + status + '">' +
    '<button type="button" class="recipe-card-action" data-recipe-craft="' + recipe.id + '" data-craft-amount="' + craftAmount + '"' + disabled + ' aria-label="' + accessibleCraftLabel + '" title="' + accessibleCraftLabel + '">' +
      '<img class="recipe-result-image" src="' + recipe.image + '" alt="">' +
    '</button>' +
    '<div class="recipe-card-content">' +
      '<strong class="recipe-card-title">' + recipe.name + '</strong>' +
      '<span class="recipe-material-preview"><span class="recipe-material-label">Materials</span></span>' +
    '</div>' +
    '<button type="button" class="recipe-info-button" data-recipe-info="' + recipe.id + '" aria-label="View ' + recipe.name + ' recipe details" title="' + recipe.name + ' recipe details">?</button>' +
  '</article>';
}
