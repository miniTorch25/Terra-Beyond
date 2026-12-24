export const ITEM_TAGS = Object.freeze({
  ITEM:"Item",
  LIQUID:"Liquid",
  NATURAL:"Natural",
  CRAFTED:"Crafted",
  TOOL:"Tool",
  SWORD:"Sword",
  ARTIFACT:"Artifact",
  SMELTING:"Smelting",
  SMELTED:"Smelted",
  FUEL:"Fuel",
});

const VALID_TAGS = new Set(Object.values(ITEM_TAGS));
const LEGACY_CATEGORY_TAGS = Object.freeze({
  item:ITEM_TAGS.ITEM,
  liquid:ITEM_TAGS.LIQUID,
  tool:ITEM_TAGS.TOOL,
  sword:ITEM_TAGS.SWORD,
  artifact:ITEM_TAGS.ARTIFACT,
});

export function normalizeItemTags(tags) {
  if(!Array.isArray(tags))return [];
  return [...new Set(tags.filter(tag=>typeof tag==="string"&&VALID_TAGS.has(tag)))];
}

export function getItemTags(item) {
  if(!item||typeof item!=="object")return [];
  const explicit=normalizeItemTags(item.tags);
  if(explicit.length)return explicit;
  const legacy=typeof item.category==="string"?LEGACY_CATEGORY_TAGS[item.category.toLowerCase()]:null;
  if(legacy)return [legacy];
  if(typeof item.tag==="string"&&VALID_TAGS.has(item.tag))return [item.tag];
  return item.category==null?[ITEM_TAGS.ITEM]:[];
}

export function hasItemTag(item,tag) {
  if(typeof tag!=="string"||!VALID_TAGS.has(tag))return false;
  return getItemTags(item).includes(tag);
}

export function hasAnyItemTag(item,tags) {
  return Array.isArray(tags)&&tags.some(tag=>hasItemTag(item,tag));
}

export function getInventoryCategoryTag(category) {
  return typeof category==="string"?LEGACY_CATEGORY_TAGS[category.toLowerCase()]??null:null;
}
