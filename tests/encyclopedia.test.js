import test from "node:test";
import assert from "node:assert/strict";
import { BLOCKS_BY_BIOME, BLOCKS_BY_SUBBIOME, getBlockDrops } from "../src/game.js";
import { INVENTORY_ITEMS } from "../src/inventory.js";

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

test("sub-biome blocks are already represented by their parent biome encyclopedia", () => {
  const plainsIds = new Set(BLOCKS_BY_BIOME.plains.map(block => block.id));
  for (const block of BLOCKS_BY_SUBBIOME.plains_river) assert.ok(plainsIds.has(block.id));
});
