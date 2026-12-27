import test from "node:test";
import assert from "node:assert/strict";
import { BLOCKS_BY_BIOME, BLOCKS_BY_SUBBIOME, BLOCK_DESCRIPTIONS, getBlockDrops } from "../src/game.js";
import { INVENTORY_ITEMS, getItemDetails } from "../src/inventory.js";

test("every block encyclopedia entry has a valid health value and sprite", () => {
  const blocks = Object.values(BLOCKS_BY_BIOME).flat();
  assert.ok(blocks.length > 0);
  for (const block of blocks) {
    assert.ok(Number.isFinite(block.maxHp) && block.maxHp > 0, block.id);
    assert.ok(typeof block.image === "string" && block.image.startsWith("./sprites/"), block.id);
  }
});

test("block encyclopedia drops resolve to known inventory items", () => {
  const itemIds = new Set(INVENTORY_ITEMS.map(item => item.id));
  for (const block of Object.values(BLOCKS_BY_BIOME).flat()) {
    for (const drop of getBlockDrops(block)) {
      assert.ok(itemIds.has(drop.itemId), `${block.id} drops unknown item ${drop.itemId}`);
      assert.ok(Number.isInteger(drop.amount) && drop.amount > 0, block.id);
    }
  }
});

test("River shares existing parent blocks and registers its new exclusive resources", () => {
  const plainsIds = new Set(BLOCKS_BY_BIOME.plains.map(block => block.id));
  const river = BLOCKS_BY_SUBBIOME.plains_river;
  assert.deepEqual(river.map(block => block.id), ["grass", "sugar_cane_crops", "clay", "cobblestone"]);
  assert.ok(plainsIds.has("grass"));
  assert.ok(plainsIds.has("cobblestone"));
  for (const block of river.filter(entry => ["sugar_cane_crops", "clay"].includes(entry.id))) {
    assert.equal(plainsIds.has(block.id), false);
    assert.ok(block.image.startsWith("./sprites/block/plains/"));
    assert.ok(Number.isFinite(block.maxHp) && block.maxHp > 0);
  }
});


test("every block in the Biome and Sub-biome catalogs has its own encyclopedia description", () => {
  const blocks = [...Object.values(BLOCKS_BY_BIOME).flat(), ...Object.values(BLOCKS_BY_SUBBIOME).flat()];
  for (const block of blocks) {
    assert.ok(typeof BLOCK_DESCRIPTIONS[block.id] === "string" && BLOCK_DESCRIPTIONS[block.id].trim().length > 0, block.id);
  }
});

test("every inventory item has a description and Pick flavor text does not repeat damage stats", () => {
  for (const item of INVENTORY_ITEMS) {
    const details = getItemDetails(item.id);
    assert.ok(details && typeof details.description === "string" && details.description.trim().length > 0, item.id);
    if (item.category === "tool") {
      assert.doesNotMatch(details.description, /Block\s+Dmg|damage\s+of\s+\d+/i, item.id);
    }
  }
});


test("River-exclusive blocks have complete Encyclopedia data and valid drops", () => {
  const riverBlocks = BLOCKS_BY_SUBBIOME.plains_river;
  const sugarCane = riverBlocks.find(block => block.id === "sugar_cane_crops");
  const clay = riverBlocks.find(block => block.id === "clay");

  assert.deepEqual(
    [sugarCane?.name, sugarCane?.maxHp, sugarCane?.spawnRate],
    ["Sugar Cane Crops", 6, 25],
  );
  assert.deepEqual(
    [clay?.name, clay?.maxHp, clay?.spawnRate],
    ["Clay", 8, 20],
  );
  assert.match(BLOCK_DESCRIPTIONS.sugar_cane_crops, /River/);
  assert.match(BLOCK_DESCRIPTIONS.clay, /River/);
  assert.deepEqual(getBlockDrops(sugarCane), [{ itemId: "sugar_cane", amount: 1 }]);
  assert.deepEqual(getBlockDrops(clay), [{ itemId: "clay_ball", amount: 4 }]);

  const itemIds = new Set(INVENTORY_ITEMS.map(item => item.id));
  for (const block of riverBlocks) {
    assert.ok(typeof BLOCK_DESCRIPTIONS[block.id] === "string" && BLOCK_DESCRIPTIONS[block.id].trim(), block.id);
    for (const drop of getBlockDrops(block)) {
      assert.ok(itemIds.has(drop.itemId), `${block.id} drops unknown item ${drop.itemId}`);
      assert.ok(Number.isInteger(drop.amount) && drop.amount > 0, block.id);
    }
  }
});
