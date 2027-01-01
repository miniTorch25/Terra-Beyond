import test from "node:test";
import assert from "node:assert/strict";
import {
  DAILY_QUEST_COUNT,
  DAILY_QUEST_REROLL_LIMIT,
  claimDailyQuestRewards,
  calculateDailyQuestTargetCount,
  createDailyQuestCandidates,
  generateDailyQuestState,
  getDailyQuestDayKey,
  getDailyQuestRewardIC,
  normalizeDailyQuestState,
  progressDailyQuestState,
  rerollDailyQuest,
} from "../../src/daily-quests.js";

const source = {
  id: "plains",
  name: "Plains",
  blocks: [
    { id: "grass", name: "Grass", maxHp: 5, spawnRate: 40, tags: ["Ground"], biomeTags: ["plains"] },
    { id: "oak_log", name: "Oak Log", maxHp: 7, spawnRate: 25, tags: ["Wood"], biomeTags: ["plains"] },
    { id: "cobblestone", name: "Cobblestone", maxHp: 10, spawnRate: 20, tags: ["Rock"], biomeTags: ["plains"] },
    { id: "pumpkin_block", name: "Pumpkin Block", maxHp: 8, spawnRate: 10, tags: ["Plant"], biomeTags: ["plains"] },
    { id: "emerald_ore", name: "Emerald Ore", maxHp: 15, spawnRate: 5, tags: ["Gem"], biomeTags: ["plains"] },
  ],
};

test("Daily Quest target count uses spawn chance for the 20–100 base range", () => {
  assert.equal(calculateDailyQuestTargetCount({ spawnChance: 100, maxHp: 1, blockDamage: 100 }), 100);
  assert.equal(calculateDailyQuestTargetCount({ spawnChance: 60, maxHp: 1, blockDamage: 100 }), 68);
  assert.equal(calculateDailyQuestTargetCount({ spawnChance: 1, maxHp: 1, blockDamage: 100 }), 21);
});

test("higher HP relative to Block Damage reduces the required block count", () => {
  const params = { spawnChance: 60, blockDamage: 100 };
  assert.equal(calculateDailyQuestTargetCount({ ...params, maxHp: 100 }), 68);
  assert.equal(calculateDailyQuestTargetCount({ ...params, maxHp: 400 }), 34);
  assert.equal(calculateDailyQuestTargetCount({ ...params, maxHp: 900 }), 23);
  assert.equal(calculateDailyQuestTargetCount({ ...params, maxHp: 1600 }), 17);
});

test("Daily Quest IC reward scales by target amount and never exceeds 10 IC", () => {
  assert.equal(getDailyQuestRewardIC(1), 1);
  assert.equal(getDailyQuestRewardIC(10), 1);
  assert.equal(getDailyQuestRewardIC(11), 2);
  assert.equal(getDailyQuestRewardIC(100), 10);
  assert.equal(getDailyQuestRewardIC(1000), 10);
});

test("Daily Quest day key follows the Asia/Bangkok calendar day", () => {
  assert.equal(getDailyQuestDayKey(Date.parse("2026-12-31T16:59:59.000Z")), "2026-12-31");
  assert.equal(getDailyQuestDayKey(Date.parse("2026-12-31T17:00:00.000Z")), "2027-01-01");
});

test("candidate generation creates block and tag quests from available blocks", () => {
  const candidates = createDailyQuestCandidates([source], () => 1);
  assert.ok(candidates.some(quest => quest.type === "block" && quest.blockId === "grass"));
  assert.ok(candidates.some(quest => quest.type === "tag" && quest.tag === "Ground"));
  assert.equal(new Set(candidates.map(quest => quest.id)).size, candidates.length);
});

test("Daily Quest generation creates eight unique quests with eight rerolls available", () => {
  const state = generateDailyQuestState({ dayKey: "2027-01-01", sources: [source], random: () => 0 });
  assert.equal(DAILY_QUEST_COUNT, 8);
  assert.equal(DAILY_QUEST_REROLL_LIMIT, 8);
  assert.equal(state.quests.length, DAILY_QUEST_COUNT);
  assert.equal(state.rerollsUsed, 0);
  assert.equal(new Set(state.quests.map(quest => quest.id)).size, DAILY_QUEST_COUNT);
});

test("block and tag progress count destroyed blocks only in the relevant biome source", () => {
  const quests = [
    { id: "block:plains:block", type: "block", sourceId: "plains", sourceName: "Plains", blockId: "grass", blockName: "Grass", targetCount: 1, progress: 0, rewardIC: 1, completed: false },
    { id: "tag:plains:ground", type: "tag", sourceId: "plains", sourceName: "Plains", tag: "Ground", tagName: "Ground", targetCount: 2, progress: 0, rewardIC: 1, completed: false },
  ];
  const state = normalizeDailyQuestState({ dayKey: "2027-01-01", rerollsUsed: 0, quests });
  const first = progressDailyQuestState(state, { id: "grass", tags: ["Ground"], biomeTags: ["plains"] });
  assert.equal(first.rewardIC, 1);
  assert.equal(first.state.pendingRewardIC, 1);
  assert.equal(first.completedQuests.length, 1);
  assert.equal(first.state.quests[0].completed, true);
  assert.equal(first.state.quests[1].progress, 1);
  const wrongSource = progressDailyQuestState(first.state, { id: "grass", tags: ["Ground"], biomeTags: ["tundra"] });
  assert.equal(wrongSource.state.quests[1].progress, 1);
  const second = progressDailyQuestState(wrongSource.state, { id: "grass", tags: ["Ground"], biomeTags: ["plains"] });
  assert.equal(second.rewardIC, 1);
  assert.equal(second.state.quests[1].completed, true);
});

test("completed quests cannot grant the reward twice", () => {
  const state = normalizeDailyQuestState({
    dayKey: "2027-01-01",
    rerollsUsed: 0,
    quests: [{ id: "block:plains:grass", type: "block", sourceId: "plains", blockId: "grass", targetCount: 1, progress: 1, rewardIC: 1, completed: true }],
  });
  const result = progressDailyQuestState(state, { id: "grass", tags: ["Ground"], biomeTags: ["plains"] });
  assert.equal(result.rewardIC, 0);
  assert.equal(result.completedQuests.length, 0);
});

test("reroll can replace completed quests and enforces the daily shared limit", () => {
  let state = generateDailyQuestState({ dayKey: "2027-01-01", sources: [source], random: () => 0 });
  const originalIds = state.quests.map(quest => quest.id);
  const target = state.quests[0];
  state.quests[0] = { ...target, completed: true, progress: target.targetCount };
  const rerolled = rerollDailyQuest(state, target.id, { sources: [source], random: () => 0.99 });
  assert.equal(rerolled.success, true);
  assert.equal(rerolled.state.rerollsUsed, 1);
  assert.notEqual(rerolled.state.quests[0].id, target.id);
  assert.deepEqual(rerolled.state.quests.slice(1).map(quest => quest.id), originalIds.slice(1));
  state = rerolled.state;
  for (let index = 1; index < DAILY_QUEST_REROLL_LIMIT; index += 1) {
    const quest = state.quests.find(entry => !entry.completed);
    const next = rerollDailyQuest(state, quest.id, { sources: [source], random: () => 0.75 });
    assert.equal(next.success, true);
    state = next.state;
  }
  const finalQuest = state.quests.find(entry => !entry.completed);
  assert.equal(state.rerollsUsed, DAILY_QUEST_REROLL_LIMIT);
  assert.equal(rerollDailyQuest(state, finalQuest.id, { sources: [source] }).success, false);
});

test("claiming quest rewards is manual and can be done once", () => {
  const state = generateDailyQuestState({ dayKey: "2027-01-01", sources: [source], random: () => 0 });
  const claimed = claimDailyQuestRewards({ ...state, pendingRewardIC: 7 });
  assert.equal(claimed.rewardIC, 7);
  assert.equal(claimed.state.pendingRewardIC, 0);
  assert.equal(claimDailyQuestRewards(claimed.state).rewardIC, 0);
});

test("normalization rejects incomplete state and clamps saved progress", () => {
  assert.equal(normalizeDailyQuestState(null), null);
  const normalized = normalizeDailyQuestState({
    dayKey: "2027-01-01",
    rerollsUsed: 99,
    quests: [{ id: "block:plains:grass", type: "block", sourceId: "plains", blockId: "grass", targetCount: 10, progress: 50, rewardIC: 999 }],
  });
  assert.equal(normalized.rerollsUsed, DAILY_QUEST_REROLL_LIMIT);
  assert.equal(normalized.pendingRewardIC, 0);
  assert.equal(normalized.quests[0].progress, 10);
  assert.equal(normalized.quests[0].completed, true);
});
