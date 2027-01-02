import test from "node:test";
import assert from "node:assert/strict";
import { createSkillTreeState } from "../src/skill-tree.js";
import { addSkillPointsToSource, createSkillPointSources, getSkillPointBreakdown, recoverLegacySkillPointSources, getExpectedPrestigeSkillPoints, getContentCompensationPreview, getSkillPointRecoveryPreview, restoreMissingPrestigeSkillPoints } from "../src/skill-points.js";
import { BLOCKS_BY_BIOME, BLOCKS_BY_SUBBIOME, BLOCK_CONTENT_VERSION, getBlockContentVersion } from "../src/game.js";
import { BIOMES, SUBBIOMES } from "../src/biomes.js";
import { createLegacyPrestigeCycleHistory } from "../src/prestige.js";

test("older saves recover the provable Prestige and current Encyclopedia base points", () => {
  const tree = createSkillTreeState({ version: 2, levels: { a_base_damage: 1 } });
  const sources = createSkillPointSources(null, 4, tree, { prestigeLevel: 1, discoveredBlockIds: ["grass", "emerald_ore"] });
  assert.deepEqual(sources, { prestige: 5, encyclopedia: 2, biomeUnlock: 0, recovered: 0, contentCompensation: 0 });
});

test("unknown historical skill bonuses and events remain in Recovered SP without being lost", () => {
  const sources = recoverLegacySkillPointSources(18, { prestigeLevel: 1, discoveredBlockIds: ["grass", "coal"] });
  assert.deepEqual(sources, { prestige: 5, encyclopedia: 2, biomeUnlock: 0, recovered: 11, contentCompensation: 0 });
});

test("an old Legacy-only ledger is rebuilt from available save evidence", () => {
  const tree = createSkillTreeState({ version: 2, levels: { a_base_damage: 1 } });
  const sources = createSkillPointSources({ legacy: 7 }, 4, tree, { prestigeLevel: 1, discoveredBlockIds: ["grass", "coal"] });
  assert.deepEqual(sources, { prestige: 5, encyclopedia: 2, biomeUnlock: 0, recovered: 0, contentCompensation: 0 });
});

test("a mixed Legacy ledger transfers only its unclassified points to Recovered SP", () => {
  const tree = createSkillTreeState();
  const sources = createSkillPointSources({ prestige: 5, encyclopedia: 2, biomeUnlock: 0, recovered: 0, legacy: 3 }, 10, tree, {});
  assert.deepEqual(sources, { prestige: 5, encyclopedia: 2, biomeUnlock: 0, recovered: 3, contentCompensation: 0 });
});

test("a mismatched or invalid ledger safely reconstructs against the actual lifetime total", () => {
  const tree = createSkillTreeState({ version: 2, levels: { a_base_damage: 1 } });
  const sources = createSkillPointSources({ prestige: 90, encyclopedia: -1 }, 3, tree, { prestigeLevel: 1, discoveredBlockIds: ["grass"] });
  assert.deepEqual(sources, { prestige: 5, encyclopedia: 1, biomeUnlock: 0, recovered: 0, contentCompensation: 0 });
});

test("new awards are attributed to their source and future source types remain visible", () => {
  const initial = { prestige: 5, encyclopedia: 1, biomeUnlock: 0, recovered: 0, contentCompensation: 0 };
  const next = addSkillPointsToSource(initial, "biomeUnlock", 2);
  const expanded = addSkillPointsToSource(next, "questReward", 3);
  assert.equal(expanded.biomeUnlock, 2);
  assert.equal(expanded.questReward, 3);
  const result = getSkillPointBreakdown(expanded, 11, createSkillTreeState());
  assert.equal(result.otherSources, 3);
  assert.equal(result.totalEarned, 11);
  assert.equal(result.currentBalance, 11);
});


test("Restore & Recalculate recovers only the proven Multi-Prestige shortfall and is idempotent", () => {
  const tree = createSkillTreeState();
  const sources = { prestige: 5, encyclopedia: 0, biomeUnlock: 0, recovered: 0 };
  const preview = getSkillPointRecoveryPreview(sources, 5, tree, { prestigeLevel: 5 });
  assert.equal(preview.ledgerReliable, true);
  assert.equal(preview.expectedPrestigePoints, 25);
  assert.equal(preview.recordedPrestigePoints, 5);
  assert.equal(preview.missingPrestigePoints, 20);
  assert.equal(preview.resultingSkillPointsAfterReset, 25);

  const restored = restoreMissingPrestigeSkillPoints(sources, 5, tree, { prestigeLevel: 5 });
  assert.equal(restored.success, true);
  assert.equal(restored.restoredPoints, 20);
  assert.equal(restored.skillTreePoints, 25);
  assert.equal(restored.skillPointSources.prestige, 25);

  const repeated = restoreMissingPrestigeSkillPoints(restored.skillPointSources, restored.skillTreePoints, tree, { prestigeLevel: 5 });
  assert.equal(repeated.restoredPoints, 0);
  assert.equal(repeated.skillTreePoints, 25);
  assert.equal(repeated.skillPointSources.prestige, 25);
});

test("Prestige SP reconciliation includes the retroactive Extra SP From Prestige bonus", () => {
  const tree = createSkillTreeState({
    version: 3,
    levels: { b_extra_prestige_sp: 1 },
    paidCosts: { b_extra_prestige_sp: [1000] },
  });
  assert.equal(getExpectedPrestigeSkillPoints(5, tree), 100);
  const sources = { prestige: 25, encyclopedia: 0, biomeUnlock: 1000, recovered: 0 };
  const preview = getSkillPointRecoveryPreview(sources, 25, tree, { prestigeLevel: 5 });
  assert.equal(preview.missingPrestigePoints, 75);
  const restored = restoreMissingPrestigeSkillPoints(sources, 25, tree, { prestigeLevel: 5 });
  assert.equal(restored.restoredPoints, 75);
  assert.equal(restored.skillPointSources.prestige, 100);
  assert.equal(restored.skillTreePoints, 100);
});

test("Recovered SP covers unclassified legacy points and prevents duplicate Prestige recovery", () => {
  const tree = createSkillTreeState();
  const sources = { prestige: 5, encyclopedia: 0, biomeUnlock: 0, recovered: 20 };
  const preview = getSkillPointRecoveryPreview(sources, 25, tree, { prestigeLevel: 5 });
  assert.equal(preview.missingPrestigePoints, 0);
  assert.equal(preview.canRestore, false);
  const restored = restoreMissingPrestigeSkillPoints(sources, 25, tree, { prestigeLevel: 5 });
  assert.equal(restored.restoredPoints, 0);
  assert.equal(restored.skillTreePoints, 25);
});

test("Discovery Point multiplier reaches ×5 at the fourth upgrade rank", async () => {
  const { getSkillTreeBonuses } = await import("../src/skill-tree.js");
  const tree = createSkillTreeState({ version: 3, levels: { b_block_discovery: 4 } });
  assert.equal(getSkillTreeBonuses(tree).blockDiscoveryMultiplier, 5);
});


test("content compensation is limited to blocks added after eligible completed cycles", () => {
  const history = {
    version: 1,
    nextCycleId: 1,
    completedCycles: [{
      id: "cycle-1",
      contentVersion: 1,
      prestigeLevel: 7,
      eligibleBiomeIds: ["plains"],
      discoveryMultiplier: 3,
      blockDiscoveryMultiplier: 2,
      estimated: false,
    }],
  };
  const blocks = [
    { id: "new_plains_block", biomeId: "plains", contentVersion: 2 },
    { id: "new_volcano_block", biomeId: "lava_fields", contentVersion: 2 },
    { id: "existing_block", biomeId: "plains", contentVersion: 1 },
  ];
  const preview = getContentCompensationPreview(blocks, history, new Set());
  assert.equal(preview.pendingPoints, 6);
  assert.deepEqual(preview.pendingClaims.map(claim => claim.blockId), ["new_plains_block"]);
  assert.equal(preview.pendingClaims[0].points, 6);
});

test("Prestige 2 legacy saves recover the six Cave and Frozen Cave blocks added in content version 2", () => {
  assert.equal(BLOCK_CONTENT_VERSION, 2);

  const newBlockIds = [
    "gravel",
    "budding_permafrost",
    "frozen_cobblestone",
    "sapphire_ore_frozen",
    "permafrost_core_ore",
    "cthonic_ice_ore",
  ];
  const catalogById = new Map();
  for (const [biomeId, blocks] of Object.entries(BLOCKS_BY_BIOME)) {
    for (const block of blocks) {
      if (!catalogById.has(block.id)) {
        catalogById.set(block.id, {
          id: block.id,
          biomeId,
          contentVersion: getBlockContentVersion(block),
        });
      }
    }
  }
  for (const subbiome of SUBBIOMES) {
    if (subbiome.planned) continue;
    for (const block of BLOCKS_BY_SUBBIOME[subbiome.id] || []) {
      if (!catalogById.has(block.id)) {
        catalogById.set(block.id, {
          id: block.id,
          biomeId: subbiome.biomeId,
          contentVersion: getBlockContentVersion(block),
        });
      }
    }
  }
  const blockCatalog = [...catalogById.values()];
  const addedBlocks = blockCatalog.filter(block => newBlockIds.includes(block.id));
  assert.equal(addedBlocks.length, 6);
  assert.equal(addedBlocks.every(block => block.contentVersion === 2), true);
  assert.deepEqual(
    addedBlocks.map(({ id, biomeId }) => [id, biomeId]),
    [
      ["gravel", "cave"],
      ["budding_permafrost", "tundra"],
      ["frozen_cobblestone", "tundra"],
      ["sapphire_ore_frozen", "tundra"],
      ["permafrost_core_ore", "tundra"],
      ["cthonic_ice_ore", "tundra"],
    ],
  );

  const prestigeCycleHistory = createLegacyPrestigeCycleHistory(2, BIOMES);
  assert.equal(prestigeCycleHistory.completedCycles.length, 1);
  const completedCycle = prestigeCycleHistory.completedCycles[0];
  assert.equal(completedCycle.contentVersion, 1);
  assert.equal(completedCycle.eligibleBiomeIds.includes("cave"), true);
  assert.equal(completedCycle.eligibleBiomeIds.includes("tundra"), true);

  // The player's existing lifetime ledger is 65 SP: 55 Encyclopedia + 10 Prestige.
  const tree = createSkillTreeState();
  const sources = {
    prestige: 10,
    encyclopedia: 55,
    biomeUnlock: 0,
    recovered: 0,
    contentCompensation: 0,
  };
  const progression = {
    prestigeLevel: 2,
    blockCatalog,
    prestigeCycleHistory,
    contentCompensationClaims: new Set(),
  };

  const preview = getSkillPointRecoveryPreview(sources, 65, tree, progression);
  assert.equal(preview.ledgerReliable, true);
  assert.equal(preview.expectedPrestigePoints, 10);
  assert.equal(preview.missingPrestigePoints, 0);
  assert.equal(preview.pendingContentCompensationPoints, 6);
  assert.equal(preview.missingContentCompensationPoints, 6);
  assert.equal(preview.missingSkillPoints, 6);
  assert.equal(preview.resultingSkillPointsAfterReset, 71);

  const restored = restoreMissingPrestigeSkillPoints(sources, 65, tree, progression);
  assert.equal(restored.success, true);
  assert.equal(restored.restoredPoints, 6);
  assert.equal(restored.restoredContentCompensationPoints, 6);
  assert.equal(restored.skillTreePoints, 71);
  assert.equal(restored.skillPointSources.contentCompensation, 6);
  assert.equal(restored.contentCompensationClaims.size, 6);

  const repeated = restoreMissingPrestigeSkillPoints(
    restored.skillPointSources,
    restored.skillTreePoints,
    tree,
    { ...progression, contentCompensationClaims: restored.contentCompensationClaims },
  );
  assert.equal(repeated.restoredPoints, 0);
  assert.equal(repeated.skillTreePoints, 71);
});

test("content compensation restores missing rewards once and persists unique claims", () => {
  const tree = createSkillTreeState();
  const sources = { prestige: 0, encyclopedia: 0, biomeUnlock: 0, recovered: 0 };
  const progression = {
    prestigeLevel: 0,
    blockCatalog: [{ id: "new_plains_block", biomeId: "plains", contentVersion: 2 }],
    prestigeCycleHistory: {
      version: 1,
      nextCycleId: 1,
      completedCycles: [{
        id: "legacy-1",
        contentVersion: 1,
        prestigeLevel: 1,
        eligibleBiomeIds: ["plains"],
        discoveryMultiplier: 2,
        blockDiscoveryMultiplier: 1,
        estimated: true,
      }],
    },
    contentCompensationClaims: new Set(),
  };

  const preview = getSkillPointRecoveryPreview(sources, 0, tree, progression);
  assert.equal(preview.ledgerReliable, true);
  assert.equal(preview.missingPrestigePoints, 0);
  assert.equal(preview.missingContentCompensationPoints, 2);
  assert.equal(preview.missingSkillPoints, 2);

  const restored = restoreMissingPrestigeSkillPoints(sources, 0, tree, progression);
  assert.equal(restored.success, true);
  assert.equal(restored.restoredPoints, 2);
  assert.equal(restored.restoredContentCompensationPoints, 2);
  assert.equal(restored.skillTreePoints, 2);
  assert.equal(restored.skillPointSources.contentCompensation, 2);
  assert.equal(restored.contentCompensationClaims.size, 1);

  const repeated = restoreMissingPrestigeSkillPoints(
    restored.skillPointSources,
    restored.skillTreePoints,
    tree,
    { ...progression, contentCompensationClaims: restored.contentCompensationClaims },
  );
  assert.equal(repeated.restoredPoints, 0);
  assert.equal(repeated.skillTreePoints, 2);
  assert.equal(repeated.skillPointSources.contentCompensation, 2);
});

test("Recovered SP is allocated once across Prestige and content shortfalls", () => {
  const tree = createSkillTreeState();
  const sources = { prestige: 0, encyclopedia: 0, biomeUnlock: 0, recovered: 5 };
  const preview = getSkillPointRecoveryPreview(sources, 5, tree, {
    prestigeLevel: 1,
    blockCatalog: [{ id: "new_plains_block", biomeId: "plains", contentVersion: 2 }],
    prestigeCycleHistory: {
      version: 1,
      completedCycles: [{
        id: "cycle-1",
        contentVersion: 1,
        prestigeLevel: 1,
        eligibleBiomeIds: ["plains"],
        discoveryMultiplier: 2,
        blockDiscoveryMultiplier: 1,
      }],
    },
    contentCompensationClaims: new Set(),
  });
  assert.equal(preview.missingPrestigePoints, 0);
  assert.equal(preview.recoveredForPrestige, 5);
  assert.equal(preview.recoveredForContent, 0);
  assert.equal(preview.missingContentCompensationPoints, 2);
});

test("legacy four-source ledgers stay reliable after adding the compensation source", () => {
  const tree = createSkillTreeState();
  const sources = { prestige: 5, encyclopedia: 0, biomeUnlock: 0, recovered: 0 };
  const preview = getSkillPointRecoveryPreview(sources, 5, tree, { prestigeLevel: 1 });
  assert.equal(preview.ledgerReliable, true);
  assert.equal(preview.missingPrestigePoints, 0);
  const updated = addSkillPointsToSource(preview.normalizedSources, "contentCompensation", 4);
  const next = addSkillPointsToSource(updated, "prestige", 5);
  assert.equal(next.contentCompensation, 4);
  assert.equal(next.prestige, 10);
});


test("content compensation skips a block already discovered in that cycle", () => {
  const history = {
    version: 1,
    completedCycles: [{
      id: "cycle-1",
      contentVersion: 1,
      prestigeLevel: 5,
      eligibleBiomeIds: ["plains"],
      discoveredBlockIds: ["new_plains_block"],
      discoveryMultiplier: 5,
      blockDiscoveryMultiplier: 5,
    }],
  };
  const preview = getContentCompensationPreview(
    [{ id: "new_plains_block", biomeId: "plains", contentVersion: 2 }],
    history,
    new Set(),
  );
  assert.equal(preview.pendingPoints, 0);
  assert.deepEqual(preview.pendingClaimIds, []);
});
