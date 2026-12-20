import test from "node:test";
import assert from "node:assert/strict";
import { createSkillTreeState } from "../src/skill-tree.js";
import { addSkillPointsToSource, createSkillPointSources, getSkillPointBreakdown, recoverLegacySkillPointSources } from "../src/skill-points.js";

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
