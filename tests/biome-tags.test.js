import test from "node:test";
import assert from "node:assert/strict";
import { BIOMES, SUBBIOMES } from "../src/biomes.js";
import { BLOCKS_BY_BIOME, BLOCKS_BY_SUBBIOME } from "../src/game.js";
import { INVENTORY_ITEMS } from "../src/inventory.js";
import { BIOME_TAG_VALUES, getBiomeTags, getBiomeTagNames, normalizeBiomeTags } from "../src/biome-tags.js";

test("Biome Tag values cover every current biome and sub-biome id", () => {
  for (const entry of [...BIOMES,...SUBBIOMES]) assert.ok(BIOME_TAG_VALUES.includes(entry.id),entry.id);
  assert.equal(new Set(BIOME_TAG_VALUES).size,BIOME_TAG_VALUES.length);
});

test("every inventory item and block has at least one valid biome tag", () => {
  for (const entry of INVENTORY_ITEMS) {
    assert.ok(getBiomeTags(entry).length > 0,entry.id);
    assert.ok(getBiomeTags(entry).every(tag => BIOME_TAG_VALUES.includes(tag)),entry.id);
  }
  for (const [biomeId,blocks] of Object.entries(BLOCKS_BY_BIOME)) {
    for (const block of blocks) assert.deepEqual(getBiomeTags(block),[biomeId],block.id);
  }
  for (const [subbiomeId,blocks] of Object.entries(BLOCKS_BY_SUBBIOME)) {
    for (const block of blocks) assert.ok(getBiomeTags(block).includes(subbiomeId),block.id);
  }
});

test("River-exclusive and shared resources receive the intended Biome Tags", () => {
  const item = id => INVENTORY_ITEMS.find(entry => entry.id === id);
  assert.deepEqual(getBiomeTags(item("sugar_cane")),["plains_river"]);
  assert.deepEqual(getBiomeTags(item("clay_ball")),["plains_river"]);
  assert.deepEqual(getBiomeTags(item("item_grass")),["plains","plains_river"]);
  assert.deepEqual(getBiomeTags(item("cobble_rock")),["plains","plains_river"]);
  const river = BLOCKS_BY_SUBBIOME.plains_river;
  assert.deepEqual(getBiomeTags(river.find(block => block.id === "sugar_cane_crops")),["plains_river"]);
  assert.deepEqual(getBiomeTags(river.find(block => block.id === "clay")),["plains_river"]);
  assert.deepEqual(getBiomeTags(river.find(block => block.id === "grass")),["plains","plains_river"]);
  assert.deepEqual(getBiomeTags(river.find(block => block.name === "Cobble Rock")),["plains","plains_river"]);
});

test("Biome Tag helpers remove unknown and duplicate ids and provide display names", () => {
  assert.deepEqual(normalizeBiomeTags(["plains","plains","not-a-biome"]),["plains"]);
  assert.deepEqual(getBiomeTags({biomeId:"unknown"}),[]);
  assert.deepEqual(getBiomeTagNames(["plains","plains_river"]),["Plains","River"]);
});
