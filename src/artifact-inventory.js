export function sortArtifactInventoryItems(artifacts, recipes, biomeOrder = []) {
  const biomeRank = new Map(biomeOrder.map((id, index) => [id, index]));
  const recipeByItemId = new Map((recipes || []).map(recipe => [recipe.itemId || recipe.id, recipe]));
  const difficulty = item => {
    const materials = Object.values(recipeByItemId.get(item.id)?.materials || {});
    return {
      total: materials.reduce((sum, amount) => sum + (Number.isFinite(amount) && amount > 0 ? amount : 0), 0),
      types: materials.length,
    };
  };
  return (Array.isArray(artifacts) ? artifacts : [])
    .map((item, index) => ({ item, index, rank: biomeRank.get(item.biomeId) ?? Number.MAX_SAFE_INTEGER, difficulty: difficulty(item) }))
    .sort((a, b) => a.rank - b.rank
      || a.difficulty.total - b.difficulty.total
      || a.difficulty.types - b.difficulty.types
      || a.index - b.index)
    .map(entry => entry.item);
}
