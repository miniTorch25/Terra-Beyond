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
      Object.freeze({ itemId: "item_grass", amount: 250 }),
      Object.freeze({ itemId: "wood_scrap", amount: 125 }),
      Object.freeze({ itemId: "cobble_rock", amount: 75 }),
      Object.freeze({ itemId: "emerald", amount: 16 }),
    ]),
  }),
  Object.freeze({
    id: "cave",
    act: 1,
    name: "Cave",
    description: "A deep underground biome filled with stone and increasingly rare mineral deposits, from Coal and Copper to Iron and Lead.",
    unlocked: false,
    unlockCost: Object.freeze([
      Object.freeze({ itemId: "sweet_berry", amount: 250 }),
      Object.freeze({ itemId: "ice_shard", amount: 100 }),
      Object.freeze({ itemId: "sapphire", amount: 32 }),
    ]),
  }),
  Object.freeze({
    id: "deep_caverns",
    act: 1,
    name: "Deep Caverns",
    description: "A remote underground layer of dense Deepslate and increasingly rare Lapis, Gold, Tungsten, and Diamond deposits.",
    unlocked: false,
    unlockCost: Object.freeze([
      Object.freeze({ itemId: "coal", amount: 100 }),
      Object.freeze({ itemId: "copper_bar", amount: 75 }),
      Object.freeze({ itemId: "iron_bar", amount: 25 }),
      Object.freeze({ itemId: "lead_bar", amount: 16 }),
    ]),
  }),
  Object.freeze({ id:"desert", act:1, name:"Desert", description:"A sun-scorched expanse of shifting sand, ancient ruins, hardy cacti, and precious Topaz deposits.", unlocked:false, requiredPrestige:1, unlockCost:Object.freeze([Object.freeze({itemId:"gold_bar",amount:75}),Object.freeze({itemId:"tungsten_bar",amount:40}),Object.freeze({itemId:"diamond",amount:24})]) }),
]);

export function getBiomeUnlockCosts(biome) {
  if (!biome || biome.unlockCost == null || biome.unlockCost === "") return [];
  const costs = Array.isArray(biome.unlockCost) ? biome.unlockCost : [biome.unlockCost];
  return costs.filter(cost => cost && typeof cost === "object" && typeof cost.itemId === "string" && Number.isFinite(cost.amount) && cost.amount > 0);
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
