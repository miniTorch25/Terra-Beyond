import test from "node:test";
import assert from "node:assert/strict";
import { getMultiPrestigeDiscoveryMultiplier, shouldClearMultiPrestigeCurse } from "../src/prestige.js";
import { BIOMES } from "../src/biomes.js";
import { canUnlockBiome, getPrestigeEligibility, getPrestigeEncyclopediaProgress, createPrestigeBiomeReset, getMultiPrestigeMaxCount, getPrestigePenaltyBiomeId, createLegacyPrestigeCycleHistory, createPrestigeCycleHistory, createPrestigeCycleContext, appendPrestigeCycleHistory, LEGACY_PRESTIGE_BIOME_IDS, MAX_PRESTIGE_LEVEL } from "../src/prestige.js";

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

test("Desert requires Prestige 2 for a new unlock", () => {
  const desert = BIOMES.find((biome) => biome.id === "desert");
  assert.equal(canUnlockBiome(desert, 0), false);
  assert.equal(canUnlockBiome(desert, 1), false);
  assert.equal(canUnlockBiome(desert, 2), true);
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

test("Prestige waits for ordinary unlocks, but allows the next biome once its Prestige threshold is higher", () => {
  const partiallyUnlocked = getPrestigeEligibility(BIOMES, new Set(["plains"]), 0);
  assert.equal(partiallyUnlocked.allowed, false);
  assert.equal(partiallyUnlocked.reason, "unlock-next-biome");
  assert.equal(partiallyUnlocked.nextBiome.id, "tundra");

  const allCurrentUnlocked = new Set(["plains", "tundra", "cave"]);
  const nextRequiresPrestige = getPrestigeEligibility(BIOMES, allCurrentUnlocked, 0);
  assert.equal(nextRequiresPrestige.allowed, true);
  assert.equal(nextRequiresPrestige.reason, "next-biome-requires-higher-prestige");
  assert.equal(nextRequiresPrestige.nextBiome.id, "deep_caverns");
});

test("Prestige is allowed after every current biome is unlocked", () => {
  const unlocked = new Set(BIOMES.map((biome) => biome.id));
  assert.equal(getPrestigeEligibility(BIOMES, unlocked, 0).allowed, true);
});

test("Prestige supports fifteen levels for Prestige-scaled upgrade passives", () => {
  const ocean = BIOMES.find(biome => biome.id === "ocean");
  const volcano = BIOMES.find(biome => biome.id === "lava_fields");
  assert.equal(MAX_PRESTIGE_LEVEL,15);
  assert.equal(canUnlockBiome(ocean,0),false);
  assert.equal(canUnlockBiome(ocean,1),false);
  assert.equal(canUnlockBiome(ocean,5),true);
  assert.equal(canUnlockBiome(volcano,0),false);
  assert.equal(canUnlockBiome(volcano,1),false);
  assert.equal(canUnlockBiome(volcano,7),true);
  assert.equal(Object.hasOwn(volcano,"requiredBiomeId"),false);
  const unlocked=new Set(BIOMES.filter(biome=>!biome.planned).map(biome=>biome.id));
  assert.equal(getPrestigeEligibility(BIOMES,unlocked,14).allowed,true);
  const max=getPrestigeEligibility(BIOMES,unlocked,15);
  assert.equal(max.allowed,false);
  assert.equal(max.reason,"max-prestige-reached");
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

test("main biome Prestige thresholds progress from Deep Caverns 1 to Volcano 7",()=>{
 const byId=Object.fromEntries(BIOMES.map(biome=>[biome.id,biome]));
 assert.equal(canUnlockBiome(byId.deep_caverns,0),false);
 assert.equal(canUnlockBiome(byId.deep_caverns,1),true);
 assert.equal(canUnlockBiome(byId.desert,2),true);
 assert.equal(canUnlockBiome(byId.jungle,2),false);
 assert.equal(canUnlockBiome(byId.jungle,3),true);
 assert.equal(canUnlockBiome(byId.ocean,4),false);
 assert.equal(canUnlockBiome(byId.ocean,5),true);
 assert.equal(canUnlockBiome(byId.lava_fields,6),false);
 assert.equal(canUnlockBiome(byId.lava_fields,7),true);
});
test("Prestige Encyclopedia checklist includes newly available and legacy-unlocked main biomes",()=>{
 const biomes=[
  {id:"plains",name:"Plains"},
  {id:"desert",name:"Desert",requiredPrestige:2},
  {id:"jungle",name:"Jungle",requiredPrestige:3},
  {id:"planned",name:"Planned",planned:true},
 ];
 const blocks={plains:[{id:"grass",name:"Grass"}],desert:[{id:"sand",name:"Sand"}],jungle:[{id:"vine",name:"Vine"}]};
 const unlocked=new Set(["plains","desert"]);
 const result=getPrestigeEncyclopediaProgress(biomes,blocks,{},[],["grass"],unlocked,0);
 assert.deepEqual(result.entries.map(entry=>entry.biomeId),["plains","desert"]);
 assert.equal(result.total,2);
 assert.equal(result.discovered,1);
 assert.equal(result.complete,false);
 assert.deepEqual(result.entries[1].missingBlockNames,["Sand"]);
});
test("Prestige Encyclopedia merges live sub-biome blocks once and ignores planned sub-biomes",()=>{
 const biomes=[{id:"plains",name:"Plains"}];
 const blocks={plains:[{id:"grass",name:"Grass"},{id:"stone",name:"Stone"}]};
 const children={river:[{id:"grass",name:"Grass from River"},{id:"clay",name:"Clay"}],forest:[{id:"flower",name:"Flower"}]};
 const subbiomes=[{id:"river",biomeId:"plains",planned:false},{id:"forest",biomeId:"plains",planned:true}];
 const result=getPrestigeEncyclopediaProgress(biomes,blocks,children,subbiomes,new Set(["grass","stone","clay"]),new Set(["plains"]),0);
 assert.equal(result.total,3);
 assert.equal(result.discovered,3);
 assert.equal(result.complete,true);
});
test("Prestige eligibility applies Encyclopedia completion only after biome gates pass",()=>{
 const biomes=[{id:"plains"},{id:"deep_caverns",requiredPrestige:1}];
 const unlocked=new Set(["plains"]);
 const incomplete={complete:false,missing:1};
 const result=getPrestigeEligibility(biomes,unlocked,0,{encyclopedia:incomplete});
 assert.equal(result.allowed,false);
 assert.equal(result.reason,"encyclopedia-incomplete");
 const locked=getPrestigeEligibility(biomes,new Set(),0,{encyclopedia:incomplete});
 assert.equal(locked.reason,"unlock-next-biome");
});


test("Multi-Prestige stops at Volcano when it is the next biome with a higher Prestige requirement", () => {
  const unlocked = new Set(["plains", "tundra", "cave", "deep_caverns", "desert", "jungle", "ocean"]);
  assert.equal(getMultiPrestigeMaxCount(BIOMES, unlocked, 5), 2);
});

test("Multi-Prestige allows five cycles when Nether is next and has no Prestige requirement", () => {
  const unlocked = new Set(BIOMES.filter(biome => !biome.planned).map(biome => biome.id));
  assert.equal(getMultiPrestigeMaxCount(BIOMES, unlocked, 7), 5);
  assert.equal(getMultiPrestigeMaxCount(BIOMES, unlocked, 12), 3);
  assert.equal(getMultiPrestigeMaxCount(BIOMES, unlocked, 14), 1);
  assert.equal(getMultiPrestigeMaxCount(BIOMES, unlocked, 15), 0);
});

test("Multi-Prestige is not available before Prestige 5", () => {
  const unlocked = new Set(["plains", "tundra", "cave", "deep_caverns"]);
  assert.equal(getMultiPrestigeMaxCount(BIOMES, unlocked, 4), 1);
});

test("Multi-Prestige penalty target follows the latest eligible released biome", () => {
  assert.equal(getPrestigePenaltyBiomeId(BIOMES, 0), null);
  assert.equal(getPrestigePenaltyBiomeId(BIOMES, 5), "ocean");
  assert.equal(getPrestigePenaltyBiomeId(BIOMES, 7), "lava_fields");
  assert.equal(getPrestigePenaltyBiomeId(BIOMES, 12), "lava_fields");
});


test("Multi-Prestige batch size independently sets the Discovery reward multiplier", () => {
  assert.equal(getMultiPrestigeDiscoveryMultiplier(1), 1);
  assert.equal(getMultiPrestigeDiscoveryMultiplier(2), 2);
  assert.equal(getMultiPrestigeDiscoveryMultiplier(5), 5);
  assert.equal(getMultiPrestigeDiscoveryMultiplier(0), 1);
});

 
test("Curse expiration uses target-biome unlock unless all released biomes were already unlocked at Prestige", () => {
  assert.equal(shouldClearMultiPrestigeCurse({
    allBiomesUnlockedAtPrestige: false,
    penaltyBiomeUnlocked: true,
    encyclopediaComplete: false,
  }), true);
  assert.equal(shouldClearMultiPrestigeCurse({
    allBiomesUnlockedAtPrestige: false,
    penaltyBiomeUnlocked: false,
    encyclopediaComplete: true,
  }), false);
  assert.equal(shouldClearMultiPrestigeCurse({
    allBiomesUnlockedAtPrestige: true,
    penaltyBiomeUnlocked: true,
    encyclopediaComplete: false,
  }), false);
  assert.equal(shouldClearMultiPrestigeCurse({
    allBiomesUnlockedAtPrestige: true,
    penaltyBiomeUnlocked: false,
    encyclopediaComplete: true,
  }), true);
});


test("legacy Prestige 10 migration reconstructs only provable completed Encyclopedia cycles", () => {
  const history = createLegacyPrestigeCycleHistory(10, BIOMES);
  assert.deepEqual(history.completedCycles.map(cycle => cycle.prestigeLevel), [1, 2, 3, 4, 5, 7]);
  assert.equal(history.completedCycles.length, 6);
  assert.equal(history.completedCycles.every(cycle => cycle.estimated && cycle.discoveryMultiplier === 1
    && cycle.blockDiscoveryMultiplier === 1 && cycle.contentVersion === 1), true);
  assert.equal(history.completedCycles.filter(cycle => cycle.eligibleBiomeIds.includes("plains")).length, 6);
  assert.equal(history.completedCycles.filter(cycle => cycle.eligibleBiomeIds.includes("desert")).length, 5);
  assert.equal(history.completedCycles.filter(cycle => cycle.eligibleBiomeIds.includes("lava_fields")).length, 1);
  assert.equal(createLegacyPrestigeCycleHistory(0, BIOMES).completedCycles.length, 0);
});

test("empty saved Prestige history backfills the provable legacy baseline without duplicating recorded cycles", () => {
  const emptyHistory = {
    version: 1,
    nextCycleId: 1,
    completedCycles: [],
  };
  const restored = createPrestigeCycleHistory(emptyHistory, 2, BIOMES);
  const expectedLegacy = createLegacyPrestigeCycleHistory(2, BIOMES);
  assert.deepEqual(restored.completedCycles, expectedLegacy.completedCycles);
  assert.equal(restored.completedCycles.length, 1);
  assert.equal(restored.completedCycles[0].prestigeLevel, 1);

  const recordedHistory = {
    version: 1,
    nextCycleId: 2,
    completedCycles: [{
      id: "cycle-1",
      contentVersion: 1,
      prestigeLevel: 5,
      eligibleBiomeIds: ["plains", "deep_caverns"],
      discoveredBlockIds: [],
      discoveryMultiplier: 2,
      blockDiscoveryMultiplier: 3,
      estimated: false,
    }],
  };
  assert.deepEqual(createPrestigeCycleHistory(recordedHistory, 5, BIOMES), recordedHistory);
});

test("saved Prestige cycle histories are validated and append new completed cycles once", () => {
  const legacy = createPrestigeCycleHistory(null, 10, BIOMES);
  const appended = appendPrestigeCycleHistory(legacy, {
    contentVersion: 1,
    prestigeLevel: 10,
    eligibleBiomeIds: ["plains", "lava_fields", "unknown invalid biome!"],
    discoveryMultiplier: 5,
    blockDiscoveryMultiplier: 4,
  }, 10, BIOMES);
  assert.equal(appended.completedCycles.length, 7);
  assert.equal(appended.completedCycles.at(-1).id, "cycle-1");
  assert.deepEqual(appended.completedCycles.at(-1).eligibleBiomeIds, ["plains", "lava_fields"]);
  assert.equal(appended.completedCycles.at(-1).discoveryMultiplier, 5);
  assert.equal(appended.completedCycles.at(-1).blockDiscoveryMultiplier, 4);

  const restored = createPrestigeCycleHistory(appended, 10, BIOMES);
  assert.deepEqual(restored, appended);
});


test("cycle reward context clamps saved modifiers and remembers early Curse expiry", () => {
  const context = createPrestigeCycleContext({
    contentVersion: 2,
    discoveryMultiplier: 5,
    blockDiscoveryMultiplier: 4,
    curseExpiredEarly: true,
  }, 1);
  assert.deepEqual(context, {
    contentVersion: 2,
    discoveryMultiplier: 5,
    blockDiscoveryMultiplier: 4,
    curseExpiredEarly: true,
  });
  assert.deepEqual(createPrestigeCycleContext(null, 3), {
    contentVersion: 3,
    discoveryMultiplier: 1,
    blockDiscoveryMultiplier: 1,
    curseExpiredEarly: false,
  });
});


test("legacy migration ignores biomes introduced after the original content baseline", () => {
  const futureBiome = { id: "crystal_grotto", name: "Crystal Grotto", requiredPrestige: 1 };
  const currentBiomes = [...BIOMES, futureBiome];
  const history = createLegacyPrestigeCycleHistory(5, currentBiomes);
  assert.equal(history.completedCycles.some(cycle => cycle.eligibleBiomeIds.includes("crystal_grotto")), false);
  assert.equal(history.completedCycles.every(cycle => cycle.eligibleBiomeIds.every(id => LEGACY_PRESTIGE_BIOME_IDS.includes(id))), true);
});
