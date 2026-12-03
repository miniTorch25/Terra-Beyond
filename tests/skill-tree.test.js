import test from "node:test";
import assert from "node:assert/strict";
import { SKILL_TREE_BRANCHES, createSkillTreeState, getSkillNodeLevel, getSkillTreeBonuses, getSkillUpgradeAvailability, getSkillResetPreview, getSkillNodeTotalEffect, getSkillTreePointsSpent, upgradeSkill, resetSkill } from "../src/skill-tree.js";

test("five branches contain three layered nodes each", () => {
  assert.equal(SKILL_TREE_BRANCHES.length,5);
  assert.ok(SKILL_TREE_BRANCHES.every(branch => branch.nodes.length === 3));
});

test("invalid saved skill levels are ignored", () => {
  const state=createSkillTreeState({levels:{strong_hands:2,missing_skill:3,lucky_break:9}});
  assert.equal(getSkillNodeLevel(state,"strong_hands"),2);
  assert.equal(getSkillNodeLevel(state,"missing_skill"),0);
  assert.equal(getSkillNodeLevel(state,"lucky_break"),0);
});

test("upgrading a first-tier node spends its skill point", () => {
  const result=upgradeSkill(createSkillTreeState(),1,"strong_hands");
  assert.equal(result.success,true);
  assert.equal(result.skillTreePoints,0);
  assert.equal(getSkillNodeLevel(result.skillTreeState,"strong_hands"),1);
});

test("later layers remain locked until the previous node is mastered", () => {
  const state=createSkillTreeState();
  assert.equal(getSkillUpgradeAvailability(state,99,"lucky_break").reason,"prerequisite");
  assert.equal(upgradeSkill(state,99,"lucky_break").success,false);
});

test("node costs scale by level and nodes stop at their maximum", () => {
  let state=createSkillTreeState(),points=20;
  for(let i=0;i<3;i++){const result=upgradeSkill(state,points,"strong_hands");assert.equal(result.success,true);state=result.skillTreeState;points=result.skillTreePoints;}
  assert.equal(getSkillNodeLevel(state,"strong_hands"),3);
  assert.equal(getSkillUpgradeAvailability(state,20,"strong_hands").reason,"max-level");
});

test("skill bonuses reflect purchased levels", () => {
  const bonus=getSkillTreeBonuses(createSkillTreeState({levels:{strong_hands:2,lucky_break:3,efficient_recipes:3,trailblazer:3,quick_recovery:3,liquid_affinity:2}}));
  assert.equal(bonus.miningDamage,1);
  assert.equal(bonus.bonusDropChance,0.15);
  assert.equal(bonus.craftingDiscount,0.15);
  assert.equal(bonus.biomeDiscount,0.15);
  assert.equal(bonus.artifactCooldownReduction,0.15);
  assert.equal(bonus.liquidYieldMultiplier,1.2);
});

test("reset refunds every invested point and clears dependent lower layers", () => {
  const state=createSkillTreeState({levels:{strong_hands:3,lucky_break:2,field_notes:1}});
  const preview=getSkillResetPreview(state,"lucky_break");
  assert.equal(preview.canReset,true);
  assert.equal(preview.refundedPoints,5);
  assert.deepEqual(preview.resetNodeIds,["lucky_break","field_notes"]);
  const result=resetSkill(state,7,"lucky_break");
  assert.equal(result.success,true);
  assert.equal(result.refundedPoints,5);
  assert.equal(result.skillTreePoints,12);
  assert.equal(getSkillNodeLevel(result.skillTreeState,"strong_hands"),3);
  assert.equal(getSkillNodeLevel(result.skillTreeState,"lucky_break"),0);
  assert.equal(getSkillNodeLevel(result.skillTreeState,"field_notes"),0);
});
test("reset of a skill with no purchased levels is a no-op", () => {
  const result=resetSkill(createSkillTreeState(),4,"strong_hands");
  assert.equal(result.success,false);
  assert.equal(result.skillTreePoints,4);
  assert.equal(result.refundedPoints,0);
});
test("skill detail total effect scales with purchased levels", () => {
  const node=SKILL_TREE_BRANCHES[0].nodes[0];
  assert.equal(getSkillNodeTotalEffect(node,0),"No effect yet");
  assert.equal(getSkillNodeTotalEffect(node,1),"+0.5 mining damage");
  assert.equal(getSkillNodeTotalEffect(node,2),"+1 mining damage");
  assert.equal(node.icon,"⛏");
});


test("invested Skill Points are calculated from the current level costs", () => {
  const state = createSkillTreeState({ levels: { strong_hands: 3, lucky_break: 2, steady_heat: 1 } });
  assert.equal(getSkillTreePointsSpent(state), 1 + 1 + 2 + 1 + 2 + 1);
});
