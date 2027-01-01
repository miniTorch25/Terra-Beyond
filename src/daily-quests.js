import { BLOCK_TAGS, getBlockTags } from "./block-tags.js?v=block-tags-20261225";

export const DAILY_QUEST_COUNT = 8;
export const DAILY_QUEST_REROLL_LIMIT = 8;
export const DAILY_QUEST_STATE_VERSION = 2;
export const DAILY_QUEST_TAGS = Object.freeze([
  BLOCK_TAGS.PLANT,
  BLOCK_TAGS.GROUND,
  BLOCK_TAGS.WOOD,
  BLOCK_TAGS.ROCK,
  BLOCK_TAGS.METAL,
  BLOCK_TAGS.GEM,
]);

const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function clampInteger(value, minimum, maximum, fallback = minimum) {
  if (!Number.isFinite(value)) return fallback;
  return Math.max(minimum, Math.min(maximum, Math.floor(value)));
}

function validText(value, fallback = "") {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

export function getDailyQuestDayKey(timestamp = Date.now()) {
  const date = new Date(Number.isFinite(timestamp) ? timestamp : Date.now());
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Bangkok",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(part => [part.type, part.value]));
  return values.year + "-" + values.month + "-" + values.day;
}

export function calculateDailyQuestTargetCount({ spawnChance, maxHp, blockDamage, estimatedHits } = {}) {
  const spawn = clampInteger(spawnChance, 1, 100, 1);
  const hp = Number(maxHp);
  const damage = Number(blockDamage);
  const hits = Number.isFinite(estimatedHits) && estimatedHits > 0
    ? Math.ceil(estimatedHits)
    : Math.ceil((Number.isFinite(hp) && hp > 0 ? hp : 1)
      / (Number.isFinite(damage) && damage > 0 ? damage : 1));
  const baseCount = Math.ceil(20 + 0.8 * spawn);
  return Math.max(1, Math.ceil(baseCount / Math.sqrt(Math.max(1, hits))));
}

export function getDailyQuestRewardIC(targetCount) {
  const count = clampInteger(targetCount, 1, 100, 1);
  return Math.min(10, Math.max(1, Math.ceil(count / 10)));
}

function getQuestSourceKey(sourceId, type, targetId) {
  return type + ":" + sourceId + ":" + targetId;
}

export function createDailyQuestCandidates(sources, getBlockDamage = () => 1) {
  if (!Array.isArray(sources)) return [];
  const candidates = [];
  const usedIds = new Set();

  for (const source of sources) {
    if (!source || typeof source.id !== "string" || !Array.isArray(source.blocks)) continue;
    const sourceName = validText(source.name, source.id);
    const blocks = source.blocks.filter(block =>
      block && typeof block.id === "string"
      && Number.isFinite(block.maxHp) && block.maxHp > 0
      && Number.isFinite(block.spawnRate) && block.spawnRate > 0
    );

    for (const block of blocks) {
      const id = getQuestSourceKey(source.id, "block", block.id);
      if (usedIds.has(id)) continue;
      usedIds.add(id);
      const damage = Number(getBlockDamage(block));
      const targetCount = calculateDailyQuestTargetCount({
        spawnChance: block.spawnRate,
        maxHp: block.maxHp,
        blockDamage: damage,
      });
      candidates.push({
        id,
        type: "block",
        sourceId: source.id,
        sourceName,
        blockId: block.id,
        blockName: validText(block.name, block.id),
        targetCount,
        rewardIC: getDailyQuestRewardIC(targetCount),
      });
    }

    for (const tag of DAILY_QUEST_TAGS) {
      const taggedBlocks = blocks.filter(block => getBlockTags(block).includes(tag));
      if (!taggedBlocks.length) continue;
      const totalSpawnRate = taggedBlocks.reduce((sum, block) => sum + block.spawnRate, 0);
      if (!(totalSpawnRate > 0)) continue;
      const estimatedHits = taggedBlocks.reduce((sum, block) => {
        const damage = Number(getBlockDamage(block));
        const safeDamage = Number.isFinite(damage) && damage > 0 ? damage : 1;
        return sum + block.spawnRate * Math.ceil(block.maxHp / safeDamage);
      }, 0) / totalSpawnRate;
      const id = getQuestSourceKey(source.id, "tag", tag);
      if (usedIds.has(id)) continue;
      usedIds.add(id);
      const targetCount = calculateDailyQuestTargetCount({
        spawnChance: Math.min(100, totalSpawnRate),
        maxHp: 1,
        blockDamage: 1,
        estimatedHits,
      });
      candidates.push({
        id,
        type: "tag",
        sourceId: source.id,
        sourceName,
        tag,
        tagName: tag,
        targetCount,
        rewardIC: getDailyQuestRewardIC(targetCount),
      });
    }
  }

  return candidates;
}

function shuffle(values, random = Math.random) {
  const result = [...values];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const roll = Number(random());
    const safeRoll = Number.isFinite(roll) ? Math.max(0, Math.min(0.999999999, roll)) : 0;
    const swapIndex = Math.floor(safeRoll * (index + 1));
    [result[index], result[swapIndex]] = [result[swapIndex], result[index]];
  }
  return result;
}

function normalizeQuest(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const type = value.type === "block" || value.type === "tag" ? value.type : null;
  const id = validText(value.id);
  const sourceId = validText(value.sourceId);
  const targetCount = clampInteger(value.targetCount, 1, 100, 0);
  if (!type || !id || !sourceId || targetCount < 1) return null;
  const progress = clampInteger(value.progress, 0, targetCount, 0);
  const quest = {
    id,
    type,
    sourceId,
    sourceName: validText(value.sourceName, sourceId),
    targetCount,
    progress,
    rewardIC: clampInteger(value.rewardIC, 1, 10, getDailyQuestRewardIC(targetCount)),
    completed: value.completed === true || progress >= targetCount,
  };
  if (type === "block") {
    quest.blockId = validText(value.blockId);
    quest.blockName = validText(value.blockName, quest.blockId);
    if (!quest.blockId) return null;
  } else {
    quest.tag = DAILY_QUEST_TAGS.includes(value.tag) ? value.tag : null;
    quest.tagName = validText(value.tagName, quest.tag || "");
    if (!quest.tag) return null;
  }
  return quest;
}

export function normalizeDailyQuestState(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)
    || typeof value.dayKey !== "string" || !DAY_KEY_PATTERN.test(value.dayKey)) return null;
  const quests = [];
  const ids = new Set();
  for (const entry of Array.isArray(value.quests) ? value.quests : []) {
    const quest = normalizeQuest(entry);
    if (!quest || ids.has(quest.id) || quests.length >= DAILY_QUEST_COUNT) continue;
    ids.add(quest.id);
    quests.push(quest);
  }
  if (!quests.length) return null;
  return {
    version: DAILY_QUEST_STATE_VERSION,
    dayKey: value.dayKey,
    rerollsUsed: clampInteger(value.rerollsUsed, 0, DAILY_QUEST_REROLL_LIMIT, 0),
    pendingRewardIC: clampInteger(value.pendingRewardIC, 0, Number.MAX_SAFE_INTEGER, 0),
    quests,
  };
}

export function generateDailyQuestState({
  dayKey = getDailyQuestDayKey(),
  sources = [],
  getBlockDamage = () => 1,
  random = Math.random,
} = {}) {
  const candidates = createDailyQuestCandidates(sources, getBlockDamage);
  if (candidates.length < DAILY_QUEST_COUNT) {
    throw new RangeError("Not enough unique Daily Quest candidates are available.");
  }
  return {
    version: DAILY_QUEST_STATE_VERSION,
    dayKey: DAY_KEY_PATTERN.test(dayKey) ? dayKey : getDailyQuestDayKey(),
    rerollsUsed: 0,
    pendingRewardIC: 0,
    quests: shuffle(candidates, random).slice(0, DAILY_QUEST_COUNT).map(candidate => ({
      ...candidate,
      progress: 0,
      completed: false,
    })),
  };
}

function blockBelongsToSource(block, sourceId) {
  return Array.isArray(block?.biomeTags) && block.biomeTags.includes(sourceId);
}

export function progressDailyQuestState(value, block) {
  const state = normalizeDailyQuestState(value);
  if (!state || !block || typeof block.id !== "string") {
    return { state, completedQuests: [], rewardIC: 0 };
  }
  const completedQuests = [];
  let rewardIC = 0;
  const quests = state.quests.map(quest => {
    if (quest.completed || !blockBelongsToSource(block, quest.sourceId)) return quest;
    const matches = quest.type === "block"
      ? block.id === quest.blockId
      : getBlockTags(block).includes(quest.tag);
    if (!matches) return quest;
    const progress = Math.min(quest.targetCount, quest.progress + 1);
    const completed = progress >= quest.targetCount;
    if (!quest.completed && completed) {
      completedQuests.push({ ...quest, progress, completed });
      rewardIC = Math.min(Number.MAX_SAFE_INTEGER, rewardIC + quest.rewardIC);
    }
    return { ...quest, progress, completed };
  });
  return {
    state: { ...state, pendingRewardIC: Math.min(Number.MAX_SAFE_INTEGER, state.pendingRewardIC + rewardIC), quests },
    completedQuests,
    rewardIC,
  };
}

export function rerollDailyQuest(value, questId, {
  sources = [],
  getBlockDamage = () => 1,
  random = Math.random,
} = {}) {
  const state = normalizeDailyQuestState(value);
  if (!state || state.rerollsUsed >= DAILY_QUEST_REROLL_LIMIT) {
    return { state, success: false };
  }
  const index = state.quests.findIndex(quest => quest.id === questId);
  if (index < 0) return { state, success: false };
  const excluded = new Set(state.quests.map(quest => quest.id));
  const replacement = shuffle(
    createDailyQuestCandidates(sources, getBlockDamage).filter(candidate => !excluded.has(candidate.id)),
    random,
  )[0];
  if (!replacement) return { state, success: false };
  const quests = [...state.quests];
  quests[index] = { ...replacement, progress: 0, completed: false };
  return {
    state: {
      ...state,
      rerollsUsed: state.rerollsUsed + 1,
      quests,
    },
    success: true,
  };
}

export function claimDailyQuestRewards(value) {
  const state = normalizeDailyQuestState(value);
  if (!state || state.pendingRewardIC < 1) return { state, rewardIC: 0 };
  return { state: { ...state, pendingRewardIC: 0 }, rewardIC: state.pendingRewardIC };
}
