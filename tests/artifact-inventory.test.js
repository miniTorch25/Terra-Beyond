import test from "node:test";
import assert from "node:assert/strict";
import { sortArtifactInventoryItems } from "../src/artifact-inventory.js";

test("Artifact Inventory sorts by biome first and total crafting materials ascending", () => {
  const artifacts = [
    { id: "late", biomeId: "deep_caverns" },
    { id: "hard", biomeId: "plains" },
    { id: "easy2", biomeId: "plains" },
    { id: "easy", biomeId: "plains" },
  ];
  const recipes = [
    { itemId: "late", materials: { diamond: 9, tungsten_bar: 50 } },
    { itemId: "hard", materials: { grass: 128, wood: 16, rock: 4, emerald: 8 } },
    { itemId: "easy2", materials: { wood: 32, rock: 10 } },
    { itemId: "easy", materials: { wood: 28, grass: 8 } },
  ];
  const sorted = sortArtifactInventoryItems(artifacts, recipes, ["plains", "deep_caverns"]);
  assert.deepEqual(sorted.map(item => item.id), ["easy", "easy2", "hard", "late"]);
});

test("Artifact Inventory sorting is stable when craft difficulty is equal", () => {
  const artifacts = [{ id: "first", biomeId: "plains" }, { id: "second", biomeId: "plains" }];
  const recipes = [
    { itemId: "first", materials: { wood: 10 } },
    { itemId: "second", materials: { stone: 10 } },
  ];
  assert.deepEqual(sortArtifactInventoryItems(artifacts, recipes, ["plains"]).map(item => item.id), ["first", "second"]);
});
