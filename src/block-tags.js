export const BLOCK_TAGS = Object.freeze({
  NONE: "None",
  PLANT: "Plant",
  GROUND: "Ground",
  WOOD: "Wood",
  ROCK: "Rock",
  METAL: "Metal",
  GEM: "Gem",
});

export const BLOCK_TAG_VALUES = Object.freeze(Object.values(BLOCK_TAGS));

export function getBlockTags(block) {
  const tags = Array.isArray(block?.tags) ? block.tags : [];
  const validTags = tags.filter(tag => BLOCK_TAG_VALUES.includes(tag));
  return validTags.length ? [...new Set(validTags)] : [BLOCK_TAGS.NONE];
}
