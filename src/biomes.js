export const BIOMES = Object.freeze([
  Object.freeze({
    id: "plains",
    name: "Plains",
    description: "An open grassland with gentle terrain. Oak trees, grass, stone, and emerald deposits can be found here.",
    unlocked: true,
    unlockCost: null,
  }),
  Object.freeze({
    id: "tundra",
    name: "Tundra",
    description: "A cold northern biome covered in snow and ice. Spruce trees, frozen water, berries, and sapphire deposits are found here.",
    unlocked: false,
    unlockCost: Object.freeze([Object.freeze({ itemId: "emerald", amount: 75 })]),
  }),
  Object.freeze({
    id: "cave",
    name: "Cave",
    description: "A deep underground biome filled with stone and increasingly rare mineral deposits, from Coal and Copper to Iron and Lead.",
    unlocked: false,
    unlockCost: Object.freeze([Object.freeze({ itemId: "sapphire", amount: 100 })]),
  }),
  Object.freeze({
    id: "deep_caverns",
    name: "Deep Caverns",
    description: "A remote underground layer of dense Deepslate and increasingly rare Lapis, Gold, Tungsten, and Diamond deposits.",
    unlocked: false,
    unlockCost: Object.freeze([Object.freeze({ itemId: "raw_lead", amount: 100 })]),
  }),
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
