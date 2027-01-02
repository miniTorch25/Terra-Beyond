import { BLOCKS_BY_BIOME, BLOCKS_BY_SUBBIOME, BLOCK_CONTENT_VERSION } from "./game.js?v=block-content-version-20270102";
import { BIOMES, SUBBIOMES } from "./biomes.js?v=texture-content-update-20270101";
import { EQUIPMENT_SLOT_COUNTS, createEquipmentState, getEquipmentSlot, isEquipmentSlotUnlocked } from "./equipment.js?v=artifact-auto-activate-20270102";
import { RECIPES, createWorkbenchState } from "./workbench.js?v=texture-content-update-20270101";
import { createFurnaceState, migrateLegacyFurnaceState, serializeFurnaceState } from "./furnace.js?v=texture-content-update-20270101";
import "./legacy-alloy-smelter.js?v=texture-content-update-20270101";
import { normalizeCatalystBalance } from "./economy.js?v=ic-biome-duplicate-rebalance-20270101";
import { createArtifactAbilityState, restoreArtifactAbilityState } from "./artifact-abilities.js?v=texture-content-update-20270101";
import { getLiquidSourcePercent, getLiquidSourceType } from "./liquid-system.js?v=liquid-yield-sync-20261202";
import { createSkillTreeState, getLegacySkillTreePointsSpent, getSkillTreeBonuses } from "./skill-tree.js?v=keep-artifacts-prestige-seven-ranks-20270102";
import { createSkillPointSources } from "./skill-points.js?v=content-aware-sp-reconciliation-20270102";
import { createPrestigeCycleHistory, createPrestigeCycleContext, LEGACY_PRESTIGE_CONTENT_VERSION } from "./prestige.js?v=content-aware-sp-cycle-history-20270102";
import { createItemHotbarState, normalizeItemHotbarState, ITEM_HOTBAR_SLOT_COUNT } from "./item-hotbar.js?v=item-tags-system-20261224";
import { WORLD_ITEM_LIFETIME } from "./inventory-state.js?v=world-item-lifetime-30s-20261219";
import { normalizeDailyQuestState } from "./daily-quests.js?v=daily-quests-20270101";

export const GAME_SAVE_VERSION = 1;
export const SUBBIOME_UNLOCK_VERSION = 1;
export const GAME_SAVE_STORAGE_KEY = "terra-beyond-game-save";

const biomeIds = new Set(BIOMES.map((biome) => biome.id));
const activeSubbiomeIds = new Set(SUBBIOMES.filter(subbiome => !subbiome.planned).map(subbiome => subbiome.id));
const subbiomeById = new Map(SUBBIOMES.map(subbiome => [subbiome.id, subbiome]));
const blockById = new Map([...Object.values(BLOCKS_BY_BIOME), ...Object.values(BLOCKS_BY_SUBBIOME)].flat().map((block) => [block.id, block]));
const recipeIds = new Set(Object.values(RECIPES).flat().map((recipe) => recipe.id));
const stationIds = new Set(["crafting_table", "furnace"]);

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function validCount(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

function normalizeDestroyedBlockCounts(value) {
  const source = isRecord(value) ? value : {};
  return Object.fromEntries([...blockById.keys()].map(id => [
    id,
    validCount(source[id]) ? source[id] : 0,
  ]));
}

function normalizeDiscoveredBlockIds(value) {
  // Lifetime mining counts are not proof of a discovery in the current
  // Prestige cycle. Legacy Saves without an explicit discovery list must
  // conservatively start with no current-cycle Encyclopedia discoveries.
  const source = value instanceof Set ? [...value] : Array.isArray(value) ? value : [];
  return [...new Set(source.filter(id => typeof id === "string" && blockById.has(id)))];
}

function normalizeContentCompensationClaims(value) {
  const source = value instanceof Set ? [...value] : Array.isArray(value) ? value : [];
  return [...new Set(source.filter(id => typeof id === "string" && id.length > 0 && id.length <= 512))].slice(-10000);
}

export function createGameSave({
  state,
  currentBiomeId,
  currentSubbiomeId = null,
  unlockedBiomeIds,
  unlockedSubbiomeIds = new Set(),
  inventoryState,
  catalystBalance,
  workbenchState,
  equipmentState,
  itemHotbarState = createItemHotbarState(),
  furnaceState = createFurnaceState(),
  prestigeLevel = 0,
  multiPrestigePenaltyBiomeId = null,
  multiPrestigeDiscoveryMultiplier = 1,
  multiPrestigeAllBiomesUnlockedAtPrestige = false,
  skillTreePoints = 0,
  skillTreeState = createSkillTreeState(),
  skillPointSources = null,
  artifactAbilityState = createArtifactAbilityState(),
  destroyedBlockCounts = {},
  dailyQuestState = null,
  discoveredBlockIds = null,
  prestigeCycleHistory = null,
  prestigeCycleContext = null,
  contentCompensationClaims = [],
  burningBlockId = null,
  savedAt = Date.now(),
}) {
  const normalizedSkillTreeState=createSkillTreeState(skillTreeState);
  const upgradeBonuses=getSkillTreeBonuses(normalizedSkillTreeState,prestigeLevel);
  const normalizedDiscoveredBlockIds = normalizeDiscoveredBlockIds(discoveredBlockIds);
  const normalizedSkillPointSources = createSkillPointSources(skillPointSources, skillTreePoints, normalizedSkillTreeState, { prestigeLevel, discoveredBlockIds: normalizedDiscoveredBlockIds });
  const normalizedPrestigeCycleHistory = createPrestigeCycleHistory(prestigeCycleHistory, prestigeLevel, BIOMES);
  const normalizedPrestigeCycleContext = createPrestigeCycleContext(prestigeCycleContext, BLOCK_CONTENT_VERSION);
  const normalizedContentCompensationClaims = normalizeContentCompensationClaims(contentCompensationClaims);
  const normalizedDestroyedBlockCounts = normalizeDestroyedBlockCounts(destroyedBlockCounts);
  const configuredLiquidPercent = getLiquidSourcePercent(currentBiomeId, currentSubbiomeId) ?? 0;
  const rawLiquidPercent = Number.isFinite(state.waterSourcePercent)
    && state.waterSourcePercent >= 1 && state.waterSourcePercent <= 101
    ? state.waterSourcePercent
    : configuredLiquidPercent;
  const savedLiquidPercent = currentBiomeId === "lava_fields"
    ? Math.min(rawLiquidPercent, configuredLiquidPercent)
    : rawLiquidPercent;
  return {
    version: GAME_SAVE_VERSION,
    savedAt,
    currentBiomeId,
    currentSubbiomeId,
    unlockedBiomeIds: [...unlockedBiomeIds],
    unlockedSubbiomeIds: [...unlockedSubbiomeIds],
    subbiomeUnlockVersion: SUBBIOME_UNLOCK_VERSION,
    blockId: state.block.id,
    blockHp: state.hp,
    burningBlockId: burningBlockId === state.block.id ? state.block.id : null,
    waterPuddle: state.waterPuddle === true,
    waterPuddleType: state.waterPuddle === true
      ? (["water", "cold_water", "seawater", "slag"].includes(state.waterPuddleType) ? state.waterPuddleType : "water")
      : null,
    waterSourcePercent: state.waterPuddle === true ? savedLiquidPercent : 0,
    inventoryCounts: { ...inventoryState.counts },
    detachedItems: inventoryState.detached.map((entry) => ({ ...entry })),
    nextWorldItemId: inventoryState.nextId,
    catalystBalance: normalizeCatalystBalance(catalystBalance),
    prestigeLevel,
    multiPrestigePenaltyBiomeId: Number.isSafeInteger(multiPrestigeDiscoveryMultiplier)
      && multiPrestigeDiscoveryMultiplier >= 2
      && typeof multiPrestigePenaltyBiomeId === "string"
      && biomeIds.has(multiPrestigePenaltyBiomeId)
      && (multiPrestigeAllBiomesUnlockedAtPrestige === true || !unlockedBiomeIds.has(multiPrestigePenaltyBiomeId))
      ? multiPrestigePenaltyBiomeId : null,
    multiPrestigeDiscoveryMultiplier: Number.isSafeInteger(multiPrestigeDiscoveryMultiplier)
      && multiPrestigeDiscoveryMultiplier >= 2
      && typeof multiPrestigePenaltyBiomeId === "string"
      && biomeIds.has(multiPrestigePenaltyBiomeId)
      && (multiPrestigeAllBiomesUnlockedAtPrestige === true || !unlockedBiomeIds.has(multiPrestigePenaltyBiomeId))
      ? Math.max(2, Math.min(5, multiPrestigeDiscoveryMultiplier)) : 1,
    multiPrestigeAllBiomesUnlockedAtPrestige: Number.isSafeInteger(multiPrestigeDiscoveryMultiplier)
      && multiPrestigeDiscoveryMultiplier >= 2
      && typeof multiPrestigePenaltyBiomeId === "string"
      && biomeIds.has(multiPrestigePenaltyBiomeId)
      && multiPrestigeAllBiomesUnlockedAtPrestige === true
      ? true : false,
    skillTreePoints,
    skillTree: normalizedSkillTreeState,
    skillPointSources: normalizedSkillPointSources,
    destroyedBlockCounts: normalizedDestroyedBlockCounts,
    dailyQuestState: normalizeDailyQuestState(dailyQuestState),
    discoveredBlockIds: normalizedDiscoveredBlockIds,
    prestigeCycleHistory: normalizedPrestigeCycleHistory,
    prestigeCycleContext: normalizedPrestigeCycleContext,
    contentCompensationClaims: normalizedContentCompensationClaims,
    artifactAbilityState:restoreArtifactAbilityState(artifactAbilityState,0,upgradeBonuses.artifactUseLimit),
    unlockedStations: [...workbenchState.unlockedStations],
    workbenchUnlockPolicyVersion: 2,
    craftedRecipes: [...workbenchState.craftedRecipes],
    furnaceState: serializeFurnaceState(furnaceState),
    equipment: Object.fromEntries(Object.entries(equipmentState).map(([slot, items]) => [slot, [...items]])),
    itemHotbar: Array.from({ length: ITEM_HOTBAR_SLOT_COUNT }, (_, index) => typeof itemHotbarState?.[index] === "string" ? itemHotbarState[index] : null),
  };
}

export function saveGameProgress(storage, progress) {
  try {
    storage.setItem(GAME_SAVE_STORAGE_KEY, JSON.stringify(createGameSave(progress)));
    return true;
  } catch {
    return false;
  }
}

export function loadGameProgress(storage, inventoryItems, now = Date.now()) {
  let saved;
  try {
    const raw = storage.getItem(GAME_SAVE_STORAGE_KEY);
    if (!raw) return null;
    saved = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(saved) || saved.version !== GAME_SAVE_VERSION) return null;

  const normalizedCatalystBalance = normalizeCatalystBalance(saved.catalystBalance);
  if (normalizedCatalystBalance !== saved.catalystBalance) {
    try {
      storage.setItem(GAME_SAVE_STORAGE_KEY, JSON.stringify({
        ...saved,
        catalystBalance: normalizedCatalystBalance,
      }));
    } catch {
      // A read-only or unavailable storage must not prevent save restoration.
    }
  }

  const knownItems = new Map(inventoryItems.map((item) => [item.id, item]));
  const unlockedBiomeIds = new Set(
    (Array.isArray(saved.unlockedBiomeIds) ? saved.unlockedBiomeIds : [])
      .filter((id) => typeof id === "string" && biomeIds.has(id)),
  );
  unlockedBiomeIds.add("plains");
  const currentBiomeId = typeof saved.currentBiomeId === "string"
    && biomeIds.has(saved.currentBiomeId)
    && unlockedBiomeIds.has(saved.currentBiomeId)
    ? saved.currentBiomeId
    : "plains";
  const savedSubbiomeUnlockVersion = Number.isSafeInteger(saved.subbiomeUnlockVersion)
    ? saved.subbiomeUnlockVersion
    : 0;
  const unlockedSubbiomeIds = new Set(
    (Array.isArray(saved.unlockedSubbiomeIds) ? saved.unlockedSubbiomeIds : [])
      .filter(id => typeof id === "string"
        && activeSubbiomeIds.has(id)
        // Older builds granted Frozen Cave automatically with Tundra. Remove
        // that free marker once; current-version saves preserve paid unlocks.
        && (id !== "tundra_frozen_cave" || savedSubbiomeUnlockVersion >= SUBBIOME_UNLOCK_VERSION)),
  );
  const savedCurrentSubbiomeId = typeof saved.currentSubbiomeId === "string" ? saved.currentSubbiomeId : null;
  const savedCurrentSubbiome = savedCurrentSubbiomeId ? subbiomeById.get(savedCurrentSubbiomeId) : null;
  const currentSubbiomeId = savedCurrentSubbiome
    && activeSubbiomeIds.has(savedCurrentSubbiome.id)
    && savedCurrentSubbiome.biomeId === currentBiomeId
    && unlockedSubbiomeIds.has(savedCurrentSubbiome.id)
    ? savedCurrentSubbiome.id
    : null;

  const validBlocks = currentSubbiomeId ? BLOCKS_BY_SUBBIOME[currentSubbiomeId] : BLOCKS_BY_BIOME[currentBiomeId];
  // Resolve the saved ID within the active biome/sub-biome. Some regions
  // intentionally share IDs while using different display names and block data.
  const availableBlocks = validBlocks || BLOCKS_BY_BIOME.plains;
  const savedBlock = availableBlocks.find(entry => entry.id === saved.blockId);
  const hasValidSavedBlock = Boolean(savedBlock);
  const selectedBlock = savedBlock || availableBlocks[0];
  const blockHp = hasValidSavedBlock
    && typeof saved.blockHp === "number"
    && Number.isFinite(saved.blockHp)
    && saved.blockHp > 0
    ? Math.min(selectedBlock.maxHp, saved.blockHp)
    : selectedBlock.maxHp;

  const savedInventoryCounts = isRecord(saved.inventoryCounts) ? saved.inventoryCounts : {};
  const savedPetrolCanCount = Math.min(Number.MAX_SAFE_INTEGER,
    (validCount(savedInventoryCounts.petrol_can) ? savedInventoryCounts.petrol_can : 0)
    + (validCount(savedInventoryCounts.fuel) ? savedInventoryCounts.fuel : 0));
  const inventoryCounts = Object.fromEntries(inventoryItems.map((item) => {
    const savedCount = item.id === "petrol_can" ? savedPetrolCanCount : savedInventoryCounts[item.id];
    const count = validCount(savedCount) ? savedCount : 0;
    return [item.id, item.unique ? Math.min(1, count) : count];
  }));
  const hasCraftedOmnidrawSyringe = Array.isArray(saved.craftedRecipes)
    && saved.craftedRecipes.includes("omnidraw_syringe");
  const hasActiveDroppedOmnidrawSyringe = Array.isArray(saved.detachedItems)
    && saved.detachedItems.some((entry) => isRecord(entry)
      && entry.itemId === "omnidraw_syringe"
      && Number.isSafeInteger(entry.instanceId)
      && entry.instanceId > 0
      && validCount(entry.stackCount)
      && entry.stackCount > 0
      && Number.isFinite(entry.expiresAt)
      && entry.expiresAt > now);
  if (hasCraftedOmnidrawSyringe && inventoryCounts.omnidraw_syringe === 0 && !hasActiveDroppedOmnidrawSyringe) {
    inventoryCounts.omnidraw_syringe = 1;
  }
  const detachedItems = [];
  const usedIds = new Set();
  if (Array.isArray(saved.detachedItems)) {
    for (const entry of saved.detachedItems) {
      if (detachedItems.length >= 32) break;
      if (!isRecord(entry)
        || !knownItems.has(entry.itemId === "fuel" ? "petrol_can" : entry.itemId)
        || !Number.isSafeInteger(entry.instanceId)
        || entry.instanceId < 1
        || usedIds.has(entry.instanceId)
        || !validCount(entry.stackCount)
        || entry.stackCount < 1
        || !Number.isFinite(entry.expiresAt)
        || entry.expiresAt <= now) continue;
      const itemId = entry.itemId === "fuel" ? "petrol_can" : entry.itemId;
      const item = knownItems.get(itemId);
      detachedItems.push({
        instanceId: entry.instanceId,
        itemId,
        stackCount: item.unique ? 1 : entry.stackCount,
        expiresAt: Math.min(entry.expiresAt, now + WORLD_ITEM_LIFETIME),
        ...(itemId === "water" && Number.isFinite(entry.placedAt) && entry.placedBiomeId === "tundra"
          ? { placedAt: entry.placedAt, placedBiomeId: "tundra" } : {}),
      });
      usedIds.add(entry.instanceId);
    }
  }
  const maxWorldItemId = detachedItems.reduce((max, entry) => Math.max(max, entry.instanceId), 0);
  const nextId = Number.isSafeInteger(saved.nextWorldItemId) && saved.nextWorldItemId > maxWorldItemId
    ? saved.nextWorldItemId
    : maxWorldItemId + 1;

  const inventoryState = {
    counts: inventoryCounts,
    uniqueIds: inventoryItems.filter((item) => item.unique).map((item) => item.id),
    detached: detachedItems,
    nextId,
  };
  const savedPrestigeLevel=validCount(saved.prestigeLevel)?saved.prestigeLevel:0;
  // Legacy saves recorded only the penalty target, not the Multi-Prestige batch size.
  // Preserve the confirmed x5 batch for older saves that still carry this marker.
  const rawMultiPrestigeDiscoveryMultiplier = Number.isSafeInteger(saved.multiPrestigeDiscoveryMultiplier)
    ? Math.max(1, Math.min(5, saved.multiPrestigeDiscoveryMultiplier))
    : saved.multiPrestigePenaltyBiomeId ? 5 : 1;
  const rawAllBiomesUnlockedAtPrestige = saved.multiPrestigeAllBiomesUnlockedAtPrestige === true;
  const savedMultiPrestigePenaltyBiomeId = rawMultiPrestigeDiscoveryMultiplier >= 2
    && typeof saved.multiPrestigePenaltyBiomeId === "string"
    && biomeIds.has(saved.multiPrestigePenaltyBiomeId)
    && (rawAllBiomesUnlockedAtPrestige || !unlockedBiomeIds.has(saved.multiPrestigePenaltyBiomeId))
    ? saved.multiPrestigePenaltyBiomeId : null;
  const savedMultiPrestigeDiscoveryMultiplier = savedMultiPrestigePenaltyBiomeId
    ? rawMultiPrestigeDiscoveryMultiplier : 1;
  const savedMultiPrestigeAllBiomesUnlockedAtPrestige = Boolean(
    savedMultiPrestigePenaltyBiomeId && rawAllBiomesUnlockedAtPrestige,
  );
  const savedSkillTreePoints=validCount(saved.skillTreePoints)?saved.skillTreePoints:0;
  const savedRawSkillTree=isRecord(saved.skillTree)?saved.skillTree:{};
  const hasCurrentUpgradeSave=savedRawSkillTree.version===2 || savedRawSkillTree.version===3 || savedRawSkillTree.version===4 || savedRawSkillTree.version===5;
  const savedSkillTreeState=hasCurrentUpgradeSave?createSkillTreeState(savedRawSkillTree):createSkillTreeState();
  const legacyRefundedPoints=hasCurrentUpgradeSave?0:getLegacySkillTreePointsSpent(savedRawSkillTree);
  const keepArtifactsRefundedPoints = hasCurrentUpgradeSave
    && savedRawSkillTree.version < 4
    && Number.isSafeInteger(savedRawSkillTree.levels?.c_keep_artifacts)
    && savedRawSkillTree.levels.c_keep_artifacts > 0
    && savedSkillTreePoints <= Number.MAX_SAFE_INTEGER - 128
    ? 128 : 0;
  const restoredSkillTreePoints=Math.min(Number.MAX_SAFE_INTEGER,savedSkillTreePoints+legacyRefundedPoints+keepArtifactsRefundedPoints);
  const restoredSkillTreeState=savedSkillTreeState;
  const skillTreePreviousState=legacyRefundedPoints>0?savedRawSkillTree:null;
  const upgradeBonuses=getSkillTreeBonuses(restoredSkillTreeState,savedPrestigeLevel);
  const furnaceMigration = migrateLegacyFurnaceState(saved.furnaceState,saved.alloySmelterState,upgradeBonuses.extraFuelSeconds,upgradeBonuses.smeltTimeReduction);
  for (const [itemId, amount] of Object.entries(furnaceMigration.refunds)) {
    if (Object.hasOwn(inventoryState.counts, itemId) && Number.isSafeInteger(amount) && amount > 0) {
      inventoryState.counts[itemId] += amount;
    }
  }

  const workbenchState = createWorkbenchState();
  const restoredStationIds = new Set(
    (Array.isArray(saved.unlockedStations) ? saved.unlockedStations : [])
      .filter((id) => typeof id === "string" && stationIds.has(id)),
  );
  // Older releases granted Furnace automatically. Their saves have no
  // unlock-policy marker, so remove only that free unlock during migration.
  // Saves written under the current policy retain legitimately purchased stations.
  if (!Number.isSafeInteger(saved.workbenchUnlockPolicyVersion) || saved.workbenchUnlockPolicyVersion < 2) {
    restoredStationIds.delete("furnace");
  }
  workbenchState.unlockedStations = restoredStationIds;
  workbenchState.craftedRecipes = new Set(
    (Array.isArray(saved.craftedRecipes) ? saved.craftedRecipes : [])
      .filter((id) => typeof id === "string" && recipeIds.has(id)),
  );



  const equipmentState = createEquipmentState();
  if (isRecord(saved.equipment)) {
    for (const [slot, slotCount] of Object.entries(EQUIPMENT_SLOT_COUNTS)) {
      const savedSlots = Array.isArray(saved.equipment[slot]) ? saved.equipment[slot] : [];
      for (let index = 0; index < slotCount; index += 1) {
        const itemId = savedSlots[index];
        const item = knownItems.get(itemId);
        if (typeof itemId === "string"
          && item
          && getEquipmentSlot(item) === slot
          && isEquipmentSlotUnlocked(slot,index,{tool:upgradeBonuses.toolSlots,sword:upgradeBonuses.swordSlots})
          && (inventoryCounts[itemId] > 0 || (slot === "artifact" && saved.equipment?.artifactPinnedSlots?.[index] === true))
          && !equipmentState[slot].includes(itemId)) {
          equipmentState[slot][index] = itemId;
        }
      }
    }
  }
  equipmentState.artifactPinnedSlots = Array.from({length:EQUIPMENT_SLOT_COUNTS.artifact},(_,index)=>saved.equipment?.artifactPinnedSlots?.[index] === true && Boolean(equipmentState.artifact[index]));
  equipmentState.artifactAutoUseSlots = Array.from({length:EQUIPMENT_SLOT_COUNTS.artifact},(_,index)=>saved.equipment?.artifactAutoUseSlots?.[index] === true && Boolean(equipmentState.artifact[index]));

  const itemHotbarState = normalizeItemHotbarState(saved.itemHotbar, inventoryItems);

  const destroyedBlockCounts = normalizeDestroyedBlockCounts(saved.destroyedBlockCounts);
  const discoveredBlockIds=new Set(normalizeDiscoveredBlockIds(saved.discoveredBlockIds));
  const prestigeCycleHistory=createPrestigeCycleHistory(saved.prestigeCycleHistory,savedPrestigeLevel,BIOMES);
  const prestigeCycleContext=createPrestigeCycleContext(
    saved.prestigeCycleContext,
    saved.prestigeCycleHistory ? BLOCK_CONTENT_VERSION : LEGACY_PRESTIGE_CONTENT_VERSION,
  );
  const contentCompensationClaims=new Set(normalizeContentCompensationClaims(saved.contentCompensationClaims));
  const restoredSkillPointSources=createSkillPointSources(saved.skillPointSources,restoredSkillTreePoints,restoredSkillTreeState,{prestigeLevel:savedPrestigeLevel,discoveredBlockIds});

  const isRiverBlock = currentSubbiomeId === "plains_river" && BLOCKS_BY_SUBBIOME.plains_river.some(entry => entry.id === selectedBlock.id);
  const hasSavedWaterSource = saved.waterPuddle === true && (
    isRiverBlock ||
    (currentBiomeId === "plains" && selectedBlock.id === "grass") ||
    (currentBiomeId === "tundra" && selectedBlock.id === "ice_block") ||
    (currentBiomeId === "ocean" && BLOCKS_BY_BIOME.ocean.some(entry => entry.id === selectedBlock.id)) ||
    (currentBiomeId === "lava_fields" && BLOCKS_BY_BIOME.lava_fields.some(entry => entry.id === selectedBlock.id))
  );
  const configuredSourcePercent = getLiquidSourcePercent(currentBiomeId, currentSubbiomeId) ?? 0;
  const rawSavedSourcePercent = Number.isInteger(saved.waterSourcePercent)
    && saved.waterSourcePercent >= 1 && saved.waterSourcePercent <= 101
    ? saved.waterSourcePercent
    : configuredSourcePercent;
  // Older Volcano saves stored Slag as an unlimited 101% source. Normalize those
  // saves to the new 20% maximum while preserving partially collected sources.
  const savedSourcePercent = currentBiomeId === "lava_fields"
    ? Math.min(rawSavedSourcePercent, configuredSourcePercent)
    : rawSavedSourcePercent;
  return {
    state: {
      block: selectedBlock,
      hp: blockHp,
      waterPuddle: hasSavedWaterSource,
      waterPuddleType: hasSavedWaterSource ? (getLiquidSourceType(currentBiomeId, currentSubbiomeId) || "water") : null,
      waterSourcePercent: hasSavedWaterSource ? savedSourcePercent : 0,
    },
    currentBiomeId,
    currentSubbiomeId,
    unlockedBiomeIds,
    unlockedSubbiomeIds,
    inventoryState,
    catalystBalance: normalizedCatalystBalance,
    prestigeLevel: validCount(saved.prestigeLevel) ? saved.prestigeLevel : 0,
    multiPrestigePenaltyBiomeId: savedMultiPrestigePenaltyBiomeId,
    multiPrestigeDiscoveryMultiplier: savedMultiPrestigeDiscoveryMultiplier,
    multiPrestigeAllBiomesUnlockedAtPrestige: savedMultiPrestigeAllBiomesUnlockedAtPrestige,
    skillTreePoints: restoredSkillTreePoints,
    skillTreeState: restoredSkillTreeState,
    skillTreeRefundedPoints:legacyRefundedPoints+keepArtifactsRefundedPoints,
    skillTreePreviousState,
    skillTreeMigrationPending:!hasCurrentUpgradeSave || keepArtifactsRefundedPoints > 0,
    skillPointSources: restoredSkillPointSources,
    prestigeCycleHistory,
    prestigeCycleContext,
    contentCompensationClaims,
    destroyedBlockCounts,
    dailyQuestState: normalizeDailyQuestState(saved.dailyQuestState),
    discoveredBlockIds,
    burningBlockId: hasValidSavedBlock && saved.burningBlockId === selectedBlock.id ? selectedBlock.id : null,
    artifactAbilityState:restoreArtifactAbilityState(saved.artifactAbilityState,now,upgradeBonuses.artifactUseLimit),
    workbenchState,
    furnaceState: furnaceMigration.state,
    equipmentState,
    itemHotbarState,
    savedAt: Number.isFinite(saved.savedAt) ? saved.savedAt : null,
  };
}
