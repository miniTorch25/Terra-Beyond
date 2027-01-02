export const BIOMES = Object.freeze([
  Object.freeze({
    id: "plains",
    act: 1,
    name: "Plains",
    description: "Welcome to the Plains: grass is everywhere, Emeralds are shy, and every tree is basically a free lumber subscription.",
    unlocked: true,
    unlockCost: null,
  }),
  Object.freeze({
    id: "tundra",
    act: 1,
    name: "Tundra",
    description: "A freezer with a landscape attached. Expect Spruce, frozen water, berries, and Sapphire hiding where your fingers cannot reach.",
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
    description: "The ceiling is low, the rocks are stubborn, and Coal, Copper, Iron, and Lead have all decided to live down here.",
    unlocked: false,
    unlockCost: Object.freeze([
      Object.freeze({ itemId: "sweet_berry", amount: 60 }),
      Object.freeze({ itemId: "snowball", amount: 40 }),
      Object.freeze({ itemId: "spruce_wood", amount: 20 }),
      Object.freeze({ itemId: "sapphire", amount: 18 }),
      Object.freeze({ itemId: "permafrost_core", amount: 18 }),
      Object.freeze({ itemId: "cthonic_ice_shards", amount: 8 }),
    ]),
  }),
  Object.freeze({
    id: "deep_caverns",
    act: 1,
    requiredPrestige: 1,
    name: "Deep Caverns",
    description: "Where Deepslate gets serious and Diamonds become rumours. Lapis, Gold, and Tungsten are also accepting visitors with strong Picks.",
    unlocked: false,
    unlockCost: Object.freeze([
      Object.freeze({ itemId: "stone_item", amount: 75 }),
      Object.freeze({ itemId: "coal", amount: 40 }),
      Object.freeze({ itemId: "copper_bar", amount: 35 }),
      Object.freeze({ itemId: "iron_bar", amount: 30 }),
      Object.freeze({ itemId: "lead_bar", amount: 30 }),
    ]),
  }),
  Object.freeze({ id:"desert", act:1, name:"Desert", description:"An enormous sandbox with ancient mysteries, suspicious sand, Cacti, and Topaz. Bring water; the sun has no chill.", unlocked:false, requiredPrestige:2, unlockCost:Object.freeze([Object.freeze({itemId:"deepslate_item",amount:60}),Object.freeze({itemId:"lapis_cube",amount:60}),Object.freeze({itemId:"gold_bar",amount:45}),Object.freeze({itemId:"tungsten_bar",amount:35}),Object.freeze({itemId:"diamond",amount:8})]) }),
  Object.freeze({
    id: "jungle",
    act: 1,
    name: "Jungle",
    description: "A very green place with very pointy hospitality. Peat, Nickel, Jade, Titanium, and Manganese are tucked between the trees and traps.",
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
    description: "Welcome to the Sunken Sea: sea sand, sea rock, living Prismarine, and enough rare minerals to make a fish consider mining.",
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
    description: "The Volcano is a hot workplace full of Tuff, Rose Quartz, Brimstone, Cinnabar, Obsidian, and Slag. Hard hats are emotionally recommended.",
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
    description: "Not open yet. The Nether is preparing something fiery, and the design team is negotiating with the temperature.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "twilight_forest",
    act: 2,
    name: "Twilight Forest",
    description: "Not open yet. The Twilight Forest is still waiting for the sun to clock out and the mysterious trees to finish their paperwork.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "wasteland",
    act: 2,
    name: "Wasteland",
    description: "Not open yet. The Wasteland promises a lot of dust and questionable life choices. Pack optimism.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "aether",
    act: 2,
    name: "Aether",
    description: "Not open yet. The Aether is somewhere above the clouds, probably ignoring all ground-level emails.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "dwarven_mines",
    act: 2,
    name: "Dwarven Mines",
    description: "Not open yet. The Dwarven Mines are being excavated by dwarves who take lunch breaks very seriously.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "the_end",
    act: 2,
    name: "The End",
    description: "Not open yet. The End is under construction. The void has asked us not to rush.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "dragon_rift",
    act: 2,
    name: "Dragon Rift",
    description: "Not open yet. The Dragon Rift is expected to be dramatic. Dragons have already requested premium seating.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "moon",
    act: 3,
    name: "Moon",
    description: "Not open yet. The Moon is quiet, dusty, and absolutely refuses to provide an atmosphere.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "mars",
    act: 3,
    name: "Mars",
    description: "Not open yet. Mars is red, dusty, and waiting for someone to bring a decent mining helmet.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "neptune",
    act: 3,
    name: "Neptune",
    description: "Not open yet. Neptune is an icy giant with a very distant customer-service department.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "death_star",
    act: 3,
    name: "Death Planet",
    description: "Not open yet. The Death Planet is still being prepared. Its name has already scared the loading screen.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "primal_earth",
    act: 3,
    name: "Primal Earth",
    description: "Not open yet. Primal Earth is taking us back to the beginning, before rocks learned to behave.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "sun",
    act: 3,
    name: "Sun",
    description: "Not open yet. The Sun is extremely bright and has declined every request for a shade umbrella.",
    unlocked: false,
    unlockCost: null,
    planned: true,
  }),
  Object.freeze({
    id: "cosmos",
    act: 3,
    name: "Cosmos",
    description: "Not open yet. The Cosmos is the final big question mark. Please bring a telescope and unreasonable confidence.",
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
    description: "The Plains' watery side quest. Grass and Cobble Rock are common, Emerald Ore is rare, Oak Logs stay away, and blocks have a 75% chance to bring Water along.",
    planned: false,
    unlocked: false,
    unlockCost: Object.freeze([
      Object.freeze({ itemId: "item_grass", amount: 45 }),
      Object.freeze({ itemId: "wood_scrap", amount: 30 }),
      Object.freeze({ itemId: "emerald", amount: 5 }),
    ]),
  }),
  Object.freeze({ id: "plains_forest", biomeId: "plains", name: "Forest", description: "Planned for a future update. The Forest is growing its trees and deciding whether squirrels get a union.", planned: true }),
  Object.freeze({ id: "plains_flower_field", biomeId: "plains", name: "Flower Field", description: "Planned for a future update. The Flower Field is choosing its palette; bees have submitted several thousand suggestions.", planned: true }),

  Object.freeze({
    id: "tundra_frozen_cave",
    biomeId: "tundra",
    name: "Frozen Cave",
    description: "A deep frozen tunnel system with rare Sapphire and ancient Permafrost deposits.",
    planned: false,
    unlocked: false,
    unlockCost: Object.freeze([
      Object.freeze({ itemId: "sweet_berry", amount: 30 }),
      Object.freeze({ itemId: "snowball", amount: 45 }),
      Object.freeze({ itemId: "spruce_wood", amount: 15 }),
      Object.freeze({ itemId: "sapphire", amount: 10 }),
    ]),
  }),
  Object.freeze({ id: "tundra_spruce_forest", biomeId: "tundra", name: "Spruce Forest", description: "Planned for a future update. Dense Spruce trees are gathering snow and practicing their dramatic winter poses.", planned: true }),
  Object.freeze({ id: "cave_stronghold", biomeId: "cave", name: "Stronghold", description: "Planned for a future update. The Stronghold is hiding underground and taking the phrase 'fortified position' literally.", planned: true }),
  Object.freeze({ id: "deep_caverns_trial_chamber", biomeId: "deep_caverns", name: "Trial Chamber", description: "Planned for a future update. The Trial Chamber is designing challenges and refusing to share the answer key.", planned: true }),
  Object.freeze({ id: "deep_caverns_ancient_city", biomeId: "deep_caverns", name: "Ancient City", description: "Planned for a future update. An Ancient City is being dusted off. Archaeologists are arguing over who gets the first key.", planned: true }),
  Object.freeze({ id: "desert_pyramid", biomeId: "desert", name: "Desert Pyramid", description: "Planned for a future update. A buried pyramid is waiting to reveal its secrets, traps, and possibly a very old lunchbox.", planned: true }),
  Object.freeze({ id: "desert_mesa", biomeId: "desert", name: "Mesa", description: "Planned for a future update. The Mesa is stacking terracotta layers like the world's largest geological cake.", planned: true }),
  Object.freeze({ id: "desert_archaeological_site", biomeId: "desert", name: "Archaeological Site", description: "Planned for a future update. Excavation is underway. Please do not move the mysterious artifacts just to see what happens.", planned: true }),
  Object.freeze({ id: "jungle_temple", biomeId: "jungle", name: "Jungle Temple", description: "Planned for a future update. The Jungle Temple is being reclaimed by vines that clearly have no intention of paying rent.", planned: true }),
  Object.freeze({ id: "sunken_sea_ocean", biomeId: "ocean", name: "Ocean", description: "Planned for a future update. The open ocean is preparing deep water, distant horizons, and an alarming number of fish.", planned: true }),
  Object.freeze({ id: "sunken_sea_coral_reef_field", biomeId: "ocean", name: "Coral Reef Field", description: "Planned for a future update. Coral is growing a colourful neighbourhood. Fish have already started decorating.", planned: true }),
  Object.freeze({ id: "sunken_sea_ocean_monument", biomeId: "ocean", name: "Ocean Monument", description: "Planned for a future update. The Ocean Monument is being polished by currents and guarded by very serious sea life.", planned: true }),
  Object.freeze({ id: "volcano_lava_fields", biomeId: "lava_fields", name: "Lava Fields", description: "Planned for a future update. Broad lava fields are warming up. The ground has requested heat-resistant shoes for everyone.", planned: true }),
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
