export const BIOME_TAGS = Object.freeze({
  PLAINS:"plains", TUNDRA:"tundra", CAVE:"cave", DEEP_CAVERNS:"deep_caverns",
  DESERT:"desert", JUNGLE:"jungle", SUNKEN_SEA:"ocean", VOLCANO:"lava_fields",
  PLAINS_RIVER:"plains_river", PLAINS_FOREST:"plains_forest", PLAINS_FLOWER_FIELD:"plains_flower_field",
  TUNDRA_FROZEN_CAVE:"tundra_frozen_cave", TUNDRA_SPRUCE_FOREST:"tundra_spruce_forest",
  CAVE_STRONGHOLD:"cave_stronghold", DEEP_CAVERNS_TRIAL_CHAMBER:"deep_caverns_trial_chamber",
  DEEP_CAVERNS_ANCIENT_CITY:"deep_caverns_ancient_city", DESERT_PYRAMID:"desert_pyramid",
  DESERT_MESA:"desert_mesa", DESERT_ARCHAEOLOGICAL_SITE:"desert_archaeological_site",
  JUNGLE_TEMPLE:"jungle_temple", SUNKEN_SEA_OCEAN:"sunken_sea_ocean",
  SUNKEN_SEA_CORAL_REEF_FIELD:"sunken_sea_coral_reef_field",
  SUNKEN_SEA_OCEAN_MONUMENT:"sunken_sea_ocean_monument", VOLCANO_LAVA_FIELDS:"volcano_lava_fields",
});
export const BIOME_TAG_VALUES = Object.freeze([...new Set(Object.values(BIOME_TAGS))]);
export const BIOME_TAG_NAMES = Object.freeze({
  plains:"Plains", tundra:"Tundra", cave:"Cave", deep_caverns:"Deep Caverns", desert:"Desert",
  jungle:"Jungle", ocean:"Sunken Sea", lava_fields:"Volcano", plains_river:"River",
  plains_forest:"Forest", plains_flower_field:"Flower Field", tundra_frozen_cave:"Frozen Cave",
  tundra_spruce_forest:"Spruce Forest", cave_stronghold:"Stronghold",
  deep_caverns_trial_chamber:"Trial Chamber", deep_caverns_ancient_city:"Ancient City",
  desert_pyramid:"Desert Pyramid", desert_mesa:"Mesa",
  desert_archaeological_site:"Archaeological Site", jungle_temple:"Jungle Temple",
  sunken_sea_ocean:"Ocean", sunken_sea_coral_reef_field:"Coral Reef Field",
  sunken_sea_ocean_monument:"Ocean Monument", volcano_lava_fields:"Lava Fields",
});
export function normalizeBiomeTags(tags) {
  if (!Array.isArray(tags)) return [];
  return [...new Set(tags.filter(tag => typeof tag === "string" && BIOME_TAG_VALUES.includes(tag)))];
}
export function getBiomeTags(entry) {
  if (!entry || typeof entry !== "object") return [];
  const explicit = normalizeBiomeTags(entry.biomeTags);
  if (explicit.length) return explicit;
  if (typeof entry.subbiomeId === "string") return normalizeBiomeTags([entry.subbiomeId]);
  if (Array.isArray(entry.biomeIds)) return normalizeBiomeTags(entry.biomeIds);
  return normalizeBiomeTags(typeof entry.biomeId === "string" ? [entry.biomeId] : []);
}
export function getBiomeTagNames(tags) {
  return normalizeBiomeTags(tags).map(tag => BIOME_TAG_NAMES[tag] || tag);
}
