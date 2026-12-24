import test from "node:test";
import assert from "node:assert/strict";
import { createSkillTreeState } from "../src/skill-tree.js";
import { addSkillPointsToSource, createSkillPointSources, getSkillPointBreakdown, recoverLegacySkillPointSources, getExpectedPrestigeSkillPoints, getSkillPointRecoveryPreview, restoreMissingPrestigeSkillPoints } from "../src/skill-points.js";

test("older saves recover the provable Prestige and current Encyclopedia base points", () => {
  const tree = createSkillTreeState({ version: 2, levels: { a_base_damage: 1 } });
  const sources = createSkillPointSources(null, 4, tree, { prestigeLevel: 1, discoveredBlockIds: ["grass", "emerald_ore"] });
  assert.deepEqual(sources, { prestige: 5, encyclopedia: 2, biomeUnlock: 0, recovered: 0 });
});

test("unknown historical skill bonuses and events remain in Recovered SP without being lost", () => {
  const sources = recoverLegacySkillPointSources(18, { prestigeLevel: 1, discoveredBlockIds: ["grass", "coal"] });
  assert.deepEqual(sources, { prestige: 5, encyclopedia: 2, biomeUnlock: 0, recovered: 11 });
});

test("an old Legacy-only ledger is rebuilt from available save evidence", () => {
  const tree = createSkillTreeState({ version: 2, levels: { a_base_damage: 1 } });
  const sources = createSkillPointSources({ legacy: 7 }, 4, tree, { prestigeLevel: 1, discoveredBlockIds: ["grass", "coal"] });
  assert.deepEqual(sources, { prestige: 5, encyclopedia: 2, biomeUnlock: 0, recovered: 0 });
});

test("a mixed Legacy ledger transfers only its unclassified points to Recovered SP", () => {
  const tree = createSkillTreeState();
  const sources = createSkillPointSources({ prestige: 5, encyclopedia: 2, biomeUnlock: 0, recovered: 0, legacy: 3 }, 10, tree, {});
  assert.deepEqual(sources, { prestige: 5, encyclopedia: 2, biomeUnlock: 0, recovered: 3 });
});

test("a mismatched or invalid ledger safely reconstructs against the actual lifetime total", () => {
  const tree = createSkillTreeState({ version: 2, levels: { a_base_damage: 1 } });
  const sources = createSkillPointSources({ prestige: 90, encyclopedia: -1 }, 3, tree, { prestigeLevel: 1, discoveredBlockIds: ["grass"] });
  assert.deepEqual(sources, { prestige: 5, encyclopedia: 1, biomeUnlock: 0, recovered: 0 });
});

test("new awards are attributed to their source and future source types remain visible", () => {
  const initial = { prestige: 5, encyclopedia: 1, biomeUnlock: 0, recovered: 0 };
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
