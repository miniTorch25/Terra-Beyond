import test from "node:test";
import assert from "node:assert/strict";
import {
  SKILL_TREE_BRANCHES, SKILL_TREE_UPGRADES_ENABLED, createSkillTreeState, getSkillNodeLevel,
  getSkillTreeBonuses, getSkillUpgradeAvailability, getSkillResetPreview, getSkillNodeTotalEffect,
  getSkillTreePointsSpent, getSkillTreeRows, refundAllSkillPoints, upgradeSkill, resetSkill,
} from "../src/skill-tree.js";

test("five paths contain three currently defined layered skills each", () => {
  assert.equal(SKILL_TREE_BRANCHES.length, 5);
  assert.ok(SKILL_TREE_BRANCHES.every(branch => branch.nodes.length === 3));
});

test("Path rows alternate between three and four skill slots", () => {
  const nodes = Array.from({ length: 21 }, (_, index) => ({ id: "skill-" + index }));
  const rows = getSkillTreeRows(nodes);
  assert.deepEqual(rows.map(row => row.capacity), [3, 4, 3, 4, 3, 4]);
  assert.deepEqual(rows.map(row => row.nodes.length), [3, 4, 3, 4, 3, 4]);
  assert.deepEqual(rows.flatMap(row => row.nodes), nodes);
  assert.deepEqual(getSkillTreeRows([]), []);
});

test("invalid saved skill levels are ignored", () => {
  const state = createSkillTreeState({ levels: { strong_hands: 2, missing_skill: 3, lucky_break: 9 } });
  assert.equal(getSkillNodeLevel(state, "strong_hands"), 2);
  assert.equal(getSkillNodeLevel(state, "missing_skill"), 0);
  assert.equal(getSkillNodeLevel(state, "lucky_break"), 0);
});

test("Skill Tree upgrades are disabled and cannot spend points", () => {
  const state = createSkillTreeState();
  assert.equal(SKILL_TREE_UPGRADES_ENABLED, false);
  assert.equal(getSkillUpgradeAvailability(state, 1, "strong_hands").reason, "disabled");
  const result = upgradeSkill(state, 1, "strong_hands");
  assert.equal(result.success, false);
  assert.equal(result.reason, "disabled");
  assert.equal(result.skillTreePoints, 1);
  assert.equal(getSkillNodeLevel(result.skillTreeState, "strong_hands"), 0);
});

test("later layers remain locked until the previous node is mastered", () => {
  const state = createSkillTreeState();
  assert.equal(getSkillUpgradeAvailability(state, 99, "lucky_break").reason, "prerequisite");
  assert.equal(upgradeSkill(state, 99, "lucky_break").success, false);
});

test("skill bonuses are calculated from saved levels for migration and refresh", () => {
  const bonus = getSkillTreeBonuses(createSkillTreeState({
    levels: { strong_hands: 2, lucky_break: 3, efficient_recipes: 3, trailblazer: 3, quick_recovery: 3, liquid_affinity: 2 },
  }));
  assert.equal(bonus.miningDamage, 1);
  assert.equal(bonus.bonusDropChance, 0.15);
  assert.equal(bonus.craftingDiscount, 0.15);
  assert.equal(bonus.biomeDiscount, 0.15);
  assert.equal(bonus.artifactCooldownReduction, 0.15);
  assert.equal(bonus.liquidYieldMultiplier, 1.2);
});

test("reset refunds every invested point and clears dependent lower layers", () => {
  const state = createSkillTreeState({ levels: { strong_hands: 3, lucky_break: 2, field_notes: 1 } });
  const preview = getSkillResetPreview(state, "lucky_break");
  assert.equal(preview.canReset, true);
  assert.equal(preview.refundedPoints, 5);
  assert.deepEqual(preview.resetNodeIds, ["lucky_break", "field_notes"]);
  const result = resetSkill(state, 7, "lucky_break");
  assert.equal(result.success, true);
  assert.equal(result.refundedPoints, 5);
  assert.equal(result.skillTreePoints, 12);
  assert.equal(getSkillNodeLevel(result.skillTreeState, "strong_hands"), 3);
  assert.equal(getSkillNodeLevel(result.skillTreeState, "lucky_break"), 0);
  assert.equal(getSkillNodeLevel(result.skillTreeState, "field_notes"), 0);
});

test("reset of a skill with no purchased levels is a no-op", () => {
  const result = resetSkill(createSkillTreeState(), 4, "strong_hands");
  assert.equal(result.success, false);
  assert.equal(result.skillTreePoints, 4);
  assert.equal(result.refundedPoints, 0);
});

test("refund all clears every branch, returns all invested points, and is idempotent", () => {
  const state = createSkillTreeState({ levels: { strong_hands: 3, lucky_break: 2, field_notes: 1, steady_heat: 1 } });
  const invested = getSkillTreePointsSpent(state);
  assert.equal(invested, 4 + 3 + 2 + 1);
  const result = refundAllSkillPoints(state, 7);
  assert.equal(result.success, true);
  assert.equal(result.refundedPoints, invested);
  assert.equal(result.skillTreePoints, 7 + invested);
  assert.deepEqual(result.skillTreeState.levels, {});
  const second = refundAllSkillPoints(result.skillTreeState, result.skillTreePoints);
  assert.equal(second.refundedPoints, 0);
  assert.equal(second.skillTreePoints, result.skillTreePoints);
});

test("skill detail total effect scales with saved levels", () => {
  const node = SKILL_TREE_BRANCHES[0].nodes[0];
  assert.equal(getSkillNodeTotalEffect(node, 0), "No effect yet");
  assert.equal(getSkillNodeTotalEffect(node, 1), "+0.5 mining damage");
  assert.equal(getSkillNodeTotalEffect(node, 2), "+1 mining damage");
  assert.equal(node.icon, "⛏");
});

test("invested Skill Points are calculated from the current level costs", () => {
  const state = createSkillTreeState({ levels: { strong_hands: 3, lucky_break: 2, steady_heat: 1 } });
  assert.equal(getSkillTreePointsSpent(state), 1 + 1 + 2 + 1 + 2 + 1);
});


test("Encyclopedia SP bonuses add to the base discovery reward", () => {
  const state = createSkillTreeState({ levels: { field_notes: 2, treasure_lore: 1 } });
  const bonuses = getSkillTreeBonuses(state);
  assert.equal(bonuses.discoveryPoints, 3);
});
