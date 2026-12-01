import test from "node:test";
import assert from "node:assert/strict";
import { BIOMES } from "../src/biomes.js";
import { canUnlockBiome, getPrestigeEligibility, createPrestigeBiomeReset, MAX_PRESTIGE_LEVEL } from "../src/prestige.js";

test("planned biomes do not block Prestige eligibility for current progression", () => {
  const currentBiomeIds = BIOMES.filter((biome) => !biome.planned).map((biome) => biome.id);
  const result = getPrestigeEligibility(BIOMES, new Set(currentBiomeIds), 0);
  assert.equal(result.allowed, true);
  assert.equal(result.reason, "all-biomes-unlocked");
});

test("planned biomes are not treated as the next Prestige unlock target", () => {
  const unlocked = new Set(["plains", "tundra", "cave", "deep_caverns"]);
  const result = getPrestigeEligibility(BIOMES, unlocked, 0);
  assert.equal(result.allowed, true);
  assert.equal(result.reason, "next-biome-requires-higher-prestige");
  assert.equal(result.nextBiome.id, "desert");
});

test("Desert requires Prestige 1 for a new unlock", () => {
  const desert = BIOMES.find((biome) => biome.id === "desert");
  assert.equal(canUnlockBiome(desert, 0), false);
  assert.equal(canUnlockBiome(desert, 1), true);
});

test("an already-unlocked Desert remains accessible without Prestige", () => {
  const unlocked = new Set(BIOMES.map((biome) => biome.id));
  assert.equal(getPrestigeEligibility(BIOMES, unlocked, 0).allowed, true);
});

test("Prestige is allowed when the next biome requires a higher Prestige level", () => {
  const unlocked = new Set(["plains", "tundra", "cave", "deep_caverns"]);
  const result = getPrestigeEligibility(BIOMES, unlocked, 0);
  assert.equal(result.allowed, true);
  assert.equal(result.reason, "next-biome-requires-higher-prestige");
  assert.equal(result.nextBiome.id, "desert");
});

test("Prestige is blocked until all biomes are unlocked or the next biome requires a higher level", () => {
  const unlocked = new Set(["plains", "tundra", "cave"]);
  const result = getPrestigeEligibility(BIOMES, unlocked, 0);
  assert.equal(result.allowed, false);
  assert.equal(result.reason, "unlock-next-biome");
  assert.equal(result.nextBiome.id, "deep_caverns");
});

test("Prestige is allowed after every current biome is unlocked", () => {
  const unlocked = new Set(BIOMES.map((biome) => biome.id));
  assert.equal(getPrestigeEligibility(BIOMES, unlocked, 0).allowed, true);
});

test("Prestige is capped at level 3 and Volcano requires Prestige 3 plus Ocean", () => {
  const ocean = BIOMES.find(biome => biome.id === "ocean");
  const volcano = BIOMES.find(biome => biome.id === "lava_fields");
  assert.equal(MAX_PRESTIGE_LEVEL, 3);
  assert.equal(canUnlockBiome(ocean, 1), false);
  assert.equal(canUnlockBiome(ocean, 2), true);
  assert.equal(canUnlockBiome(volcano, 2, new Set(["ocean"])), false);
  assert.equal(canUnlockBiome(volcano, 3, new Set()), false);
  assert.equal(canUnlockBiome(volcano, 3, new Set(["ocean"])), true);
  const unlocked = new Set(BIOMES.filter(biome => !biome.planned).map(biome => biome.id));
  const result = getPrestigeEligibility(BIOMES, unlocked, 3);
  assert.equal(result.allowed, false);
  assert.equal(result.reason, "max-prestige-reached");
});

 
test("Prestige resets active biome and unlocks to Plains only", () => {
  const reset = createPrestigeBiomeReset();
  assert.equal(reset.currentBiomeId, "plains");
  assert.deepEqual([...reset.unlockedBiomeIds], ["plains"]);
  assert.equal(reset.unlockedBiomeIds.size, 1);
});

test("each Prestige reset returns an independent unlocked-biome set", () => {
  const first = createPrestigeBiomeReset();
  const second = createPrestigeBiomeReset();
  first.unlockedBiomeIds.add("tundra");
  assert.deepEqual([...second.unlockedBiomeIds], ["plains"]);
});
