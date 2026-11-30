export function renderRecipeCard(recipe, inventoryItems, { can, status, materials, requirements, craftAmount = 1 }) {
  const unavailable = !can && !["Already crafted", "Biome locked"].includes(status);
  const classes = "recipe-card" + (unavailable ? " is-unavailable" : "");
  return '<button type="button" class="' + classes + '" data-recipe="' + recipe.id + '" data-craft-amount="' + craftAmount + '"' + (can ? "" : " disabled aria-disabled=\"true\"") + ' aria-label="Craft ' + recipe.name + ' x' + craftAmount + '. ' + status + '">' +
    '<img class="recipe-result-image" src="' + recipe.image + '" alt="' + recipe.name + '">' +
    '<span class="recipe-details">' +
      '<span class="recipe-line recipe-title-line"><strong>' + recipe.name + '</strong><span class="recipe-craft-action"><small>' + status + '</small><b>x' + craftAmount + '</b></span></span>' +
      '<span class="recipe-line"><b>Mat:</b><span class="recipe-ingredients">' + materials + '</span></span>' +
      '<span class="recipe-line"><b>Req:</b><span class="recipe-ingredients">' + requirements + '</span></span>' +
      '<span class="recipe-line recipe-flavor"><span>' + recipe.flavorText + '</span></span>' +
    '</span>' +
  '</button>';
}
