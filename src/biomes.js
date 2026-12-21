export const BIOMES = Object.freeze([
  Object.freeze({
    id: "plains",
    act: 1,
    name: "Plains",
    description: "An open grassland with gentle terrain. Oak trees, grass, stone, and emerald deposits can be found here.",
    unlocked: true,
    unlockCost: null,
  }),
  Object.freeze({
    id: "tundra",
    act: 1,
    name: "Tundra",
    description: "A cold northern biome covered in snow and ice. Spruce trees, frozen water, berries, and sapphire deposits are found here.",
    unlocked: false,
    unlockCost: Object.freeze([
      Object.freeze({ itemId: "item_grass", amount: 60 }),
      Object.freeze({ itemId: "pumpkin", amount: 55 }),
      Object.freeze({ itemId: "wood_scrap", amount: 50 }),
      Object.freeze({ itemId: "cobble_rock", amount: 35 }),
      Object.freeze({ itemId: "emerald", amount: 10 }),
    ]),
  }),
  Object.freeze({
    id: "cave",
    act: 1,
    name: "Cave",
    description: "A deep underground biome filled with stone and increasingly rare mineral deposits, from Coal and Copper to Iron and Lead.",
    unlocked: false,
    unlockCost: Object.freeze([
      Object.freeze({ itemId: "sweet_berry", amount: 60 }),
      Object.freeze({ itemId: "snowball", amount: 40 }),
      Object.freeze({ itemId: "spruce_wood", amount: 20 }),
      Object.freeze({ itemId: "sapphire", amount: 8 }),
    ]),
  }),
  Object.freeze({
    id: "deep_caverns",
    act: 1,
    requiredPrestige: 1,
    name: "Deep Caverns",
    description: "A remote underground layer of dense Deepslate and increasingly rare Lapis, Gold, Tungsten, and Diamond deposits.",
    unlocked: false,
    unlockCost: Object.freeze([
      Object.freeze({ itemId: "stone_item", amount: 75 }),
      Object.freeze({ itemId: "coal", amount: 40 }),
      Object.freeze({ itemId: "copper_bar", amount: 35 }),
      Object.freeze({ itemId: "iron_bar", amount: 30 }),
      Object.freeze({ itemId: "lead_bar", amount: 30 }),
    ]),
  }),
  Object.freeze({ id:"desert", act:1, name:"Desert", description:"A sun-scorched expanse of shifting sand, ancient ruins, hardy cacti, and precious Topaz deposits.", unlocked:false, requiredPrestige:2, unlockCost:Object.freeze([Object.freeze({itemId:"deepslate_item",amount:60}),Object.freeze({itemId:"lapis_cube",amount:60}),Object.freeze({itemId:"gold_bar",amount:45}),Object.freeze({itemId:"tungsten_bar",amount:35}),Object.freeze({itemId:"diamond",amount:8})]) }),
  Object.freeze({
    id: "jungle",
    act: 1,
    name: "Jungle",
    description: "A lush tropical biome of towering jungle trees, dangerous spike traps, rich peat beds, and valuable Nickel, Jade, Titanium, and Manganese deposits.",
    unlocked: false,
    requiredPrestige: 3,
    unlockCost: Object.freeze([
      Object.freeze({ itemId: "item_sand", amount: 50 }),
      Object.freeze({ itemId: "item_cactus", amount: 50 }),
      Object.freeze({ itemId: "sand_pebble", amount: 30 }),
      Object.freeze({ itemId: "ancient_inscription", amount: 15 }),
      Object.freeze({ itemId: "topaz", amount: 5 }),
    ]),
  }),
  Object.freeze({
    id: "ocean",
    act: 1,
    // The stable "ocean" ID preserves existing saves and theme selectors.
    name: "Sunken Sea",
    description: "A vast sunken ocean biome of shifting sea sand, rugged sea rock, living Prismarine crystals, and valuable Cobalt, Chromium, Sodium, and Aquamarine deposits.",
    unlocked: false,
    requiredPrestige: 5,
    unlockCost: Object.freeze([
      Object.freeze({ itemId: "jungle_wood", amount: 75 }),
      Object.freeze({ itemId: "nickel_rod", amount: 30 }),
      Object.freeze({ itemId: "jade", amount: 40 }),
      Object.freeze({ itemId: "titanium_bar", amount: 15 }),
      Object.freeze({ itemId: "manganese", amount: 15 }),
      Object.freeze({ itemId: "invar_plate", amount: 10 }),
    ]),
  }),
  Object.freeze({
    id: "lava_fields",
    act: 1,
    name: "Volcano",
    description: "A volcanic biome of tough Tuff, Rose Quartz, Brimstone, Cinnabar, and rare Obsidian. Its Slag sources flow with molten amber liquid.",
    unlocked: false,
    requiredPrestige: 7,
    unlockCost: Object.freeze([
      Object.freeze({ itemId: "cobalt_ingot", amount: 25 }),
      Object.freeze({ itemId: "chromium_plate", amount: 25 }),
      Object.freeze({ itemId: "sodium", amount: 20 }),
      Object.freeze({ itemId: "chromarine_ingot", amount: 15 }),
      Object.freeze({ itemId: "abyssalite_plate", amount: 5 }),
    ]),
  }),
  Object.freeze({
    id: "nether",
    act: 2,
    name: "Nether",
    description: "Planned biome. Gameplay, unlock requirements, and biome details will be added in a future update.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "twilight_forest",
    act: 2,
    name: "Twilight Forest",
    description: "Planned biome. Gameplay, unlock requirements, and biome details will be added in a future update.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "wasteland",
    act: 2,
    name: "Wasteland",
    description: "Planned biome. Gameplay, unlock requirements, and biome details will be added in a future update.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "aether",
    act: 2,
    name: "Aether",
    description: "Planned biome. Gameplay, unlock requirements, and biome details will be added in a future update.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "dwarven_mines",
    act: 2,
    name: "Dwarven Mines",
    description: "Planned biome. Gameplay, unlock requirements, and biome details will be added in a future update.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "the_end",
    act: 2,
    name: "The End",
    description: "Planned biome. Gameplay, unlock requirements, and biome details will be added in a future update.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "dragon_rift",
    act: 2,
    name: "Dragon Rift",
    description: "Planned biome. Gameplay, unlock requirements, and biome details will be added in a future update.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "moon",
    act: 3,
    name: "Moon",
    description: "Planned biome. Gameplay, unlock requirements, and biome details will be added in a future update.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "mars",
    act: 3,
    name: "Mars",
    description: "Planned biome. Gameplay, unlock requirements, and biome details will be added in a future update.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "neptune",
    act: 3,
    name: "Neptune",
    description: "Planned biome. Gameplay, unlock requirements, and biome details will be added in a future update.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "death_star",
    act: 3,
    name: "Death Planet",
    description: "Planned biome. Gameplay, unlock requirements, and biome details will be added in a future update.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "primal_earth",
    act: 3,
    name: "Primal Earth",
    description: "Planned biome. Gameplay, unlock requirements, and biome details will be added in a future update.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "sun",
    act: 3,
    name: "Sun",
    description: "Planned biome. Gameplay, unlock requirements, and biome details will be added in a future update.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "cosmos",
    act: 3,
    name: "Cosmos",
    description: "Planned biome. Gameplay, unlock requirements, and biome details will be added in a future update.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
]);

export const SUBBIOMES = Object.freeze([
  Object.freeze({
    id: "plains_river",
    biomeId: "plains",
    name: "River",
    description: "A winding river through the Plains. Grass and Cobblestone are common, Emerald Ore is extremely rare, Oak Logs never spawn, and every block has a 75% chance to appear with a Water source.",
    planned: false,
    unlocked: false,
    unlockCost: Object.freeze([
      Object.freeze({ itemId: "item_grass", amount: 45 }),
      Object.freeze({ itemId: "wood_scrap", amount: 30 }),
      Object.freeze({ itemId: "emerald", amount: 5 }),
    ]),
  }),
  Object.freeze({ id: "plains_forest", biomeId: "plains", name: "Forest", description: "A planned Plains sub-biome. Its environment, unlock requirements, and gameplay will be added in a future update.", planned: true }),
  Object.freeze({ id: "plains_flower_field", biomeId: "plains", name: "Flower Field", description: "A planned Plains sub-biome. Its environment, unlock requirements, and gameplay will be added in a future update.", planned: true }),

  Object.freeze({ id: "tundra_frozen_cave", biomeId: "tundra", name: "Frozen Cave", description: "A planned Tundra sub-biome of ice-lined passages and frozen underground chambers. Its environment and gameplay will be added in a future update.", planned: true }),
  Object.freeze({ id: "tundra_spruce_forest", biomeId: "tundra", name: "Spruce Forest", description: "A planned Tundra sub-biome of dense snow-covered Spruce trees. Its environment and gameplay will be added in a future update.", planned: true }),
  Object.freeze({ id: "cave_stronghold", biomeId: "cave", name: "Stronghold", description: "A planned Cave sub-biome containing ancient fortified underground halls. Its environment and gameplay will be added in a future update.", planned: true }),
  Object.freeze({ id: "deep_caverns_trial_chamber", biomeId: "deep_caverns", name: "Trial Chamber", description: "A planned Deep Caverns sub-biome built around a challenging underground trial complex. Its environment and gameplay will be added in a future update.", planned: true }),
  Object.freeze({ id: "deep_caverns_ancient_city", biomeId: "deep_caverns", name: "Ancient City", description: "A planned Deep Caverns sub-biome containing the remains of a vast ancient settlement. Its environment and gameplay will be added in a future update.", planned: true }),
  Object.freeze({ id: "desert_pyramid", biomeId: "desert", name: "Desert Pyramid", description: "A planned Desert sub-biome centered on a buried sandstone pyramid and its hidden chambers. Its environment and gameplay will be added in a future update.", planned: true }),
  Object.freeze({ id: "desert_mesa", biomeId: "desert", name: "Mesa", description: "A planned Desert sub-biome of layered terracotta plateaus and eroded rock formations. Its environment and gameplay will be added in a future update.", planned: true }),
  Object.freeze({ id: "desert_archaeological_site", biomeId: "desert", name: "Archaeological Site", description: "A planned Desert sub-biome containing excavation grounds and traces of a lost civilization. Its environment and gameplay will be added in a future update.", planned: true }),
  Object.freeze({ id: "jungle_temple", biomeId: "jungle", name: "Jungle Temple", description: "A planned Jungle sub-biome featuring an overgrown temple hidden beneath the canopy. Its environment and gameplay will be added in a future update.", planned: true }),
  Object.freeze({ id: "sunken_sea_ocean", biomeId: "ocean", name: "Ocean", description: "A planned open-water sub-biome within the Sunken Sea. It is separate from the main Sunken Sea biome and will receive its own environment and gameplay in a future update.", planned: true }),
  Object.freeze({ id: "sunken_sea_coral_reef_field", biomeId: "ocean", name: "Coral Reef Field", description: "A planned Sunken Sea sub-biome of colorful coral formations and reef life. Its environment and gameplay will be added in a future update.", planned: true }),
  Object.freeze({ id: "sunken_sea_ocean_monument", biomeId: "ocean", name: "Ocean Monument", description: "A planned Sunken Sea sub-biome featuring a massive submerged monument. Its environment and gameplay will be added in a future update.", planned: true }),
  Object.freeze({ id: "volcano_lava_fields", biomeId: "lava_fields", name: "Lava Fields", description: "A planned Volcano sub-biome of broad molten fields and volcanic terrain. Its environment and gameplay will be added in a future update.", planned: true }),
]);

export function getSubbiomes(biomeId, hideUpcomingBiomes = true) {
  return SUBBIOMES.filter(subbiome =>
    subbiome.biomeId === biomeId && (!hideUpcomingBiomes || !subbiome.planned)
  );
}

export function getSubbiomeById(id) {
  return SUBBIOMES.find(subbiome => subbiome.id === id) || null;
}

export function canUnlockSubbiome(subbiome, unlockedBiomeIds) {
  return Boolean(
    subbiome
    && subbiome.planned !== true
    && unlockedBiomeIds instanceof Set
    && unlockedBiomeIds.has(subbiome.biomeId)
  );
}

function normalizeUnlockCosts(entry) {
  if (!entry || entry.unlockCost == null || entry.unlockCost === "") return [];
  const costs = Array.isArray(entry.unlockCost) ? entry.unlockCost : [entry.unlockCost];
  return costs.filter(cost => cost && typeof cost === "object" && typeof cost.itemId === "string" && Number.isFinite(cost.amount) && cost.amount > 0);
}

export function getBiomeUnlockCosts(biome) {
  return normalizeUnlockCosts(biome);
}

export function getSubbiomeUnlockCosts(subbiome) {
  return normalizeUnlockCosts(subbiome);
}

export function getBiomeAction(biome, currentBiomeId) {
  if (!biome || typeof biome.id !== "string") throw new TypeError("A valid biome is required.");
  if (biome.id === currentBiomeId) return "Current";
  if (biome.unlocked) return "Visit";
  if (biome.unlockCost === null || biome.unlockCost === undefined || biome.unlockCost === "") return "Lock";
  return typeof biome.unlockCost === "string" ? biome.unlockCost : "Unlock";
}

export function getBiomeById(id) {
  return BIOMES.find((biome) => biome.id === id) || null;
}

/**
 * Keep the first locked biome visible as the next unlock target, but hide later locked biomes.
 * Previously unlocked biomes remain visible so legacy progress is never hidden.
 */
export function getVisibleBiomes(biomes, unlockedBiomeIds, hideUpcomingBiomes = true) {
  if (!hideUpcomingBiomes) return [...biomes];
  const firstLockedIndex = biomes.findIndex((biome) => !unlockedBiomeIds.has(biome.id));
  if (firstLockedIndex === -1) return [...biomes];
  return biomes.filter((biome, index) => unlockedBiomeIds.has(biome.id) || index <= firstLockedIndex);
}
