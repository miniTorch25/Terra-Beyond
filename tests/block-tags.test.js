import test from "node:test";
import assert from "node:assert/strict";
import { BLOCKS_BY_BIOME, BLOCKS_BY_SUBBIOME } from "../src/game.js";
import { BLOCK_TAGS, BLOCK_TAG_VALUES, getBlockTags } from "../src/block-tags.js";

const expectedTags = {
  grass: "Ground",
  pumpkin_block: "Plant",
  oak_log: "Wood",
  cobblestone: "Rock",
  emerald_ore: "Gem",
  sugar_cane_crops: "Plant",
  clay: "Ground",
  berry_bush: "Plant",
  snow: "Ground",
  ice_block: "None",
  spruce_log: "Wood",
  sapphire_ore: "Gem",
  gravel: "Ground",
  stone_block: "Rock",
  coal_ore: "Rock",
  copper_ore: "Metal",
  iron_ore: "Metal",
  lead_ore: "Metal",
  deepslate_block: "Rock",
  lapis_ore: "Rock",
  gold_ore: "Metal",
  tungsten_ore: "Metal",
  diamond_ore: "Gem",
  sand_block: "Ground",
  cactus_block: "Plant",
  sandstone_block: "Rock",
  suspicious_sand: "Ground",
  topaz_ore: "Gem",
  jungle_log: "Wood",
  spike_trap_block: "Metal",
  peat_block: "Ground",
  nickel_ore: "Metal",
  jade_ore: "Rock",
  titanium_ore: "Metal",
  manganese_ore: "Metal",
  sea_sand_block: "Ground",
  sea_rock_block: "Rock",
  budding_prismarine_crystal: "Gem",
  cobalt_ore: "Metal",
  chromium_ore: "Metal",
  sodium_ore: "Metal",
  aquamarine_ore: "Gem",
  tuff_block: "Rock",
  rose_quartz_block: "Gem",
  brimstone_block: "Rock",
  cinnabar_ore: "Rock",
  obsidian_block: "Rock",
  budding_permafrost: "Rock",
  frozen_cobblestone: "Rock",
  sapphire_ore_frozen: "Gem",
  permafrost_core_ore: "Rock",
  cthonic_ice_ore: "Rock",
};

test("all Block Encyclopedia entries use their specified block tag", () => {
  const blocks = [
    ...Object.values(BLOCKS_BY_BIOME).flat(),
    ...Object.values(BLOCKS_BY_SUBBIOME).flat(),
  ];
  const uniqueBlocks = new Map(blocks.map(block => [block.id, block]));

  assert.equal(Object.keys(expectedTags).length, 52);
  assert.deepEqual([...uniqueBlocks.keys()].sort(), Object.keys(expectedTags).sort());

  for (const [id, expectedTag] of Object.entries(expectedTags)) {
    assert.deepEqual(getBlockTags(uniqueBlocks.get(id)), [expectedTag], id);
  }
});

test("shared River blocks inherit their parent block tags", () => {
  const river = BLOCKS_BY_SUBBIOME.plains_river;
  assert.deepEqual(getBlockTags(river.find(block => block.id === "grass")), ["Ground"]);
  assert.deepEqual(getBlockTags(river.find(block => block.name === "Cobble Rock")), ["Rock"]);
});

test("block tag definitions are unique and missing or invalid tags fall back to None", () => {
  assert.deepEqual(BLOCK_TAG_VALUES, ["None", "Plant", "Ground", "Wood", "Rock", "Metal", "Gem"]);
  assert.equal(new Set(BLOCK_TAG_VALUES).size, BLOCK_TAG_VALUES.length);
  assert.deepEqual(getBlockTags({ id: "legacy_block" }), [BLOCK_TAGS.NONE]);
  assert.deepEqual(getBlockTags({ tags: ["invalid"] }), [BLOCK_TAGS.NONE]);
  assert.deepEqual(getBlockTags({ tags: ["Plant", "Rock", "Plant"] }), ["Plant", "Rock"]);
});
