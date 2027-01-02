import { createInitialState, mineBlock, detonateDynamite, canDropDynamiteAtTarget, BLOCKS_BY_BIOME, BLOCKS_BY_SUBBIOME, BLOCK_DESCRIPTIONS, getBlockDrops, reactWaterWithSlag, BLOCK_CONTENT_VERSION, getBlockContentVersion } from "./game.js?v=block-content-version-20270102";
import { INVENTORY_CATEGORIES, INVENTORY_ITEMS, chunkItems, formatItemCount, getItemDetails } from "./inventory.js?v=artifact-type-metadata-20270102";
import { createInventoryState, getInventoryCount, addInventoryItem, takeInventoryItem, returnInventoryItem, expireInventoryItem, mergeDetachedItems, mergeNearbyDetachedItems, isInventoryDropTarget, loadInventoryUiState, saveInventoryUiState } from "./inventory-state.js?v=inventory-page-migration-20261226";
import { moveWorldItemsTowardMatching, WORLD_ITEM_MERGE_RADIUS, getRockHopperPickupIds } from "./world-item-physics.js?v=wood-bucket-rock-hopper-20261130";
import { sortArtifactInventoryItems } from "./artifact-inventory.js";
import { BIOMES, SUBBIOMES, getBiomeAction, getBiomeById, getBiomeUnlockCosts as getBaseBiomeUnlockCosts, getVisibleBiomes, getSubbiomes, getSubbiomeById, canUnlockSubbiome, getSubbiomeUnlockCosts as getBaseSubbiomeUnlockCosts } from "./biomes.js?v=biome-unlock-cost-rebalance-20270102";
import { STARTING_IC, DUPLICATE_AMOUNT, getDuplicateCost, normalizeCatalystBalance, duplicateItem } from "./economy.js?v=ic-biome-duplicate-rebalance-20270101";
import { canUnlockBiome, getPrestigeEligibility, getPrestigeEncyclopediaProgress, createPrestigeBiomeReset, getMultiPrestigeMaxCount, getPrestigePenaltyBiomeId, getMultiPrestigeDiscoveryMultiplier, shouldClearMultiPrestigeCurse, appendPrestigeCycleHistory, createPrestigeCycleHistory, createPrestigeCycleContext, MULTI_PRESTIGE_UNLOCK_LEVEL, MAX_PRESTIGE_LEVEL } from "./prestige.js?v=content-aware-sp-cycle-history-20270102";
import { getPlayerDamageStats, getBlockDamage, applyCriticalDamage, applyMultiPrestigeBlockDamagePenalty, formatDamage, formatHp, getNonZeroDamageStats } from "./damage.js?v=texture-content-update-20270101";
import { createWorkbenchState, CRAFTING_TABLE_COST, FURNACE_COST, RECIPES, getVisibleRecipes, getMaxCraftableCount, unlockCraftingTable, unlockFurnace, resetWorkbenchForPrestige, craftRecipe } from "./workbench.js?v=texture-content-update-20270101";
import { renderRecipeCard, formatRecipeDetailQuantity } from "./workbench-ui.js?v=crafting-detail-quantity-format-20270101";
import { createEquipmentState, equipItem, getEquippedItem, getEquipmentSlot, getNextAutoEquipSlotIndex, isEquippableItem, isEquipmentSlotUnlocked, reorderArtifactSlots, setAutoEquipment, getActiveEquippedArtifactIds, getPrestigeArtifactRetention } from "./equipment.js?v=artifact-pin-prestige-inactive-20270102";
import { createArtifactAbilityState, getPickingGlovesStatus, consumePickingGlovesUse, getWoodBucketStatus, consumeWoodBucketUse, getDynamiteStatus, consumeDynamiteUse, getFlintAndSteelStatus, consumeFlintAndSteelUse, refreshArtifactAbilityState, refreshArtifactAbilityCooldowns, restoreArtifactAbilityState } from "./artifact-abilities.js?v=texture-content-update-20270101";
import { renderEquipmentSlots, renderAbilityLog } from "./equipment-ui.js?v=artifact-pin-ui-20261223";
import { getPickAbilityDamage, getPickHotDamageMultiplier, getPickSpawnRates, normalizeEquippedPickIds } from "./pick-abilities.js?v=texture-content-update-20270101";
import { generateDailyQuestState, getDailyQuestDayKey, normalizeDailyQuestState, progressDailyQuestState, rerollDailyQuest, claimDailyQuestRewards, DAILY_QUEST_COUNT, DAILY_QUEST_REROLL_LIMIT } from "./daily-quests.js?v=daily-quests-20270101";
import { renderArtifactHotbar, renderEquipmentHotbar, isAutoActivatableArtifact } from "./artifact-hotbar.js?v=artifact-type-auto-activate-20270102";
import { createItemHotbarState, isItemHotbarItem, setItemHotbarSlot, removeItemHotbarSlot, getNextAutoItemHotbarSlotIndex, renderItemHotbar } from "./item-hotbar.js?v=item-tags-system-20261224";
import { useOmnidrawSyringe, useWoodBucket, coolPlacedWater, getLiquidSourceDisplayHeight, getLiquidSourceCoverageBounds, isPointWithinLiquidSourceArea, applyLiquidYieldMultiplier } from "./liquid-system.js?v=liquid-yield-sync-20261202";
import { pushToast, removeToast, TOAST_DURATION, DISCOVERY_TOAST_DURATION, enqueueDiscoveryToast, takeNextDiscoveryToast, getCraftFailureAdvice, createGroupedDropToast } from "./toast-state.js?v=toast-categories-crafting-discovery-4s-20261201";
import { loadSettings, saveSettings } from "./settings.js?v=buff-sample-setting-20261230";
import { PANEL_NAMES, INVENTORY_SPLIT_PARTNERS, createDefaultPanelLayouts, getEffectivePanelLayouts, loadPanelLayouts, savePanelLayouts as saveStoredPanelLayouts } from "./panel-layout.js?v=unified-furnace-20261204";
import { GAME_SAVE_STORAGE_KEY, loadGameProgress, saveGameProgress } from "./save.js?v=artifact-auto-activate-20270102";
import { SKILL_TREE_BRANCHES, createSkillTreeState, getSkillNodeLevel, getSkillTreeBonuses, getSkillUpgradeAvailability, getSkillNodeTotalEffect, getSkillNodeAvailableMaxLevel, getSkillResetPreview, refundAllSkillPoints, getSkillNodeResetPreview, refundSkillNodePoints, upgradeSkill } from "./skill-tree.js?v=artifact-auto-activate-20270102";
import { addSkillPointsToSource, createSkillPointSources, getSkillPointBreakdown, getSkillPointRecoveryPreview, restoreMissingPrestigeSkillPoints } from "./skill-points.js?v=content-aware-sp-reconciliation-20270102";
import { withTimeout } from "./async-timeout.js?v=cloud-action-timeout-20261224";
import { prepareCloudSession, getLocalCloudBackup, backupAutoSaveLocally, backupCloudSaveLocally, clearGuestCloudBackup, listManualSaveSlots, saveManualSaveSlot, loadManualSaveSlot, ensureCloudRecoverySave, initializeCloudSave, signInWithGoogle, signOutFromGoogle, uploadCloudSave, useCloudSave, queueCloudSave, flushCloudSave, retryCloudConnection, isCloudSyncReady, getAutoSaveCountdownMs, setCloudSaveIntervalMinutes, beginCloudSaveReset, completeCloudSaveReset } from "./cloud-save.js?v=game-drawer-preserve-manual-20270101";
import { hasItemTag, hasAnyItemTag, getInventoryCategoryTag } from "./item-tags.js?v=item-tags-system-20261224";
import { getBlockTags, BLOCK_TAGS } from "./block-tags.js?v=texture-content-update-20270101";
import { getBiomeTags, getBiomeTagNames } from "./biome-tags.js?v=biome-tags-20261226";
import { createFurnaceState, FURNACE_CYCLE_SECONDS, getFurnaceFuelDuration, FURNACE_QUEUE_SLOTS, FURNACE_UNLOCKED_QUEUE_COUNT, getVisibleFurnaceRecipes, getFurnaceEffectiveDuration, getFurnaceRecipeStatus, enqueueFurnaceRecipe, cancelFurnaceQueueItem, cancelAllFurnaceQueue, insertFurnaceFuel, cancelFurnaceFuelItem, cancelAllFurnaceFuel, advanceFurnace } from "./furnace.js?v=texture-content-update-20270101";
import { advanceBuffState, coolHotPenaltyWithColdWater, createBuffState, getActiveBuffs, getArtifactBuffCooldownMultiplier, getCurseOfRegressionsBuff, getHotPenaltyPercent, getBuffDisplayMetric, getBuffDisplayCountdownMs, BUFF_DISPLAY_EXPANDED_DURATION_MS, getMiningCooldownMs, isFurnaceWorking, BUFF_ENCYCLOPEDIA, BUFF_SAMPLE_ITEMS, getBuffDisplayItems } from "./buffs.js?v=texture-content-update-20270101";

const ALL_KNOWN_BLOCKS = Object.freeze([
  ...Object.values(BLOCKS_BY_BIOME),
  ...Object.values(BLOCKS_BY_SUBBIOME),
].flat());

const BLOCK_CONTENT_CATALOG = Object.freeze((() => {
  const blocksById = new Map();
  for (const [biomeId, blocks] of Object.entries(BLOCKS_BY_BIOME)) {
    for (const block of blocks) {
      if (!blocksById.has(block.id)) {
        blocksById.set(block.id, Object.freeze({
          id: block.id,
          biomeId,
          contentVersion: getBlockContentVersion(block),
        }));
      }
    }
  }
  for (const subbiome of SUBBIOMES) {
    if (subbiome.planned) continue;
    for (const block of BLOCKS_BY_SUBBIOME[subbiome.id] || []) {
      if (!blocksById.has(block.id)) {
        blocksById.set(block.id, Object.freeze({
          id: block.id,
          biomeId: subbiome.biomeId,
          contentVersion: getBlockContentVersion(block),
        }));
      }
    }
  }
  return [...blocksById.values()];
})());

const gameLoadingScreen = document.querySelector("#game-loading-screen");
const gameLoadingMessage = document.querySelector("#game-loading-message");
const gameLoadingDetail = document.querySelector("#game-loading-detail");

function setGameLoadingStage(message, detail) {
  if (gameLoadingMessage) gameLoadingMessage.textContent = message;
  if (gameLoadingDetail) gameLoadingDetail.textContent = detail;
  if (gameLoadingScreen) gameLoadingScreen.setAttribute("aria-label", message + " " + detail);
}

function finishGameLoading() {
  const gameAppContent = document.querySelector("#game-app-content");
  gameAppContent?.removeAttribute("inert");
  gameAppContent?.removeAttribute("aria-hidden");
  document.body.classList.remove("is-game-loading");
  document.body.removeAttribute("aria-busy");
  if (gameLoadingScreen) {
    gameLoadingScreen.setAttribute("aria-hidden", "true");
    gameLoadingScreen.hidden = true;
  }
}

setGameLoadingStage("Loading game data...", "Loading biome, block, item and recipe data.");

const discardDeviceSaveForNewSession = (() => {
  const resetKey = "terra-beyond-reset-game-session";
  try {
    const shouldReset = sessionStorage.getItem(resetKey) === "true";
    if (shouldReset) {
      sessionStorage.removeItem(resetKey);
      localStorage.removeItem(GAME_SAVE_STORAGE_KEY);
    }
    return shouldReset;
  } catch {
    return false;
  }
})();
const legacyLocalSave = (() => {
  if (discardDeviceSaveForNewSession) return null;
  try {
    const raw = localStorage.getItem(GAME_SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || parsed.version !== 1) return null;
    const testStorage = { getItem: () => raw, setItem() {} };
    const restored = loadGameProgress(testStorage, INVENTORY_ITEMS);
    return restored ? { ...parsed, catalystBalance: restored.catalystBalance } : null;
  } catch { return null; }
})();
setGameLoadingStage("Checking your saved progress...", "Checking your Google Account and available saved data.");
const initialGameSettings = loadSettings(localStorage);
const cloudBootSession = await Promise.race([
  prepareCloudSession(legacyLocalSave, { conflictMode: initialGameSettings.cloudSaveConflictMode }),
  new Promise(resolve => window.setTimeout(() => {
    const fallbackSave = getLocalCloudBackup(legacyLocalSave);
    resolve({
      user: null,
      gameSave: fallbackSave,
      legacySave: fallbackSave,
      source: fallbackSave ? "legacy" : "new",
      legacyMigrated: false,
      updatedAt: null,
      error: "Cloud connection is taking longer than expected. The game can still open; sign in again to retry Cloud Save.",
    });
  }, 5000)),
]);
const initialCatalystBalanceNeedsNormalization = Boolean(
  cloudBootSession.gameSave
  && normalizeCatalystBalance(cloudBootSession.gameSave.catalystBalance) !== cloudBootSession.gameSave.catalystBalance
);
setGameLoadingStage(
  "Restoring your world...",
  cloudBootSession.source === "cloud"
    ? "Loading your world from Cloud Save."
    : cloudBootSession.source === "legacy"
      ? "Restoring the saved progress found on this device."
      : cloudBootSession.error
        ? "Cloud Save is unavailable. Opening the available game data so you can retry later."
        : "Preparing a new world for this session."
);
if (cloudBootSession.legacyMigrated) localStorage.removeItem(GAME_SAVE_STORAGE_KEY);
const gameSaveMemoryStorage = (() => {
  let value = cloudBootSession.gameSave ? JSON.stringify(cloudBootSession.gameSave) : null;
  return {
    getItem(key) { return key === GAME_SAVE_STORAGE_KEY ? value : null; },
    setItem(key, nextValue) { if (key === GAME_SAVE_STORAGE_KEY) value = String(nextValue); },
    removeItem(key) { if (key === GAME_SAVE_STORAGE_KEY) value = null; },
  };
})();

const elements = {
  button: document.querySelector("#mine-button"),
  waterPuddle: document.querySelector("#water-puddle"),
  liquidSourcePercent: document.querySelector("#liquid-source-percent"),
  image: document.querySelector("#block-image"),
  damage: document.querySelector("#damage-image"),
  name: document.querySelector("#block-name"),
  hp: document.querySelector("#hp-current"),
  maxHp: document.querySelector("#hp-max"),
  fill: document.querySelector("#hp-fill"),
  progress: document.querySelector("#hp-progress"),
  helper: document.querySelector("#helper-text"),
  currentBiomeLabel: document.querySelector("#current-biome-label"),
  inventory: document.querySelector("#inventory-panel"),
  inventoryButton: document.querySelector("#inventory-open"),
  inventoryClose: document.querySelector("#inventory-close"),
  worldItems: document.querySelector("#world-items"),
  inventoryContent: document.querySelector("#inventory-content"),
  inventoryNavigation: document.querySelector("#inventory-navigation"),
  inventoryCategoryLabel: document.querySelector("#inventory-category-label"),
  inventoryCategoryPrevious: document.querySelector("#inventory-category-previous"),
  inventoryCategoryNext: document.querySelector("#inventory-category-next"),
  inventoryCategoryMenuToggle: document.querySelector("#inventory-page-menu-toggle"),
  inventoryPageMenu: document.querySelector("#inventory-page-menu"),
  inventoryPageMenuDialog: document.querySelector("#inventory-page-menu-dialog"),
  inventoryPageMenuClose: document.querySelector("#inventory-page-menu-close"),
  inventoryPageMenuButtons: [...document.querySelectorAll("[data-inventory-category]")],
  inventoryClickModeButton: document.querySelector("#inventory-click-mode"),
  inventoryModeControl: document.querySelector("#inventory-mode-control"),
  inventoryModeIndicators: document.querySelector("#inventory-mode-indicators"),
  skillInfoOverlay: document.querySelector("#skill-info-overlay"),
  skillInfoCard: document.querySelector("#skill-info-card"),
  skillInfoIcon: document.querySelector("#skill-info-icon"),
  skillInfoName: document.querySelector("#skill-info-name"),
  skillInfoDescription: document.querySelector("#skill-info-description"),
  skillInfoBranch: document.querySelector("#skill-info-branch"),
  skillInfoLevel: document.querySelector("#skill-info-level"),
  skillInfoProgressLabel: document.querySelector("#skill-info-progress-label"),
  skillInfoProgress: document.querySelector("#skill-info-progress"),
  skillInfoProgressTrack: document.querySelector("#skill-info-progress-track"),
  skillInfoEffect: document.querySelector("#skill-info-effect"),
  skillInfoTotalEffect: document.querySelector("#skill-info-total-effect"),
  skillInfoLatest: document.querySelector("#skill-info-latest"),
  skillInfoNextCost: document.querySelector("#skill-info-next-cost"),
  skillInfoUpgrade: document.querySelector("#skill-info-upgrade"),
  skillInfoReset: document.querySelector("#skill-info-reset"),
  skillResetConfirm: document.querySelector("#skill-reset-confirm"),
  skillResetMessage: document.querySelector("#skill-reset-message"),
  skillResetConfirmButton: document.querySelector("#skill-reset-confirm-button"),
  skillResetCancelButton: document.querySelector("#skill-reset-cancel-button"),
  skillPointsOverlay: document.querySelector("#skill-points-overlay"),
  skillPointsCard: document.querySelector("#skill-points-card"),
  skillPointsSourceList: document.querySelector("#skill-points-source-list"),
  skillPointsUsed: document.querySelector("#skill-points-used"),
  skillPointsCurrent: document.querySelector("#skill-points-current"),
  skillPointsFormula: document.querySelector("#skill-points-formula"),
  skillPointsClose: document.querySelector("#skill-points-close"),
  detailOverlay: document.querySelector("#item-detail-overlay"),
  detailCard: document.querySelector("#item-detail-card"),
  biomeDetailOverlay: document.querySelector("#biome-detail-overlay"),
  biomeDetailCard: document.querySelector("#biome-detail-card"),
  biomeDetailName: document.querySelector("#biome-detail-name"),
  biomeDetailDescription: document.querySelector("#biome-detail-description"),
  biomeDetailStatusRow: document.querySelector("#biome-detail-status-row"),
  biomeDetailStatus: document.querySelector("#biome-detail-status"),
  biomeDetailCostSection: document.querySelector("#biome-detail-cost-section"),
  biomeDetailCosts: document.querySelector("#biome-detail-costs"),
  biomeDetailPrestigeRow: document.querySelector("#biome-detail-prestige-row"),
  biomeDetailPrestige: document.querySelector("#biome-detail-prestige"),
  biomeDetailSpawnSection: document.querySelector("#biome-detail-spawn-section"),
  biomeDetailSpawn: document.querySelector("#biome-detail-spawn"),
  biomeDetailComingSoon: document.querySelector("#biome-detail-coming-soon"),
  biomeDetailClose: document.querySelector("#biome-detail-close"),
  detailImage: document.querySelector("#detail-item-image"),
  detailName: document.querySelector("#detail-item-name"),
  detailDescription: document.querySelector("#detail-item-description"),
  detailAbilities: document.querySelector("#detail-item-abilities"),
  detailDamage: document.querySelector("#detail-item-damage"), detailDamageList: document.querySelector("#detail-item-damage-list"),
  detailOrigin: document.querySelector("#item-detail-origin"),
  detailTag: document.querySelector("#detail-item-tag"),
  detailTypeRow: document.querySelector("#detail-item-type-row"),
  detailType: document.querySelector("#detail-item-type"),
  detailBlockTag: document.querySelector("#detail-item-block-tag"),
  detailBlockTagValue: document.querySelector("#detail-item-block-tag-value"),
  detailBiomeTagRow: document.querySelector("#detail-item-biome-tag-row"),
  detailBiomeTagValue: document.querySelector("#detail-item-biome-tag-value"),
  detailCount: document.querySelector("#detail-item-count"),
  detailBlockHealth: document.querySelector("#detail-item-block-health"), detailBlockHealthValue: document.querySelector("#detail-item-block-health-value"),
  detailDuplicate: document.querySelector("#detail-duplicate-button"),
  detailEquip: document.querySelector("#detail-equip-button"), playerEquipment: document.querySelector("#player-equipment"), abilityLog: document.querySelector("#ability-log"),
  playerBaseDamage: document.querySelector("#player-base-damage"), playerBlockDamage: document.querySelector("#player-block-damage"), playerMobDamage: document.querySelector("#player-mob-damage"),
  artifactHotbarSlots: document.querySelector("#artifact-hotbar-slots"),
  equipmentHotbarSlots: document.querySelector("#equipment-hotbar-slots"),
  itemHotbarSlots: document.querySelector("#item-hotbar-slots"),
  gearItemHotbarSlots: document.querySelector("#gear-item-hotbar-slots"),
  biomeUnlockOverlay: document.querySelector("#biome-unlock-overlay"),
  biomeUnlockTitle: document.querySelector("#biome-unlock-title"),
  biomeUnlockCosts: document.querySelector("#biome-unlock-costs"),
  biomeUnlockConfirm: document.querySelector("#biome-unlock-confirm"),
  biomeUnlockCancel: document.querySelector("#biome-unlock-cancel"),
  currencyCount: document.querySelector("#ic-balance"),
  toastNotifications: document.querySelector("#toast-notifications"),
  toastEncyclopediaDiscoveries: document.querySelector("#toast-encyclopedia-discoveries"),
  toastDropLog: document.querySelector("#toast-drop-log"),
  buffBar: document.querySelector("#buff-bar"),
  fullscreenToggle: document.querySelector("#fullscreen-toggle"),
  menuDrawerToggle: document.querySelector("#menu-drawer-toggle"),
  buffListOverlay: document.querySelector("#buff-list-overlay"),
  buffListItems: document.querySelector("#buff-list-items"),
  buffListClose: document.querySelector("#buff-list-close"),
  buffDetailsOverlay: document.querySelector("#buff-details-overlay"),
  buffDetailsList: document.querySelector("#buff-details-list"),
  buffDetailsTitle: document.querySelector("#buff-details-title"),
  buffDetailsClose: document.querySelector("#buff-details-close"),
  duplicateOverlay: document.querySelector("#duplicate-confirm-overlay"),
  duplicateImage: document.querySelector("#duplicate-item-image"),
  duplicateName: document.querySelector("#duplicate-item-name"),
  duplicateMessage: document.querySelector("#duplicate-message"),
  duplicateConfirm: document.querySelector("#duplicate-confirm-button"),
  duplicateCancel: document.querySelector("#duplicate-cancel-button"),
  map: document.querySelector("#map-panel"),
  biomeList: document.querySelector("#biome-list"),
  navButtons: [...document.querySelectorAll(".menu-button[data-nav-target]")],
  navPanels: [...document.querySelectorAll(".navigation-panel")],
  morePanel: document.querySelector("#more-panel"),
  moreMenu: document.querySelector("#more-menu"),
  moreTitle: document.querySelector("#more-title"),
  moreBack: document.querySelector("#more-back"),
  baseDamage:document.querySelector("#base-damage"),blockDamage:document.querySelector("#block-damage"),mobDamage:document.querySelector("#mob-damage"),
  workbenchCraftingControls:document.querySelector("#workbench-crafting-controls"),workbenchCrafting:document.querySelector("#workbench-crafting"),workbenchRecipes:document.querySelector("#workbench-recipes"),workbenchTabs:[...document.querySelectorAll(".workbench-tab")],craftQuantityControls:document.querySelector("#craft-quantity-controls"),craftQuantityMenuToggle:document.querySelector("#craft-quantity-menu-toggle"),recipeDetailOverlay:document.querySelector("#recipe-detail-overlay"),recipeDetailCard:document.querySelector("#recipe-detail-card"),recipeDetailClose:document.querySelector("#recipe-detail-close"),recipeDetailImage:document.querySelector("#recipe-detail-image"),recipeDetailName:document.querySelector("#recipe-detail-name"),recipeDetailMeta:document.querySelector("#recipe-detail-meta"),recipeDetailDescription:document.querySelector("#recipe-detail-description"),recipeDetailStatus:document.querySelector("#recipe-detail-status"),recipeDetailMaterials:document.querySelector("#recipe-detail-materials"),recipeDetailRequirements:document.querySelector("#recipe-detail-requirements"),recipeDetailCraft:document.querySelector("#recipe-detail-craft"),
  furnaceLocked:document.querySelector("#furnace-locked"),furnaceWorkspace:document.querySelector("#furnace-workspace"),enchantingTitle:document.querySelector("#enchanting-title"),workbenchPageLabels:[...document.querySelectorAll("[data-workbench-page-label]")],
  workbenchPageMenu:document.querySelector("#workbench-page-menu"),workbenchPageMenuDialog:document.querySelector("#workbench-page-menu-dialog"),workbenchPageMenuClose:document.querySelector("#workbench-page-menu-close"),
  workbenchPageMenuButtons:[...document.querySelectorAll("[data-workbench-page]")],workbenchPageMenuToggles:[...document.querySelectorAll("[data-workbench-menu-toggle]")],
  workbenchPagePreviousButtons:[...document.querySelectorAll("[data-workbench-previous]")],workbenchPageNextButtons:[...document.querySelectorAll("[data-workbench-next]")],
  prestigeOverlay: document.querySelector("#prestige-confirm-overlay"),
  prestigeConfirm: document.querySelector("#prestige-confirm-button"),
  prestigeCancel: document.querySelector("#prestige-cancel-button"),
  prestigeMultiControls: document.querySelector("#prestige-multi-controls"),
  prestigeCountSelect: document.querySelector("#prestige-count-select"),
  prestigeMultiLimit: document.querySelector("#prestige-multi-limit"),
  prestigeReward: document.querySelector("#prestige-confirm-reward"),
  prestigePenaltyPreview: document.querySelector("#prestige-penalty-preview"),
  furnaceQueue: document.querySelector("#furnace-queue"), furnaceRecipes: document.querySelector("#furnace-recipes"),
  furnaceTabs: [...document.querySelectorAll(".furnace-tab")], furnaceFuels: document.querySelector("#furnace-fuels"),
  furnaceProgressFill: document.querySelector("#furnace-progress-fill"), furnaceProgressTrack: document.querySelector("#furnace-progress-track"),
  furnaceProgressLabel: document.querySelector("#furnace-progress-label"), furnaceFuelFill: document.querySelector("#furnace-fuel-fill"),
  furnaceFuelTrack: document.querySelector("#furnace-fuel-track"), furnaceFuelLabel: document.querySelector("#furnace-fuel-label"),
  furnaceWarmStatus: document.querySelector("#furnace-warm-status"),
  furnaceCancelAll: document.querySelector("#furnace-cancel-all"), furnaceCancelFuel: document.querySelector("#furnace-cancel-fuel"),
  furnaceSelectionHint: document.querySelector("#furnace-selection-hint"),
};

let state = createInitialState(Math.random, "plains");
const savedInventoryUiState = loadInventoryUiState(localStorage);
let activeCategory = savedInventoryUiState.category;
let selectedInventoryAction = savedInventoryUiState.action;
const inventoryActionsByCategory = { ...savedInventoryUiState.actionsByCategory };
function persistInventoryUiState() {
  inventoryActionsByCategory[activeCategory] = selectedInventoryAction;
  return saveInventoryUiState(localStorage, {
    category: activeCategory,
    action: selectedInventoryAction,
    actionsByCategory: inventoryActionsByCategory,
  });
}
function getInventoryActions(category = activeCategory) {
  if(typeof category==="string"){
    const tag=getInventoryCategoryTag(category);
    if(!tag)return [];
    category={tags:[tag]};
  }
  if(hasAnyItemTag(category,["Item","Liquid"]))return ["drop","info",...(gameSettings.hideDuplicateMode?[]:["duplicate"])];
  if(hasAnyItemTag(category,["Tool","Sword","Artifact"]))return ["info","equip","drag"];
  return [];
}
function getInventoryActionTitle(action) {
  return ({ drop: "Drop", info: "Info", duplicate: "Duplicate", equip: "Equip", drag: "Drag" })[action] || "Info";
}
function canUseInventoryAction(item, action = selectedInventoryAction) {
  if (!item || !getInventoryActions(item).includes(action)) return false;
  return action === "info" || action === "duplicate" || getInventoryCount(inventoryState, item.id) > 0;
}
function getLiquidDisplayName(itemId) {
  return ({ water: "Water", cold_water: "Cold Water", seawater: "Seawater", slag: "Slag" })[itemId] || "Liquid";
}

function renderInventoryItemButton(item, _itemTag) {
  const action = selectedInventoryAction;
  const actionText = action === "drop" ? "Drop " + item.name
    : action === "info" ? "View " + item.name + " details"
      : action === "duplicate" ? "Duplicate " + item.name
      : action === "equip" ? "Equip " + item.name
        : "Drag " + item.name + " to Gear";
  const disabled = !canUseInventoryAction(item, action);
  return '<button class="inventory-item-button" type="button" data-item-id="' + item.id +
    '" data-item-tag="' + (item.tags||[]).join(", ") + '" aria-label="' + actionText + '" title="' + actionText + '"' +
    (disabled ? ' disabled' : '') + '><img src="' + item.image + '" alt="" loading="lazy"></button>';
}
let activePanels = new Set();
let currentBiomeId = "plains";
let currentSubbiomeId = null;
const unlockedSubbiomeIds = new Set();
const expandedBiomeDrawers = new Set();
const INVENTORY_DRAWER_IDS = Object.freeze(["plains", "tundra", "cave", "deep_caverns", "desert", "jungle", "ocean", "lava_fields"]);
const INVENTORY_ITEM_DRAWERS_STORAGE_KEY = "terra-beyond-inventory-item-drawers";
function loadExpandedInventoryItemDrawers() {
  try {
    const stored = localStorage.getItem(INVENTORY_ITEM_DRAWERS_STORAGE_KEY);
    if (stored === null) return new Set(INVENTORY_DRAWER_IDS);
    const parsed = JSON.parse(stored);
    if (!Array.isArray(parsed)) return new Set(INVENTORY_DRAWER_IDS);
    return new Set(INVENTORY_DRAWER_IDS.filter(id => parsed.includes(id)));
  } catch {
    return new Set(INVENTORY_DRAWER_IDS);
  }
}
const expandedInventoryItemDrawers = loadExpandedInventoryItemDrawers();
function saveExpandedInventoryItemDrawers() {
  try {
    localStorage.setItem(INVENTORY_ITEM_DRAWERS_STORAGE_KEY, JSON.stringify([...expandedInventoryItemDrawers]));
  } catch {
    // Keep the current session usable when browser storage is unavailable.
  }
}
const unlockedBiomeIds = new Set(BIOMES.filter((biome) => biome.unlocked).map((biome) => biome.id));
const inventoryItems = INVENTORY_ITEMS;
let inventoryState = createInventoryState(inventoryItems);
let catalystBalance = STARTING_IC;
let prestigeLevel = 0;
let multiPrestigePenaltyBiomeId = null;
let multiPrestigeDiscoveryMultiplier = 1;
let multiPrestigeAllBiomesUnlockedAtPrestige = false;
let selectedPrestigeCount = 1;
let skillTreePoints = 0;
let skillTreeState = createSkillTreeState();
let pendingSkillTreeMigration = false;
let skillPointSources = createSkillPointSources(null, skillTreePoints, skillTreeState);
let prestigeCycleHistory = createPrestigeCycleHistory(null, prestigeLevel, BIOMES);
let prestigeCycleContext = createPrestigeCycleContext(null, BLOCK_CONTENT_VERSION);
let contentCompensationClaims = new Set();
let skillPointsReturnFocus = null;
let activeSkillBranchId = null;
let activeSkillDetailNodeId = null;
let skillResetConfirmationOpen = false;
let toastSequence = 0;
const toastQueues = { notice: [], drops: [] };
const toastTimers = new Map();
let encyclopediaDiscoveryQueue = [];
let activeEncyclopediaDiscovery = null;
let encyclopediaDiscoveryTimer = null;
let pendingDuplicateItemId = null;
let pendingBiomeUnlockId = null;
let pendingSubbiomeUnlockId = null;
let workbenchState=createWorkbenchState();
let activeMorePage = "menu";
let encyclopediaView = "menu";
let furnaceState=createFurnaceState();
const WORKBENCH_PAGE_KEY = "terra-beyond-last-workbench-page";
const WORKBENCH_OPEN_KEY = "terra-beyond-workbench-open";
const WORKBENCH_PAGE_CONFIG = Object.freeze([
  Object.freeze({ id: "crafting_table", panel: "craft", name: "Crafting Table", cost: "Cost: 10 Wood Scrap · 2 Cobble Rock", stationId: "crafting_table" }),
  Object.freeze({ id: "furnace", panel: "furnace", name: "Furnace", cost: "Cost: 45 Cobble Rock · 1 Coal", stationId: "furnace" }),
  Object.freeze({ id: "enchanting_table", panel: "enchanting", name: "Enchanting Table", cost: "Coming Soon", comingSoon: true }),
]);
const WORKBENCH_PAGE_IDS = WORKBENCH_PAGE_CONFIG.map(page => page.id);
const WORKBENCH_PANEL_NAMES = WORKBENCH_PAGE_CONFIG.map(page => page.panel);
const WORKBENCH_PAGE_BY_ID = new Map(WORKBENCH_PAGE_CONFIG.map(page => [page.id, page]));
const WORKBENCH_PAGE_BY_PANEL = new Map(WORKBENCH_PAGE_CONFIG.map(page => [page.panel, page]));
const savedWorkbenchPage = localStorage.getItem(WORKBENCH_PAGE_KEY);
let activeWorkbenchPage = WORKBENCH_PAGE_IDS.includes(savedWorkbenchPage)
  ? savedWorkbenchPage
  : savedWorkbenchPage === "alloy_smelter" ? "furnace" : "crafting_table";
if(savedWorkbenchPage!==activeWorkbenchPage)localStorage.setItem(WORKBENCH_PAGE_KEY,activeWorkbenchPage);
let lastFurnaceTickAt=Date.now();
let activeCraftCategory="item";
let activeFurnaceCategory="common";
let selectedCraftQuantity="1";
let isCraftQuantityMenuOpen=false;
let activeRecipeDetailId=null;
let equipmentState=createEquipmentState();
let itemHotbarState=createItemHotbarState();
let artifactAbilityState=createArtifactAbilityState();
let burningBlockId = null;
let buffState = createBuffState();
let lastBuffTickAt = Date.now();
let nextMiningAllowedAt = 0;
const AUTO_ARTIFACT_REPEAT_DELAY_MS = 500;
let artifactAutoActivateSlotReadyAt = Array(6).fill(0);
let nextTungstenPickReadyAt = 0;
let equippedToolId=null;
let destroyedBlockCounts = {};
let dailyQuestState = null;
let discoveredBlockIds = new Set();
function refreshSkillTreeProductionTimers(previousTreeState, nextTreeState) {
  const active = Number.isInteger(furnaceState.activeSlotIndex) ? furnaceState.queue[furnaceState.activeSlotIndex] : null;
  const previousBonuses = getSkillTreeBonuses(previousTreeState, prestigeLevel);
  const nextBonuses = getSkillTreeBonuses(nextTreeState, prestigeLevel);
  if (!active || furnaceState.progressSeconds <= 0) {
    const fuelItem=furnaceState.burningFuelItemId;
    if(fuelItem){const oldFuel=getFurnaceFuelDuration(fuelItem,previousBonuses.extraFuelSeconds),newFuel=getFurnaceFuelDuration(fuelItem,nextBonuses.extraFuelSeconds);if(oldFuel>0&&oldFuel!==newFuel)furnaceState={...furnaceState,fuelRemainingSeconds:Math.min(newFuel,Number((furnaceState.fuelRemainingSeconds/oldFuel*newFuel).toFixed(2)))};}
    return;
  }
  const previousDuration = getFurnaceEffectiveDuration(active.recipe, {common:previousBonuses.furnaceCycleReduction,alloy:previousBonuses.alloyTimeReduction});
  const nextDuration = getFurnaceEffectiveDuration(active.recipe, {common:nextBonuses.furnaceCycleReduction,alloy:nextBonuses.alloyTimeReduction});
  if (previousDuration !== nextDuration) furnaceState = {...furnaceState,progressSeconds:Math.min(nextDuration-0.01,Number((furnaceState.progressSeconds/previousDuration*nextDuration).toFixed(2)))};
  const fuelItem=furnaceState.burningFuelItemId;
  if(fuelItem){const oldFuel=getFurnaceFuelDuration(fuelItem,previousBonuses.extraFuelSeconds),newFuel=getFurnaceFuelDuration(fuelItem,nextBonuses.extraFuelSeconds);if(oldFuel>0&&oldFuel!==newFuel)furnaceState={...furnaceState,fuelRemainingSeconds:Math.min(newFuel,Math.ceil(furnaceState.fuelRemainingSeconds/oldFuel*newFuel))};}
}
function applyRestoredGameProgress(restoredGameProgress) {
  if (!restoredGameProgress) return false;
  state = restoredGameProgress.state;
  burningBlockId = restoredGameProgress.burningBlockId || null;
  currentBiomeId = restoredGameProgress.currentBiomeId;
  currentSubbiomeId = restoredGameProgress.currentSubbiomeId;
  unlockedBiomeIds.clear();
  restoredGameProgress.unlockedBiomeIds.forEach(id => unlockedBiomeIds.add(id));
  unlockedSubbiomeIds.clear();
  restoredGameProgress.unlockedSubbiomeIds.forEach(id => unlockedSubbiomeIds.add(id));
  if (unlockedBiomeIds.has("tundra")) unlockedSubbiomeIds.add("tundra_frozen_cave");
  inventoryState = restoredGameProgress.inventoryState;
  destroyedBlockCounts = restoredGameProgress.destroyedBlockCounts || {};
  dailyQuestState = restoredGameProgress.dailyQuestState || null;
  discoveredBlockIds = restoredGameProgress.discoveredBlockIds || new Set();
  catalystBalance = restoredGameProgress.catalystBalance;
  prestigeLevel = restoredGameProgress.prestigeLevel;
  multiPrestigePenaltyBiomeId = restoredGameProgress.multiPrestigePenaltyBiomeId || null;
  multiPrestigeDiscoveryMultiplier = restoredGameProgress.multiPrestigeDiscoveryMultiplier || 1;
  multiPrestigeAllBiomesUnlockedAtPrestige = restoredGameProgress.multiPrestigeAllBiomesUnlockedAtPrestige === true;
  skillTreePoints = restoredGameProgress.skillTreePoints;
  skillTreeState = createSkillTreeState(restoredGameProgress.skillTreeState);
  skillPointSources = createSkillPointSources(restoredGameProgress.skillPointSources, skillTreePoints, skillTreeState, { prestigeLevel, discoveredBlockIds });
  prestigeCycleHistory = restoredGameProgress.prestigeCycleHistory || createPrestigeCycleHistory(null, prestigeLevel, BIOMES);
  prestigeCycleContext = restoredGameProgress.prestigeCycleContext || createPrestigeCycleContext(null, 1);
  contentCompensationClaims = restoredGameProgress.contentCompensationClaims instanceof Set
    ? new Set(restoredGameProgress.contentCompensationClaims)
    : new Set(Array.isArray(restoredGameProgress.contentCompensationClaims) ? restoredGameProgress.contentCompensationClaims : []);
  workbenchState = restoredGameProgress.workbenchState;
  workbenchState.unlockedStations.delete("alloy_smelter");
  furnaceState = restoredGameProgress.furnaceState || createFurnaceState();
  equipmentState = restoredGameProgress.equipmentState;
  equipmentState.artifactPinnedSlots = Array.from({length:6},(_,index)=>equipmentState.artifactPinnedSlots?.[index] === true && Boolean(equipmentState.artifact[index]));
  itemHotbarState = restoredGameProgress.itemHotbarState || createItemHotbarState();
  artifactAbilityState = restoredGameProgress.artifactAbilityState || createArtifactAbilityState(getSkillBonuses().artifactUseLimit);
  if (restoredGameProgress.skillTreeRefundedPoints > 0 && restoredGameProgress.skillTreePreviousState) {
    artifactAbilityState = refreshArtifactAbilityCooldowns(
      artifactAbilityState,
      getArtifactCooldownMultiplier(restoredGameProgress.skillTreePreviousState),
      getArtifactCooldownMultiplier(skillTreeState),
      Date.now(),
      getSkillBonuses().artifactUseLimit,
    );
    refreshSkillTreeProductionTimers(restoredGameProgress.skillTreePreviousState, skillTreeState);
  }
  pendingSkillTreeMigration = restoredGameProgress.skillTreeMigrationPending === true;
  clearMultiPrestigeCurseIfReady();
  lastFurnaceTickAt = Date.now();
  return true;
}
setGameLoadingStage("Preparing the game...", "Applying your biome, inventory, equipment and crafting progress.");
applyRestoredGameProgress(loadGameProgress(gameSaveMemoryStorage, inventoryItems));

function applyCloudSaveToGame(save) {
  const saveStorage = { getItem: key => key === GAME_SAVE_STORAGE_KEY ? JSON.stringify(save) : null, setItem() {} };
  const restored = loadGameProgress(saveStorage, inventoryItems);
  if (!restored) throw new Error("The Cloud Save could not be restored by this version of Terra Beyond.");
  save.catalystBalance = restored.catalystBalance;
  gameSaveMemoryStorage.setItem(GAME_SAVE_STORAGE_KEY, JSON.stringify(save));
  applyRestoredGameProgress(restored);
  elements.worldItems.replaceChildren();
  for (const [index, entry] of inventoryState.detached.entries()) {
    renderWorldItem(entry, 72 + (index % 6) * 54, 120 + Math.floor(index / 6) * 54);
  }
  renderCurrency();
  renderInventoryCounts();
  renderEquipmentHotbarSlots();
  renderArtifactHotbarSlots();
  renderItemHotbarSlots();
  render();
  renderMap();
  renderWorkbench();
  renderGear();
}
let gameSettings = initialGameSettings;
setCloudSaveIntervalMinutes(gameSettings.cloudSaveIntervalMinutes);
if (initialCatalystBalanceNeedsNormalization) {
  // Also rewrite the device Recovery/Auto Save copies during startup.
  persistGameProgress({ flush: isCloudSyncReady() });
}
if (ensureDailyQuestState()) persistGameProgress();
window.setInterval(() => {
  if (!ensureDailyQuestState()) return;
  renderDailyQuests();
  persistGameProgress();
  showToast("notice", "New Daily Quests are available.");
}, 30_000);
let panelLayouts = loadPanelLayouts(localStorage);
function getCurrentGameSave() {
  const saved = saveGameProgress(gameSaveMemoryStorage, {
    state, currentBiomeId, currentSubbiomeId, unlockedBiomeIds, unlockedSubbiomeIds, inventoryState, catalystBalance, prestigeLevel, multiPrestigePenaltyBiomeId, multiPrestigeDiscoveryMultiplier, multiPrestigeAllBiomesUnlockedAtPrestige, skillTreePoints, skillTreeState, skillPointSources, destroyedBlockCounts, dailyQuestState, discoveredBlockIds, prestigeCycleHistory, prestigeCycleContext, contentCompensationClaims, workbenchState, furnaceState, equipmentState, itemHotbarState, artifactAbilityState, burningBlockId,
  });
  if (!saved) return null;
  try { return JSON.parse(gameSaveMemoryStorage.getItem(GAME_SAVE_STORAGE_KEY) || "null"); }
  catch { return null; }
}
function getSkillBonuses() { return getSkillTreeBonuses(skillTreeState, prestigeLevel); }
function getCurrentSkillTreeAct() {
  let unlockedAct = 1;
  for (const biome of BIOMES) {
    if (!biome.planned && unlockedBiomeIds.has(biome.id)) unlockedAct = Math.max(unlockedAct, Number.isSafeInteger(biome.act) ? biome.act : 1);
  }
  return Math.min(4, unlockedAct);
}
function getSkillPointRecoveryProgression() {
  return {
    prestigeLevel,
    discoveredBlockIds,
    blockCatalog: BLOCK_CONTENT_CATALOG,
    prestigeCycleHistory,
    contentCompensationClaims,
  };
}
function getCurrentBlockEncyclopediaProgress() {
  return getPrestigeEncyclopediaProgress(
    BIOMES, BLOCKS_BY_BIOME, BLOCKS_BY_SUBBIOME, SUBBIOMES,
    discoveredBlockIds, unlockedBiomeIds, prestigeLevel,
  );
}
function getCurrentPrestigeEligibility() {
  const encyclopedia = getCurrentBlockEncyclopediaProgress();
  return getPrestigeEligibility(BIOMES, unlockedBiomeIds, prestigeLevel, { encyclopedia });
}
function clearMultiPrestigeCurseIfReady() {
  if (multiPrestigeDiscoveryMultiplier < 2 || !multiPrestigePenaltyBiomeId) return false;
  const encyclopedia = multiPrestigeAllBiomesUnlockedAtPrestige
    ? getCurrentBlockEncyclopediaProgress()
    : null;
  const shouldClear = shouldClearMultiPrestigeCurse({
    allBiomesUnlockedAtPrestige: multiPrestigeAllBiomesUnlockedAtPrestige,
    penaltyBiomeUnlocked: unlockedBiomeIds.has(multiPrestigePenaltyBiomeId),
    encyclopediaComplete: Boolean(encyclopedia && encyclopedia.total > 0 && encyclopedia.complete),
  });
  if (!shouldClear) return false;
  if (!multiPrestigeAllBiomesUnlockedAtPrestige) {
    prestigeCycleContext = { ...prestigeCycleContext, curseExpiredEarly: true };
  }
  multiPrestigePenaltyBiomeId = null;
  multiPrestigeDiscoveryMultiplier = 1;
  multiPrestigeAllBiomesUnlockedAtPrestige = false;
  return true;
}
function getActiveMultiPrestigePenaltyBiome() {
  if (multiPrestigeDiscoveryMultiplier < 2 || !multiPrestigePenaltyBiomeId
    || (!multiPrestigeAllBiomesUnlockedAtPrestige && unlockedBiomeIds.has(multiPrestigePenaltyBiomeId))) return null;
  return getBiomeById(multiPrestigePenaltyBiomeId);
}
function getActiveCurseOfRegressions() {
  return getCurseOfRegressionsBuff(
    multiPrestigeDiscoveryMultiplier,
    getActiveMultiPrestigePenaltyBiome(),
    unlockedBiomeIds,
    multiPrestigeAllBiomesUnlockedAtPrestige,
  );
}
function awardSkillPoints(source, amount) {
  if (!Number.isSafeInteger(amount) || amount <= 0) return 0;
  const previous = skillTreePoints;
  skillTreePoints = Math.min(Number.MAX_SAFE_INTEGER, skillTreePoints + amount);
  const awarded = skillTreePoints - previous;
  if (awarded > 0) skillPointSources = addSkillPointsToSource(skillPointSources, source, awarded);
  return awarded;
}
function renderSkillPointsDetails() {
  const breakdown = getSkillPointBreakdown(skillPointSources, skillTreePoints, skillTreeState, { prestigeLevel, discoveredBlockIds });
  const descriptions = {
    prestige: "Prestige pays a base +5 SP, plus any Prestige Wisdom bonus active at the time. A reset with a tiny bonus attached.",
    encyclopedia: "SP earned for discovering new blocks after Prestige, including the relevant discovery bonuses. Curiosity has benefits.",
    biomeUnlock: "First Contact rewards from unlocking Biomes. The map is finally giving something back.",
    recovered: "Points recovered from older saves when their exact source or historical bonus could not be identified.",
    contentCompensation: "One-time SP compensation for new blocks added after completed Prestige cycles.",
  };
  const rows = breakdown.sources.map(source => ({ label: source.label, description: descriptions[source.key], points: source.points }));
  rows.push({ label: "Other Sources", description: "More ways to earn SP may arrive later. The points department is hiring.", points: breakdown.otherSources });
  elements.skillPointsSourceList.innerHTML = rows.map(row =>
    '<div class="skill-points-source-row"><div><strong>' + row.label + '</strong><small>' + row.description + '</small></div><b>' + formatItemCount(row.points) + ' SP</b></div>'
  ).join("");
  elements.skillPointsUsed.textContent = formatItemCount(breakdown.pointsUsed) + " SP";
  elements.skillPointsCurrent.textContent = formatItemCount(breakdown.currentBalance) + " SP";
  elements.skillPointsFormula.textContent = formatItemCount(breakdown.currentBalance) + " (" + formatItemCount(breakdown.totalEarned) + " - " + formatItemCount(breakdown.pointsUsed) + ")";
}
function openSkillPointsDetails(trigger) {
  if (!elements.skillPointsOverlay || !elements.skillPointsCard) return;
  skillPointsReturnFocus = trigger instanceof HTMLElement ? trigger : document.activeElement;
  renderSkillPointsDetails();
  elements.skillPointsOverlay.hidden = false;
  elements.skillPointsOverlay.setAttribute("aria-hidden", "false");
  elements.skillPointsCard.focus();
}
function closeSkillPointsDetails() {
  elements.skillPointsOverlay.hidden = true;
  elements.skillPointsOverlay.setAttribute("aria-hidden", "true");
  const returnFocus = skillPointsReturnFocus;
  skillPointsReturnFocus = null;
  if (returnFocus instanceof HTMLElement && returnFocus.isConnected) returnFocus.focus();
}
function getArtifactCooldownMultiplier(treeState = skillTreeState, activeBuffState = buffState) {
  const skillTreeMultiplier = Math.max(0.5, 1 - getSkillTreeBonuses(treeState, prestigeLevel).artifactCooldownReduction);
  return skillTreeMultiplier * getArtifactBuffCooldownMultiplier(activeBuffState, furnaceState, currentBiomeId);
}
function formatBuffSeconds(milliseconds) {
  return Math.max(0, Math.ceil(milliseconds / 1000)) + "s";
}

let buffDisplayExpandedUntil = 0;
let buffDisplayExpandedTimeout = null;
let buffDetailsSelection = null;
let buffDetailsReturnFocus = null;
let buffDetailsReturnView = "encyclopedia";
let buffDetailsReturnBuffId = null;
let buffListReturnBuffId = null;

function formatBuffCountdown(milliseconds) {
  if (milliseconds === Infinity) return "∞";
  return milliseconds === null ? "" : formatBuffSeconds(milliseconds);
}

function getBuffCountdown(buff) {
  return buff.isSample ? null : getBuffDisplayCountdownMs(buff.id, buffState, currentBiomeId);
}

function getBuffTileMetric(buff) {
  if (buff.isSample) return buff.sampleMetric || "";
  return getBuffDisplayMetric(buff.id, buffState, furnaceState, currentBiomeId, buff.spMultiplier || 1);
}

function getBuffTileTime(buff, countdown = getBuffCountdown(buff)) {
  if (buff.isSample) return buff.sampleTimeLabel || "";
  if (countdown !== null) return formatBuffCountdown(countdown);
  return ["warm", "heat", "curse-of-regressions"].includes(buff.id) ? "∞" : "";
}

function getBuffListSpecialValue(buff) {
  if (buff.isSample) return buff.sampleMetric || "—";
  const metric = getBuffDisplayMetric(buff.id, buffState, furnaceState, currentBiomeId, buff.spMultiplier || 1);
  switch (buff.id) {
    case "warm": return metric + " · Prevents Freezing";
    case "heat": return metric + " Hot penalty cap";
    case "freezing": return metric + " Mining Cooldown";
    case "hot": return metric + " Block Damage penalty";
    case "suffocation": return metric + " Air · +0.75s Mining Cooldown";
    case "peaceful": return metric + " Artifact Cooldown";
    case "curse-of-regressions":
      return metric + " Block Damage · Encyclopedia SP ×" + (buff.spMultiplier || 1);
    default: return metric || "—";
  }
}

function getBuffListDuration(buff, countdown = getBuffCountdown(buff)) {
  if (buff.isSample) return buff.sampleTimeLabel ? buff.sampleTimeLabel + " (preview)" : "No timer (preview)";
  switch (buff.id) {
    case "warm": return "While the Furnace is processing with fuel";
    case "heat": return "While Warm and Hot are active";
    case "curse-of-regressions":
      return "Until " + (buff.targetBiomeName || "the target biome") + " is unlocked";
    case "hot":
      return countdown === Infinity
        ? "Recovery starts outside Desert and Volcano"
        : countdown !== null ? "Recovery: " + formatBuffCountdown(countdown) : "—";
    case "suffocation":
      return countdown !== null
        ? (currentBiomeId === "ocean" ? "Air depletion: " : "Air recovery: ") + formatBuffCountdown(countdown)
        : "—";
    default:
      return countdown !== null ? "Remaining: " + formatBuffCountdown(countdown) : "—";
  }
}

function expandBuffDisplay() {
  buffDisplayExpandedUntil = Date.now() + BUFF_DISPLAY_EXPANDED_DURATION_MS;
  if (buffDisplayExpandedTimeout !== null) clearTimeout(buffDisplayExpandedTimeout);
  document.body.classList.add("buff-display-expanded");
  renderBuffUI();
  buffDisplayExpandedTimeout = setTimeout(() => {
    buffDisplayExpandedUntil = 0;
    buffDisplayExpandedTimeout = null;
    document.body.classList.remove("buff-display-expanded");
    renderBuffUI();
  }, BUFF_DISPLAY_EXPANDED_DURATION_MS);
}

function createBuffListItem(buff, activeBuff = null) {
  const item = document.createElement("article");
  item.className = "buff-list-item" + (buff.isSample ? " is-sample" : "");
  item.dataset.buffListItem = buff.id;

  const heading = document.createElement("div");
  heading.className = "buff-list-item-heading";
  const title = document.createElement("h3");
  title.textContent = buff.name + (activeBuff?.level ? " " + activeBuff.level : "");
  const info = document.createElement("button");
  info.type = "button";
  info.className = "buff-list-info-button";
  info.dataset.buffInfo = buff.id;
  info.textContent = "?";
  info.setAttribute("aria-label", "Open " + buff.name + " Buff Details");
  heading.append(title, info);

  const entry = BUFF_ENCYCLOPEDIA.find(candidate => candidate.id === buff.id);
  const summary = document.createElement("p");
  summary.className = "buff-list-summary";
  summary.textContent = buff.isSample
    ? "Display-only preview. This entry has no gameplay effect."
    : entry?.summary || activeBuff?.description || buff.description || "";

  const metadata = document.createElement("div");
  metadata.className = "buff-list-metadata";
  const special = document.createElement("p");
  special.className = "buff-list-special";
  special.textContent = "Special: " + getBuffListSpecialValue(activeBuff || buff);
  const duration = document.createElement("p");
  duration.className = "buff-list-duration";
  duration.textContent = "Duration: " + getBuffListDuration(activeBuff || buff);
  metadata.append(special, duration);
  item.append(heading, summary, metadata);
  return item;
}

function renderBuffList(displayBuffs, activeBuffs) {
  if (!elements.buffListItems || elements.buffListOverlay?.hidden) return;
  const focusedBuffId = document.activeElement?.dataset?.buffInfo || null;
  elements.buffListItems.replaceChildren();
  for (const buff of displayBuffs) {
    const active = activeBuffs.find(candidate => candidate.id === buff.id) || null;
    elements.buffListItems.append(createBuffListItem(buff, active || buff));
  }
  if (!displayBuffs.length) {
    const empty = document.createElement("p");
    empty.className = "buff-list-empty";
    empty.textContent = "No active Buffs.";
    elements.buffListItems.append(empty);
  }
  if (focusedBuffId) {
    const focusTarget = [...elements.buffListItems.querySelectorAll("[data-buff-info]")]
      .find(button => button.dataset.buffInfo === focusedBuffId);
    focusTarget?.focus();
  }
}

function createBuffDetailItem(buff, activeBuff = null) {
  const item = document.createElement("article");
  item.className = "buff-detail-item";
  item.dataset.buffDetail = buff.id;

  const heading = document.createElement("div");
  heading.className = "buff-detail-heading";
  const icon = document.createElement("span");
  icon.className = "buff-detail-icon";
  icon.textContent = buff.icon;
  icon.setAttribute("aria-hidden", "true");
  const title = document.createElement("h3");
  title.textContent = buff.name + (activeBuff?.level ? " " + activeBuff.level : "");
  heading.append(icon, title);

  const description = document.createElement("p");
  description.className = "buff-detail-description";
  if (buff.isSample) {
    description.textContent = "Display-only preview. This entry has no gameplay effect.";
    item.append(heading, description);
    return item;
  }

  const entry = BUFF_ENCYCLOPEDIA.find(candidate => candidate.id === buff.id) || buff;
  description.textContent = entry.effect || entry.summary || activeBuff?.description || "";
  item.append(heading, description);

  let currentStatus = "";
  if (activeBuff?.id === "curse-of-regressions") {
    currentStatus = "Encyclopedia SP ×" + activeBuff.spMultiplier + " · Level: " + activeBuff.level
      + " · Target: " + (activeBuff.targetBiomeName || "locked biome");
  } else if (activeBuff?.id === "freezing") {
    currentStatus = "Duration: " + formatBuffSeconds(buffState.freezingRemainingMs);
  } else if (activeBuff?.id === "hot") {
    currentStatus = "Current penalty: " + Math.round(getHotPenaltyPercent(buffState, furnaceState, currentBiomeId)) + "%";
  } else if (activeBuff?.id === "suffocation") {
    currentStatus = "Air: " + Math.round(buffState.suffocationAirPercent ?? 100) + "%";
  } else if (activeBuff?.id === "peaceful") {
    currentStatus = "Duration: " + formatBuffSeconds(buffState.peacefulRemainingMs);
  }
  if (currentStatus) {
    const status = document.createElement("p");
    status.className = "buff-detail-meta";
    status.textContent = currentStatus;
    item.append(status);
  }

  for (const [label, value] of [
    ["How it works", entry.mechanics],
    ["How to obtain", activeBuff?.id === "curse-of-regressions" ? activeBuff.condition : entry.condition],
    ["Biomes", (entry.biomes || []).join(" · ")],
  ]) {
    const section = document.createElement("section");
    section.className = "buff-encyclopedia-detail";
    const subheading = document.createElement("h4");
    subheading.textContent = label;
    const detail = document.createElement("p");
    detail.textContent = value || "—";
    section.append(subheading, detail);
    item.append(section);
  }
  return item;
}

function renderBuffDetails(displayBuffs, activeBuffs) {
  if (!elements.buffDetailsList) return;
  elements.buffDetailsList.replaceChildren();

  let selected = displayBuffs;
  if (buffDetailsSelection) {
    const active = activeBuffs.find(buff => buff.id === buffDetailsSelection);
    const sample = BUFF_SAMPLE_ITEMS.find(buff => buff.id === buffDetailsSelection);
    const encyclopedia = BUFF_ENCYCLOPEDIA.find(buff => buff.id === buffDetailsSelection);
    selected = active ? [active] : sample ? [sample] : encyclopedia ? [encyclopedia] : [];
  }

  if (elements.buffDetailsTitle) {
    const selectedBuff = selected.length === 1 ? selected[0] : null;
    elements.buffDetailsTitle.textContent = selectedBuff
      ? selectedBuff.name + (selectedBuff.level ? " " + selectedBuff.level : "")
      : "Buff Details";
  }
  for (const buff of selected) {
    const active = activeBuffs.find(candidate => candidate.id === buff.id) || null;
    elements.buffDetailsList.append(createBuffDetailItem(buff, active));
  }
}

function openBuffList(buffId = null) {
  buffListReturnBuffId = buffId;
  elements.buffListOverlay.hidden = false;
  elements.buffListOverlay.setAttribute("aria-hidden", "false");
  renderBuffUI();
  elements.buffListClose.focus();
}

function closeBuffList() {
  elements.buffListOverlay.hidden = true;
  elements.buffListOverlay.setAttribute("aria-hidden", "true");
  const returnBuffId = buffListReturnBuffId;
  buffListReturnBuffId = null;
  const returnButton = [...elements.buffBar.querySelectorAll("[data-buff-id]")]
    .find(button => button.dataset.buffId === returnBuffId);
  (returnButton || elements.buffBar).focus?.();
}

function openBuffDetails(buffId = null, returnView = "encyclopedia") {
  buffDetailsSelection = buffId;
  buffDetailsReturnView = returnView;
  buffDetailsReturnFocus = document.activeElement;
  buffDetailsReturnBuffId = buffId;
  if (returnView === "list") {
    elements.buffListOverlay.hidden = true;
    elements.buffListOverlay.setAttribute("aria-hidden", "true");
  }
  renderBuffUI();
  elements.buffDetailsOverlay.hidden = false;
  elements.buffDetailsOverlay.setAttribute("aria-hidden", "false");
  elements.buffDetailsClose.focus();
}

function closeBuffDetails() {
  elements.buffDetailsOverlay.hidden = true;
  elements.buffDetailsOverlay.setAttribute("aria-hidden", "true");
  buffDetailsSelection = null;
  const returnView = buffDetailsReturnView;
  const returnFocus = buffDetailsReturnFocus;
  const returnBuffId = buffDetailsReturnBuffId;
  buffDetailsReturnFocus = null;
  buffDetailsReturnBuffId = null;
  if (returnView === "list") {
    elements.buffListOverlay.hidden = false;
    elements.buffListOverlay.setAttribute("aria-hidden", "false");
    renderBuffUI();
    const focusTarget = [...elements.buffListItems.querySelectorAll("[data-buff-info]")]
      .find(button => button.dataset.buffInfo === returnBuffId);
    (focusTarget || elements.buffListClose).focus();
    return;
  }
  if (returnFocus instanceof HTMLElement && returnFocus.isConnected) returnFocus.focus();
}

function updateBuffHudLayout() {
  const button = elements.fullscreenToggle;
  const bar = elements.buffBar;
  if (!button || !bar || bar.hidden || bar.getClientRects().length === 0) {
    if (button) button.style.removeProperty("top");
    document.body.style.removeProperty("--buff-display-top-space");
    return;
  }
  const bottom = bar.getBoundingClientRect().bottom;
  button.style.top = Math.ceil(bottom + 8) + "px";
  const buttonHeight = Math.ceil(button.getBoundingClientRect().height || 51);
  const reservedSpace = Math.ceil(bottom + 8 + buttonHeight + 12);
  document.body.style.setProperty("--buff-display-top-space",
    Math.min(reservedSpace, Math.round(window.innerHeight * 0.55)) + "px");
}

function renderBuffUI() {
  if (!elements.buffBar || !elements.buffDetailsList) return;
  const activeBuffs = getActiveBuffs(
    buffState, furnaceState, currentBiomeId, getActiveCurseOfRegressions(), normalizeEquippedPickIds(equipmentState.tool || []), getActiveEquippedArtifactIds(equipmentState, inventoryState.counts),
  );
  const displayBuffs = getBuffDisplayItems(activeBuffs, gameSettings.sampleBuffs);
  const showAllBuffs = displayBuffs.length > 3 && Date.now() < buffDisplayExpandedUntil;
  const displayedBuffs = showAllBuffs ? displayBuffs : displayBuffs.slice(0, 3);
  const hasMore = displayBuffs.length > 3 && !showAllBuffs;

  elements.buffBar.hidden = displayBuffs.length === 0;
  elements.buffBar.replaceChildren();
  elements.buffBar.setAttribute("role", "group");
  elements.buffBar.setAttribute("aria-label", displayBuffs.length
    ? displayBuffs.length + " Buffs displayed."
    : "No active Buffs.");
  if (!displayBuffs.length) {
    buffDisplayExpandedUntil = 0;
    if (buffDisplayExpandedTimeout !== null) clearTimeout(buffDisplayExpandedTimeout);
    buffDisplayExpandedTimeout = null;
    document.body.classList.remove("buff-display-expanded");
    document.body.style.removeProperty("--buff-display-top-space");
    updateBuffHudLayout();
    renderBuffList(displayBuffs, activeBuffs);
    renderBuffDetails(displayBuffs, activeBuffs);
    return;
  }

  for (const buff of displayedBuffs) {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "buff-icon" + (buff.isSample ? " is-sample" : "");
    tile.dataset.buffId = buff.id;
    const metric = getBuffTileMetric(buff);
    const countdown = getBuffCountdown(buff);
    const timeLabel = getBuffTileTime(buff, countdown);
    tile.setAttribute("aria-label", [
      buff.name + (buff.level ? " " + buff.level : ""),
      metric ? "Special value " + metric : "",
      timeLabel ? "Time " + timeLabel : "",
      "Open Buff List",
    ].filter(Boolean).join(". "));
    tile.title = buff.name;

    const icon = document.createElement("span");
    icon.className = "buff-symbol";
    icon.textContent = buff.icon;
    icon.setAttribute("aria-hidden", "true");
    tile.append(icon);
    if (metric) {
      const stat = document.createElement("span");
      stat.className = "buff-stat";
      stat.textContent = metric;
      stat.setAttribute("aria-hidden", "true");
      tile.append(stat);
    }
    if (timeLabel) {
      const time = document.createElement("span");
      time.className = "buff-countdown";
      time.textContent = timeLabel;
      time.setAttribute("aria-hidden", "true");
      tile.append(time);
    }
    elements.buffBar.append(tile);
  }

  if (hasMore) {
    const more = document.createElement("button");
    more.type = "button";
    more.className = "buff-more";
    more.dataset.buffMore = "true";
    more.textContent = "+";
    more.setAttribute("aria-label", "Show all " + displayBuffs.length + " Buffs for 5 seconds.");
    more.title = "Show all Buffs for 5 seconds";
    elements.buffBar.append(more);
  }
  if (!showAllBuffs) document.body.classList.remove("buff-display-expanded");
  updateBuffHudLayout();

  renderBuffList(displayBuffs, activeBuffs);
  renderBuffDetails(displayBuffs, activeBuffs);
}

function updateBuffs(now = Date.now()) {
  const elapsedMs = Math.max(0, now - lastBuffTickAt);
  lastBuffTickAt = now;
  const previousBuffState = buffState;
  const previousCooldownMultiplier = getArtifactCooldownMultiplier(skillTreeState, previousBuffState);
  const equippedPickIds = normalizeEquippedPickIds(equipmentState.tool || []);
  const result = advanceBuffState(buffState, {
    biomeId: currentBiomeId,
    furnaceState,
    elapsedMs,
    equippedPickIds,
    equippedArtifactIds: getActiveEquippedArtifactIds(equipmentState, inventoryState.counts),
  });
  buffState = result.state;
  const nextCooldownMultiplier = getArtifactCooldownMultiplier(skillTreeState, buffState);
  if (previousCooldownMultiplier !== nextCooldownMultiplier) {
    artifactAbilityState = refreshArtifactAbilityCooldowns(
      artifactAbilityState,
      previousCooldownMultiplier,
      nextCooldownMultiplier,
      now,
      getSkillBonuses().artifactUseLimit,
    );
    renderArtifactHotbarSlots();
  }

  if (result.shouldTeleport) {
    const destinations = [...unlockedBiomeIds].filter(id => id !== "ocean");
    const destination = destinations.length
      ? destinations[Math.floor(Math.random() * destinations.length)]
      : "plains";
    currentBiomeId = destination;
    currentSubbiomeId = null;
    burningBlockId = null;
    state = createInitialState(Math.random, currentBiomeId, null, normalizeEquippedPickIds(equipmentState.tool || []));
    elements.helper.textContent = "Air depleted. You were moved to " + (getBiomeById(destination)?.name || destination) + ".";
    showToast("warning", "Air depleted. You were moved to another unlocked biome.");
    render();
    renderMap();
    persistGameProgress();
  } else {
    renderBuffUI();
  }
}

elements.buffBar?.addEventListener("click", event => {
  if (event.target.closest("[data-buff-more]")) {
    expandBuffDisplay();
    return;
  }
  const tile = event.target.closest("[data-buff-id]");
  if (tile) openBuffList(tile.dataset.buffId);
});
elements.buffListItems?.addEventListener("click", event => {
  const infoButton = event.target.closest("[data-buff-info]");
  if (infoButton) openBuffDetails(infoButton.dataset.buffInfo, "list");
});
elements.buffListClose?.addEventListener("click", closeBuffList);
elements.buffListOverlay?.addEventListener("click", event => {
  if (event.target === elements.buffListOverlay) closeBuffList();
});
elements.buffDetailsClose?.addEventListener("click", closeBuffDetails);
elements.buffDetailsOverlay?.addEventListener("click", event => {
  if (event.target === elements.buffDetailsOverlay) closeBuffDetails();
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape") return;
  if (elements.buffDetailsOverlay && !elements.buffDetailsOverlay.hidden) {
    event.preventDefault();
    closeBuffDetails();
  } else if (elements.buffListOverlay && !elements.buffListOverlay.hidden) {
    event.preventDefault();
    closeBuffList();
  }
});

function refreshSkillTreeEffects(previousSkillTreeState = skillTreeState) {
  const currentBonuses = getSkillBonuses();
  artifactAbilityState = refreshArtifactAbilityCooldowns(
    artifactAbilityState,
    getArtifactCooldownMultiplier(previousSkillTreeState),
    getArtifactCooldownMultiplier(skillTreeState),
    Date.now(),
    currentBonuses.artifactUseLimit,
  );

  artifactAbilityState = restoreArtifactAbilityState(artifactAbilityState, Date.now(), currentBonuses.artifactUseLimit);
  refreshSkillTreeProductionTimers(previousSkillTreeState, skillTreeState);

  // Skill resets can remove slot capacity. Equipment is not consumed when
  // equipped, so clear only the newly locked assignments and keep Inventory intact.
  let equipmentChanged = false;
  const nextEquipment = { ...equipmentState };
  for (const type of ["tool", "sword"]) {
    const slots = [...(equipmentState[type] || [])];
    slots.forEach((itemId, index) => {
      if (itemId && !isEquipmentSlotUnlocked(type, index, { tool: currentBonuses.toolSlots, sword: currentBonuses.swordSlots })) {
        slots[index] = null;
        equipmentChanged = true;
      }
    });
    nextEquipment[type] = slots;
  }
  if (equipmentChanged) equipmentState = nextEquipment;
  if (equippedToolId && !(equipmentState.tool || []).includes(equippedToolId)) {
    equippedToolId = (equipmentState.tool || []).find(Boolean) || null;
  }

  // Refund every queued recipe in Furnace positions that are locked by the
  // new capacity. The normal cancel path restores recipe ingredients/fuel.
  const allowedQueueSlots = Math.min(FURNACE_QUEUE_SLOTS.length, FURNACE_UNLOCKED_QUEUE_COUNT + (currentBonuses.furnaceSlots || 0));
  let queueRefunded = false;
  for (let index = allowedQueueSlots; index < (furnaceState.queue || []).length; index += 1) {
    while (furnaceState.queue[index]) {
      const cancelled = cancelFurnaceQueueItem(furnaceState, inventoryState, index);
      if (!cancelled.success) break;
      furnaceState = cancelled.furnaceState;
      inventoryState = cancelled.inventoryState;
      queueRefunded = true;
    }
  }

  renderDamageStats();
  renderArtifactHotbarSlots();
  if (equipmentChanged) {
    renderEquipmentHotbarSlots();
    renderInventoryCounts();
  }
  if (queueRefunded) {
    renderInventoryCounts();
    if (activePanels.has("inventory")) renderInventory();
  }
  if(activePanels.has("gear")) renderGear();
  renderMap();
  if (WORKBENCH_PANEL_NAMES.some(name => activePanels.has(name))) renderWorkbench();
}
function applyUnlockCostDiscount(costs, discount) {
  const rate = Math.max(0, Math.min(0.5, discount || 0));
  return costs.map(cost => ({ ...cost, amount: Math.max(1, Math.ceil(cost.amount * (1 - rate))) }));
}
function getBiomeUnlockCosts(biome) { return applyUnlockCostDiscount(getBaseBiomeUnlockCosts(biome), getSkillBonuses().biomeDiscount); }
function getSubbiomeUnlockCosts(subbiome) { return applyUnlockCostDiscount(getBaseSubbiomeUnlockCosts(subbiome), getSkillBonuses().subbiomeDiscount); }
function applySkillDropBonus(drops) {
  if (!Array.isArray(drops) || !drops.length) return drops || [];
  if (Math.random() >= getSkillBonuses().bonusDropChance) return drops;
  const extraLoot=getSkillBonuses().extraLoot;
  return drops.map((drop, index) => index === 0 ? { ...drop, amount: drop.amount + extraLoot } : drop);
}
function awardBiomeUnlockPoints() {
  return awardSkillPoints("biomeUnlock", getSkillBonuses().biomeUnlockPoints);
}
function persistGameProgress({ flush = false } = {}) {
  const save = getCurrentGameSave();
  if (!save) return false;
  // E2E compatibility only: mirror the legacy save key for older browser
  // assertions. Production recovery data is written separately to a UID-scoped
  // backup key by backupCloudSaveLocally().
  let clearingSession = false;
  try { clearingSession = sessionStorage.getItem("terra-beyond-reset-game-session") === "true"; } catch {}
  if (!clearingSession) {
    backupAutoSaveLocally(save);
    backupCloudSaveLocally(save);
  }
  if (window.__TB_E2E_CLOUD__ === true && window.__TB_E2E_CLEAR_GAME_SAVE_MIRROR__ !== true) {
    try { localStorage.setItem(GAME_SAVE_STORAGE_KEY, JSON.stringify(save)); } catch {}
  }
  if (flush) flushCloudSave(save).catch(error => {
    setCloudStatus(error instanceof Error ? error.message : "Cloud Save could not finish before the page closed.", "error");
  });
  else queueCloudSave(save, gameSettings.cloudSaveIntervalMinutes);
  return true;
}
async function persistGameProgressImmediately() {
  if (!persistGameProgress()) return false;
  const save = getCurrentGameSave();
  try {
    const synced = await withTimeout(flushCloudSave(save), CLOUD_ACTION_TIMEOUT_MS, "Cloud Save is taking too long. Your local recovery copy is preserved; try again when online.");
    if (!synced) {
      queueCloudSave(save, gameSettings.cloudSaveIntervalMinutes);
      setCloudStatus("A local recovery backup was saved. Cloud Save will sync when your Google Account is connected.", "info");
    }
    return synced;
  } catch (error) {
    queueCloudSave(save, gameSettings.cloudSaveIntervalMinutes);
    setCloudStatus(error instanceof Error ? error.message : "Cloud Save could not finish. The next automatic save will retry.", "error");
    return false;
  }
}
function persistPendingSkillTreeMigration() {
  if (!pendingSkillTreeMigration) return false;
  const cloudReady = isCloudSyncReady();
  const saved = persistGameProgress({ flush: cloudReady });
  pendingSkillTreeMigration = !cloudReady || !saved;
  return cloudReady && saved;
}

let activeWorldDrag = null;
let equipmentDrag = null;
let artifactDrag = null;
let artifactSlotDrag = null;
let suppressArtifactSlotClick = false;
let itemHotbarDrag = null;
// Hotbar-to-world dragging stays in the codebase for a future opt-in, but is disabled for now.
const HOTBAR_DRAG_ENABLED = false;
const ITEM_HOTBAR_DOUBLE_TAP_MS = 340;
const ITEM_HOTBAR_USE_ACTIONS = new Map();
let pendingItemHotbarTap = null;
let suppressItemHotbarClick = false;
let suppressEquipClickItemId = null;

function renderToastQueue(queueName) {
  const container = queueName === "notice" ? elements.toastNotifications : elements.toastDropLog;
  container.replaceChildren();
  for (const toast of toastQueues[queueName]) {
    const node = document.createElement("div");
    if (queueName === "notice") {
      node.className = "toast-notice toast-notice--" + toast.type;
      node.setAttribute("role", "status");
      node.textContent = toast.message;
    } else {
      node.className = "toast-drop-entry" + (toast.items ? " toast-smelt-entry" : ""); node.setAttribute("role", "status");
      if (toast.items) { const label = document.createElement("span"); label.className = "toast-smelt-title"; label.textContent = toast.title || "Collected"; node.append(label); for (const entry of toast.items) { const itemNode = document.createElement("span"); itemNode.className = "toast-smelt-item"; const image = document.createElement("img"); image.src = entry.image; image.alt = entry.name; image.title = entry.name; const amount = document.createElement("small"); amount.textContent = "+" + entry.amount; itemNode.append(image, amount); node.append(itemNode); } }
      else { const amount = document.createElement("span"); amount.className = "toast-drop-amount"; amount.textContent = "+" + toast.amount; const image = document.createElement("img"); image.src = toast.image; image.alt = toast.name; image.title = toast.name; node.append(amount, image); }
    }
    container.append(node);
  }
}
function renderEncyclopediaDiscoveryToast() {
  const container = elements.toastEncyclopediaDiscoveries;
  if (!container) return;
  container.replaceChildren();
  if (!activeEncyclopediaDiscovery) return;

  const node = document.createElement("div");
  node.className = "toast-encyclopedia-unlock";
  node.setAttribute("role", "status");
  const image = document.createElement("img");
  image.src = activeEncyclopediaDiscovery.image;
  image.alt = "";
  image.setAttribute("aria-hidden", "true");
  const message = document.createElement("span");
  message.textContent = "Encyclopedia Unlocked: " + activeEncyclopediaDiscovery.name;
  node.append(image, message);
  container.append(node);
}

function showNextEncyclopediaDiscoveryToast() {
  if (activeEncyclopediaDiscovery || encyclopediaDiscoveryQueue.length === 0) return;
  const next = takeNextDiscoveryToast(encyclopediaDiscoveryQueue);
  activeEncyclopediaDiscovery = next.toast;
  encyclopediaDiscoveryQueue = next.queue;
  renderEncyclopediaDiscoveryToast();

  encyclopediaDiscoveryTimer = window.setTimeout(() => {
    encyclopediaDiscoveryTimer = null;
    activeEncyclopediaDiscovery = null;
    renderEncyclopediaDiscoveryToast();
    showNextEncyclopediaDiscoveryToast();
  }, DISCOVERY_TOAST_DURATION);
}

function enqueueEncyclopediaDiscoveryToast(block) {
  if (!gameSettings.showDiscoveryToast || !block?.id || !block?.name || !block?.image) return;
  encyclopediaDiscoveryQueue = enqueueDiscoveryToast(encyclopediaDiscoveryQueue, {
    id: block.id,
    name: block.name,
    image: block.image,
  });
  showNextEncyclopediaDiscoveryToast();
}

function clearEncyclopediaDiscoveryToasts() {
  if (encyclopediaDiscoveryTimer !== null) window.clearTimeout(encyclopediaDiscoveryTimer);
  encyclopediaDiscoveryTimer = null;
  encyclopediaDiscoveryQueue = [];
  activeEncyclopediaDiscovery = null;
  renderEncyclopediaDiscoveryToast();
}

function enqueueToast(queueName, toast) {
  const id = ++toastSequence;
  const previous = toastQueues[queueName];
  const next = pushToast(previous, { ...toast, id });
  const retained = new Set(next.map(entry => entry.id));
  for (const old of previous) {
    if (!retained.has(old.id)) {
      clearTimeout(toastTimers.get(queueName + ":" + old.id));
      toastTimers.delete(queueName + ":" + old.id);
    }
  }
  toastQueues[queueName] = next;
  renderToastQueue(queueName);
  const timerKey = queueName + ":" + id;
  toastTimers.set(timerKey, window.setTimeout(() => {
    toastQueues[queueName] = removeToast(toastQueues[queueName], id);
    toastTimers.delete(timerKey);
    renderToastQueue(queueName);
  }, TOAST_DURATION));
}
function showToast(type, message) {
  enqueueToast("notice", { type: type === "danger" ? "danger" : "warning", message: String(message) });
}
function showDropLog(drop) {
  const item = inventoryItems.find(entry => entry.id === drop.itemId);
  if (!item || !Number.isInteger(drop.amount) || drop.amount <= 0) return;
  enqueueToast("drops", { amount: drop.amount, image: item.image, name: item.name });
}
function showSmeltToast(completed) { const items = completed.map(entry => { const item = inventoryItems.find(candidate => candidate.id === entry.itemId); return item ? { amount: entry.amount, image: item.image, name: item.name } : null; }).filter(Boolean); if (items.length) enqueueToast("drops", { title: "Smelted", items }); }
function showGroupedDropToast(drops, title = "Collected") {
  const grouped = createGroupedDropToast(drops, title);
  const items = grouped.items.map(entry => {
    const item = inventoryItems.find(candidate => candidate.id === entry.itemId);
    return item ? { ...entry, image: item.image, name: item.name } : null;
  }).filter(Boolean);
  if (items.length) enqueueToast("drops", { title: grouped.title, items });
}

let currencyExpandedTimer = null;
function renderCurrency() {
  const expanded = elements.currencyCount.closest(".ic-balance")?.classList.contains("is-expanded");
  elements.currencyCount.textContent = expanded ? catalystBalance.toLocaleString("en-US") : formatItemCount(catalystBalance);
  elements.currencyCount.title = catalystBalance.toLocaleString("en-US") + " Infinity Catalyst";
}
function expandCurrencyBalance() {
  const balanceDisplay = elements.currencyCount.closest(".ic-balance");
  if (!balanceDisplay) return;
  balanceDisplay.classList.add("is-expanded");
  balanceDisplay.setAttribute("aria-pressed", "true");
  renderCurrency();
  if (currencyExpandedTimer !== null) window.clearTimeout(currencyExpandedTimer);
  currencyExpandedTimer = window.setTimeout(() => {
    balanceDisplay.classList.remove("is-expanded");
    balanceDisplay.setAttribute("aria-pressed", "false");
    currencyExpandedTimer = null;
    renderCurrency();
  }, 5000);
}
elements.currencyCount.closest(".ic-balance")?.addEventListener("click", expandCurrencyBalance);

function applyPanelLayout(panelName, effectiveLayout = panelLayouts[panelName]) {
  const panel = document.querySelector('[data-nav-panel="' + panelName + '"]');
  const layout = effectiveLayout;
  if (!panel || !layout || panelName === "map") return;
  panel.classList.toggle("is-half", Boolean(layout.half));
  panel.classList.toggle("is-top", layout.half && layout.position === "top");
  panel.classList.toggle("is-bottom", layout.half && layout.position !== "top");
  panel.querySelectorAll("[data-ui-half]").forEach(button => {
    button.setAttribute("aria-pressed", String(Boolean(layout.half)));
    button.setAttribute("aria-label", layout.half ? "Expand panel" : "Split panel to half screen");
    button.textContent = layout.half ? "⤢" : "↕";
  });
  panel.querySelectorAll("[data-ui-position]").forEach(button => {
    button.disabled = !layout.half;
    button.setAttribute("aria-label", layout.position === "top" ? "Move panel to bottom half" : "Move panel to top half");
    button.textContent = layout.position === "top" ? "↓" : "↑";
  });
}
function savePanelLayouts() { saveStoredPanelLayouts(localStorage, panelLayouts); }
function applyAllPanelLayouts() {
  const effectiveLayouts = getEffectivePanelLayouts(panelLayouts, activePanels);
  // A half-height Crafting Table cannot fit its fixed controls on short screens.
  // Expand it only as a temporary responsive layout; saved player preferences
  // and the normal Inventory + Workbench split remain unchanged.
  const compactCraftingPanel = activePanels.size === 1
    && activePanels.has("craft")
    && !panelLayouts.craft.halfCustomized
    && window.innerHeight < 680;
  if (compactCraftingPanel) effectiveLayouts.craft.half = false;
  PANEL_NAMES.forEach(name => applyPanelLayout(name, effectiveLayouts[name]));
}
window.addEventListener("resize", applyAllPanelLayouts);
function setPanelHalf(panelName) {
  const layout = panelLayouts[panelName];
  if (!layout) return;
  const isAutoExpandedCraftingPanel = panelName === "craft"
    && activePanels.size === 1
    && activePanels.has("craft")
    && layout.half
    && !layout.halfCustomized
    && window.innerHeight < 680;
  layout.half = isAutoExpandedCraftingPanel ? true : !layout.half;
  layout.halfCustomized = true;
  savePanelLayouts();
  applyAllPanelLayouts();
}
function swapPanelHalf(panelName) {
  const layout = panelLayouts[panelName];
  if (!layout) return;
  const effectiveLayouts = getEffectivePanelLayouts(panelLayouts, activePanels);
  layout.position = effectiveLayouts[panelName].position === "top" ? "bottom" : "top";
  layout.positionCustomized = true;
  const partnerName = panelName === "inventory"
    ? INVENTORY_SPLIT_PARTNERS.find(name => activePanels.has(name))
    : INVENTORY_SPLIT_PARTNERS.includes(panelName) && activePanels.has("inventory")
      ? "inventory"
      : null;
  if (partnerName) {
    panelLayouts[partnerName].position = layout.position === "top" ? "bottom" : "top";
    panelLayouts[partnerName].positionCustomized = true;
  }
  savePanelLayouts();
  applyAllPanelLayouts();
}

function updateWorldItemBadges(node, entry) {
  const timer = node.querySelector(".world-item-timer");
  const stack = node.querySelector(".world-item-stack");
  if (timer) timer.textContent = Math.max(0, Math.ceil((entry.expiresAt - Date.now()) / 1000)) + "s";
  if (stack) { stack.textContent = "x" + entry.stackCount; stack.hidden = entry.stackCount <= 1; }
  else if (entry.stackCount > 1) {
    const badge = document.createElement("span"); badge.className = "world-item-stack"; badge.textContent = "x" + entry.stackCount; node.append(badge);
  }
  node.setAttribute("aria-label", entry.stackCount + " " + (inventoryItems.find(item => item.id === entry.itemId)?.name || entry.itemId) + ", expires in " + Math.max(0, Math.ceil((entry.expiresAt - Date.now()) / 1000)) + " seconds");
}
function renderWorldItem(entry, x, y) {
  const data = inventoryItems.find((item) => item.id === entry.itemId);
  if (!data) return null;
  const node = document.createElement("button");
  node.type = "button"; node.className = "world-item"; node.dataset.worldItemId = String(entry.instanceId);
  const image = document.createElement("img"); image.src = data.image; image.alt = data.name; node.append(image);
  const timer = document.createElement("span"); timer.className = "world-item-timer"; node.append(timer);
  if ((entry.stackCount ?? 1) > 1) { const stack = document.createElement("span"); stack.className = "world-item-stack"; node.append(stack); }
  node.style.left = x + "px"; node.style.top = y + "px";
  updateWorldItemBadges(node, {...entry, stackCount:entry.stackCount??1});
  node.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    if (node.setPointerCapture) node.setPointerCapture(event.pointerId);
    node.classList.remove("is-magnetizing");
    node.style.transition = "none";
    node.style.willChange = "left, top";
    activeWorldDrag = { instanceId: entry.instanceId, node, pointerId: event.pointerId };
    node.classList.add("is-dragging");
  });
  elements.worldItems.append(node); return node;
}
let lastWorldItemPhysicsAt = Date.now();
function getWorldItemPositions() {
  return Object.fromEntries(inventoryState.detached.map(entry => {
    const node = elements.worldItems.querySelector('[data-world-item-id="' + entry.instanceId + '"]');
    return [entry.instanceId, node ? { x: node.offsetLeft + node.offsetWidth / 2, y: node.offsetTop + node.offsetHeight / 2 } : null];
  }).filter(([, position]) => position));
}
function updateWorldItemTimers() {
  const now = Date.now();
  for (const entry of [...inventoryState.detached]) {
    if (entry.expiresAt <= now) inventoryState = expireInventoryItem(inventoryState, entry.instanceId, now);
  }
  let cooledAnyWater = false;
  const transformedWorldItemIds = [];
  inventoryState = { ...inventoryState, detached: inventoryState.detached.map(entry => {
    const cooled = coolPlacedWater(entry, now, currentBiomeId);
    if (cooled !== entry) {
      cooledAnyWater = true;
      transformedWorldItemIds.push(entry.instanceId);
      const node = elements.worldItems.querySelector('[data-world-item-id="' + entry.instanceId + '"]');
      const item = inventoryItems.find(candidate => candidate.id === cooled.itemId);
      if (node && item) {
        const image = node.querySelector("img");
        if (image) { image.src = item.image; image.alt = item.name; }
        node.classList.remove("is-placed-liquid");
        updateWorldItemBadges(node, cooled);
      }
    }
    return cooled;
  }) };

  let collectedByRockHopper = false;
  if (getActiveEquippedArtifactIds(equipmentState, inventoryState.counts).includes("rock_hopper")) {
    const pickupIds = getRockHopperPickupIds(inventoryState.detached, now, {
      transformedIds: transformedWorldItemIds,
      excludedIds: activeWorldDrag ? [activeWorldDrag.instanceId] : [],
    });
    for (const instanceId of pickupIds) {
      const entry = inventoryState.detached.find(candidate => candidate.instanceId === instanceId);
      if (!entry) continue;
      inventoryState = returnInventoryItem(inventoryState, instanceId);
      elements.worldItems.querySelector('[data-world-item-id="' + instanceId + '"]')?.remove();
      if (gameSettings.showDropNotifications) showDropLog({ itemId: entry.itemId, amount: entry.stackCount ?? 1 });
      collectedByRockHopper = true;
    }
  }

  if (cooledAnyWater) showToast("notice", "Water has frozen into Cold Water.");
  if (cooledAnyWater || collectedByRockHopper) {
    if (collectedByRockHopper) {
      renderInventoryCounts();
      if (!elements.inventory.hidden) renderInventory();
    }
    persistGameProgress();
  }

  const elapsed = Math.min(0.5, Math.max(0, (now - lastWorldItemPhysicsAt) / 1000));
  lastWorldItemPhysicsAt = now;
  if (gameSettings.magnetizeWorldItems && elapsed > 0) {
    const positions = getWorldItemPositions();
    const movement = moveWorldItemsTowardMatching(
      inventoryState.detached,
      positions,
      elapsed,
      { excludedIds: activeWorldDrag ? [activeWorldDrag.instanceId] : [], uniqueIds: inventoryState.uniqueIds },
    );
    for (const [instanceId, position] of Object.entries(movement)) {
      const node = elements.worldItems.querySelector('[data-world-item-id="' + instanceId + '"]');
      if (node) {
        node.classList.add("is-magnetizing");
        node.style.left = (position.x - node.offsetWidth / 2) + "px";
        node.style.top = (position.y - node.offsetHeight / 2) + "px";
      }
    }
  }

  const mergeResult = mergeNearbyDetachedItems(
    inventoryState,
    getWorldItemPositions(),
    WORLD_ITEM_MERGE_RADIUS,
    now,
    undefined,
    activeWorldDrag ? [activeWorldDrag.instanceId] : [],
  );
  if (mergeResult.removedIds.length) {
    inventoryState = mergeResult.state;
    for (const instanceId of mergeResult.removedIds) {
      elements.worldItems.querySelector('[data-world-item-id="' + instanceId + '"]')?.remove();
    }
    for (const entry of mergeResult.mergedItems) {
      const node = elements.worldItems.querySelector('[data-world-item-id="' + entry.instanceId + '"]');
      if (node) updateWorldItemBadges(node, entry);
    }
    persistGameProgress();
  }

  for (const entry of [...inventoryState.detached]) {
    const current = inventoryState.detached.find(item => item.instanceId === entry.instanceId);
    const node = elements.worldItems.querySelector('[data-world-item-id="' + entry.instanceId + '"]');
    if (!current) node?.remove();
    else if (node && activeWorldDrag?.instanceId !== entry.instanceId) updateWorldItemBadges(node, current);
  }
}
window.setInterval(updateWorldItemTimers, 250);
window.setInterval(() => updateBuffs(Date.now()), 250);
window.setInterval(() => tryAutoActivateArtifacts(Date.now()), 250);
window.setInterval(() => {
  const refreshed = refreshArtifactAbilityState(artifactAbilityState, Date.now(), getSkillBonuses().artifactUseLimit);
  if (refreshed !== artifactAbilityState) {
    artifactAbilityState = refreshed;
    persistGameProgress();
  }
  renderArtifactHotbarSlots();
}, 1000);
window.setInterval(() => {
  runAutoCraftingArtifacts();
  const now=Date.now(),elapsedSeconds=(now-lastFurnaceTickAt)/1000;
  if(elapsedSeconds<0.25)return;
  lastFurnaceTickAt=now;
  const bonuses=getSkillBonuses();
  const result=advanceFurnace(furnaceState,inventoryState,elapsedSeconds,{common:bonuses.furnaceCycleReduction,alloy:bonuses.alloyTimeReduction,fuelBonusSeconds:bonuses.extraFuelSeconds});
  if(!result.changed)return;
  furnaceState=result.furnaceState;
  inventoryState=result.inventoryState;
  if(result.completed.length)showSmeltToast(result.completed.map(entry=>({...entry,image:inventoryItems.find(item=>item.id===entry.itemId)?.image||""})));
  renderInventoryCounts();
  if(activeWorkbenchPage==="furnace"&&activePanels.has("furnace"))renderFurnace();
  persistGameProgress();
},250);


function renderInventoryCounts() {
  elements.inventoryContent.querySelectorAll(".inventory-slot").forEach((slot) => {
    const count = getInventoryCount(inventoryState, slot.dataset.itemId);
    const counter = slot.querySelector(".item-count");
    if (counter) counter.textContent = formatItemCount(count);
    const dropButton = slot.querySelector(".inventory-item-button");
    if (dropButton) dropButton.disabled = !canUseInventoryAction(inventoryItems.find(item => item.id === slot.dataset.itemId));
    const equippedSlots = equipmentState[getEquipmentSlot(inventoryItems.find(item=>item.id===slot.dataset.itemId))] || [];
    const equipped = equippedSlots.includes(slot.dataset.itemId);
    slot.classList.toggle("is-equipped", equipped);
    let marker = slot.querySelector(".equipped-marker");
    if (equipped && !marker) { marker=document.createElement("span"); marker.className="equipped-marker"; marker.textContent="E"; slot.append(marker); }
    if (!equipped) marker?.remove();
  });
  renderItemHotbarSlots();
  persistGameProgress();
}

function returnWorldItem(instanceId, node) {
  inventoryState = returnInventoryItem(inventoryState, instanceId);
  node?.remove();
  renderInventoryCounts();
  if (!elements.inventory.hidden) renderInventory();
}

function ejectInventoryItem(itemId, slot) {
  const item = inventoryItems.find(entry => entry.id === itemId);
  if (
    !hasAnyItemTag(item,["Item","Liquid"]) ||
    selectedInventoryAction !== "drop" ||
    !item
  ) {
    showToast("danger", "Drop mode is only available in the Item category.");
    return;
  }
  const result = takeInventoryItem(inventoryState, itemId);
  if (!result.detachedItem) {
    showToast("warning", "The ground is full. Pick up dropped items before dropping more.");
    return;
  }
  inventoryState = result.state;

  const droppedItem = inventoryItems.find(item => item.id === itemId);
  const equipmentSlot = getEquipmentSlot(droppedItem);
  if (equipmentSlot && equipmentState[equipmentSlot]?.includes(itemId)) {
    equipmentState = {
      ...equipmentState,
      [equipmentSlot]: equipmentState[equipmentSlot].map(equippedId => equippedId === itemId ? null : equippedId),
    };
    renderEquipmentHotbarSlots();
    renderDamageStats();
    if (activePanels.has("gear")) renderGear();
  }

  const rect = slot.getBoundingClientRect();
  const angle = Math.random() * Math.PI * 2;
  const distance = 80 + Math.random() * 90;
  const margin = 30;
  const x = Math.min(window.innerWidth - margin, Math.max(margin,
    rect.left + rect.width / 2 + Math.cos(angle) * distance));
  const y = Math.min(window.innerHeight - 100, Math.max(70,
    rect.top + rect.height / 2 + Math.sin(angle) * distance));

  renderWorldItem(result.detachedItem, x, y);
  renderInventoryCounts();
}

function ejectItemHotbarItem(slotIndex, slotButton) {
  const itemId = itemHotbarState[slotIndex];
  const item = inventoryItems.find(entry => entry.id === itemId);
  if (!item || !isItemHotbarItem(item) || getInventoryCount(inventoryState, itemId) < 1) return;
  const result = takeInventoryItem(inventoryState, itemId);
  if (!result.detachedItem) {
    showToast("warning", "The ground is full. Pick up dropped items before using the Item Hotbar.");
    return;
  }
  inventoryState = result.state;
  const rect = slotButton.getBoundingClientRect();
  const angle = Math.random() * Math.PI * 2;
  const distance = 76 + Math.random() * 90;
  const x = Math.min(window.innerWidth - 30, Math.max(30, rect.left + rect.width / 2 + Math.cos(angle) * distance));
  const y = Math.min(window.innerHeight - 100, Math.max(70, rect.top + rect.height / 2 + Math.sin(angle) * distance));
  renderWorldItem(result.detachedItem, x, y);
  renderInventoryCounts();
  if (!elements.inventory.hidden) renderInventory();
}

function consumeHotbarLiquidItem(itemId) {
  const count = getInventoryCount(inventoryState, itemId);
  if (count < 1) return false;
  inventoryState = {
    ...inventoryState,
    counts: { ...inventoryState.counts, [itemId]: count - 1 },
  };
  return true;
}

function reactHotbarLiquidWithSlag(itemId) {
  const reaction = reactWaterWithSlag(state, itemId, currentBiomeId);
  if (!reaction.reacted) return false;
  if (!consumeHotbarLiquidItem(itemId)) return false;
  state = reaction.state;
  render();
  renderInventoryCounts();
  if (!elements.inventory.hidden) renderInventory();
  if (activePanels.has("gear")) renderGear();
  elements.helper.textContent = "Water reacted with Slag. The block became Obsidian.";
  showToast("notice", "Water reacted with Slag and formed Obsidian.");
  persistGameProgress();
  return true;
}

function useColdWaterFromItemHotbar() {
  if (getInventoryCount(inventoryState, "cold_water") < 1) return false;
  const cooled = coolHotPenaltyWithColdWater(buffState, furnaceState, currentBiomeId);
  if (cooled.success) {
    consumeHotbarLiquidItem("cold_water");
    buffState = cooled.state;
    renderBuffUI();
    renderInventoryCounts();
    if (!elements.inventory.hidden) renderInventory();
    persistGameProgress();
    showToast("notice", "Cold Water reduced the Hot penalty by " + cooled.reducedPercent + "%.");
    return true;
  }
  if (reactHotbarLiquidWithSlag("cold_water")) return true;
  showToast("warning", "There is no Hot penalty or Slag reaction to use Cold Water on.");
  return false;
}

function useWaterFromItemHotbar() {
  if (getInventoryCount(inventoryState, "water") < 1) return false;
  if (reactHotbarLiquidWithSlag("water")) return true;

  const stage = document.querySelector(".block-stage");
  const rect = stage?.getBoundingClientRect();
  if (!rect) return false;
  const bounds = state?.waterPuddle === true && !elements.waterPuddle?.hidden
    ? getLiquidSourceCoverageBounds(
      (elements.waterPuddle.parentElement || stage).getBoundingClientRect(),
      gameSettings.liquidSourceHeight,
      gameSettings.liquidSourceOffset,
    )
    : null;
  const x = bounds ? (bounds.left + bounds.right) / 2 : rect.left + rect.width / 2;
  const y = bounds ? (bounds.top + bounds.bottom) / 2 : rect.bottom - rect.height * 0.24;

  const result = takeInventoryItem(inventoryState, "water");
  if (!result.detachedItem) return false;
  const placedItem = { ...result.detachedItem, placedAt: Date.now(), placedBiomeId: currentBiomeId };
  inventoryState = {
    ...result.state,
    detached: result.state.detached.map(entry => entry.instanceId === placedItem.instanceId ? placedItem : entry),
  };
  const node = renderWorldItem(placedItem, x, y);
  if (!node) {
    inventoryState = returnInventoryItem(inventoryState, placedItem.instanceId);
    renderInventoryCounts();
    return false;
  }
  renderInventoryCounts();
  if (!elements.inventory.hidden) renderInventory();
  if (activePanels.has("gear")) renderGear();
  elements.helper.textContent = currentBiomeId === "tundra"
    ? "Water was placed on the current block and will become Cold Water after 10 seconds."
    : "Water was placed on the current block.";
  persistGameProgress();
  return true;
}

function useItemHotbarItem(itemId) {
  const item = inventoryItems.find(entry => entry.id === itemId);
  if (!item || !isItemHotbarItem(item) || getInventoryCount(inventoryState, itemId) < 1) return false;
  if (itemId === "cold_water") return useColdWaterFromItemHotbar();
  if (itemId === "water") return useWaterFromItemHotbar();
  const action = ITEM_HOTBAR_USE_ACTIONS.get(itemId);
  if (typeof action !== "function") return false;
  action(item);
  return true;
}

function queueItemHotbarTap(slotIndex, slotButton) {
  const itemId = itemHotbarState[slotIndex];
  if (!itemId || getInventoryCount(inventoryState, itemId) < 1) return;

  const now = Date.now();
  const pending = pendingItemHotbarTap;
  if (pending
    && pending.slotIndex === slotIndex
    && pending.itemId === itemId
    && now - pending.startedAt <= ITEM_HOTBAR_DOUBLE_TAP_MS) {
    window.clearTimeout(pending.timer);
    pendingItemHotbarTap = null;
    ejectItemHotbarItem(slotIndex, slotButton);
    return;
  }

  if (pending) {
    window.clearTimeout(pending.timer);
    if (itemHotbarState[pending.slotIndex] === pending.itemId) useItemHotbarItem(pending.itemId);
    pendingItemHotbarTap = null;
  }

  const nextPending = { slotIndex, itemId, startedAt: now, timer: null };
  nextPending.timer = window.setTimeout(() => {
    if (pendingItemHotbarTap === nextPending) pendingItemHotbarTap = null;
    if (itemHotbarState[slotIndex] === itemId) useItemHotbarItem(itemId);
  }, ITEM_HOTBAR_DOUBLE_TAP_MS);
  pendingItemHotbarTap = nextPending;
}

function render() {
  const { block, hp } = state;
  document.body.dataset.biome = currentBiomeId;
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = currentBiomeId === "tundra" ? "#172b3a" : ["cave", "lava_fields"].includes(currentBiomeId) ? "#292929" : currentBiomeId === "deep_caverns" ? "#252c33" : currentBiomeId === "desert" ? "#d58a4f" : currentBiomeId === "ocean" ? "#104b56" : currentBiomeId === "jungle" ? "#163b30" : "#18251f";
  const damageTaken = block.maxHp - hp;
  const stage = Math.min(9, Math.floor((damageTaken / block.maxHp) * 10));
  if (burningBlockId && burningBlockId !== block.id) burningBlockId = null;
  document.querySelector(".block-stage")?.classList.toggle("is-burning", burningBlockId === block.id);
  elements.image.src = block.image;
  elements.image.alt = block.name;
  elements.name.textContent = block.name;
  elements.hp.textContent = formatHp(hp);
  elements.maxHp.textContent = formatHp(block.maxHp);
  elements.fill.style.width = String((hp / block.maxHp) * 100) + "%";
  elements.progress.setAttribute("aria-valuemax", String(block.maxHp));
  elements.progress.setAttribute("aria-valuenow", String(hp));
  elements.damage.hidden = hp === block.maxHp || !gameSettings.showDamageOverlay;
  if (!elements.damage.hidden) {
    elements.damage.src = "./sprites/environment/destroy_stage_" + stage + ".png";
  }
  const hasLiquidSource = state.waterPuddle === true;
  const sourcePercent = Number.isFinite(state.waterSourcePercent) ? state.waterSourcePercent : 0;
  const liquidProtected = hasLiquidSource && gameSettings.protectLiquidSources === true && sourcePercent !== 101;
  elements.liquidSourcePercent.hidden = !hasLiquidSource;
  elements.liquidSourcePercent.textContent = hasLiquidSource ? sourcePercent + "%" : "";
  elements.liquidSourcePercent.setAttribute("aria-label", hasLiquidSource ? "Liquid source remaining: " + sourcePercent + " percent" : "");
  elements.liquidSourcePercent.classList.toggle("is-unlimited", sourcePercent === 101);
  elements.button.disabled = liquidProtected;
  elements.button.classList.toggle("is-liquid-protected", liquidProtected);
  elements.button.setAttribute("aria-label", liquidProtected
    ? "Mining disabled. A liquid source is protected on this block."
    : "Mine " + block.name + ". " + hp + " of " + block.maxHp + " HP remaining.");
  elements.waterPuddle.hidden = !hasLiquidSource;
  elements.waterPuddle.style.setProperty("--liquid-source-height", getLiquidSourceDisplayHeight(gameSettings.liquidSourceHeight, Number.isFinite(state.waterSourcePercent) ? state.waterSourcePercent : 0) + "%");
  elements.waterPuddle.style.setProperty("--liquid-source-offset", gameSettings.liquidSourceOffset + "%");
  elements.waterPuddle.dataset.liquidType = state.waterPuddleType || "water";
  elements.waterPuddle.classList.toggle("is-cold", state.waterPuddleType === "cold_water");
  elements.waterPuddle.setAttribute("aria-label", state.waterPuddleType === "cold_water" ? "Cold Water source" : state.waterPuddleType === "seawater" ? "Seawater source" : state.waterPuddleType === "slag" ? "Slag source" : "Water source");
  if (liquidProtected) {
    elements.helper.textContent = "Liquid source protected. Turn off Preserve Liquid Sources in More to mine this block.";
  } else if (elements.helper.dataset.liquidProtectionHint === "true") {
    elements.helper.textContent = "";
  }
  elements.helper.dataset.liquidProtectionHint = String(liquidProtected);
  const currentBiome = getBiomeById(currentBiomeId);
  const currentSubbiome = currentSubbiomeId ? getSubbiomeById(currentSubbiomeId) : null;
  elements.currentBiomeLabel.textContent = currentSubbiome
    ? currentSubbiome.name.toUpperCase() + " SUBBIOME"
    : (currentBiome?.name || "Unknown").toUpperCase() + " BIOME";
  renderBuffUI();
  renderDamageStats();
  renderEquipmentHotbarSlots();
  if (WORKBENCH_PANEL_NAMES.some(name => activePanels.has(name))) renderWorkbench();
  persistGameProgress();
}

function renderSkillUpgradeProgress(node, level) {
  const maxLevel = node.maxLevel;
  const progressLevel = Math.max(0, Math.min(maxLevel, level));
  const isActSplit = Array.isArray(node.actRanks) && node.actRanks.length === 4;
  let segments = "";

  if (isActSplit) {
    let remaining = progressLevel;
    segments = node.actRanks.map((actRank, index) => {
      const actLevel = Math.min(actRank, Math.max(0, remaining));
      remaining -= actLevel;
      const fill = actRank > 0 ? actLevel / actRank * 100 : 0;
      return '<span class="upgrade-progress-segment" data-act="' + (index + 1)
        + '" data-act-level="' + actLevel + '" data-act-cap="' + actRank
        + '" style="--act-ranks:' + actRank + '" title="Act ' + (index + 1)
        + ': ' + actLevel + ' / ' + actRank + '"><span style="width:' + fill + '%"></span></span>';
    }).join("");
  } else {
    const fill = maxLevel > 0 ? progressLevel / maxLevel * 100 : 0;
    segments = '<span class="upgrade-progress-fill" style="width:' + fill + '%"></span>';
  }

  return '<span class="upgrade-progress" role="progressbar" aria-label="' + node.name
    + ' upgrade progress" aria-valuemin="0" aria-valuemax="' + maxLevel
    + '" aria-valuenow="' + progressLevel + '" aria-valuetext="Rank ' + progressLevel
    + ' of ' + maxLevel + '"><span class="upgrade-progress-track'
    + (isActSplit ? ' is-act-split' : '') + '">' + segments + '</span></span>';
}

function renderSkillTree() {
  const unlockedAct=getCurrentSkillTreeAct();
  const totalRanks=SKILL_TREE_BRANCHES.reduce((sum,category)=>sum+category.nodes.reduce((n,node)=>n+getSkillNodeLevel(skillTreeState,node.id),0),0);
  const totalMax=SKILL_TREE_BRANCHES.reduce((sum,category)=>sum+category.nodes.reduce((n,node)=>n+node.maxLevel,0),0);
  const category=SKILL_TREE_BRANCHES.find(entry=>entry.id===activeSkillBranchId);
  const resetPreview=getSkillResetPreview(skillTreeState,skillTreePoints);
  const recoveryPreview=getSkillPointRecoveryPreview(skillPointSources,skillTreePoints,skillTreeState,getSkillPointRecoveryProgression());
  const canRecalculate=resetPreview.canReset||recoveryPreview.canRestore;
  const wallet='<div class="skill-tree-wallet-actions"><button class="skill-point-wallet" type="button" data-skill-points-open aria-haspopup="dialog" aria-controls="skill-points-overlay"><span>AVAILABLE SP</span><strong>'+formatItemCount(skillTreePoints)+'</strong></button><button class="skill-tree-reset-button" type="button" data-skill-tree-reset aria-haspopup="dialog" aria-controls="skill-tree-reset-overlay"'+(canRecalculate?'':' disabled')+'>↻ Restore &amp; Recalculate SP</button></div>';
  if(!category){
    elements.inventoryContent.innerHTML='<section class="skill-tree-view upgrade-center"><div class="skill-tree-topline"><div><p class="eyebrow">PLAYER PROGRESSION</p><h3>Upgrade Center</h3><p class="skill-tree-intro">Choose an upgrade category. Each option shows its current rank, effect and SP cost.</p></div>'+wallet+'</div><div class="upgrade-summary"><strong>'+totalRanks+' / '+totalMax+'</strong><span>Upgrade ranks purchased</span><small>Prestige '+prestigeLevel+' / '+MAX_PRESTIGE_LEVEL+'</small></div><div class="upgrade-category-grid">'+SKILL_TREE_BRANCHES.map(entry=>'<button class="upgrade-category-tab" type="button" data-skill-branch="'+entry.id+'" style="--branch-color:'+entry.color+'"><span class="skill-branch-symbol">'+entry.symbol+'</span><span><strong>'+entry.id+' · '+entry.name+'</strong><small>'+entry.subtitle+'</small></span><b>'+entry.nodes.filter(node=>getSkillNodeLevel(skillTreeState,node.id)>0).length+'/'+entry.nodes.length+'</b></button>').join("")+'</div><p class="skill-tree-footnote">Reset all ranks at any time to refund invested SP. Source totals are preserved and recalculated.</p></section>';
    return;
  }
  elements.inventoryContent.innerHTML='<section class="skill-tree-view upgrade-center" style="--branch-color:'+category.color+'"><div class="skill-tree-topline"><div><button class="skill-back-button" type="button" data-skill-back>← Categories</button><p class="eyebrow">UPGRADE CATEGORY '+category.id+'</p><h3>'+category.name+'</h3><p class="skill-tree-intro">'+category.subtitle+'</p></div>'+wallet+'</div><div class="upgrade-card-list">'+category.nodes.map(node=>{
    const level=getSkillNodeLevel(skillTreeState,node.id),availability=getSkillUpgradeAvailability(skillTreeState,skillTreePoints,node.id,unlockedAct);
    const state=level>=node.maxLevel?"MAX":!node.enabled?"DISABLED":availability.reason==="prerequisite"?"LOCKED":availability.reason==="act-locked"?"ACT "+availability.requiredAct+" REQUIRED":availability.canUpgrade?"AVAILABLE":"NEED SP";
    const actBreakdown=node.actRanks?'<small class="upgrade-act-split">'+node.actRanks.map((r,index)=>'Act '+(index+1)+': '+r).join(' · ')+'</small>':'';
    const progress=renderSkillUpgradeProgress(node,level);
    return '<button class="upgrade-card '+(state==="DISABLED"?"is-disabled":state==="LOCKED"||availability.reason==="act-locked"?"is-locked":level>0?"is-purchased":"")+'" type="button" data-skill-node-open="'+node.id+'"><span class="upgrade-card-icon">'+node.icon+'</span><span class="upgrade-card-main"><strong>'+node.name+'</strong><small>'+node.description+'</small><em>'+node.effectLabel+'</em>'+progress+actBreakdown+'</span><span class="upgrade-card-meta"><b>'+level+'/'+node.maxLevel+'</b><small>'+state+'</small><small>'+(availability.cost?availability.cost+' SP':'—')+'</small></span></button>';
  }).join("")+'</div></section>';
}
function renderSkillDetails() {
  const found=SKILL_TREE_BRANCHES.flatMap(category=>category.nodes.map(node=>({category,node}))).find(entry=>entry.node.id===activeSkillDetailNodeId);
  if(!found)return;
  const unlockedAct=getCurrentSkillTreeAct();
  const {category,node}=found,level=getSkillNodeLevel(skillTreeState,node.id),availability=getSkillUpgradeAvailability(skillTreeState,skillTreePoints,node.id,unlockedAct);
  const availableMaxLevel=getSkillNodeAvailableMaxLevel(node,unlockedAct);
  elements.skillInfoIcon.textContent=node.icon||"✧";
  elements.skillInfoName.textContent=node.name;
  elements.skillInfoDescription.textContent=node.description;
  elements.skillInfoBranch.textContent=category.id+" · "+category.name;
  elements.skillInfoLevel.textContent="Rank "+level+" / "+node.maxLevel+(node.actRanks?" · Act cap "+availableMaxLevel:"");
  elements.skillInfoProgressLabel.textContent=level+" / "+node.maxLevel;
  elements.skillInfoProgress.style.width=(level/node.maxLevel*100)+"%";
  elements.skillInfoProgressTrack.setAttribute("aria-valuenow",String(level));
  elements.skillInfoProgressTrack.setAttribute("aria-valuemax",String(node.maxLevel));
  elements.skillInfoEffect.textContent=node.effectLabel;
  elements.skillInfoTotalEffect.textContent=getSkillNodeTotalEffect(node,level,prestigeLevel,skillTreeState);
  elements.skillInfoLatest.textContent=level>0?getSkillNodeTotalEffect(node,level,prestigeLevel,skillTreeState):"No upgrade applied";
  elements.skillInfoNextCost.textContent=availability.canUpgrade?"Next rank cost: "+availability.cost+" SP":availability.reason==="disabled"?"This upgrade is disabled for now.":availability.reason==="max-level"?"Maximum rank reached.":availability.reason==="prerequisite"?"Requires "+(SKILL_TREE_BRANCHES.flatMap(item=>item.nodes).find(item=>item.id===node.prerequisite)?.name||"the previous upgrade")+" at maximum rank.":availability.reason==="act-locked"?"Reach Act "+availability.requiredAct+" to unlock the next rank.":"Need "+availability.cost+" SP for the next rank.";
  elements.skillInfoUpgrade.disabled=!availability.canUpgrade;
  elements.skillInfoUpgrade.textContent=availability.canUpgrade?"Upgrade · "+availability.cost+" SP":availability.reason==="disabled"?"Disabled":availability.reason==="max-level"?"Max Rank":availability.reason==="prerequisite"?"Locked":availability.reason==="act-locked"?"Act "+availability.requiredAct+" Required":"Need "+availability.cost+" SP";
  const resetPreview=getSkillNodeResetPreview(skillTreeState,skillTreePoints,node.id);
  elements.skillInfoReset.hidden=level<=0;
  elements.skillInfoReset.disabled=level<=0;
  elements.skillInfoReset.title=resetPreview.reason==="dependent-upgrades"?"Reset dependent upgrades first":"Reset this upgrade";
  elements.skillResetConfirm.hidden=!skillResetConfirmationOpen||!resetPreview.canReset;
  if(!elements.skillResetConfirm.hidden){
    elements.skillResetMessage.textContent="Reset "+node.name+" from Rank "+level+" to Rank 0 and refund "+formatItemCount(resetPreview.refundedPoints)+" SP? Other upgrades and lifetime Skill Point sources will remain unchanged.";
  }
}
function openSkillDetails(nodeId) {
  if (!SKILL_TREE_BRANCHES.some(branch => branch.nodes.some(node => node.id === nodeId))) return;
  activeSkillDetailNodeId = nodeId;
  skillResetConfirmationOpen = false;
  renderSkillDetails();
  elements.skillInfoOverlay.hidden = false;
  elements.skillInfoOverlay.setAttribute("aria-hidden", "false");
  elements.skillInfoCard.focus();
}
function closeSkillDetails() {
  elements.skillInfoOverlay.hidden = true;
  elements.skillInfoOverlay.setAttribute("aria-hidden", "true");
  skillResetConfirmationOpen = false;
  const previousNodeId = activeSkillDetailNodeId;
  activeSkillDetailNodeId = null;
  if (previousNodeId) elements.inventoryContent.querySelector('[data-skill-node-open="' + previousNodeId + '"]')?.focus();
}
function upgradeActiveSkill() {
  if (!activeSkillDetailNodeId) return;
  const upgradingNodeId = activeSkillDetailNodeId;
  const result = upgradeSkill(skillTreeState, skillTreePoints, upgradingNodeId, getCurrentSkillTreeAct());
  if (!result.success) {
    showToast("warning", result.reason === "disabled" ? "This upgrade is currently disabled."
      : result.reason === "not-enough-points" ? "Not enough Skill Points."
      : result.reason === "act-locked" ? "Reach Act " + getCurrentSkillTreeAct() + " progression to unlock the next rank."
      : "Unlock the previous tier first.");
    renderSkillDetails();
    return;
  }
  const previousSkillTreeState = skillTreeState;
  skillTreeState = result.skillTreeState;
  skillTreePoints = result.skillTreePoints;
  let restoredPrestigePoints = 0;
  let restoredContentCompensationPoints = 0;
  if (upgradingNodeId === "b_extra_prestige_sp") {
    const recovery = restoreMissingPrestigeSkillPoints(skillPointSources, skillTreePoints, skillTreeState, getSkillPointRecoveryProgression());
    if (!recovery.reason) {
      skillTreePoints = recovery.skillTreePoints;
      skillPointSources = recovery.skillPointSources;
      contentCompensationClaims = recovery.contentCompensationClaims;
      restoredPrestigePoints = recovery.restoredPrestigePoints;
      restoredContentCompensationPoints = recovery.restoredContentCompensationPoints;
    }
  }
  if (upgradingNodeId === "c_auto_craft_artifact") {
    gameSettings = saveSettings(localStorage, {...gameSettings,autoCraftingArtifact:true});
  }
  refreshSkillTreeEffects(previousSkillTreeState);
  persistGameProgress();
  renderSkillTree();
  renderSkillDetails();
  const restoredMessages = [];
  if (restoredPrestigePoints > 0) restoredMessages.push("+" + formatItemCount(restoredPrestigePoints) + " Prestige SP");
  if (restoredContentCompensationPoints > 0) restoredMessages.push("+" + formatItemCount(restoredContentCompensationPoints) + " Content Compensation SP");
  showToast("notice", "Skill upgraded to level " + result.level + "." + (restoredMessages.length ? " Restored " + restoredMessages.join(" and ") + "." : ""));
}
function openActiveSkillResetConfirmation() {
  if (!activeSkillDetailNodeId) return;
  const preview = getSkillNodeResetPreview(skillTreeState, skillTreePoints, activeSkillDetailNodeId);
  if (!preview.canReset) {
    if (preview.reason === "dependent-upgrades") {
      const names = preview.dependentNodeIds.map(id =>
        SKILL_TREE_BRANCHES.flatMap(branch => branch.nodes).find(node => node.id === id)?.name || id
      );
      showToast("warning", "Reset dependent upgrades first: " + names.join(", ") + ".");
    } else if (preview.reason === "points-overflow") {
      showToast("warning", "SP total exceeds the safe calculation limit.");
    } else {
      showToast("warning", "This upgrade has no purchased ranks to reset.");
    }
    return;
  }
  skillResetConfirmationOpen = true;
  renderSkillDetails();
  elements.skillResetCancelButton.focus();
}

function confirmActiveSkillReset() {
  if (!activeSkillDetailNodeId || !skillResetConfirmationOpen) return;
  const activeNode = SKILL_TREE_BRANCHES.flatMap(branch => branch.nodes)
    .find(node => node.id === activeSkillDetailNodeId);
  const result = refundSkillNodePoints(skillTreeState, skillTreePoints, activeSkillDetailNodeId);
  if (!result.success) {
    skillResetConfirmationOpen = false;
    renderSkillDetails();
    showToast("warning", result.reason === "dependent-upgrades"
      ? "Reset dependent upgrades first."
      : result.reason === "points-overflow"
        ? "SP total exceeds the safe calculation limit."
        : "This upgrade can no longer be reset.");
    return;
  }

  const previousSkillTreeState = skillTreeState;
  skillTreeState = result.skillTreeState;
  skillTreePoints = result.skillTreePoints;
  skillResetConfirmationOpen = false;
  refreshSkillTreeEffects(previousSkillTreeState);
  renderSkillTree();
  renderSkillDetails();
  renderSkillPointsDetails();
  persistGameProgress({ flush:true });
  showToast("notice", (activeNode?.name || "Upgrade") + " reset. Refunded "
    + formatItemCount(result.refundedPoints) + " SP; other upgrades and lifetime SP sources were preserved.");
}

function openSkillTreeResetConfirmation() {
  const preview = getSkillResetPreview(skillTreeState, skillTreePoints);
  const recoveryPreview = getSkillPointRecoveryPreview(skillPointSources, skillTreePoints, skillTreeState, getSkillPointRecoveryProgression());
  if (!preview.canReset && !recoveryPreview.canRestore) {
    showToast("warning", preview.reason === "points-overflow" || recoveryPreview.reason === "points-overflow"
      ? "SP total exceeds the safe calculation limit."
      : "There are no Skill Tree upgrades to reset and no missing SP to restore.");
    return;
  }
  document.querySelector("#skill-tree-reset-ranks").textContent = formatItemCount(preview.totalRanks);
  document.querySelector("#skill-tree-reset-invested").textContent = formatItemCount(preview.investedPoints) + " SP";
  document.querySelector("#skill-tree-reset-refund").textContent = formatItemCount(preview.refundedPoints) + " SP";
  document.querySelector("#skill-tree-reset-recovery").textContent = formatItemCount(recoveryPreview.missingPrestigePoints) + " SP";
  document.querySelector("#skill-tree-reset-content").textContent = formatItemCount(recoveryPreview.missingContentCompensationPoints) + " SP";
  document.querySelector("#skill-tree-reset-result").textContent = formatItemCount(recoveryPreview.resultingSkillPointsAfterReset) + " SP";
  const overlay = document.querySelector("#skill-tree-reset-overlay");
  overlay.hidden = false;
  overlay.setAttribute("aria-hidden", "false");
  document.querySelector("#skill-tree-reset-confirm").focus();
}
function closeSkillTreeResetConfirmation() {
  const overlay = document.querySelector("#skill-tree-reset-overlay");
  overlay.hidden = true;
  overlay.setAttribute("aria-hidden", "true");
}
function performSkillTreeReset() {
  const preview = getSkillResetPreview(skillTreeState, skillTreePoints);
  const recoveryPreview = getSkillPointRecoveryPreview(skillPointSources, skillTreePoints, skillTreeState, getSkillPointRecoveryProgression());
  const shouldResetTree = preview.canReset;
  if ((!shouldResetTree && !recoveryPreview.canRestore) || recoveryPreview.reason === "points-overflow") {
    closeSkillTreeResetConfirmation();
    showToast("warning", recoveryPreview.reason === "points-overflow" || preview.reason === "points-overflow"
      ? "SP total exceeds the safe calculation limit."
      : "There are no Skill Tree upgrades to reset and no missing SP to restore.");
    return;
  }

  // Recover against the current tree before resetting it. In particular, an
  // owned Extra SP From Prestige rank must still count toward historical
  // rewards even though this action removes that rank afterward.
  const recovery = restoreMissingPrestigeSkillPoints(
    skillPointSources,
    skillTreePoints,
    skillTreeState,
    getSkillPointRecoveryProgression(),
  );
  if (recovery.reason) {
    closeSkillTreeResetConfirmation();
    showToast("warning", "SP total exceeds the safe calculation limit.");
    return;
  }

  const previousSkillTreeState = skillTreeState;
  const resetResult = shouldResetTree
    ? refundAllSkillPoints(skillTreeState, recovery.skillTreePoints)
    : null;
  if (shouldResetTree && !resetResult.success) {
    closeSkillTreeResetConfirmation();
    showToast("warning", resetResult.reason === "points-overflow"
      ? "SP total exceeds the safe calculation limit."
      : "The Skill Tree could not be reset.");
    return;
  }

  skillTreeState = shouldResetTree ? resetResult.skillTreeState : skillTreeState;
  skillTreePoints = shouldResetTree ? resetResult.skillTreePoints : recovery.skillTreePoints;
  skillPointSources = recovery.skillPointSources;
  contentCompensationClaims = recovery.contentCompensationClaims;
  closeSkillTreeResetConfirmation();
  if (shouldResetTree) refreshSkillTreeEffects(previousSkillTreeState);
  renderSkillTree();
  renderSkillPointsDetails();
  if (!elements.skillInfoOverlay.hidden) renderSkillDetails();
  persistGameProgress({ flush: true });
  const refundedPoints = shouldResetTree ? resetResult.refundedPoints : 0;
  const actionParts = [];
  if (shouldResetTree) actionParts.push("refunded " + formatItemCount(refundedPoints) + " invested SP");
  if (recovery.restoredPrestigePoints > 0) actionParts.push("restored " + formatItemCount(recovery.restoredPrestigePoints) + " missing Prestige SP");
  if (recovery.restoredContentCompensationPoints > 0) actionParts.push("restored " + formatItemCount(recovery.restoredContentCompensationPoints) + " Content Compensation SP");
  showToast("notice", actionParts.length
    ? "SP recalculated: " + actionParts.join(" and ") + "."
    : "SP recalculated. No missing SP shortfalls were found.");
}

function renderInventory() {
  const allowedActions = getInventoryActions();
  if (!allowedActions.includes(selectedInventoryAction)) {
    selectedInventoryAction = allowedActions[0] || "info";
    persistInventoryUiState();
  }
  const categoryIndex = Math.max(0, INVENTORY_CATEGORIES.findIndex(category => category.id === activeCategory));
  const activeCategoryData = INVENTORY_CATEGORIES[categoryIndex] || INVENTORY_CATEGORIES[0];
  const categoryPosition = "[" + (categoryIndex + 1) + "/" + INVENTORY_CATEGORIES.length + "]";
  elements.inventoryCategoryLabel.textContent = activeCategoryData.label + " " + categoryPosition;
  elements.inventoryCategoryLabel.setAttribute("aria-label", activeCategoryData.label + ", category " + (categoryIndex + 1) + " of " + INVENTORY_CATEGORIES.length);
  elements.inventoryPageMenuButtons.forEach(button => {
    const isActive = button.dataset.inventoryCategory === activeCategory;
    button.classList.toggle("is-active", isActive);
    if (isActive) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });

  const hideClickMode = activeCategory === "skill_tree";
  elements.inventoryModeControl.hidden = hideClickMode;
  elements.inventoryNavigation.classList.toggle("is-without-mode", hideClickMode);
  const currentModeIndex = allowedActions.indexOf(selectedInventoryAction);
  elements.inventoryModeIndicators.replaceChildren(...allowedActions.map((action, index) => {
    const indicator = document.createElement("span");
    indicator.className = "inventory-mode-indicator" + (index === currentModeIndex ? " is-active" : "");
    indicator.textContent = "›";
    indicator.setAttribute("aria-hidden", "true");
    indicator.dataset.clickMode = action;
    return indicator;
  }));
  if (!hideClickMode) {
    const clickModeLabel = "Click Mode: " + getInventoryActionTitle(selectedInventoryAction);
    elements.inventoryClickModeButton.textContent = clickModeLabel;
    elements.inventoryClickModeButton.setAttribute("aria-label", clickModeLabel + ", option " + (currentModeIndex + 1) + " of " + allowedActions.length);
    elements.inventoryClickModeButton.setAttribute("aria-pressed", String(selectedInventoryAction !== allowedActions[0]));
    elements.inventoryClickModeButton.dataset.clickMode = selectedInventoryAction;
    elements.inventoryModeIndicators.setAttribute("aria-label", "Click Mode " + (currentModeIndex + 1) + " of " + allowedActions.length);
  }

  if (activeCategory === "skill_tree") {
    renderSkillTree();
    return;
  }

  if (activeCategory === "artifact") {
    const visibleArtifacts = sortArtifactInventoryItems(
      INVENTORY_ITEMS.filter(item => hasItemTag(item,"Artifact") &&
        (!gameSettings.hideLockedBiomeItems || unlockedBiomeIds.has(item.biomeId) || gameSettings.alwaysShowArtifacts)),
      RECIPES.artifact,
      BIOMES.map(biome => biome.id),
    );
    const rows = chunkItems(visibleArtifacts, 9).map(row =>
      '<div class="item-row">' + row.map(item => {
        const equipped = (equipmentState.artifact || []).includes(item.id);
        return '<div class="inventory-slot' + (equipped ? ' is-equipped' : '') + '" data-item-id="' + item.id + '">' +
          renderInventoryItemButton(item, "Crafted") +
          (equipped ? '<span class="equipped-marker" aria-label="Equipped">E</span>' : '') +
          '</div>';
      }).join("") + '</div>'
    ).join("");
    elements.inventoryContent.innerHTML = '<section class="inventory-section artifact-inventory"><h3>Artifact</h3>' +
      (rows || '<p class="empty-inventory">No artifacts available yet</p>') + '</section>';
    return;
  }

  const isItemPage = activeCategory === "item";
  const relevantItems = INVENTORY_ITEMS.filter(item => isItemPage
    ? hasAnyItemTag(item,["Item","Liquid"])
    : hasAnyItemTag(item,["Tool","Sword"]));
  const itemSlot = item => {
    const slot = getEquipmentSlot(item);
    const equipped = slot && (equipmentState[slot] || []).includes(item.id);
    return '<div class="inventory-slot' + (equipped ? ' is-equipped' : '') + '" data-item-id="' + item.id + '">' +
      renderInventoryItemButton(item, isItemPage ? (hasItemTag(item,"Crafted") ? "Crafted" : "Natural") : (hasItemTag(item,"Sword") ? "Sword" : "Tool")) +
      (equipped ? '<span class="equipped-marker" aria-label="Equipped">E</span>' : '') +
      (item.unique ? '' : '<span class="item-count">' + formatItemCount(getInventoryCount(inventoryState,item.id)) + '</span>') +
      '</div>';
  };
  const renderItemSections = items => ["Natural","Crafted"].map(sectionName => {
    const sectionItems = items.filter(item => (item.inventorySection || (hasItemTag(item,"Crafted") ? "Crafted" : "Natural")) === sectionName);
    if (!sectionItems.length) return "";
    const rows = chunkItems(sectionItems,9).map(row => '<div class="item-row">' + row.map(itemSlot).join("") + '</div>').join("");
    return '<section class="inventory-section"><h3>' + sectionName + '</h3>' + rows + '</section>';
  }).join("");
  const renderToolRows = items => {
    const picks = items.filter(item => hasItemTag(item,"Tool"));
    const swords = items.filter(item => hasItemTag(item,"Sword"));
    const rowCount = Math.max(1,Math.ceil(picks.length/4),Math.ceil(swords.length/4));
    const side = (list,index) => '<div class="tool-inventory-side">' +
      Array.from({length:4},(_,slotIndex) => list[index*4+slotIndex] ? itemSlot(list[index*4+slotIndex]) : '<span class="tool-inventory-empty-slot" aria-hidden="true"></span>').join("") +
      '</div>';
    return '<div class="tool-inventory-labels"><span>Pick</span><span>Sword</span></div>' +
      Array.from({length:rowCount},(_,index) => '<div class="tool-inventory-dual-row">' +
        side(picks,index) + '<span class="tool-inventory-center-gap" aria-hidden="true"></span>' + side(swords,index) + '</div>').join("");
  };

  const subbiomeParentById = new Map(SUBBIOMES.map(subbiome => [subbiome.id,subbiome.biomeId]));
  const drawerDefinitions = BIOMES.map(biome => ({id:biome.id,name:biome.name}));
  const drawers = drawerDefinitions.map(drawer => {
    const items = relevantItems.filter(item => getBiomeTags(item).some(tag =>
      tag === drawer.id || subbiomeParentById.get(tag) === drawer.id
    ));
    const locked = !unlockedBiomeIds.has(drawer.id);
    return {...drawer,items,locked};
  }).filter(drawer => drawer.items.length && (!gameSettings.hideLockedBiomeItems || !drawer.locked));

  elements.inventoryContent.innerHTML = drawers.map(drawer => {
    const open = activeCategory !== "item" || expandedInventoryItemDrawers.has(drawer.id);
    const content = isItemPage ? renderItemSections(drawer.items) : renderToolRows(drawer.items);
    return '<details class="biome-drawer' + (drawer.locked ? ' is-locked' : '') + '" data-biome-drawer="' + drawer.id + '" data-inventory-drawer="' + drawer.id + '" data-locked="' + String(drawer.locked) + '"' + (open ? ' open' : '') + '><summary><span>' + drawer.name + '</span>' +
      (drawer.locked ? '<span class="biome-lock-badge">LOCKED</span>' : '') +
      '<span class="drawer-arrow" aria-hidden="true">⌄</span></summary>' +
      '<div class="biome-content">' + (content || '<p class="empty-inventory">No items yet</p>') + '</div></details>';
  }).join("") || '<p class="empty-inventory">No items available in this category yet.</p>';

  const persistItemDrawerState = activeCategory === "item";
  elements.inventoryContent.querySelectorAll("[data-inventory-drawer]").forEach(drawer => {
    drawer.addEventListener("toggle", () => {
      if (!persistItemDrawerState) return;
      const biomeId = drawer.dataset.inventoryDrawer;
      if (drawer.open) expandedInventoryItemDrawers.add(biomeId);
      else expandedInventoryItemDrawers.delete(biomeId);
      saveExpandedInventoryItemDrawers();
    });
  });
}

function renderArtifactHotbarSlots() {
  if (!elements.artifactHotbarSlots) return;
  const bonuses = getSkillBonuses();
  elements.artifactHotbarSlots.innerHTML = renderArtifactHotbar(equipmentState, inventoryItems, artifactAbilityState, Date.now(), inventoryState.counts, bonuses.artifactUseLimit, bonuses.autoActivateArtifact);
}
function renderEquipmentHotbarSlots() {
  if (!elements.equipmentHotbarSlots) return;
  elements.equipmentHotbarSlots.innerHTML = renderEquipmentHotbar(equipmentState, inventoryItems, {tool:getSkillBonuses().toolSlots,sword:getSkillBonuses().swordSlots});
}
function renderItemHotbarSlots() {
  const html = renderItemHotbar(itemHotbarState, inventoryItems, inventoryState.counts, "game");
  if (elements.itemHotbarSlots) elements.itemHotbarSlots.innerHTML = html;
  if (elements.gearItemHotbarSlots) elements.gearItemHotbarSlots.innerHTML = renderItemHotbar(itemHotbarState, inventoryItems, inventoryState.counts, "gear");
}
function getArtifactHotbarAutoTarget(itemId) {
  const blockStage = document.querySelector(".block-stage");
  const blockRect = blockStage?.getBoundingClientRect();
  if (!blockRect) return null;

  const shouldUseLiquidArea = state?.waterPuddle === true
    && !elements.waterPuddle?.hidden
    && (itemId === "dynamite"
      || (["wood_bucket", "omnidraw_syringe"].includes(itemId) && state.block?.id !== "spike_trap_block"));
  if (shouldUseLiquidArea) {
    const sourceStage = elements.waterPuddle.parentElement || blockStage;
    const bounds = getLiquidSourceCoverageBounds(
      sourceStage?.getBoundingClientRect(),
      gameSettings.liquidSourceHeight,
      gameSettings.liquidSourceOffset,
    );
    if (bounds) return { x: (bounds.left + bounds.right) / 2, y: (bounds.top + bounds.bottom) / 2 };
  }

  return { x: (blockRect.left + blockRect.right) / 2, y: (blockRect.top + blockRect.bottom) / 2 };
}

function handleArtifactHotbarUse(slotIndex, itemId) {
  const item = inventoryItems.find(entry => entry.id === itemId);
  if (!item || equipmentState.artifact[slotIndex] !== itemId || getInventoryCount(inventoryState, itemId) < 1) return;
  if (itemId === "rock_hopper") {
    elements.helper.textContent = "Rock Hopper automatically collects world drops before they disappear and when they transform.";
    showToast("notice", "Rock Hopper is a passive Artifact. Keep it equipped in any Artifact slot.");
    return;
  }

  if (["picking_gloves", "wood_bucket", "dynamite", "omnidraw_syringe", "flint_and_steel"].includes(itemId)) {
    const target = getArtifactHotbarAutoTarget(itemId);
    if (!target) {
      showToast("warning", "The current block or Liquid Source is not available as a target.");
      return;
    }
    // Reuse the existing target-aware Artifact logic, but select the current block/source automatically.
    artifactDrag = { itemId, ghost: { remove() {} }, startX: target.x, startY: target.y };
    finishArtifactDrag({ clientX: target.x, clientY: target.y }, false, true);
    return;
  }

  const useEvent = new CustomEvent("terra:artifact-use", {
    detail: { itemId, slotIndex },
    cancelable: true,
  });
  const handled = !window.dispatchEvent(useEvent);
  if (!handled) showToast("warning", item.name + " does not have an active ability yet.");
}

function canAutoActivateArtifact(itemId, now) {
  const hasLiquidSource = state?.waterPuddle === true && !elements.waterPuddle?.hidden;
  const isSpikeTrap = state?.block?.id === "spike_trap_block";
  const protectedLiquid = gameSettings.protectLiquidSources && hasLiquidSource;
  const bonuses = getSkillBonuses();
  switch (itemId) {
    case "picking_gloves": {
      const status = getPickingGlovesStatus(artifactAbilityState, now, bonuses.artifactUseLimit);
      return Boolean(state?.block) && !protectedLiquid && !status.onCooldown && status.usesRemaining > 0;
    }
    case "wood_bucket": {
      const status = getWoodBucketStatus(artifactAbilityState, now, bonuses.artifactUseLimit);
      return (hasLiquidSource || isSpikeTrap) && !status.onCooldown && status.usesRemaining > 0;
    }
    case "dynamite": {
      const status = getDynamiteStatus(artifactAbilityState, now, bonuses.artifactUseLimit);
      return Boolean(state?.block) && !status.onCooldown && status.usesRemaining > 0;
    }
    case "flint_and_steel": {
      const status = getFlintAndSteelStatus(artifactAbilityState, now);
      return Boolean(state?.block) && !protectedLiquid && burningBlockId !== state.block.id && !status.onCooldown;
    }
    case "omnidraw_syringe":
      return hasLiquidSource || isSpikeTrap;
    default:
      return false;
  }
}

function tryAutoActivateArtifacts(now = Date.now()) {
  if (!getSkillBonuses().autoActivateArtifact) return;
  const slots = Array.isArray(equipmentState.artifact) ? equipmentState.artifact : [];
  for (let slotIndex = 0; slotIndex < 6; slotIndex += 1) {
    const itemId = slots[slotIndex];
    const artifact = itemId ? inventoryItems.find(item => item.id === itemId) : null;
    if (!isAutoActivatableArtifact(artifact)
      || equipmentState.artifactAutoUseSlots?.[slotIndex] !== true
      || getInventoryCount(inventoryState, itemId) < 1
      || now < (artifactAutoActivateSlotReadyAt[slotIndex] || 0)
      || !getArtifactHotbarAutoTarget(itemId)
      || !canAutoActivateArtifact(itemId, now)) continue;

    // Reuse the target-aware path so automatic uses obey the same targets,
    // charges, cooldowns and gameplay effects as manual Artifact activation.
    artifactAutoActivateSlotReadyAt[slotIndex] = now + AUTO_ARTIFACT_REPEAT_DELAY_MS;
    handleArtifactHotbarUse(slotIndex, itemId);
    break;
  }
}

function findBestOwnedAutoEquipmentIds(type, limit = 3) {
  const candidates = inventoryItems.map((item, index) => ({ item, index }))
    .filter(({ item }) => hasItemTag(item,type==="tool"?"Tool":"Sword")
      && getInventoryCount(inventoryState, item.id) > 0);
  candidates.sort((a, b) => {
    const aStats = getPlayerDamageStats(a.item.id);
    const bStats = getPlayerDamageStats(b.item.id);
    const aPower = type === "tool" ? aStats.baseDamage + aStats.blockDamage : aStats.baseDamage + aStats.mobDamage;
    const bPower = type === "tool" ? bStats.baseDamage + bStats.blockDamage : bStats.baseDamage + bStats.mobDamage;
    return bPower - aPower || b.index - a.index;
  });
  return candidates.slice(0, limit).map(({ item }) => item.id);
}
function applyAutoEquipment() {
  const bonuses = getSkillBonuses();
  const slotBonuses = { tool:bonuses.toolSlots, sword:bonuses.swordSlots };
  let changed = false;
  for (const [type, unlocked, enabled] of [
    ["tool", bonuses.autoToolEquip, gameSettings.autoToolEquip],
    ["sword", bonuses.autoSwordEquip, gameSettings.autoSwordEquip],
  ]) {
    if (!unlocked || !enabled) continue;
    const configuredSlots = gameSettings[type === "tool" ? "autoToolEquipSlots" : "autoSwordEquipSlots"];
    const selectedSlots = [0,1,2].filter(index => configuredSlots?.[index] !== false && isEquipmentSlotUnlocked(type,index,slotBonuses));
    const protectedIds = new Set((equipmentState[type] || []).filter((itemId,index)=>itemId && !selectedSlots.includes(index)));
    const rankedItemIds = findBestOwnedAutoEquipmentIds(type,3).filter(itemId=>!protectedIds.has(itemId)).slice(0,selectedSlots.length);
    const result = setAutoEquipment(equipmentState, type, rankedItemIds, slotBonuses, selectedSlots);
    if (result.success && result.changed) {
      equipmentState = result.equipmentState;
      changed = true;
    }
  }
  return changed;
}
function renderDamageStats() {
  const autoEquipmentChanged = applyAutoEquipment();
  if (autoEquipmentChanged && activePanels.has("gear")) renderGear();
  equippedToolId = equipmentState.tool[0] ?? null;
  const equippedDamageIds = [...(equipmentState.tool || []), ...(equipmentState.sword || [])].filter(Boolean);
  const stats = getPlayerDamageStats(equippedDamageIds);
  elements.baseDamage.textContent = formatDamage(stats.baseDamage);
  elements.blockDamage.textContent = formatDamage(stats.blockDamage);
  elements.mobDamage.textContent = formatDamage(stats.mobDamage);
  elements.playerBaseDamage.textContent = formatDamage(stats.baseDamage);
  elements.playerBlockDamage.textContent = formatDamage(stats.blockDamage);
  elements.playerMobDamage.textContent = formatDamage(stats.mobDamage);
  renderEquipmentHotbarSlots();
  renderArtifactHotbarSlots();
}
function renderFurnace() {
  const queue=furnaceState.queue,activeIndex=furnaceState.activeSlotIndex;
  elements.furnaceQueue.innerHTML=FURNACE_QUEUE_SLOTS.map((letter,index)=>{
    const entry=queue[index],locked=index>=FURNACE_UNLOCKED_QUEUE_COUNT&&!entry;
    if(!entry)return '<div class="furnace-queue-slot is-empty'+(locked?' is-locked':'')+'" data-furnace-queue-slot="'+index+'" aria-label="Queue slot '+letter+(locked?', locked':', empty')+'"><span class="furnace-queue-letter">'+letter+'</span><span class="furnace-queue-empty">+</span><small>'+(locked?'Locked':'Empty')+'</small></div>';
    const item=inventoryItems.find(value=>value.id===entry.recipe.itemId),active=index===activeIndex,name=item?.name||entry.recipe.name;
    return '<button type="button" class="furnace-queue-slot is-filled'+(active?' is-active':'')+'" data-furnace-queue-cancel="'+index+'" aria-label="Cancel one '+name+' from slot '+letter+'. '+entry.count+' queued"><span class="furnace-queue-letter">'+letter+'</span><img src="'+(item?.image||'')+'" alt=""><strong>'+name+'</strong><small>×'+entry.count+'</small></button>';
  }).join("");
  const active=activeIndex===null?null:queue[activeIndex];
  const reductions={common:getSkillBonuses().furnaceCycleReduction,alloy:getSkillBonuses().alloyTimeReduction};
  const duration=active?getFurnaceEffectiveDuration(active.recipe,reductions):FURNACE_CYCLE_SECONDS;
  const progress=active?Math.min(duration,furnaceState.progressSeconds):0;
  elements.furnaceProgressFill.style.width=(progress/duration*100)+"%";
  elements.furnaceProgressTrack.setAttribute("aria-valuemax",String(duration));
  elements.furnaceProgressTrack.setAttribute("aria-valuenow",String(progress));
  const activeItem=active?inventoryItems.find(item=>item.id===active.recipe.itemId):null;
  elements.furnaceProgressLabel.textContent=active?(activeItem?.name||active.recipe.name)+" · "+Math.max(0,duration-progress)+"s":"Idle";
  elements.furnaceCancelAll.disabled=!queue.some(Boolean);
  elements.furnaceCancelFuel.disabled=!furnaceState.fuels.some(Boolean);
  elements.furnaceFuels.innerHTML=furnaceState.fuels.map((slot,index)=>{
    const item=slot?inventoryItems.find(value=>value.id===slot.itemId):null;
    const fuelName=item?.name||slot?.itemId||"fuel",fuelCount=slot?.count??0;
    return '<button type="button" class="furnace-fuel-slot" data-furnace-fuel-slot="'+index+'" aria-label="'+(slot?'Remove one '+fuelName+' from Fuel slot '+(index+1)+'. '+fuelCount+' queued':'Fuel slot '+(index+1)+' empty')+'" title="'+(slot?'Remove one '+fuelName:'Empty Fuel slot')+'"'+(!slot?' disabled':'')+'>'+(slot?(item?'<img src="'+item.image+'" alt="">':'<span class="furnace-fuel-empty">•</span>')+'<small>×'+formatItemCount(fuelCount)+'</small>':'<span class="furnace-fuel-empty">+</span>')+'</button>';
  }).join("");
  const burningItem=furnaceState.burningFuelItemId?inventoryItems.find(item=>item.id===furnaceState.burningFuelItemId):null;
  const fuelMaximum=furnaceState.burningFuelItemId?getFurnaceFuelDuration(furnaceState.burningFuelItemId):0,fuelRemaining=Math.max(0,furnaceState.fuelRemainingSeconds);
  elements.furnaceFuelFill.style.width=(fuelMaximum?fuelRemaining/fuelMaximum*100:0)+"%";
  elements.furnaceFuelTrack.setAttribute("aria-valuemax",String(fuelMaximum||1));
  elements.furnaceFuelTrack.setAttribute("aria-valuenow",String(fuelRemaining));
  elements.furnaceFuelLabel.textContent="Remaining Fuel: "+fuelRemaining+"s"+(burningItem?" · "+burningItem.name:"");
  if(elements.furnaceWarmStatus)elements.furnaceWarmStatus.hidden=!isFurnaceWorking(furnaceState);
  elements.furnaceTabs.forEach(tab=>{const selected=tab.dataset.furnaceCategory===activeFurnaceCategory;tab.classList.toggle("is-active",selected);tab.setAttribute("aria-selected",String(selected));});
  if(activeFurnaceCategory==="fuel"){
    elements.furnaceRecipes.innerHTML=INVENTORY_ITEMS.filter(item=>hasItemTag(item,"Fuel")).map(item=>{
      const id=item.id,count=getInventoryCount(inventoryState,id);
      return '<button type="button" class="furnace-recipe-card furnace-fuel-recipe '+(count>0?'is-ready':'is-missing')+'" data-furnace-fuel="'+id+'"'+(count<1?' disabled':'')+'><img src="'+(item?.image||'')+'" alt=""><span class="furnace-recipe-details"><strong>'+(item?.name||id)+'</strong><span>Burn time · '+getFurnaceFuelDuration(id)+'s</span><small>Owned: '+formatItemCount(count)+' · Select to load up to 20</small></span></button>';
    }).join("");
  }else{
    const recipes=getVisibleFurnaceRecipes(activeFurnaceCategory,unlockedBiomeIds,gameSettings.hideLockedBiomeRecipe);
    if(!recipes.length)elements.furnaceRecipes.innerHTML='<p class="furnace-empty">No recipes available in this category.</p>';
    else{
      const renderCosts=costs=>Object.entries(costs).map(([id,amount])=>{const item=inventoryItems.find(value=>value.id===id);return '<span class="furnace-cost-item"><img src="'+(item?.image||'')+'" alt=""><small>×'+amount+' '+(item?.name||id)+'</small></span>';}).join("")||'<small>None</small>';
      elements.furnaceRecipes.innerHTML=recipes.map(recipe=>{
        const status=getFurnaceRecipeStatus(inventoryState,recipe);
        const biomeLocked=Boolean(recipe.biomeId&&!unlockedBiomeIds.has(recipe.biomeId));
        const queued=queue.reduce((sum,entry)=>sum+(entry?.recipe.id===recipe.id?entry.count:0),0);
        const canAdd=queue.some(entry=>entry?.recipe.id===recipe.id)||queue.some((entry,index)=>index<FURNACE_UNLOCKED_QUEUE_COUNT&&!entry);
        const item=inventoryItems.find(value=>value.id===recipe.itemId),name=item?.name||recipe.name,duration=getFurnaceEffectiveDuration(recipe,reductions);
        const lockedClass=biomeLocked?' is-biome-locked':'';
        const lockedLabel=biomeLocked?'Biome locked · ':'';
        const disabled=status!=="ready"||biomeLocked||!canAdd;
        return '<button type="button" class="furnace-recipe-card is-'+(status==='ready'?'ready':status==='insufficient'?'insufficient':'missing')+lockedClass+'" data-furnace-recipe="'+recipe.id+'"'+(disabled?' disabled aria-disabled="true"':'')+'><img src="'+(item?.image||'')+'" alt=""><span class="furnace-recipe-details"><strong>'+name+'</strong><span><b>Materials</b> '+renderCosts(recipe.materials)+'</span><span><b>Recipe Fuel</b> '+renderCosts(recipe.fuel)+'</span><small>'+lockedLabel+duration+'s · Queued: '+queued+'</small></span></button>';
      }).join("");
    }
  }
  elements.furnaceSelectionHint.textContent=activeFurnaceCategory==="fuel"?"Select a fuel item to load the Furnace Fuel slots. The active burning fuel is already consumed.":"Select a recipe to add one item to the production queue. Recipe Fuel is separate from Furnace Fuel.";
}

function renderWorkbenchUnlockCosts(stationId,costs){
  const container=document.querySelector('[data-workbench-lock-cost-list="'+stationId+'"]');
  if(!container)return;
  container.innerHTML=Object.entries(costs).map(([itemId,amount])=>{
    const item=inventoryItems.find(entry=>entry.id===itemId);
    return '<span class="workbench-lock-item"><img src="'+(item?.image||'')+'" alt=""><strong>'+amount+' '+(item?.name||itemId)+'</strong><small>Owned: '+formatItemCount(getInventoryCount(inventoryState,itemId))+'</small></span>';
  }).join("");
}
function renderWorkbenchNavigation(){
  const pageIndex=Math.max(0,WORKBENCH_PAGE_CONFIG.findIndex(page=>page.id===activeWorkbenchPage));
  const currentPage=WORKBENCH_PAGE_CONFIG[pageIndex];
  elements.workbenchPageLabels.forEach(label=>{
    label.textContent=currentPage.name+" ["+(pageIndex+1)+"/"+WORKBENCH_PAGE_CONFIG.length+"]";
    label.setAttribute("aria-label",currentPage.name+", page "+(pageIndex+1)+" of "+WORKBENCH_PAGE_CONFIG.length);
  });
  elements.workbenchPageMenuButtons.forEach(button=>{
    const page=WORKBENCH_PAGE_BY_ID.get(button.dataset.workbenchPage);
    if(!page)return;
    const selected=page.id===activeWorkbenchPage;
    const unlocked=page.stationId?workbenchState.unlockedStations.has(page.stationId):false;
    button.disabled=false;
    button.classList.toggle("is-active",selected);
    if(selected)button.setAttribute("aria-current","page");else button.removeAttribute("aria-current");
    const status=button.querySelector("[data-workbench-page-status]");
    if(status)status.textContent=page.comingSoon?"Coming Soon":unlocked?"Unlocked":"Locked";
    const cost=button.querySelector("[data-workbench-page-cost]");
    if(cost)cost.textContent=page.comingSoon?"Coming Soon":unlocked?"Available":page.cost;
  });
}
function setWorkbenchPageMenuOpen(isOpen,restoreFocus=false){
  elements.workbenchPageMenu.hidden=!isOpen;
  elements.workbenchPageMenu.setAttribute("aria-hidden",String(!isOpen));
  elements.workbenchPageMenuToggles.forEach(toggle=>toggle.setAttribute("aria-expanded",String(isOpen)));
  if(isOpen){
    const active=elements.workbenchPageMenuButtons.find(button=>button.dataset.workbenchPage===activeWorkbenchPage);
    (active||elements.workbenchPageMenuDialog).focus();
  }else if(restoreFocus){
    const visiblePanel=WORKBENCH_PANEL_NAMES.map(name=>document.querySelector('[data-nav-panel="'+name+'"]')).find(panel=>panel&&!panel.hidden);
    (visiblePanel?.querySelector("[data-workbench-menu-toggle]")||elements.workbenchPageMenuToggles[0])?.focus();
  }
}
function navigateWorkbenchPage(direction){
  const index=WORKBENCH_PAGE_IDS.indexOf(activeWorkbenchPage);
  const nextIndex=(index+direction+WORKBENCH_PAGE_IDS.length)%WORKBENCH_PAGE_IDS.length;
  showWorkbenchPage(WORKBENCH_PAGE_IDS[nextIndex]);
}

function getRecipeCategory(recipeId) {
  return Object.entries(RECIPES).find(([, recipes]) => recipes.some(recipe => recipe.id === recipeId))?.[0] || "item";
}

function renderRecipeDetailCosts(costs, quantity, discount = 0, isMaterial = false) {
  const entries = Object.entries(costs || {});
  if (!entries.length) return '<p class="recipe-detail-empty">None</p>';
  return entries.map(([id, amount]) => {
    const item = inventoryItems.find(entry => entry.id === id);
    const perCraft = isMaterial ? Math.max(1, Math.ceil(amount * (1 - discount))) : amount;
    const total = isMaterial && quantity > 0 ? perCraft * quantity : perCraft;
    const owned = getInventoryCount(inventoryState, id);
    const enough = owned >= total;
    const detail = formatRecipeDetailQuantity(perCraft, quantity, total, owned, isMaterial && selectedCraftQuantity !== "1");
    return '<div class="recipe-detail-cost-row' + (enough ? '' : ' is-insufficient') + '">' +
      '<img src="' + (item?.image || '') + '" alt="">' +
      '<span class="recipe-detail-cost-copy"><strong>' + (item?.name || id) + '</strong><small>' + detail + '</small></span>' +
    '</div>';
  }).join("");
}

function renderRecipeDetails(recipeId) {
  const recipe = Object.values(RECIPES).flat().find(entry => entry.id === recipeId);
  if (!recipe) return false;
  const category = getRecipeCategory(recipeId);
  const item = getItemDetails(recipe.itemId);
  const biome = getBiomeById(recipe.biomeId || "plains");
  const discount = getSkillBonuses().craftingDiscount;
  const owned = getInventoryCount(inventoryState, recipe.itemId);
  const alreadyOwned = Boolean(recipe.unique && (workbenchState.craftedRecipes?.has(recipe.id) || owned > 0));
  const biomeLocked = !unlockedBiomeIds.has(recipe.biomeId || "plains");
  const hasMaterials = Object.entries(recipe.materials).every(([id, amount]) =>
    getInventoryCount(inventoryState, id) >= Math.max(1, Math.ceil(amount * (1 - discount))));
  const hasRequirements = Object.entries(recipe.requirements).every(([id, amount]) =>
    getInventoryCount(inventoryState, id) >= amount);
  const maxCraftable = getMaxCraftableCount(workbenchState, inventoryState, recipe.id, unlockedBiomeIds, discount);
  const requestedAmount = category === "item"
    ? (selectedCraftQuantity === "max" ? maxCraftable : Number(selectedCraftQuantity))
    : 1;
  const canCraft = requestedAmount > 0 && maxCraftable >= requestedAmount;
  const status = alreadyOwned ? "Already crafted"
    : biomeLocked ? "Biome locked"
      : !hasRequirements ? "Missing requirements"
        : !hasMaterials ? "Missing materials"
          : !canCraft ? "Not enough materials" : "Ready to craft";

  elements.recipeDetailImage.src = recipe.image;
  elements.recipeDetailImage.alt = recipe.name;
  elements.recipeDetailName.textContent = recipe.name;
  elements.recipeDetailMeta.textContent = (category === "item" ? "Item" : category === "tool" ? "Tool" : "Artifact") + " · " + (biome?.name || recipe.biomeId || "Plains");
  elements.recipeDetailDescription.textContent = item?.description || recipe.flavorText || "No description available.";
  elements.recipeDetailStatus.textContent = status;
  elements.recipeDetailStatus.dataset.state = canCraft ? "ready"
    : alreadyOwned ? "crafted" : biomeLocked ? "locked" : "missing";
  elements.recipeDetailMaterials.innerHTML = renderRecipeDetailCosts(recipe.materials, requestedAmount, discount, true);
  elements.recipeDetailRequirements.innerHTML = renderRecipeDetailCosts(recipe.requirements, requestedAmount);
  elements.recipeDetailCraft.disabled = !canCraft;
  elements.recipeDetailCraft.dataset.recipeId = recipe.id;
  elements.recipeDetailCraft.dataset.craftAmount = String(requestedAmount);
  elements.recipeDetailCraft.textContent = requestedAmount > 0 ? "Craft ×" + requestedAmount : "Not Craftable";
  return true;
}

function openRecipeDetails(recipeId) {
  if (!renderRecipeDetails(recipeId)) return;
  activeRecipeDetailId = recipeId;
  elements.recipeDetailOverlay.hidden = false;
  elements.recipeDetailOverlay.setAttribute("aria-hidden", "false");
  elements.recipeDetailCard.focus();
}

function closeRecipeDetails() {
  elements.recipeDetailOverlay.hidden = true;
  elements.recipeDetailOverlay.setAttribute("aria-hidden", "true");
  activeRecipeDetailId = null;
}

function renderWorkbench(){
  const tableUnlocked=workbenchState.unlockedStations.has("crafting_table");
  const furnaceUnlocked=workbenchState.unlockedStations.has("furnace");
  renderWorkbenchNavigation();
  const title=document.querySelector("#craft-title");if(title)title.textContent="Workbench";
  const furnaceTitle=document.querySelector("#furnace-title");if(furnaceTitle)furnaceTitle.textContent="Workbench";
  if(elements.enchantingTitle)elements.enchantingTitle.textContent="Workbench";
  document.querySelector("#crafting-table-locked").hidden=tableUnlocked;
  document.querySelector("#furnace-locked").hidden=furnaceUnlocked;
  elements.furnaceWorkspace.hidden=!furnaceUnlocked;
  if(!tableUnlocked)renderWorkbenchUnlockCosts("crafting_table",CRAFTING_TABLE_COST);
  if(!furnaceUnlocked)renderWorkbenchUnlockCosts("furnace",FURNACE_COST);
  if(elements.workbenchCraftingControls)elements.workbenchCraftingControls.hidden=!tableUnlocked;elements.workbenchCrafting.hidden=!tableUnlocked;
  elements.workbenchTabs.forEach(t=>{const active=t.dataset.craftCategory===activeCraftCategory;t.classList.toggle("is-active",active);t.setAttribute("aria-selected",String(active));});
  const autoCraftButton = document.querySelector("#auto-crafting-artifact-toggle");
  if (autoCraftButton) {
    const unlocked = getSkillBonuses().autoCraftingArtifact;
    autoCraftButton.hidden = activeCraftCategory !== "artifact";
    autoCraftButton.disabled = !unlocked;
    autoCraftButton.setAttribute("aria-pressed",String(unlocked && gameSettings.autoCraftingArtifact));
    autoCraftButton.textContent = !unlocked ? "Auto Crafting Artifact · Locked" : "Auto Crafting Artifact · " + (gameSettings.autoCraftingArtifact ? "ON" : "OFF");
  }
  const showQuantityMenu=activeCraftCategory==="item";
  if(elements.craftQuantityMenuToggle){elements.craftQuantityMenuToggle.hidden=!showQuantityMenu;elements.craftQuantityMenuToggle.setAttribute("aria-expanded",String(showQuantityMenu&&isCraftQuantityMenuOpen));}
  if(elements.craftQuantityControls) elements.craftQuantityControls.hidden=!showQuantityMenu||!isCraftQuantityMenuOpen;
  elements.craftQuantityControls?.querySelectorAll("[data-craft-quantity]").forEach(button=>{
    const active=button.dataset.craftQuantity===selectedCraftQuantity;
    button.classList.toggle("is-active",active);
    button.setAttribute("aria-pressed",String(active));
  });
  if(tableUnlocked){
    const recipes=getVisibleRecipes(activeCraftCategory,unlockedBiomeIds,workbenchState,gameSettings.showCraftedRecipe,gameSettings.hideLockedBiomeRecipe);
    if(!recipes.length) elements.workbenchRecipes.innerHTML='<p class="workbench-empty">'+(activeCraftCategory==="tool"?"All tools have been crafted.":"No craftable items in this category yet.")+'</p>';
    else {
      const icon=(id,n)=>{const item=inventoryItems.find(x=>x.id===id);return '<span class="recipe-ingredient" title="'+(item?.name||id)+' ×'+n+'"><img src="'+(item?.image||"")+'" alt="'+(item?.name||id)+'"><small>×'+n+'</small></span>';};
      elements.workbenchRecipes.innerHTML=recipes.map(recipe=>{
        const owned=getInventoryCount(inventoryState,recipe.itemId);
        const wasCrafted=Boolean(recipe.unique&&workbenchState.craftedRecipes?.has(recipe.id));
        const alreadyOwned=Boolean(recipe.unique&&(wasCrafted||owned>0));
        const biomeLocked=!unlockedBiomeIds.has(recipe.biomeId||"plains");
        const hasMaterials=Object.entries(recipe.materials).every(([id,n])=>getInventoryCount(inventoryState,id)>=Math.max(1,Math.ceil(n*(1-getSkillBonuses().craftingDiscount))));
        const hasRequirements=Object.entries(recipe.requirements).every(([id,n])=>getInventoryCount(inventoryState,id)>=n);
        const discount=getSkillBonuses().craftingDiscount;
        const maxCraftable=getMaxCraftableCount(workbenchState,inventoryState,recipe.id,unlockedBiomeIds,discount);
        const requestedAmount=activeCraftCategory==="item"?(selectedCraftQuantity==="max"?maxCraftable:Number(selectedCraftQuantity)):1;
        const can=requestedAmount>0&&maxCraftable>=requestedAmount;
        const materialEntries=Object.entries(recipe.materials);
        const materials=materialEntries.slice(0,3).map(([id,n])=>icon(id,Math.max(1,Math.ceil(n*(1-discount))))).join("")||'<span class="recipe-none">None</span>';
        const extraMaterialsCount=Math.max(0,materialEntries.length-3);
        const requirements=Object.entries(recipe.requirements).map(([id,n])=>icon(id,n)).join("")||'<span class="recipe-none">N/A</span>';
        const status=alreadyOwned?"Already crafted":biomeLocked?"Biome locked":!hasRequirements?"Missing requirements":!hasMaterials?"Missing materials":!can?"Not enough materials":"Ready to craft";
        return renderRecipeCard(recipe,{can,status,materials,requirements,extraMaterialsCount,craftAmount:requestedAmount});
      }).join("");
    }
  }
  renderFurnace();
}
function handleFurnaceRecipe(recipeId){
  const result=enqueueFurnaceRecipe(furnaceState,inventoryState,recipeId,unlockedBiomeIds,FURNACE_UNLOCKED_QUEUE_COUNT);
  if(!result.success){
    const messages={"unknown-recipe":"This recipe is not available.","biome-locked":"Unlock this biome to use the recipe.","missing-materials":"Not enough recipe materials.","missing-recipe-fuel":"Not enough Recipe Fuel.","queue-full":"All unlocked Furnace queue slots are occupied."};
    showToast("warning",messages[result.reason]||"Unable to add this recipe.");return;
  }
  furnaceState=result.furnaceState;inventoryState=result.inventoryState;renderFurnace();renderInventoryCounts();persistGameProgress();
}
function handleFurnaceQueueCancel(slotIndex){
  const result=cancelFurnaceQueueItem(furnaceState,inventoryState,slotIndex);if(!result.success)return;
  furnaceState=result.furnaceState;inventoryState=result.inventoryState;renderFurnace();renderInventoryCounts();persistGameProgress();
}
function handleFurnaceCancelAll(){
  if(!furnaceState.queue.some(Boolean))return;
  const result=cancelAllFurnaceQueue(furnaceState,inventoryState);furnaceState=result.furnaceState;inventoryState=result.inventoryState;
  renderFurnace();renderInventoryCounts();showToast("warning","All queued Furnace recipes were cancelled and refunded.");persistGameProgress();
}
function handleFurnaceFuel(itemId){
  const result=insertFurnaceFuel(furnaceState,inventoryState,itemId);
  if(!result.success){const messages={"not-owned":"You do not have this fuel.","fuel-slots-full":"All three Fuel slots are occupied by other fuel types."};showToast("warning",messages[result.reason]||"Unable to load this fuel.");return;}
  furnaceState=result.furnaceState;inventoryState=result.inventoryState;renderFurnace();renderInventoryCounts();persistGameProgress();
}
function handleFurnaceFuelCancel(slotIndex){
  const result=cancelFurnaceFuelItem(furnaceState,inventoryState,slotIndex);
  if(!result.success)return;
  const item=inventoryItems.find(entry=>entry.id===result.itemId);
  furnaceState=result.furnaceState;inventoryState=result.inventoryState;
  renderFurnace();renderInventoryCounts();
  showToast("notice","Returned 1 "+(item?.name||result.itemId)+" to Inventory.");
  persistGameProgress();
}
function handleFurnaceCancelFuel(){
  if(!furnaceState.fuels.some(Boolean))return;
  const result=cancelAllFurnaceFuel(furnaceState,inventoryState);furnaceState=result.furnaceState;inventoryState=result.inventoryState;
  renderFurnace();renderInventoryCounts();showToast("notice","Queued Furnace fuel was cancelled and returned to Inventory.");persistGameProgress();
}

function showWorkbenchPage(page){
  const pageConfig=WORKBENCH_PAGE_BY_ID.get(page);
  if(!pageConfig)return;
  if(page!==activeWorkbenchPage)isCraftQuantityMenuOpen=false;
  activeWorkbenchPage=page;
  localStorage.setItem(WORKBENCH_PAGE_KEY,page);
  if(!activePanels.has(pageConfig.panel))setActivePanel(pageConfig.panel);
  setWorkbenchPageMenuOpen(false);
  renderWorkbench();
}
function handleWorkbenchStation(id){
  if(id!=="crafting_table"&&id!=="furnace")return;
  if(workbenchState.unlockedStations.has(id)){
    showWorkbenchPage(id);
    return;
  }
  const result=id==="furnace"
    ?unlockFurnace(workbenchState,inventoryState)
    :unlockCraftingTable(workbenchState,inventoryState);
  if(!result.success){
    elements.helper.textContent=id==="furnace"
      ?"Need 45 Cobble Rock and 1 Coal to unlock the Furnace."
      :"Need 10 Wood Scrap and 2 Cobble Rock to unlock the Crafting Table.";
    showToast("warning","Not enough materials to unlock the "+(id==="furnace"?"Furnace":"Crafting Table")+".");
    renderWorkbench();
    return;
  }
  workbenchState=result.workbenchState;
  inventoryState=result.inventoryState;
  renderInventoryCounts();
  if(!elements.inventory.hidden)renderInventory();
  elements.helper.textContent=(id==="furnace"?"Furnace":"Crafting Table")+" unlocked.";
  showToast("notice",(id==="furnace"?"Furnace":"Crafting Table")+" unlocked.");
  persistGameProgress();
  showWorkbenchPage(id);
}
function handleCraftRecipe(id, quantity = 1) {
  const result = craftRecipe(workbenchState, inventoryState, id, unlockedBiomeIds, quantity, getSkillBonuses().craftingDiscount);
  if (!result.success) {
    elements.helper.textContent = "Cannot craft this recipe: " + result.reason + ".";
    showToast("warning", getCraftFailureAdvice(result.reason));
    return false;
  }

  workbenchState = result.workbenchState;
  inventoryState = result.inventoryState;
  renderDamageStats();
  renderWorkbench();
  renderInventoryCounts();
  if (!elements.inventory.hidden) renderInventory();
  if (gameSettings.showDropNotifications) {
    showDropLog({ itemId: result.itemId, amount: result.quantity });
  }
  elements.helper.textContent = "Crafted " + result.item.name + " ×" + result.quantity + ". It is now in your Inventory.";
  return true;
}
function runAutoCraftingArtifacts() {
  if (!getSkillBonuses().autoCraftingArtifact || !gameSettings.autoCraftingArtifact || !workbenchState.unlockedStations.has("crafting_table")) return false;
  let crafted = false;
  for (const recipe of RECIPES.artifact) {
    const available = getMaxCraftableCount(workbenchState,inventoryState,recipe.id,unlockedBiomeIds,getSkillBonuses().craftingDiscount);
    if (available < 1) continue;
    if (handleCraftRecipe(recipe.id,1)) crafted = true;
  }
  if (crafted) persistGameProgress();
  return crafted;
}
function handleAutoEquipItem(id) {
  const item = inventoryItems.find(entry => entry.id === id);
  if (!item || !(activeCategory === "tool" ? hasAnyItemTag(item,["Tool","Sword"]) : hasItemTag(item,getInventoryCategoryTag(activeCategory))) || !hasAnyItemTag(item,["Tool","Sword","Artifact"]) || selectedInventoryAction !== "equip" || !getInventoryActions(item).includes("equip")) {
    showToast("danger", "Equip mode is only available in the Tool, Sword, and Artifact categories.");
    return;
  }
  if (getInventoryCount(inventoryState, id) < 1) {
    showToast("warning", "You must own this item before equipping it.");
    return;
  }
  const slot = getEquipmentSlot(item);
  if (!slot) {
    showToast("danger", "This item cannot be equipped.");
    return;
  }
  if ((equipmentState[slot] || []).includes(id)) {
    elements.helper.textContent = item.name + " is already equipped.";
    showToast("warning", elements.helper.textContent);
    return;
  }
  const slotIndex = getNextAutoEquipSlotIndex(equipmentState, slot);
  if (slotIndex < 0) {
    elements.helper.textContent = "No unlocked " + slot + " slot is available.";
    showToast("warning", elements.helper.textContent);
    return;
  }
  handleEquipItem(id, slotIndex);
}

function handleEquipItem(id, slotIndex = null) {
  const selectedItem = inventoryItems.find(entry => entry.id === id);
  if (isItemHotbarItem(selectedItem)) {
    if (itemHotbarState.includes(id)) {
      unequipItemHotbarSlot(itemHotbarState.indexOf(id));
      return;
    }
    if (getInventoryCount(inventoryState, id) < 1) {
      elements.helper.textContent = "You must own this item before equipping it.";
      showToast("warning", elements.helper.textContent);
      return;
    }
    const targetIndex = getNextAutoItemHotbarSlotIndex(itemHotbarState);
    const assigned = setItemHotbarSlot(itemHotbarState, id, inventoryItems, targetIndex);
    if (!assigned.success) {
      showToast("danger", "This item cannot be assigned to the Item Hotbar.");
      return;
    }
    itemHotbarState = assigned.state;
    renderItemHotbarSlots();
    renderInventoryCounts();
    if (!elements.inventory.hidden) renderInventory();
    if (activePanels.has("gear")) renderGear();
    if (!elements.detailOverlay.hidden) updateDetailEquipButton(id);
    elements.helper.textContent = "Equipped " + selectedItem.name + " in Item Hotbar slot " + (targetIndex + 1) + ".";
    return;
  }
  const result = equipItem(equipmentState, id, inventoryState, inventoryItems, slotIndex);
  if (!result.success) {
    elements.helper.textContent = result.reason === "not-owned" ? "You must own this item before equipping it." : result.reason === "locked-slot" ? "This equipment slot is locked." : result.reason === "already-equipped" ? "This item is already equipped in another slot." : "This item cannot be equipped.";
    showToast("danger", elements.helper.textContent);
    return;
  }
  equipmentState = result.equipmentState;
  const item = getEquippedItem(id, inventoryItems);
  const equippedSlotIndex = result.slotIndex;
  renderDamageStats(); renderWorkbench(); renderInventoryCounts();
  if (!elements.inventory.hidden) renderInventory();
  renderGear();
  if (!elements.detailOverlay.hidden) updateDetailEquipButton(id);
  elements.helper.textContent = equipmentState[result.slot][equippedSlotIndex] ? "Equipped " + item.name + " in " + result.slot + " slot " + (equippedSlotIndex + 1) + "." : "Unequipped " + item.name + ".";
}
function updateDetailEquipButton(id) {
  const item = inventoryItems.find(x => x.id === id), slot = getEquipmentSlot(item);
  const itemHotbarEligible = isItemHotbarItem(item);
  const alreadyInItemHotbar = itemHotbarEligible && itemHotbarState.includes(id);
  const available = Boolean(slot || itemHotbarEligible);
  elements.detailEquip.hidden = !available;
  elements.detailEquip.disabled = !available || (!alreadyInItemHotbar && getInventoryCount(inventoryState, id) < 1);
  elements.detailEquip.dataset.itemId = id;
  elements.detailEquip.textContent = itemHotbarEligible
    ? alreadyInItemHotbar ? "Unequip Item Hotbar" : "Equip Item Hotbar"
    : slot ? ((equipmentState[slot] || []).includes(id) ? "Unequip" : "Equip") + " " + slot[0].toUpperCase() + slot.slice(1) : "Equip";
}
function unequipItemHotbarSlot(slotIndex) {
  const result = removeItemHotbarSlot(itemHotbarState, slotIndex, inventoryItems);
  if (!result.success) return false;
  itemHotbarState = result.state;
  const item = inventoryItems.find(entry => entry.id === result.removedItemId);
  renderItemHotbarSlots();
  renderInventoryCounts();
  if (!elements.detailOverlay.hidden && elements.detailEquip.dataset.itemId === result.removedItemId) {
    updateDetailEquipButton(result.removedItemId);
  }
  elements.helper.textContent = "Unequipped " + (item?.name || result.removedItemId) + " from Item Hotbar slot " + (slotIndex + 1) + ".";
  return true;
}

function renderGearAutoEquipControls() {
  const container = document.querySelector("#gear-auto-equip");
  if (!container) return;
  const bonuses = getSkillBonuses();
  const options = [
    { key:"autoToolEquip", slotsKey:"autoToolEquipSlots", title:"Auto Tool Equip", description:"Fill selected unlocked Tool slots with your strongest owned Picks, in descending damage order.", unlocked:bonuses.autoToolEquip },
    { key:"autoSwordEquip", slotsKey:"autoSwordEquipSlots", title:"Auto Sword Equip", description:"Fill selected unlocked Sword slots with your strongest owned Swords, in ranked order.", unlocked:bonuses.autoSwordEquip },
  ];
  container.innerHTML = options.map(option => {
    const enabled = option.unlocked && gameSettings[option.key] === true;
    const status = !option.unlocked ? "Locked · Skill Tree" : enabled ? "ON" : "OFF";
    const selected = gameSettings[option.slotsKey] || [true,true,true];
    const slots = [0,1,2].map(index => '<label class="auto-equip-slot-option"><input type="checkbox" data-auto-equip-slot="' + option.slotsKey + '" data-slot-index="' + index + '"' + (selected[index] !== false ? ' checked' : '') + (index > 0 && index >= 1 + (option.key === "autoToolEquip" ? bonuses.toolSlots : bonuses.swordSlots) ? ' disabled' : '') + '> Slot ' + (index + 1) + '</label>').join("");
    return '<div class="gear-auto-equip-row"><div class="gear-auto-equip-copy"><strong>' + option.title + '</strong><small>' + option.description + '</small></div><button type="button" class="gear-auto-equip-toggle" data-auto-equip-toggle="' + option.key + '" aria-pressed="' + enabled + '"' + (!option.unlocked ? ' disabled' : '') + '>' + status + '</button><button type="button" class="gear-auto-equip-settings" data-auto-equip-settings="' + option.slotsKey + '" aria-label="Configure ' + option.title + ' slots" aria-expanded="false">⚙</button></div><div class="auto-equip-slot-panel" data-auto-equip-panel="' + option.slotsKey + '" hidden>' + slots + '</div>';
  }).join("");
}
function renderGear() {
  renderEquipmentHotbarSlots();
  renderItemHotbarSlots();
  renderGearAutoEquipControls();
  elements.playerEquipment.innerHTML = renderEquipmentSlots(equipmentState, inventoryItems,{tool:getSkillBonuses().toolSlots,sword:getSkillBonuses().swordSlots});
  const activeEquipmentState = {...equipmentState,artifact:getActiveEquippedArtifactIds(equipmentState, inventoryState.counts)};
  elements.abilityLog.innerHTML = renderAbilityLog(activeEquipmentState, inventoryItems);
  elements.playerEquipment.querySelectorAll("[data-unequip-slot]").forEach(button => {
    button.addEventListener("click", () => {
      if (suppressArtifactSlotClick && button.dataset.unequipSlot === "artifact") return;
      handleEquipItem(
        equipmentState[button.dataset.unequipSlot][Number(button.dataset.slotIndex)],
        Number(button.dataset.slotIndex)
      );
    });
  });
  elements.playerEquipment.querySelectorAll("[data-artifact-pin-toggle]").forEach(button => button.addEventListener("click", event => {
    event.preventDefault();
    event.stopPropagation();
    const index = Number(button.dataset.artifactPinToggle);
    if (!Number.isInteger(index) || !equipmentState.artifact[index]) return;
    equipmentState.artifactPinnedSlots[index] = !equipmentState.artifactPinnedSlots[index];
    renderGear();
    persistGameProgress();
  }));
}

let activeMapMode = "biome";
let activeMapAct = 1;
function renderMap() {
  const visibleBiomes = getVisibleBiomes(BIOMES, unlockedBiomeIds, gameSettings.hideUpcomingBiomes);
  // Act navigation remains available even when upcoming biomes are hidden.
  // An Act with no currently visible biomes displays its Coming Soon placeholder.
  document.querySelectorAll("[data-map-act]").forEach(button => {
    button.hidden = false;
  });
  elements.map.dataset.mapMode = activeMapMode;
  document.querySelectorAll("[data-map-mode]").forEach(button => {
    const selected = button.dataset.mapMode === activeMapMode;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  document.querySelectorAll("[data-map-act]").forEach(button => {
    const selected = Number(button.dataset.mapAct) === activeMapAct;
    button.classList.toggle("is-active", selected);
    button.setAttribute("aria-pressed", String(selected));
  });
  if (activeMapMode === "prestige") {
    const eligibility = getCurrentPrestigeEligibility();
    const penaltyBiome = getActiveMultiPrestigePenaltyBiome();
    const encyclopedia = eligibility.encyclopedia;
    const nextBiome = eligibility.nextBiome;
    const eligibilityText = eligibility.reason === "max-prestige-reached"
      ? "Maximum Prestige reached (" + MAX_PRESTIGE_LEVEL + "/" + MAX_PRESTIGE_LEVEL + "). Further Prestige levels are not available yet."
      : eligibility.reason === "unlock-next-biome"
        ? "Unlock " + nextBiome.name + " first. " + (nextBiome.requiredPrestige ? "It requires Prestige " + nextBiome.requiredPrestige + "." : "All current biomes must be unlocked first.")
        : eligibility.reason === "encyclopedia-incomplete"
          ? "Discover all remaining blocks in the Encyclopedia before using Prestige (" + encyclopedia.missing + " blocks remaining)."
          : eligibility.allowed
            ? eligibility.reason === "all-biomes-unlocked"
              ? "All available biomes and their Encyclopedia blocks are complete. You can Prestige."
              : "The next biome, " + nextBiome.name + ", requires Prestige " + nextBiome.requiredPrestige + ". Complete the checklist below to Prestige."
            : "Prestige requirements are not met.";
    const encyclopediaRows = (encyclopedia?.entries || []).map(entry =>
      '<div class="prestige-encyclopedia-row' + (entry.complete ? ' is-complete' : '') + '">' +
        '<div><strong>' + entry.biomeName + '</strong><span>' + entry.discovered + '/' + entry.total + '</span></div>' +
        (entry.complete ? '<small>All blocks discovered</small>' : '<small>Missing: ' + entry.missingBlockNames.join(", ") + '</small>') +
      '</div>'
    ).join("");
    elements.biomeList.innerHTML =
      '<section class="prestige-overview">' +
        '<div class="prestige-stat-grid">' +
          '<div class="prestige-stat"><span>Prestige Level</span><strong>' + prestigeLevel + '/' + MAX_PRESTIGE_LEVEL + '</strong></div>' +
          '<div class="prestige-stat"><span>Upgrade Points</span><button class="prestige-stat-value" type="button" data-skill-points-open aria-haspopup="dialog" aria-controls="skill-points-overlay" aria-label="View Skill Point breakdown">' + formatItemCount(skillTreePoints) + '</button></div>' +
          '<div class="prestige-stat"><span>Infinity Catalyst</span><strong>' + formatItemCount(catalystBalance) + '</strong></div>' +
        '</div>' +
        '<p class="prestige-eligibility' + (eligibility.allowed ? ' is-eligible' : '') + '">' + eligibilityText + '</p>' +
        (penaltyBiome ? '<p class="prestige-penalty-notice">Curse of Regressions: Block Damage -25% and Encyclopedia SP ×' + multiPrestigeDiscoveryMultiplier + (multiPrestigeAllBiomesUnlockedAtPrestige ? ' until all Block Encyclopedia entries are discovered.' : ' until ' + penaltyBiome.name + ' is unlocked.') + '</p>' : '') +
        '<h3>Encyclopedia Requirements</h3>' +
        '<div class="prestige-encyclopedia-list">' + encyclopediaRows + '</div>' +
        '<button class="prestige-action-button" type="button" data-prestige-open' + (eligibility.allowed ? '' : ' disabled') + '>Prestige</button>' +
        '<h3>After Prestige</h3>' +
        '<ul><li>Inventory items, liquids, tools, weapons and artifacts are cleared.</li><li>Furnace slots and all dropped world items are cleared.</li><li>Equipped items and crafted item unlocks are cleared.</li><li>Gain Prestige and Skill Points for each selected cycle.</li><li>Multi-Prestige unlocks at Prestige 5 and can be used up to 5 times, subject to the next biome and Prestige cap.</li><li>Return to Plains and reset all biome unlocks; their costs must be paid again.</li><li>Keep your Infinity Catalyst balance.</li></ul>' +
      '</section>';
    return;
  }
  if (activeMapMode === "ascension") {
    elements.biomeList.innerHTML = '<section class="map-coming-soon"><strong>Ascension</strong><span>Coming Soon...</span><p>A higher-level progression system will be added in a future update.</p></section>';
    return;
  }
  const actBiomes = visibleBiomes.filter(biome => (biome.act || 1) === activeMapAct);
  elements.biomeList.innerHTML = actBiomes.length ? actBiomes.map((biome) => {
    const unlocked = unlockedBiomeIds.has(biome.id);
    const action = currentSubbiomeId && currentBiomeId === biome.id
      ? "Visit"
      : getBiomeAction({ ...biome, unlocked }, currentBiomeId);
    const isCurrent = action === "Current";
    const costs = getBiomeUnlockCosts(biome);
    const prestigeLocked = !unlocked && Number.isSafeInteger(biome.requiredPrestige) && prestigeLevel < biome.requiredPrestige;
    const isLocked = action === "Lock" || Boolean(biome.planned) || prestigeLocked;
    const buttonLabel = action === "Visit" ? "Visit" : action === "Current" ? "Current" : action === "Lock" ? "Lock" : action;
    const buttonContent = biome.planned ? "Coming Soon" : prestigeLocked ? "Prestige " + biome.requiredPrestige + " Required" : action === "Unlock" ? "Unlock" : buttonLabel;
    const subbiomes = getSubbiomes(biome.id, gameSettings.hideUpcomingBiomes);
    const drawerOpen = expandedBiomeDrawers.has(biome.id);
    const subbiomeRows = subbiomes.map(subbiome => {
      const unlockedSubbiome = unlockedSubbiomeIds.has(subbiome.id);
      const isCurrentSubbiome = currentSubbiomeId === subbiome.id;
      const parentUnlocked = canUnlockSubbiome(subbiome, unlockedBiomeIds);
      const subbiomeAction = subbiome.planned ? "Coming Soon" : !parentUnlocked ? "Unlock parent biome first" : isCurrentSubbiome ? "Current" : unlockedSubbiome ? "Visit" : "Unlock";
      return '<div class="map-subbiome-row" data-subbiome-row="' + subbiome.id + '">' +
        '<strong>' + subbiome.name + '</strong>' +
        '<div class="subbiome-actions">' +
          '<button class="subbiome-info-toggle" type="button" data-subbiome-info="' + subbiome.id + '" aria-label="View ' + subbiome.name + ' information">!</button>' +
          '<button class="subbiome-unlock-button' + (isCurrentSubbiome ? ' is-current' : '') + '" type="button" data-subbiome-action="' + subbiome.id + '"' +
            (subbiome.planned || !parentUnlocked || isCurrentSubbiome ? ' disabled aria-disabled="true"' : '') + '>' + subbiomeAction + '</button>' +
        '</div>' +
      '</div>';
    }).join("");
    return '<article class="map-biome-row' + (biome.planned ? ' is-planned' : '') + '" data-biome-row="' + biome.id + '">' +
      '<div class="map-biome-heading"><h3>' + biome.name + '</h3>' +
      '<div class="map-biome-actions">' +
      '<button class="biome-info-toggle" type="button" data-biome-info="' + biome.id + '" aria-label="View ' + biome.name + ' information">!</button>' +
      '<button class="biome-visit-button' + (isCurrent ? ' is-current' : isLocked ? ' is-locked' : '') + '" type="button" data-biome-visit="' + biome.id + '" data-biome-color="' + biome.id + '"' + (isCurrent || isLocked ? ' disabled' : '') + '>' + buttonContent + '</button>' +
      (subbiomes.length ? '<button class="biome-drawer-toggle" type="button" data-biome-drawer-toggle="' + biome.id + '" aria-expanded="' + String(drawerOpen) + '" aria-label="' + (drawerOpen ? 'Hide' : 'Show') + ' ' + biome.name + ' sub-biomes">' + (drawerOpen ? '^' : '⌄') + '</button>' : '') +
      '</div></div>' +
      (subbiomes.length ? '<div class="map-subbiome-drawer"' + (drawerOpen ? '' : ' hidden') + '><h4 class="map-subbiome-title">Subbiome</h4>' + subbiomeRows + '</div>' : '') +
      '</article>';
  }).join("") : '<section class="map-coming-soon"><strong>Act ' + activeMapAct + '</strong><span>Coming Soon...</span><p>New biomes and journeys will be added in a future update.</p></section>';
}


function renderBiomeSpawnRows(blocks) {
  return blocks.map(block => {
    const image = typeof block.image === "string" && block.image
      ? '<img class="biome-detail-spawn-image" src="' + block.image + '" alt="" decoding="async">'
      : '<span class="biome-detail-spawn-placeholder" aria-hidden="true"></span>';
    return '<li>' + image + '<span>' + block.name + '</span><strong>' + block.spawnRate + '%</strong></li>';
  }).join("");
}

function openBiomeDetails(biomeId, subbiomeId = null) {
  const subbiome = subbiomeId ? getSubbiomeById(subbiomeId) : null;
  const biome = subbiome ? null : getBiomeById(biomeId);
  if (!biome && !subbiome) return;
  const isOperationalSubbiome = Boolean(subbiome && !subbiome.planned);
  const renderCostRows = costs => costs.map(cost => {
    const item = inventoryItems.find(entry => entry.id === cost.itemId);
    const owned = getInventoryCount(inventoryState, cost.itemId);
    return '<div class="biome-detail-cost-row' + (owned < cost.amount ? ' is-insufficient' : '') + '">' +
      '<img src="' + (item?.image || "") + '" alt="' + (item?.name || cost.itemId) + '">' +
      '<span>' + (item?.name || cost.itemId) + '</span><strong>×' + cost.amount + '</strong>' +
      '<small>Owned: ' + owned + '</small></div>';
  }).join("") || '<p class="empty-inventory">No unlock cost configured.</p>';

  elements.biomeDetailName.textContent = subbiome ? subbiome.name : biome.name;
  elements.biomeDetailDescription.textContent = subbiome ? subbiome.description : biome.description;
  elements.biomeDetailComingSoon.hidden = !subbiome?.planned;
  elements.biomeDetailStatusRow.hidden = Boolean(subbiome?.planned);
  elements.biomeDetailCostSection.hidden = Boolean(subbiome?.planned);
  elements.biomeDetailPrestigeRow.hidden = Boolean(subbiome) || !biome?.requiredPrestige;
  elements.biomeDetailSpawnSection.hidden = Boolean(subbiome?.planned);

  if (biome) {
    const unlocked = unlockedBiomeIds.has(biome.id);
    const action = currentSubbiomeId && currentBiomeId === biome.id
      ? "Visit"
      : getBiomeAction({ ...biome, unlocked }, currentBiomeId);
    const status = biome.planned ? "Coming Soon"
      : !unlocked && Number.isSafeInteger(biome.requiredPrestige) && prestigeLevel < biome.requiredPrestige ? "Prestige " + biome.requiredPrestige + " Required"
        : action;
    elements.biomeDetailStatus.textContent = status;
    const costs = getBiomeUnlockCosts(biome);
    elements.biomeDetailCosts.innerHTML = renderCostRows(costs);
    elements.biomeDetailCostSection.hidden = costs.length === 0;
    elements.biomeDetailPrestige.textContent = String(biome.requiredPrestige || 0);
    const spawnRows = renderBiomeSpawnRows(BLOCKS_BY_BIOME[biome.id] || []);
    elements.biomeDetailSpawn.innerHTML = spawnRows;
    elements.biomeDetailSpawnSection.hidden = !spawnRows;
  } else if (isOperationalSubbiome) {
    const isUnlocked = unlockedSubbiomeIds.has(subbiome.id);
    elements.biomeDetailStatus.textContent = currentSubbiomeId === subbiome.id
      ? "Current"
      : isUnlocked ? "Visit" : "Unlock";
    const costs = getSubbiomeUnlockCosts(subbiome);
    elements.biomeDetailCosts.innerHTML = renderCostRows(costs);
    elements.biomeDetailCostSection.hidden = costs.length === 0;
    const spawnRows = renderBiomeSpawnRows(BLOCKS_BY_SUBBIOME[subbiome.id] || []);
    elements.biomeDetailSpawn.innerHTML = spawnRows;
    elements.biomeDetailSpawnSection.hidden = !spawnRows;
  } else {
    elements.biomeDetailStatus.textContent = "Coming Soon";
    elements.biomeDetailCosts.replaceChildren();
    elements.biomeDetailSpawn.replaceChildren();
  }
  elements.biomeDetailOverlay.hidden = false;
  elements.biomeDetailOverlay.setAttribute("aria-hidden", "false");
  elements.biomeDetailCard.focus();
}

function closeBiomeDetails() {
  elements.biomeDetailOverlay.hidden = true;
  elements.biomeDetailOverlay.setAttribute("aria-hidden", "true");
}

function openBiomeUnlockConfirmation(biomeId) {
  const biome = getBiomeById(biomeId);
  const costs = getBiomeUnlockCosts(biome);
  if (!biome || unlockedBiomeIds.has(biomeId) || !costs.length) return;
  if (!canUnlockBiome(biome, prestigeLevel)) {
    showToast("warning", biome.name + " requires Prestige " + biome.requiredPrestige + ".");
    return;
  }
  pendingBiomeUnlockId = biomeId;
  pendingSubbiomeUnlockId = null;
  elements.biomeUnlockTitle.textContent = "Unlock " + biome.name + "?";
  elements.biomeUnlockCosts.innerHTML = costs.map(cost => {
    const item = inventoryItems.find(entry => entry.id === cost.itemId);
    const owned = getInventoryCount(inventoryState, cost.itemId);
    return '<div class="biome-unlock-cost-row' + (owned < cost.amount ? ' is-insufficient' : '') + '">' +
      '<img src="' + (item?.image || "") + '" alt="' + (item?.name || cost.itemId) + '">' +
      '<span>' + (item?.name || cost.itemId) + '</span><strong>' + cost.amount + '</strong>' +
      '<small>Owned: ' + owned + '</small></div>';
  }).join("");
  elements.biomeUnlockConfirm.disabled = !costs.every(cost => getInventoryCount(inventoryState, cost.itemId) >= cost.amount);
  elements.biomeUnlockOverlay.hidden = false;
  elements.biomeUnlockOverlay.setAttribute("aria-hidden", "false");
  elements.biomeUnlockConfirm.focus();
}

function openSubbiomeUnlockConfirmation(subbiomeId) {
  const subbiome = getSubbiomeById(subbiomeId);
  const costs = getSubbiomeUnlockCosts(subbiome);
  if (!subbiome || subbiome.planned || unlockedSubbiomeIds.has(subbiomeId) || !costs.length) return;
  if (!canUnlockSubbiome(subbiome, unlockedBiomeIds)) {
    const parent = getBiomeById(subbiome.biomeId);
    showToast("warning", "Unlock " + (parent?.name || "the parent biome") + " before unlocking this sub-biome.");
    renderMap();
    return;
  }
  pendingBiomeUnlockId = null;
  pendingSubbiomeUnlockId = subbiomeId;
  elements.biomeUnlockTitle.textContent = "Unlock " + subbiome.name + "?";
  elements.biomeUnlockCosts.innerHTML = costs.map(cost => {
    const item = inventoryItems.find(entry => entry.id === cost.itemId);
    const owned = getInventoryCount(inventoryState, cost.itemId);
    return '<div class="biome-unlock-cost-row' + (owned < cost.amount ? ' is-insufficient' : '') + '">' +
      '<img src="' + (item?.image || "") + '" alt="' + (item?.name || cost.itemId) + '">' +
      '<span>' + (item?.name || cost.itemId) + '</span><strong>' + cost.amount + '</strong>' +
      '<small>Owned: ' + owned + '</small></div>';
  }).join("");
  elements.biomeUnlockConfirm.disabled = !costs.every(cost => getInventoryCount(inventoryState, cost.itemId) >= cost.amount);
  elements.biomeUnlockOverlay.hidden = false;
  elements.biomeUnlockOverlay.setAttribute("aria-hidden", "false");
  elements.biomeUnlockConfirm.focus();
}

function closeBiomeUnlockConfirmation() {
  elements.biomeUnlockOverlay.hidden = true;
  elements.biomeUnlockOverlay.setAttribute("aria-hidden", "true");
  pendingBiomeUnlockId = null;
  pendingSubbiomeUnlockId = null;
}

async function confirmBiomeUnlock() {
  if (pendingSubbiomeUnlockId) {
    const subbiome = getSubbiomeById(pendingSubbiomeUnlockId);
    if (!subbiome || subbiome.planned || unlockedSubbiomeIds.has(subbiome.id)) {
      closeBiomeUnlockConfirmation();
      return;
    }
    if (!canUnlockSubbiome(subbiome, unlockedBiomeIds)) {
      closeBiomeUnlockConfirmation();
      const parent = getBiomeById(subbiome.biomeId);
      showToast("warning", "Unlock " + (parent?.name || "the parent biome") + " before unlocking this sub-biome.");
      renderMap();
      return;
    }
    const costs = getSubbiomeUnlockCosts(subbiome);
    if (!costs.length || !costs.every(cost => getInventoryCount(inventoryState, cost.itemId) >= cost.amount)) {
      openSubbiomeUnlockConfirmation(subbiome.id);
      return;
    }
    const nextCounts = { ...inventoryState.counts };
    for (const cost of costs) nextCounts[cost.itemId] = (nextCounts[cost.itemId] || 0) - cost.amount;
    inventoryState = { ...inventoryState, counts: nextCounts };
    unlockedSubbiomeIds.add(subbiome.id);
    closeBiomeUnlockConfirmation();
    renderInventoryCounts();
    if (activePanels.has("inventory")) renderInventory();
    renderMap();
    elements.helper.textContent = subbiome.name + " unlocked.";
    persistGameProgress();
    return;
  }
  const biome = getBiomeById(pendingBiomeUnlockId);
  if (!biome || unlockedBiomeIds.has(biome.id)) { closeBiomeUnlockConfirmation(); return; }
  const costs = getBiomeUnlockCosts(biome);
  if (!canUnlockBiome(biome, prestigeLevel) || !costs.length || !costs.every(cost => getInventoryCount(inventoryState, cost.itemId) >= cost.amount)) {
    openBiomeUnlockConfirmation(biome.id);
    return;
  }
  const nextCounts = { ...inventoryState.counts };
  for (const cost of costs) nextCounts[cost.itemId] = (nextCounts[cost.itemId] || 0) - cost.amount;
  inventoryState = { ...inventoryState, counts: nextCounts };
  unlockedBiomeIds.add(biome.id);
  if (biome.id === "tundra") unlockedSubbiomeIds.add("tundra_frozen_cave");
  const clearedMultiPrestigePenalty = clearMultiPrestigeCurseIfReady();
  awardBiomeUnlockPoints();
  currentBiomeId = biome.id;
  currentSubbiomeId = null;
  burningBlockId = null;
  state = createInitialState(Math.random, currentBiomeId, null, normalizeEquippedPickIds(equipmentState.tool || []));
  closeBiomeUnlockConfirmation();
  closeActivePanel();
  renderInventoryCounts();
  if (activePanels.has("inventory")) renderInventory();
  if (WORKBENCH_PANEL_NAMES.some(name => activePanels.has(name))) renderWorkbench();
  elements.helper.textContent = "Entered " + biome.name + ". The biome was unlocked.";
  render();
  renderMap();
  if (clearedMultiPrestigePenalty) await persistGameProgressImmediately();
  else persistGameProgress();
}

function openItemDetails(id, fallbackTag) {
  const item = getItemDetails(id, fallbackTag);
  if (!item) return;
  elements.detailImage.src = item.image;
  elements.detailImage.alt = item.name;
  elements.detailName.textContent = item.name;
  elements.detailDescription.textContent = item.description;
  elements.detailDescription.hidden = !item.description;
  elements.detailBlockHealth.hidden = true;
  elements.detailBlockTag.hidden = true;
  elements.detailBiomeTagRow.hidden = true;
  elements.detailAbilities.textContent = (item.abilities || []).join(" · ");
  elements.detailAbilities.closest(".detail-abilities").hidden = !(item.abilities || []).length;
  elements.detailDamage.querySelector(".detail-label").textContent = "Damage Stats";
  const damageStats = hasAnyItemTag(item,["Tool","Sword"]) ? getNonZeroDamageStats(item.id) : [];
  elements.detailDamage.hidden = damageStats.length === 0;
  elements.detailDamageList.innerHTML = damageStats.map(({ label, value }) => "<li><span>" + label + "</span><strong>" + formatDamage(value) + "</strong></li>").join("");
  elements.detailTypeRow.hidden = item.category !== "artifact";
  elements.detailType.textContent = item.type || "N/A";
  elements.detailTag.closest(".detail-row").querySelector(".detail-label").textContent = "Tag";
  elements.detailCount.closest(".detail-row").querySelector(".detail-label").textContent = "Quantity";
  elements.detailOrigin.querySelector(".detail-label").textContent = "Origin";
  elements.detailTag.textContent = (item.tags||[]).join(", ") || "N/A";
  const itemBiomeTagNames = getBiomeTagNames(getBiomeTags(item));
  elements.detailBiomeTagValue.textContent = itemBiomeTagNames.join(", ") || "N/A";
  elements.detailBiomeTagRow.hidden = itemBiomeTagNames.length === 0;
  elements.detailCount.textContent = String(getInventoryCount(inventoryState, item.id));
  elements.detailCount.closest(".detail-row").hidden = hasAnyItemTag(item,["Tool","Sword","Artifact"]);
  elements.detailDuplicate.dataset.itemId = item.id;
  elements.detailDuplicate.hidden = !hasAnyItemTag(item,["Item","Liquid"]);
  updateDetailEquipButton(item.id);
  if (item.origin) {
    elements.detailOrigin.hidden = false;
    const originImage = elements.detailOrigin.querySelector("img");
    originImage.hidden = !item.origin.image;
    if (item.origin.image) {
      originImage.src = item.origin.image;
      originImage.alt = item.origin.name;
    }
    elements.detailOrigin.querySelector(".origin-name").textContent = item.origin.name + (item.origin.spawnChance === null ? "" : " · Spawn Chance: " + item.origin.spawnChance + "%");
  } else {
    elements.detailOrigin.hidden = true;
  }
  elements.detailOverlay.hidden = false;
  elements.detailOverlay.setAttribute("aria-hidden", "false");
  elements.detailCard.focus();
}

function openBlockEncyclopediaDetails(block) {
  if (!block || getDestroyedBlockCount(block.id) < 1) return;
  elements.detailTypeRow.hidden = true;
  const destroyedCount = getDestroyedBlockCount(block.id);
  const foundIn = BIOMES.filter(biome => (BLOCKS_BY_BIOME[biome.id] || []).some(entry => entry.id === block.id));
  const foundInSubbiomes = getSubbiomes("plains").filter(subbiome => (BLOCKS_BY_SUBBIOME[subbiome.id] || []).some(entry => entry.id === block.id));
  const foundLocations = [...foundIn.map(biome => biome.name), ...foundInSubbiomes.map(subbiome => subbiome.name)];
  const drops = getBlockDrops(block);

  elements.detailImage.src = block.image;
  elements.detailImage.alt = block.name;
  elements.detailName.textContent = block.name;
  elements.detailDescription.textContent = (BLOCK_DESCRIPTIONS[block.id] || "A block with a mysterious past and a very breakable future.") + " Found in: " + foundLocations.join(", ") + ".";
  elements.detailDescription.hidden = false;
  elements.detailBlockHealthValue.textContent = block.maxHp.toLocaleString("en-US");
  elements.detailBlockTagValue.textContent = getBlockTags(block).join(" · ");
  const blockBiomeTags = getBiomeTags(block);
  elements.detailBiomeTagValue.textContent = getBiomeTagNames(blockBiomeTags).join(", ") || "N/A";
  elements.detailBiomeTagRow.hidden = blockBiomeTags.length === 0;
  elements.detailBlockTag.hidden = false;
  elements.detailBlockHealth.hidden = false;
  elements.detailAbilities.hidden = true;

  elements.detailDamage.querySelector(".detail-label").textContent = "Drops";
  elements.detailDamage.hidden = drops.length === 0;
  elements.detailDamageList.innerHTML = drops.map(drop => {
    const item = inventoryItems.find(entry => entry.id === drop.itemId);
    return "<li><span>" + (item?.name || drop.itemId) + "</span><strong>×" + drop.amount.toLocaleString("en-US") + "</strong></li>";
  }).join("");

  elements.detailOrigin.hidden = false;
  elements.detailOrigin.querySelector(".detail-label").textContent = "Found In";
  const originImage = elements.detailOrigin.querySelector("img");
  originImage.hidden = true;
  originImage.removeAttribute("src");
  elements.detailOrigin.querySelector(".origin-name").textContent = foundLocations.join(", ");

  elements.detailTag.closest(".detail-row").querySelector(".detail-label").textContent = "Type";
  elements.detailTag.textContent = "Block";
  elements.detailCount.closest(".detail-row").querySelector(".detail-label").textContent = "Blocks Destroyed";
  elements.detailCount.textContent = destroyedCount.toLocaleString("en-US");
  elements.detailCount.closest(".detail-row").hidden = false;
  elements.detailDuplicate.hidden = true;
  elements.detailEquip.hidden = true;

  elements.detailOverlay.hidden = false;
  elements.detailOverlay.setAttribute("aria-hidden", "false");
  elements.detailCard.focus();
}

function openDuplicateConfirmation(itemId) {
  const item = inventoryItems.find((entry) => entry.id === itemId);
  if (!item || !hasAnyItemTag(item,["Item","Liquid"])) return;
  pendingDuplicateItemId = itemId;
  elements.duplicateImage.src = item.image;
  elements.duplicateImage.alt = item.name;
  elements.duplicateName.textContent = item.name;
  const owned = getInventoryCount(inventoryState, itemId);
  const duplicateCost = getDuplicateCost(item.biomeId);
  const canDuplicate = owned >= 1 && catalystBalance >= duplicateCost;
  elements.duplicateMessage.textContent = owned < 1
    ? "You must own at least 1 copy of this item before duplicating it."
    : catalystBalance < duplicateCost
      ? "Not enough Infinity Catalyst."
      : "Spend " + duplicateCost + " IC to receive " + DUPLICATE_AMOUNT + " additional " + item.name + "?";
  elements.duplicateOverlay.querySelector("#duplicate-cost-value").textContent = duplicateCost + " IC";
  elements.duplicateOverlay.querySelector("#duplicate-amount-value").textContent = String(DUPLICATE_AMOUNT);
  if (owned < 1) showToast("warning", "You need at least 1 item before duplicating it.");
  else if (catalystBalance < duplicateCost) showToast("warning", "Not enough Infinity Catalyst.");
  elements.duplicateConfirm.disabled = !canDuplicate;
  elements.duplicateOverlay.hidden = false;
  elements.duplicateOverlay.setAttribute("aria-hidden", "false");
  elements.duplicateConfirm.focus();
}

function closeDuplicateConfirmation() {
  elements.duplicateOverlay.hidden = true;
  elements.duplicateOverlay.setAttribute("aria-hidden", "true");
  pendingDuplicateItemId = null;
}

function confirmDuplicate() {
  if (!pendingDuplicateItemId) return;
  const duplicateItemData = inventoryItems.find(item => item.id === pendingDuplicateItemId);
  const result = duplicateItem(catalystBalance, inventoryState, pendingDuplicateItemId, duplicateItemData?.biomeId);
  if (!result.success) {
    elements.duplicateMessage.textContent = result.reason === "missing-prototype"
      ? "You must own at least 1 copy of this item before duplicating it."
      : "Not enough Infinity Catalyst.";
    elements.duplicateConfirm.disabled = true;
    return;
  }
  const duplicatedItemId = pendingDuplicateItemId;
  catalystBalance = result.balance;
  inventoryState = result.inventoryState;
  renderCurrency();
  renderInventoryCounts();
  if (!elements.inventory.hidden) renderInventory();
  closeDuplicateConfirmation();
  closeItemDetails();
  elements.helper.textContent = "Duplicated " + inventoryItems.find((item) => item.id === duplicatedItemId)?.name + " ×" + DUPLICATE_AMOUNT + ".";
}

function performClickDuplicate(itemId) {
  const item = inventoryItems.find(entry => entry.id === itemId);
  if (!item || !hasAnyItemTag(item,["Item","Liquid"])) return;
  const result = duplicateItem(catalystBalance, inventoryState, itemId, item.biomeId);
  if (!result.success) {
    const message = result.reason === "missing-prototype"
      ? "You need at least 1 " + item.name + " as a prototype before duplicating it."
      : result.reason === "insufficient-ic"
        ? "Not enough Infinity Catalyst to duplicate " + item.name + "."
        : "This item cannot be duplicated.";
    showToast("danger", message);
    return;
  }
  catalystBalance = result.balance;
  inventoryState = result.inventoryState;
  renderCurrency();
  renderInventoryCounts();
  if (!elements.inventory.hidden) renderInventory();
  elements.helper.textContent = "Duplicated " + item.name + " ×" + DUPLICATE_AMOUNT + ".";
  persistGameProgress();
}

function closeItemDetails() {
  elements.detailOverlay.hidden = true;
  elements.detailOverlay.setAttribute("aria-hidden", "true");
}

function renderPrestigeConfirmation() {
  const maxCount = getMultiPrestigeMaxCount(BIOMES, unlockedBiomeIds, prestigeLevel);
  const canChooseMultiple = prestigeLevel >= MULTI_PRESTIGE_UNLOCK_LEVEL && maxCount > 1;
  selectedPrestigeCount = Math.max(1, Math.min(maxCount || 1, selectedPrestigeCount));
  if (!canChooseMultiple) selectedPrestigeCount = 1;
  elements.prestigeMultiControls.hidden = !canChooseMultiple;
  elements.prestigeCountSelect.innerHTML = Array.from({ length: Math.max(1, maxCount) }, (_, index) => {
    const count = index + 1;
    return '<option value="' + count + '">' + count + '× Prestige</option>';
  }).join("");
  elements.prestigeCountSelect.value = String(selectedPrestigeCount);
  const nextLockedBiome = BIOMES.find(biome => !unlockedBiomeIds.has(biome.id));
  const nextRequirement = Number.isSafeInteger(nextLockedBiome?.requiredPrestige) ? nextLockedBiome.requiredPrestige : 0;
  elements.prestigeMultiLimit.textContent = "Maximum: ×" + maxCount
    + (nextRequirement > prestigeLevel
      ? " — " + nextLockedBiome.name + " requires Prestige " + nextRequirement + "."
      : " — limited by the next locked biome and the Prestige cap.");
  const count = selectedPrestigeCount;
  const reward = (5 + getSkillBonuses().extraPrestigeSP) * count;
  elements.prestigeReward.textContent = "You will gain +" + count + " Prestige and +" + reward
    + " Skill Tree Points. All biome unlocks will be reset, so their costs must be paid again. Your Infinity Catalyst balance will remain.";
  const targetId = count > 1 ? getPrestigePenaltyBiomeId(BIOMES, prestigeLevel + count) : null;
  const targetBiome = targetId ? getBiomeById(targetId) : null;
  elements.prestigePenaltyPreview.textContent = targetBiome
    ? "Multi-Prestige penalty: Block damage is reduced by 25% until " + targetBiome.name + " is unlocked."
    : count > 1
      ? "Multi-Prestige applies a 25% block-damage penalty until the latest eligible biome is unlocked."
      : "Single Prestige does not apply a block-damage penalty.";
}

function openPrestigeConfirmation() {
  const eligibility = getCurrentPrestigeEligibility();
  if (!eligibility.allowed) {
    showToast("warning", eligibility.reason === "max-prestige-reached"
      ? "Maximum Prestige level (" + MAX_PRESTIGE_LEVEL + ") has been reached."
      : eligibility.reason === "encyclopedia-incomplete"
        ? "Discover all remaining Encyclopedia blocks before using Prestige (" + eligibility.encyclopedia.missing + " remaining)."
        : "Unlock all current biomes before using Prestige.");
    renderMap();
    return;
  }
  selectedPrestigeCount = 1;
  renderPrestigeConfirmation();
  elements.prestigeOverlay.hidden = false;
  elements.prestigeOverlay.setAttribute("aria-hidden", "false");
  elements.prestigeConfirm.focus();
}

function closePrestigeConfirmation() {
  elements.prestigeOverlay.hidden = true;
  elements.prestigeOverlay.setAttribute("aria-hidden", "true");
  selectedPrestigeCount = 1;
}

async function performPrestige() {
  const eligibility = getCurrentPrestigeEligibility();
  if (!eligibility.allowed) {
    closePrestigeConfirmation();
    renderMap();
    showToast("warning", eligibility.reason === "max-prestige-reached"
      ? "Maximum Prestige level (" + MAX_PRESTIGE_LEVEL + ") has been reached."
      : eligibility.reason === "encyclopedia-incomplete"
        ? "Prestige requirements are no longer met. " + eligibility.encyclopedia.missing + " Encyclopedia blocks remain undiscovered."
        : "Prestige requirements are no longer met.");
    return;
  }
  const maxCount = getMultiPrestigeMaxCount(BIOMES, unlockedBiomeIds, prestigeLevel);
  const prestigeCount = selectedPrestigeCount;
  if (!Number.isSafeInteger(prestigeCount) || prestigeCount < 1 || prestigeCount > maxCount) {
    closePrestigeConfirmation();
    showToast("warning", "The selected Multi-Prestige amount is no longer available. Reopen the confirmation and choose again.");
    return;
  }

  finishArtifactDrag(null, true);
  finishEquipmentDrag(null, true);
  finishWorldDrag(null, true);
  const skillBonuses = getSkillBonuses();
  const keepAllArtifacts = skillBonuses.keepArtifactsOnPrestige;
  const keepArtifactHotbarSlots = skillBonuses.keepArtifactHotbarSlots;
  const keepWorkbenchStations = skillBonuses.keepWorkbenchStationsOnPrestige;
  const artifactRetention = getPrestigeArtifactRetention(
    equipmentState,
    keepArtifactHotbarSlots,
    keepAllArtifacts,
  );
  const preservedArtifactEquipment = artifactRetention.artifact;
  const preservedArtifactPins = artifactRetention.artifactPinnedSlots;
  // Pinned slots keep only their visual assignment. They do not count as
  // retained Inventory items and must be re-crafted before becoming active.
  const keptArtifactIds = artifactRetention.retainedInventoryIds;
  const preservedArtifactAbilities = keepAllArtifacts || keptArtifactIds.size ? artifactAbilityState : null;
  const preservedArtifacts = INVENTORY_ITEMS.filter(item => hasItemTag(item,"Artifact")).map(item => ({
    id:item.id,
    count:keepAllArtifacts || keptArtifactIds.has(item.id)
      ? Math.max(getInventoryCount(inventoryState,item.id),(equipmentState.artifact||[]).includes(item.id)?1:0)
      : 0,
  })).filter(entry => entry.count > 0);

  // Preserve whether every released biome had already been unlocked before
  // Prestige resets the biome set to Plains. This selects the Curse expiry rule.
  const allBiomesUnlockedBeforePrestige = BIOMES
    .filter(biome => !biome.planned)
    .every(biome => unlockedBiomeIds.has(biome.id));
  // Calculate one reward per completed cycle before applying the Prestige batch.
  prestigeCycleHistory = appendPrestigeCycleHistory(prestigeCycleHistory, {
    ...prestigeCycleContext,
    discoveryMultiplier: prestigeCycleContext.curseExpiredEarly ? 1 : prestigeCycleContext.discoveryMultiplier,
    prestigeLevel,
    eligibleBiomeIds: [...unlockedBiomeIds],
    discoveredBlockIds: [...discoveredBlockIds],
  }, prestigeLevel, BIOMES);
  const prestigeRewardPerCycle = 5 + getSkillBonuses().extraPrestigeSP;
  prestigeLevel += prestigeCount;
  const totalPrestigeReward = prestigeRewardPerCycle * prestigeCount;
  awardSkillPoints("prestige", totalPrestigeReward);
  multiPrestigePenaltyBiomeId = prestigeCount > 1
    ? getPrestigePenaltyBiomeId(BIOMES, prestigeLevel) : null;
  multiPrestigeDiscoveryMultiplier = multiPrestigePenaltyBiomeId
    ? getMultiPrestigeDiscoveryMultiplier(prestigeCount) : 1;
  multiPrestigeAllBiomesUnlockedAtPrestige = Boolean(
    multiPrestigePenaltyBiomeId && allBiomesUnlockedBeforePrestige,
  );
  prestigeCycleContext = createPrestigeCycleContext({
    contentVersion: BLOCK_CONTENT_VERSION,
    discoveryMultiplier: multiPrestigeDiscoveryMultiplier,
    blockDiscoveryMultiplier: getSkillBonuses().blockDiscoveryMultiplier,
    curseExpiredEarly: false,
  }, BLOCK_CONTENT_VERSION);

  discoveredBlockIds.clear();
  lastFurnaceTickAt = Date.now();
  const biomeProgress = createPrestigeBiomeReset();
  currentBiomeId = biomeProgress.currentBiomeId;
  currentSubbiomeId = null;
  burningBlockId = null;
  unlockedSubbiomeIds.clear();
  unlockedBiomeIds.clear();
  biomeProgress.unlockedBiomeIds.forEach(id => unlockedBiomeIds.add(id));
  state = createInitialState(Math.random, currentBiomeId, null, normalizeEquippedPickIds(equipmentState.tool || []));
  inventoryState = createInventoryState(inventoryItems);
  for (const entry of preservedArtifacts) inventoryState = addInventoryItem(inventoryState,entry.id,entry.count);
  equipmentState = createEquipmentState();
  equipmentState.artifact = preservedArtifactEquipment;
  equipmentState.artifactPinnedSlots = preservedArtifactPins;
  artifactAbilityState = preservedArtifactAbilities || createArtifactAbilityState(getSkillBonuses().artifactUseLimit);
  equippedToolId = null;
  furnaceState = createFurnaceState();
  workbenchState = resetWorkbenchForPrestige(workbenchState, keepWorkbenchStations);
  activeWorkbenchPage = "crafting_table";
  localStorage.setItem(WORKBENCH_PAGE_KEY, "crafting_table");
  activeCategory = "item";
  activeCraftCategory = "item";
  pendingDuplicateItemId = null;
  pendingBiomeUnlockId = null;
  pendingSubbiomeUnlockId = null;
  elements.worldItems.replaceChildren();
  closePrestigeConfirmation();
  closeDuplicateConfirmation();
  closeItemDetails();
  closeActivePanel();
  renderCurrency();
  renderInventoryCounts();
  render();
  renderWorkbench();
  renderGear();
  activeMapMode = "biome";
  activeMapAct = 1;
  elements.helper.textContent = "Prestige " + prestigeCount + "× complete. +" + totalPrestigeReward + " Skill Points.";
  showToast("danger", "Prestige complete! +" + prestigeCount + " Prestige and +" + totalPrestigeReward + " Skill Points. Returned to Plains. All biome unlocks have been reset.");
  await persistGameProgressImmediately();
}

function renderGameSettings() {
  document.querySelectorAll("[data-game-setting]").forEach(input => {
    input.checked = Boolean(gameSettings[input.dataset.gameSetting]);
  });
  document.querySelectorAll("[data-game-setting-select]").forEach(input => {
    input.value = String(gameSettings[input.dataset.gameSettingSelect]);
  });
  document.querySelectorAll("[data-game-setting-range]").forEach(input => {
    const settingName = input.dataset.gameSettingRange;
    const value = gameSettings[settingName];
    input.value = String(value);
    const output = document.querySelector('[data-setting-output="' + settingName + '"]');
    if (output) output.textContent = (value > 0 && settingName === "liquidSourceOffset" ? "+" : "") + value + "%";
  });
  elements.waterPuddle.style.setProperty("--liquid-source-height", getLiquidSourceDisplayHeight(gameSettings.liquidSourceHeight, Number.isFinite(state.waterSourcePercent) ? state.waterSourcePercent : 0) + "%");
  elements.waterPuddle.style.setProperty("--liquid-source-offset", gameSettings.liquidSourceOffset + "%");
}




function getDailyQuestSources() {
  const equippedPickIds = normalizeEquippedPickIds(equipmentState.tool || []);
  const sources = [];
  for (const biome of BIOMES) {
    if (!unlockedBiomeIds.has(biome.id)) continue;
    const blocks = BLOCKS_BY_BIOME[biome.id] || [];
    if (blocks.length) sources.push({
      id: biome.id,
      name: biome.name,
      blocks: getPickSpawnRates(blocks, equippedPickIds),
    });
  }
  for (const subbiome of SUBBIOMES) {
    if (!unlockedSubbiomeIds.has(subbiome.id)) continue;
    const blocks = BLOCKS_BY_SUBBIOME[subbiome.id] || [];
    if (blocks.length) sources.push({
      id: subbiome.id,
      name: subbiome.name,
      blocks: getPickSpawnRates(blocks, equippedPickIds),
    });
  }
  return sources;
}

function getEquipmentBlockDamageBonuses(block) {
  const bonuses = { ...getSkillBonuses() };
  const artifacts = getActiveEquippedArtifactIds(equipmentState, inventoryState.counts);
  if (artifacts.includes("emerald_pendant")) bonuses.blockDamage = (bonuses.blockDamage || 0) + 15;
  const freezingActive = getActiveBuffs(
    buffState, furnaceState, currentBiomeId, getActiveCurseOfRegressions(),
    normalizeEquippedPickIds(equipmentState.tool || []), artifacts,
  ).some(buff => buff.id === "freezing");
  if (artifacts.includes("permafrost_shield") && freezingActive) {
    bonuses.blockDamagePercent = (bonuses.blockDamagePercent || 0) + (currentBiomeId === "tundra" ? 0.5 : 0.25);
  }
  return bonuses;
}
function getDailyQuestBlockDamage(block) {
  const equippedPickIds = normalizeEquippedPickIds(equipmentState.tool || []);
  const equippedDamageIds = [...(equipmentState.tool || []), ...(equipmentState.sword || [])].filter(Boolean);
  const baseDamage = getBlockDamage(equippedDamageIds, block, getEquipmentBlockDamageBonuses(block));
  const consistentPickDamage = getPickAbilityDamage(baseDamage, block, equippedPickIds, () => 1);
  return applyMultiPrestigeBlockDamagePenalty(consistentPickDamage, Boolean(getActiveCurseOfRegressions()));
}

function ensureDailyQuestState() {
  const today = getDailyQuestDayKey();
  const normalized = normalizeDailyQuestState(dailyQuestState);
  if (normalized?.dayKey === today && normalized.quests.length === DAILY_QUEST_COUNT) {
    dailyQuestState = normalized;
    return false;
  }
  dailyQuestState = generateDailyQuestState({
    dayKey: today,
    sources: getDailyQuestSources(),
    getBlockDamage: getDailyQuestBlockDamage,
  });
  return true;
}

function renderDailyQuests() {
  const list = document.querySelector("#daily-quest-list");
  const rerollCount = document.querySelector("#daily-quest-reroll-count");
  const claimButton = document.querySelector("#daily-quest-claim");
  if (!list || !rerollCount || !claimButton) return;
  ensureDailyQuestState();
  rerollCount.textContent = "Rerolls remaining: "
    + Math.max(0, DAILY_QUEST_REROLL_LIMIT - (dailyQuestState?.rerollsUsed || 0))
    + "/" + DAILY_QUEST_REROLL_LIMIT;
  const pendingRewardIC = dailyQuestState?.pendingRewardIC || 0;
  claimButton.textContent = pendingRewardIC > 0 ? "Claim +" + pendingRewardIC + " IC" : "No rewards to claim";
  claimButton.disabled = pendingRewardIC < 1;
  list.replaceChildren();
  const fragment = document.createDocumentFragment();
  for (const quest of dailyQuestState?.quests || []) {
    const card = document.createElement("article");
    card.className = "daily-quest-card" + (quest.completed ? " is-complete" : "");
    card.dataset.dailyQuestId = quest.id;
    const heading = document.createElement("div");
    heading.className = "daily-quest-heading";
    const title = document.createElement("strong");
    title.textContent = quest.type === "block" ? quest.blockName : quest.tagName + " Blocks";
    const reward = document.createElement("span");
    reward.className = "daily-quest-reward";
    reward.textContent = "+" + quest.rewardIC + " IC";
    heading.append(title, reward);
    const description = document.createElement("p");
    description.className = "daily-quest-description";
    description.textContent = quest.type === "block"
      ? "Destroy " + quest.blockName + " in " + quest.sourceName + "."
      : "Destroy " + quest.tagName + " blocks in " + quest.sourceName + ".";
    const progressLine = document.createElement("div");
    progressLine.className = "daily-quest-progress-line";
    const progressText = document.createElement("span");
    progressText.textContent = quest.progress + " / " + quest.targetCount;
    const status = document.createElement("span");
    status.textContent = quest.completed ? "Completed" : "In progress";
    progressLine.append(progressText, status);
    const progressTrack = document.createElement("div");
    progressTrack.className = "daily-quest-progress-track";
    progressTrack.setAttribute("role", "progressbar");
    progressTrack.setAttribute("aria-valuemin", "0");
    progressTrack.setAttribute("aria-valuemax", String(quest.targetCount));
    progressTrack.setAttribute("aria-valuenow", String(quest.progress));
    progressTrack.setAttribute("aria-label", title.textContent + " quest progress");
    const progressFill = document.createElement("span");
    progressFill.className = "daily-quest-progress-fill";
    progressFill.style.width = (100 * quest.progress / quest.targetCount) + "%";
    progressTrack.append(progressFill);
    const footer = document.createElement("div");
    footer.className = "daily-quest-footer";
    const type = document.createElement("small");
    type.textContent = quest.type === "block" ? "Block Quest" : "Block Tag Quest";
    const reroll = document.createElement("button");
    reroll.type = "button";
    reroll.className = "more-secondary-button daily-quest-reroll";
    reroll.dataset.dailyQuestReroll = quest.id;
    reroll.textContent = "Reroll";
    reroll.disabled = (dailyQuestState?.rerollsUsed || 0) >= DAILY_QUEST_REROLL_LIMIT;
    footer.append(type, reroll);
    card.append(heading, description, progressLine, progressTrack, footer);
    fragment.append(card);
  }
  list.append(fragment);
}

function handleDailyQuestReroll(event) {
  const button = event.target.closest("[data-daily-quest-reroll]");
  if (!button || button.disabled) return;
  if (ensureDailyQuestState()) {
    renderDailyQuests();
    persistGameProgress();
    return;
  }
  const result = rerollDailyQuest(dailyQuestState, button.dataset.dailyQuestReroll, {
    sources: getDailyQuestSources(),
    getBlockDamage: getDailyQuestBlockDamage,
  });
  if (!result.success) return;
  dailyQuestState = result.state;
  renderDailyQuests();
  persistGameProgress();
}

function handleDailyQuestClaim() {
  const result = claimDailyQuestRewards(dailyQuestState);
  if (!result.rewardIC) return;
  dailyQuestState = result.state;
  catalystBalance = Math.min(Number.MAX_SAFE_INTEGER, catalystBalance + result.rewardIC);
  renderCurrency();
  renderDailyQuests();
  showToast("notice", "Daily Quest rewards claimed: +" + result.rewardIC + " IC.");
  persistGameProgress();
}

function getDestroyedBlockCount(blockId) {
  const count = destroyedBlockCounts?.[blockId];
  return Number.isSafeInteger(count) && count > 0 ? count : 0;
}

function recordDestroyedBlock(block, { countForDailyQuest = false } = {}) {
  if (!block?.id || !ALL_KNOWN_BLOCKS.some(entry => entry.id === block.id)) return;
  const current = getDestroyedBlockCount(block.id);
  destroyedBlockCounts[block.id] = Math.min(Number.MAX_SAFE_INTEGER, current + 1);

  if (countForDailyQuest) {
    ensureDailyQuestState();
    const questProgress = progressDailyQuestState(dailyQuestState, block);
    if (questProgress.state) {
      dailyQuestState = questProgress.state;
      if (questProgress.completedQuests.length > 0) {
        const completedNames = questProgress.completedQuests.map(quest => quest.type === "block" ? quest.blockName : quest.tagName + " Blocks");
        showToast("notice", "Daily Quest completed: " + completedNames.join(", ") + ". Claim your reward in Daily Quest.");
      }
      if (document.querySelector("#drawer-quest")?.open) renderDailyQuests();
    }
  }

  if (!discoveredBlockIds.has(block.id)) {
    // Capture the active multiplier before marking this block discovered. The
    // final Encyclopedia entry must still receive the full Curse reward before
    // the all-biomes completion condition clears the Curse.
    const curseMultiplier = prestigeLevel >= 1
      ? getActiveCurseOfRegressions()?.spMultiplier || 1
      : 1;
    discoveredBlockIds.add(block.id);
    enqueueEncyclopediaDiscoveryToast(block);
    if (prestigeLevel >= 1) {
      const pointsAwarded = awardSkillPoints("encyclopedia", curseMultiplier * getSkillBonuses().blockDiscoveryMultiplier);
      if (pointsAwarded > 0) showToast("warning", "Upgrade Points +" + pointsAwarded + ".");
    }
    clearMultiPrestigeCurseIfReady();
  }

  if (activeMorePage === "encyclopedia" && encyclopediaView === "blocks") renderBlockEncyclopedia();
}

function renderBlockEncyclopedia() {
  const blockList = document.querySelector("#block-encyclopedia-list");
  if (!blockList) return;
  const openBiomeIds = new Set([...blockList.querySelectorAll("details[open]")].map(drawer => drawer.dataset.encyclopediaBiome));

  const drawers = BIOMES
    .filter(biome => Array.isArray(BLOCKS_BY_BIOME[biome.id]) && BLOCKS_BY_BIOME[biome.id].length)
    .map(biome => {
      const biomeBlocks = BLOCKS_BY_BIOME[biome.id] || [];
      const subbiomeBlocks = SUBBIOMES
        .filter(subbiome => subbiome.biomeId === biome.id)
        .flatMap(subbiome => BLOCKS_BY_SUBBIOME[subbiome.id] || [])
        .filter(block => !biomeBlocks.some(entry => entry.id === block.id));
      const blocks = [...biomeBlocks, ...subbiomeBlocks];
      const locked = !unlockedBiomeIds.has(biome.id);
      const rows = chunkItems(blocks, 9).map(row => '<div class="item-row">' + row.map(block => {
        const destroyedCount = getDestroyedBlockCount(block.id);
        const discovered = discoveredBlockIds.has(block.id);
        return '<div class="inventory-slot encyclopedia-block-slot" data-block-id="' + block.id + '">' +
          '<button class="inventory-item-button" type="button" data-encyclopedia-block="' + block.id + '"' +
            (discovered
              ? ' aria-label="View ' + block.name + ' details" title="' + block.name + '"'
              : ' aria-label="Undiscovered block" title="Undiscovered block" disabled') + '>' +
            (discovered
              ? '<img src="' + block.image + '" alt="" loading="lazy">'
              : '<span class="encyclopedia-block-unknown" aria-hidden="true">?</span>') +
          '</button>' +
          (destroyedCount > 0 ? '<span class="item-count" title="Blocks destroyed">' + formatItemCount(destroyedCount) + '</span>' : '') +
        '</div>';
      }).join("") + '</div>').join("");
      const open = openBiomeIds.size ? openBiomeIds.has(biome.id) : expandedInventoryItemDrawers.has(biome.id);
      return '<details class="biome-drawer" data-encyclopedia-biome="' + biome.id + '"' + (open ? " open" : "") + '>' +
        '<summary><span>' + biome.name + '</span>' +
        (locked ? '<span class="biome-lock-badge">LOCKED</span>' : '') +
        '<span class="drawer-arrow" aria-hidden="true">⌄</span></summary>' +
        '<div class="biome-content"><section class="inventory-section"><h3>Blocks</h3>' +
        (rows || '<p class="empty-inventory">No blocks available yet</p>') +
        '</section></div></details>';
    }).join("");

  blockList.innerHTML = drawers || '<p class="empty-inventory">No blocks are available yet.</p>';
  blockList.querySelectorAll("[data-encyclopedia-biome]").forEach(drawer => {
    drawer.addEventListener("toggle", () => {
      const biomeId = drawer.dataset.encyclopediaBiome;
      if (drawer.open) expandedInventoryItemDrawers.add(biomeId);
      else expandedInventoryItemDrawers.delete(biomeId);
      saveExpandedInventoryItemDrawers();
    });
  });
}

function renderBuffEncyclopedia() {
  const list = document.querySelector("#buff-encyclopedia-list");
  if (!list) return;
  list.replaceChildren();
  for (const buff of BUFF_ENCYCLOPEDIA) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "buff-encyclopedia-card";
    button.dataset.buffEncyclopedia = buff.id;
    button.setAttribute("aria-label", "Open " + buff.name + " details");
    const icon = document.createElement("span");
    icon.className = "buff-encyclopedia-icon";
    icon.textContent = buff.icon;
    icon.setAttribute("aria-hidden", "true");
    const title = document.createElement("span");
    title.className = "buff-encyclopedia-name";
    title.textContent = buff.name;
    button.append(icon, title);
    button.addEventListener("click", () => openBuffDetails(buff.id));
    list.append(button);
  }
}

function setEncyclopediaView(view = "menu") {
  encyclopediaView = ["menu", "blocks", "creatures", "buffs"].includes(view) ? view : "menu";
  const options = document.querySelector("#encyclopedia-options");
  const blocks = document.querySelector("#block-encyclopedia-content");
  const creatures = document.querySelector("#creature-encyclopedia-content");
  const buffs = document.querySelector("#buff-encyclopedia-content");
  options.hidden = encyclopediaView !== "menu";
  blocks.hidden = encyclopediaView !== "blocks";
  creatures.hidden = encyclopediaView !== "creatures";
  buffs.hidden = encyclopediaView !== "buffs";
  if (encyclopediaView === "blocks") renderBlockEncyclopedia();
  if (encyclopediaView === "buffs") renderBuffEncyclopedia();
  if (encyclopediaView === "menu") elements.moreTitle.textContent = "Encyclopedia";
  if (encyclopediaView === "blocks") elements.moreTitle.textContent = "Block Encyclopedia";
  if (encyclopediaView === "creatures") elements.moreTitle.textContent = "Creature Encyclopedia";
  if (encyclopediaView === "buffs") elements.moreTitle.textContent = "Buff Encyclopedia";
  elements.moreBack.hidden = false;
  elements.morePanel.scrollTop = 0;
}

function setMorePage(page = "menu") {
  const pages = ["menu", "settings", "encyclopedia", "account"];
  activeMorePage = pages.includes(page) ? page : "menu";
  const titles = { menu: "More", settings: "Setting", encyclopedia: "Encyclopedia", account: "Google Account" };
  elements.moreTitle.textContent = titles[activeMorePage];
  elements.moreBack.hidden = activeMorePage === "menu";
  elements.moreMenu.hidden = activeMorePage !== "menu";
  document.querySelectorAll("#more-panel [data-more-content]").forEach(section => {
    if (section.dataset.moreContent !== "menu") section.hidden = section.dataset.moreContent !== activeMorePage;
  });
  if (activeMorePage === "settings") renderGameSettings();
  if (activeMorePage === "account") refreshManualSaveSlots();
  if (activeMorePage === "encyclopedia") setEncyclopediaView("menu");
  elements.morePanel.scrollTop = 0;
}

const CLOUD_ACTION_TIMEOUT_MS = 15_000;
const cloudAccountStatus = document.querySelector("#cloud-account-status");
const cloudAccountUser = document.querySelector("#cloud-account-user");
const cloudSignInButton = document.querySelector("#cloud-sign-in");
const cloudSignOutButton = document.querySelector("#cloud-sign-out");
const cloudSignOutOverlay = document.querySelector("#cloud-sign-out-overlay");
const cloudSignOutConfirmButton = document.querySelector("#cloud-sign-out-confirm");
const cloudSignOutCancelButton = document.querySelector("#cloud-sign-out-cancel");
const cloudConflict = document.querySelector("#cloud-conflict");
let pendingCloudSave = null;
let pendingLegacySave = null;
let renderedCloudAccountId = null;
let hasRenderedCloudAccount = false;
let resolveCloudSignOutConfirmation = null;
let gameProgressResetInProgress = false;
function closeCloudSignOutConfirmation(confirmed) {
  if (!resolveCloudSignOutConfirmation) return;
  const resolve = resolveCloudSignOutConfirmation;
  resolveCloudSignOutConfirmation = null;
  cloudSignOutOverlay.hidden = true;
  cloudSignOutOverlay.setAttribute("aria-hidden", "true");
  resolve(confirmed);
  cloudSignOutButton.focus();
}
function requestCloudSignOutConfirmation() {
  return new Promise(resolve => {
    resolveCloudSignOutConfirmation = resolve;
    cloudSignOutOverlay.hidden = false;
    cloudSignOutOverlay.setAttribute("aria-hidden", "false");
    cloudSignOutConfirmButton.focus();
  });
}
function setCloudStatus(message, state = "info") {
  cloudAccountStatus.textContent = message;
  cloudAccountStatus.dataset.state = state;
  if (state === "saved") window.setTimeout(() => refreshManualSaveSlots(), 0);
}
function renderCloudAccount(user) {
  const nextAccountId = user?.uid || null;
  if (hasRenderedCloudAccount && nextAccountId !== renderedCloudAccountId) {
    // A conflict belongs to the account that produced it. Never leave an old
    // account's Cloud Save available after signing out or switching accounts.
    pendingCloudSave = null;
    pendingLegacySave = null;
    cloudConflict.hidden = true;
  }
  renderedCloudAccountId = nextAccountId;
  hasRenderedCloudAccount = true;
  cloudSignInButton.hidden = Boolean(user);
  cloudSignOutButton.hidden = !user;
  cloudAccountUser.textContent = user ? (user.displayName || user.email || "Google account connected") : "Not signed in";
  updateCloudAutoSaveCountdown();
  document.querySelector("#cloud-account-avatar").textContent = user
    ? (user.displayName || user.email || "G").trim().charAt(0).toUpperCase()
    : "G";
}
function updateCloudAutoSaveCountdown() {
  const countdowns = document.querySelectorAll("#cloud-auto-save-countdown, [data-cloud-auto-save-countdown]");
  if (countdowns.length === 0) return;
  const signedIn = !cloudSignOutButton.hidden;
  const remainingMs = getAutoSaveCountdownMs();
  let label = "";
  if (signedIn && remainingMs === null) {
    // Auto Save cannot run until Cloud Save is ready or the player resolves
    // the Choose Game Progress prompt. Keep a numeric zero visible instead
    // of hiding the indicator or presenting a false running countdown.
    label = " · Auto Save paused · 00:00";
  } else if (signedIn) {
    const totalSeconds = Math.ceil(remainingMs / 1000);
    if (totalSeconds <= 0) {
      label = " · Auto Save due · 00:00";
    } else {
      const minutes = Math.floor(totalSeconds / 60);
      const seconds = totalSeconds % 60;
      label = " · Auto Save in " + String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
    }
  }
  countdowns.forEach(countdown => {
    countdown.textContent = label;
    countdown.hidden = !signedIn;
  });
}
window.setInterval(updateCloudAutoSaveCountdown, 1000);
function applyCloudSaveConflictPreference() {
  if (cloudConflict.hidden) return false;
  const mode = gameSettings.cloudSaveConflictMode || "disable";
  if (mode === "cloud-save") {
    const button = document.querySelector("#cloud-use-remote");
    if (button && !button.hidden && !button.disabled) {
      button.click();
      return true;
    }
    return false;
  }
  if (mode === "previous-device-save") {
    // A newer legacy/local backup has its own action. When the conflict is
    // between a guest session and Cloud Save, the current session is the
    // device-side progress and is the correct local choice.
    const button = pendingLegacySave
      ? document.querySelector("#cloud-import-legacy")
      : document.querySelector("#cloud-keep-local");
    if (button && !button.hidden && !button.disabled) {
      button.click();
      return true;
    }
  }
  return false;
}

function showCloudConflict(cloudSave, updatedAt, legacySave = null, isInitial = false) {
  pendingCloudSave = cloudSave;
  pendingLegacySave = legacySave;
  cloudConflict.hidden = false;
  const currentSave = getCurrentGameSave();
  document.querySelector("#cloud-local-date").textContent = currentSave?.savedAt
    ? new Date(currentSave.savedAt).toLocaleString() : "Current session";
  document.querySelector("#cloud-remote-date").textContent = updatedAt
    ? updatedAt.toLocaleString() : (cloudSave.savedAt ? new Date(cloudSave.savedAt).toLocaleString() : "Date unavailable");
  document.querySelector("#cloud-import-legacy").hidden = !legacySave;
  document.querySelector("#cloud-keep-local").hidden = Boolean(legacySave);
  document.querySelector("#cloud-conflict-description").textContent = legacySave
    ? "An older save from this device and a Cloud Save both exist. Choose which progress to keep."
    : "A Cloud Save already exists for this Google Account. Choose whether to keep this active session or load the cloud copy.";
  applyCloudSaveConflictPreference();
}
let manualSaveRefreshVersion = 0;
function refreshManualSaveSystemStatuses() {
  const autoStatus = document.querySelector("#auto-save-slot-status");
  const recoveryStatus = document.querySelector("#recovery-save-slot-status");
  if (autoStatus) autoStatus.textContent = "Managed automatically while you play.";
  if (recoveryStatus) recoveryStatus.textContent = "Managed automatically for reload and recovery.";
}
async function refreshManualSaveSlots() {
  const version = ++manualSaveRefreshVersion;
  refreshManualSaveSystemStatuses();
  document.querySelectorAll("[data-manual-slot-status]").forEach(node => {
    node.textContent = "Checking…";
  });
  try {
    const slots = await listManualSaveSlots();
    if (version !== manualSaveRefreshVersion) return;
    for (const slot of slots) {
      const status = document.querySelector('[data-manual-slot-status="' + slot.slotId + '"]');
      const loadButton = document.querySelector('[data-manual-load="' + slot.slotId + '"]');
      const saveButton = document.querySelector('[data-manual-save="' + slot.slotId + '"]');
      if (!status || !loadButton || !saveButton) continue;
      status.textContent = slot.exists
        ? "Saved " + (slot.savedAt ? new Date(slot.savedAt).toLocaleString() : "date unavailable")
          + " · " + (slot.source === "cloud" ? "Google Cloud" : "This device")
          + (slot.cloudReadFailed ? " · Cloud unavailable" : "")
        : slot.cloudReadFailed ? "No device copy; Cloud could not be reached." : "Empty";
      loadButton.disabled = !slot.exists;
      saveButton.disabled = false;
      saveButton.dataset.slotExists = String(slot.exists);
      saveButton.dataset.slotUnknown = String(slot.cloudReadFailed);
    }
  } catch (error) {
    if (version !== manualSaveRefreshVersion) return;
    document.querySelectorAll("[data-manual-slot-status]").forEach(node => {
      node.textContent = error instanceof Error ? error.message : "Could not read save slots.";
    });
  }
}
async function handleManualSave(slotId, button) {
  if (button.disabled) return;
  const status = document.querySelector('[data-manual-slot-status="' + slotId + '"]');
  if (button.dataset.slotExists === "true"
    && !window.confirm("Overwrite " + slotId.replace("-", " ").replace("-", " ") + "? The previous save in this slot will be replaced.")) return;
  if (button.dataset.slotUnknown === "true"
    && !window.confirm("Cloud Save could not be checked. Save on this device only for now? This may replace the Cloud copy after synchronization resumes.")) return;
  button.disabled = true;
  try {
    const save = getCurrentGameSave();
    if (!save) throw new Error("The current game progress could not be prepared for saving.");
    const result = await saveManualSaveSlot(slotId, save);
    if (result.cloudSaved) {
      status.textContent = "Saved to this device and Google Cloud.";
    } else if (result.error) {
      status.textContent = "Saved on this device. Cloud sync failed: " + result.error.message;
    } else if (result.cloudUnavailable) {
      status.textContent = "Saved on this device. Cloud sync is not ready yet.";
    } else {
      status.textContent = "Saved on this device.";
    }
    button.dataset.slotExists = "true";
    await refreshManualSaveSlots();
  } catch (error) {
    if (status) status.textContent = error instanceof Error ? error.message : "Could not save this slot.";
  } finally {
    button.disabled = false;
  }
}
async function handleManualLoad(slotId, button) {
  if (button.disabled) return;
  if (!window.confirm("Load this save? Your current game session will be replaced, but the manual save slot will remain unchanged.")) return;
  button.disabled = true;
  const status = document.querySelector('[data-manual-slot-status="' + slotId + '"]');
  try {
    const result = await loadManualSaveSlot(slotId);
    if (!result?.save) {
      if (status) status.textContent = "This slot is empty.";
      return;
    }
    useCloudSave(result.save);
    pendingCloudSave = null;
    pendingLegacySave = null;
    cloudConflict.hidden = true;
    applyCloudSaveToGame(result.save);
    ensureDailyQuestState();
    persistGameProgress({ flush: true });
    if (status) status.textContent = "Loaded from " + (result.source === "cloud" ? "Google Cloud." : "this device.");
    refreshManualSaveSlots();
  } catch (error) {
    if (status) status.textContent = error instanceof Error ? error.message : "Could not load this save.";
  } finally {
    button.disabled = false;
  }
}
document.querySelectorAll("[data-manual-save]").forEach(button => {
  button.addEventListener("click", () => handleManualSave(button.dataset.manualSave, button));
});
document.querySelectorAll("[data-manual-load]").forEach(button => {
  button.addEventListener("click", () => handleManualLoad(button.dataset.manualLoad, button));
});
refreshManualSaveSystemStatuses();
initializeCloudSave({
  initialSession: cloudBootSession,
  onAuth: user => {
    renderCloudAccount(user);
    refreshManualSaveSlots();
  },
  onStatus: setCloudStatus,
  getCurrentSave: getCurrentGameSave,
  onRestore: save => {
    const balanceNeedsNormalization = normalizeCatalystBalance(save.catalystBalance) !== save.catalystBalance;
    applyCloudSaveToGame(save);
    useCloudSave(save);
    const generatedDailyQuests = ensureDailyQuestState();
    const shouldPersistRestoredSave = generatedDailyQuests || balanceNeedsNormalization;
    const restoredSave = shouldPersistRestoredSave ? getCurrentGameSave() : save;
    ensureCloudRecoverySave(restoredSave).catch(error => {
      if (String(error?.code || "").endsWith("permission-denied")) return;
      setCloudStatus(
        error instanceof Error ? "Recovery Save could not be synchronized: " + error.message : "Recovery Save could not be synchronized.",
        "error",
      );
    });
    backupAutoSaveLocally(restoredSave);
    backupCloudSaveLocally(restoredSave);
    clearGuestCloudBackup();
    persistPendingSkillTreeMigration();
    if (shouldPersistRestoredSave) persistGameProgress({ flush: true });
    if (window.__TB_E2E_CLOUD__ !== true) localStorage.removeItem(GAME_SAVE_STORAGE_KEY);
    pendingCloudSave = null;
    pendingLegacySave = null;
    cloudConflict.hidden = true;
  },
  onLegacyMigrated: forceClear => {
    // E2E keeps a test-only legacy mirror for older gameplay browser assertions,
    // except when an account switch must discard the previous account's session.
    if (forceClear) {
      try { sessionStorage.setItem("terra-beyond-reset-game-session", "true"); } catch {}
      if (window.__TB_E2E_CLOUD__ === true) window.__TB_E2E_CLEAR_GAME_SAVE_MIRROR__ = true;
    }
    if (forceClear || window.__TB_E2E_CLOUD__ !== true) localStorage.removeItem(GAME_SAVE_STORAGE_KEY);
    if (!forceClear) persistPendingSkillTreeMigration();
  },
  onConflict: showCloudConflict,
});
persistPendingSkillTreeMigration();
cloudSignInButton.addEventListener("click", async () => {
  cloudSignInButton.disabled = true;
  try { await signInWithGoogle(); }
  catch (error) { setCloudStatus(error instanceof Error ? error.message : "Google sign-in failed.", "error"); }
  finally { cloudSignInButton.disabled = false; }
});
cloudSignOutConfirmButton.addEventListener("click", () => closeCloudSignOutConfirmation(true));
cloudSignOutCancelButton.addEventListener("click", () => closeCloudSignOutConfirmation(false));
cloudSignOutOverlay.addEventListener("click", event => {
  if (event.target === cloudSignOutOverlay) closeCloudSignOutConfirmation(false);
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !cloudSignOutOverlay.hidden) {
    event.preventDefault();
    closeCloudSignOutConfirmation(false);
  }
});
cloudSignOutButton.addEventListener("click", async () => {
  const confirmed = await requestCloudSignOutConfirmation();
  if (!confirmed) return;

  cloudSignOutButton.disabled = true;
  if (window.__TB_E2E_CLOUD__ === true) window.__TB_E2E_CLEAR_GAME_SAVE_MIRROR__ = true;
  try {
    const currentSave = getCurrentGameSave();
    if (!currentSave) throw new Error("The current game progress could not be prepared for Cloud Save.");
    const saved = await withTimeout(flushCloudSave(currentSave), CLOUD_ACTION_TIMEOUT_MS, "Cloud Save is taking too long. You are still signed in; try signing out again when online.");
    if (!saved) throw new Error("Cloud Save is not ready. You are still signed in; reconnect and try again.");
    await signOutFromGoogle();
    try { sessionStorage.setItem("terra-beyond-reset-game-session", "true"); } catch {}
    // Let the E2E Firestore mock finish its deferred assertion mirror before clearing the session.
    await new Promise(resolve => window.setTimeout(resolve, 0));
    localStorage.removeItem(GAME_SAVE_STORAGE_KEY);
    window.location.reload();
  } catch (error) {
    setCloudStatus(error instanceof Error ? error.message : "Could not save progress before signing out. You are still signed in.", "error");
    cloudSignOutButton.disabled = false;
  }
});
document.querySelector("#cloud-keep-local").addEventListener("click", async () => {
  const button = document.querySelector("#cloud-keep-local");
  button.disabled = true;
  try {
    await withTimeout(uploadCloudSave(getCurrentGameSave()), CLOUD_ACTION_TIMEOUT_MS, "Cloud Save is taking too long. Check your connection; you are still signed in.");
    localStorage.removeItem(GAME_SAVE_STORAGE_KEY);
    pendingCloudSave = null;
    pendingLegacySave = null;
    cloudConflict.hidden = true;
    setCloudStatus("The current session is now stored in Cloud Save.", "saved");
  } catch (error) { setCloudStatus(error instanceof Error ? error.message : "Could not upload the current session.", "error"); }
  finally { button.disabled = false; }
});
document.querySelector("#cloud-use-remote").addEventListener("click", () => {
  if (!pendingCloudSave) return;
  try {
    const balanceNeedsNormalization = normalizeCatalystBalance(pendingCloudSave.catalystBalance) !== pendingCloudSave.catalystBalance;
    applyCloudSaveToGame(pendingCloudSave);
    useCloudSave(pendingCloudSave);
    const generatedDailyQuests = ensureDailyQuestState();
    const restoredSave = balanceNeedsNormalization ? getCurrentGameSave() : pendingCloudSave;
    backupAutoSaveLocally(restoredSave);
    backupCloudSaveLocally(restoredSave);
    clearGuestCloudBackup();
    persistPendingSkillTreeMigration();
    localStorage.removeItem(GAME_SAVE_STORAGE_KEY);
    pendingCloudSave = null;
    pendingLegacySave = null;
    cloudConflict.hidden = true;
    if (generatedDailyQuests || balanceNeedsNormalization) persistGameProgress({ flush: true });
    setCloudStatus("Cloud Save loaded into the current game session.", "saved");
  } catch (error) {
    setCloudStatus(error instanceof Error ? error.message : "Could not load the Cloud Save.", "error");
  }
});
document.querySelector("#cloud-import-legacy").addEventListener("click", async () => {
  const button = document.querySelector("#cloud-import-legacy");
  if (!pendingLegacySave) return;
  button.disabled = true;
  try {
    pendingLegacySave.catalystBalance = normalizeCatalystBalance(pendingLegacySave.catalystBalance);
    await withTimeout(uploadCloudSave(pendingLegacySave), CLOUD_ACTION_TIMEOUT_MS, "Device save is taking too long. Check your connection and try again.");
    applyCloudSaveToGame(pendingLegacySave);
    localStorage.removeItem(GAME_SAVE_STORAGE_KEY);
    useCloudSave(pendingLegacySave);
    const generatedDailyQuests = ensureDailyQuestState();
    persistPendingSkillTreeMigration();
    pendingLegacySave = null;
    pendingCloudSave = null;
    cloudConflict.hidden = true;
    if (generatedDailyQuests) persistGameProgress({ flush: true });
    setCloudStatus("The previous device save was saved to Google Cloud.", "saved");
  } catch (error) { setCloudStatus(error instanceof Error ? error.message : "Could not save the previous device progress.", "error"); }
  finally { button.disabled = false; }
});

function restoreDefaultPanelLayouts() {
  panelLayouts = createDefaultPanelLayouts();
  localStorage.removeItem("terra-beyond-inventory-half-screen");
  savePanelLayouts();
  applyAllPanelLayouts();
}

function showGameResetOverlay(id) {
  for (const overlayId of ["game-reset-warning-overlay", "game-reset-final-overlay", "game-reset-type-overlay"]) {
    const overlay = document.getElementById(overlayId);
    overlay.hidden = overlayId !== id;
    overlay.setAttribute("aria-hidden", String(overlayId !== id));
  }
  document.getElementById(id)?.querySelector('[role="dialog"]')?.focus();
}
function openGameResetWarning() {
  if (gameProgressResetInProgress) return;
  showGameResetOverlay("game-reset-warning-overlay");
}
function openGameResetFinalWarning() {
  if (gameProgressResetInProgress) return;
  showGameResetOverlay("game-reset-final-overlay");
}
function openGameResetPhraseConfirmation() {
  if (gameProgressResetInProgress) return;
  const phrase = document.querySelector("#game-reset-confirmation-word");
  const button = document.querySelector("#game-reset-permanent-button");
  const status = document.querySelector("#game-reset-processing-status");
  phrase.value = "";
  button.disabled = true;
  status.textContent = "Waiting for confirmation.";
  status.dataset.state = "info";
  showGameResetOverlay("game-reset-type-overlay");
  phrase.focus();
}
function cancelGameProgressReset() {
  if (gameProgressResetInProgress) return;
  for (const overlayId of ["game-reset-warning-overlay", "game-reset-final-overlay", "game-reset-type-overlay"]) {
    const overlay = document.getElementById(overlayId);
    overlay.hidden = true;
    overlay.setAttribute("aria-hidden", "true");
  }
}
function setGameResetStatus(message, state = "info") {
  const status = document.querySelector("#game-reset-processing-status");
  status.textContent = message;
  status.dataset.state = state;
}
async function deleteAllGameProgress() {
  if (gameProgressResetInProgress) return;
  const phrase = document.querySelector("#game-reset-confirmation-word");
  const button = document.querySelector("#game-reset-permanent-button");
  if (phrase.value !== "DELETE") {
    button.disabled = true;
    setGameResetStatus('Type "DELETE" exactly to continue.', "error");
    return;
  }
  gameProgressResetInProgress = true;
  button.disabled = true;
  document.querySelector("#game-reset-type-back").disabled = true;
  setGameResetStatus("Pausing Cloud Save and verifying the active Google Account…");
  let resetSession;
  try {
    resetSession = await beginCloudSaveReset();
  } catch (error) {
    gameProgressResetInProgress = false;
    button.disabled = false;
    document.querySelector("#game-reset-type-back").disabled = false;
    setGameResetStatus(error instanceof Error ? error.message : "Cloud Save could not be deleted safely. No game progress was reset.", "error");
    return;
  }

  try {
    // Once the active account's cloud document is verified deleted, remove only
    // the legacy/device game-save key. Settings and layout keys are untouched.
    if (window.__TB_E2E_CLOUD__ === true) window.__TB_E2E_CLEAR_GAME_SAVE_MIRROR__ = true;
    localStorage.removeItem(GAME_SAVE_STORAGE_KEY);
    sessionStorage.removeItem("terra-beyond-reset-game-session");

    burningBlockId = null;
    state = createInitialState(Math.random, "plains", null, normalizeEquippedPickIds(equipmentState.tool || []));
    currentBiomeId = "plains";
    currentSubbiomeId = null;
    unlockedBiomeIds.clear();
    unlockedBiomeIds.add("plains");
    unlockedSubbiomeIds.clear();
    inventoryState = createInventoryState(inventoryItems);
    catalystBalance = STARTING_IC;
    prestigeLevel = 0;
    multiPrestigePenaltyBiomeId = null;
    multiPrestigeDiscoveryMultiplier = 1;
    multiPrestigeAllBiomesUnlockedAtPrestige = false;
    skillTreePoints = 0;
    skillTreeState = createSkillTreeState();
    skillPointSources = createSkillPointSources(null, 0, skillTreeState);
    prestigeCycleHistory = createPrestigeCycleHistory(null, 0, BIOMES);
    prestigeCycleContext = createPrestigeCycleContext(null, BLOCK_CONTENT_VERSION);
    contentCompensationClaims = new Set();
    pendingSkillTreeMigration = false;
    destroyedBlockCounts = {};
    dailyQuestState = null;
    discoveredBlockIds.clear();
    workbenchState = createWorkbenchState();
    furnaceState = createFurnaceState();
    equipmentState = createEquipmentState();
    ensureDailyQuestState();
    itemHotbarState = createItemHotbarState();
    artifactAbilityState = createArtifactAbilityState();
    equippedToolId = null;
    activeWorkbenchPage = "crafting_table";
    localStorage.setItem(WORKBENCH_PAGE_KEY, "crafting_table");
    activeCraftCategory = "item";
    activeFurnaceCategory = "common";
    selectedCraftQuantity = "1";
    activeSkillBranchId = null;
    activeSkillDetailNodeId = null;
    skillResetConfirmationOpen = false;
    pendingDuplicateItemId = null;
    pendingBiomeUnlockId = null;
    pendingSubbiomeUnlockId = null;
    activeMapMode = "biome";
    activeMapAct = 1;
    lastFurnaceTickAt = Date.now();
    elements.worldItems.replaceChildren();
    for (const timer of toastTimers.values()) window.clearTimeout(timer);
    toastTimers.clear();
    toastQueues.notice.length = 0;
    toastQueues.drops.length = 0;
    if (encyclopediaDiscoveryTimer !== null) window.clearTimeout(encyclopediaDiscoveryTimer);
    encyclopediaDiscoveryTimer = null;
    encyclopediaDiscoveryQueue = [];
    activeEncyclopediaDiscovery = null;
    if (pendingCloudSave !== null) pendingCloudSave = null;
    if (pendingLegacySave !== null) pendingLegacySave = null;
    cloudConflict.hidden = true;
    closeCloudSignOutConfirmation(false);
    closeSkillTreeResetConfirmation();
    closeSkillPointsDetails();
    closeSkillDetails();
    closePrestigeConfirmation();
    closeBiomeUnlockConfirmation();
    closeDuplicateConfirmation();
    closeItemDetails();
    closeBiomeDetails();
    closeActivePanel();
    renderCurrency();
    renderInventoryCounts();
    renderEquipmentHotbarSlots();
    renderArtifactHotbarSlots();
    renderItemHotbarSlots();
    renderDamageStats();
    renderWorkbench();
    render();
    renderMap();

    const cleanSave = getCurrentGameSave();
    if (!cleanSave) throw new Error("The new empty game save could not be created in memory.");
    setGameResetStatus("Cloud Save was deleted. Writing a new empty game save…");
    await completeCloudSaveReset(cleanSave, resetSession.userId);
    setGameResetStatus("All gameplay progress has been reset. Reloading the new game…", "success");
    // The next boot must ignore any legacy device-save mirror left by the
    // previous session. The UID-scoped recovery copy already contains cleanSave.
    try { sessionStorage.setItem("terra-beyond-reset-game-session", "true"); } catch {}
    window.location.reload();
  } catch (error) {
    gameProgressResetInProgress = false;
    button.disabled = false;
    document.querySelector("#game-reset-type-back").disabled = false;
    setGameResetStatus(error instanceof Error
      ? error.message + " The Cloud Save is protected from old queued data."
      : "The new empty game save could not be confirmed. The Cloud Save remains protected.", "error");
  }
}

function setActivePanel(panelName) {
  const wasOpen = activePanels.has(panelName);
  if(wasOpen&&WORKBENCH_PANEL_NAMES.includes(panelName))isCraftQuantityMenuOpen=false;
  // A floating Workbench page menu must never remain over another screen or
  // after the Workbench panel itself has been toggled closed.
  if(!elements.workbenchPageMenu.hidden&&(wasOpen||!WORKBENCH_PANEL_NAMES.includes(panelName))){
    setWorkbenchPageMenuOpen(false);
  }
  if (panelName === "more") setMorePage("menu");
  // Keep the selected Workbench page synchronized with the visible panel.
  const workbenchPage=WORKBENCH_PAGE_BY_PANEL.get(panelName);
  if(!wasOpen&&workbenchPage){
    activeWorkbenchPage=workbenchPage.id;
    localStorage.setItem(WORKBENCH_PAGE_KEY,activeWorkbenchPage);
  }
    const pairsWithInventory = panelName === "inventory"
    ? INVENTORY_SPLIT_PARTNERS.some(name => activePanels.has(name))
    : INVENTORY_SPLIT_PARTNERS.includes(panelName) && activePanels.has("inventory");
  if (panelName === "map") {
    if (wasOpen) activePanels.clear();
    else { activePanels.clear(); activePanels.add("map"); }
    expandedBiomeDrawers.clear();
  } else if (wasOpen) {
    activePanels.delete(panelName);
  } else if (pairsWithInventory) {
    if (panelName === "inventory") {
      const keepPartner = INVENTORY_SPLIT_PARTNERS.find(name => activePanels.has(name));
      for (const name of [...activePanels]) {
        if (name !== keepPartner) activePanels.delete(name);
      }
    } else {
      for (const name of [...activePanels]) {
        if (name !== "inventory") activePanels.delete(name);
      }
    }
    activePanels.add(panelName);
  } else {
    activePanels.clear();
    activePanels.add(panelName);
  }
  if (!activePanels.has("inventory")) closeItemDetails();
  if (!activePanels.has("map")) closeBiomeDetails();
  const workbenchIsOpen = WORKBENCH_PANEL_NAMES.some(name => activePanels.has(name));
  localStorage.setItem(WORKBENCH_OPEN_KEY, workbenchIsOpen ? "true" : "false");
  elements.navPanels.forEach(panel => {
    const isOpen = activePanels.has(panel.dataset.navPanel);
    panel.hidden = !isOpen;
    panel.setAttribute("aria-hidden", String(!isOpen));
  });
  elements.navButtons.forEach(button => {
    const isOpen = activePanels.has(button.dataset.navTarget)
      || (button.dataset.navTarget === "craft" && WORKBENCH_PANEL_NAMES.some(name=>name!=="craft"&&activePanels.has(name)));
    button.classList.toggle("is-selected", isOpen);
    button.setAttribute("aria-expanded", String(isOpen));
  });
  applyAllPanelLayouts();
  updateBuffHudLayout();
  if (activePanels.has("inventory")) renderInventory();
  if (activePanels.has("map")) renderMap();
  if (activePanels.has("gear")) renderGear();
  if (WORKBENCH_PANEL_NAMES.some(name => activePanels.has(name))) renderWorkbench();
}

function closeActivePanel() {
  if(WORKBENCH_PANEL_NAMES.some(name=>activePanels.has(name)))isCraftQuantityMenuOpen=false;
  if (activePanels.has("inventory")) persistInventoryUiState();
  if (activePanels.has("map")) expandedBiomeDrawers.clear();
  setMorePage("menu");
  closeItemDetails();
  closeBiomeDetails();
  activePanels.clear();
  localStorage.setItem(WORKBENCH_OPEN_KEY, "false");
  elements.navPanels.forEach(panel => { panel.hidden = true; panel.setAttribute("aria-hidden", "true"); });
  elements.navButtons.forEach(button => { button.classList.remove("is-selected"); button.setAttribute("aria-expanded", "false"); });
  updateBuffHudLayout();
}

elements.itemHotbarSlots?.addEventListener("click", event => {
  if (suppressItemHotbarClick) { suppressItemHotbarClick = false; return; }
  const button = event.target.closest("[data-item-hotbar-use]");
  if (!button || button.getAttribute("aria-disabled") === "true") return;
  const slotIndex = Number(button.dataset.itemHotbarSlot);
  if (itemHotbarState[slotIndex] !== button.dataset.itemHotbarUse) return;
  queueItemHotbarTap(slotIndex, button);
});

elements.gearItemHotbarSlots?.addEventListener("click", event => {
  const button = event.target.closest("[data-item-hotbar-unequip]");
  if (!button) return;
  const slotIndex = Number(button.dataset.itemHotbarSlot);
  if (itemHotbarState[slotIndex] !== button.dataset.itemHotbarUnequip) return;
  unequipItemHotbarSlot(slotIndex);
});

elements.itemHotbarSlots?.addEventListener("pointerdown", event => {
  if (!HOTBAR_DRAG_ENABLED || itemHotbarDrag || artifactDrag || artifactSlotDrag || equipmentDrag || activeWorldDrag) return;
  const button = event.target.closest("[data-item-hotbar-use]");
  if (!button || button.getAttribute("aria-disabled") === "true") return;
  const slotIndex = Number(button.dataset.itemHotbarSlot);
  const itemId = button.dataset.itemHotbarUse;
  if (itemHotbarState[slotIndex] !== itemId || getInventoryCount(inventoryState, itemId) < 1) return;
  const item = inventoryItems.find(entry => entry.id === itemId);
  if (!isItemHotbarItem(item)) return;
  button.setPointerCapture?.(event.pointerId);
  const ghost = document.createElement("div");
  ghost.className = "equipment-drag-ghost item-hotbar-drag-ghost";
  ghost.innerHTML = '<img src="' + item.image + '" alt="">';
  ghost.style.left = event.clientX + "px";
  ghost.style.top = event.clientY + "px";
  document.body.append(ghost);
  itemHotbarDrag = { itemId, slotIndex, pointerId: event.pointerId, ghost, startX: event.clientX, startY: event.clientY };
});

elements.artifactHotbarSlots.addEventListener("click", event => {
  const autoToggle = event.target.closest("[data-artifact-auto-toggle]");
  if (autoToggle) {
    event.preventDefault();
    event.stopPropagation();
    const slotIndex = Number(autoToggle.dataset.artifactAutoToggle);
    const itemId = equipmentState.artifact?.[slotIndex];
    const artifact = itemId ? inventoryItems.find(item => item.id === itemId) : null;
    if (!getSkillBonuses().autoActivateArtifact || !Number.isInteger(slotIndex)
      || slotIndex < 0 || slotIndex >= 6 || !isAutoActivatableArtifact(artifact)) return;
    const autoUseSlots = Array.from({length:6}, (_, index) => equipmentState.artifactAutoUseSlots?.[index] === true);
    autoUseSlots[slotIndex] = !autoUseSlots[slotIndex];
    equipmentState = {...equipmentState, artifactAutoUseSlots:autoUseSlots};
    artifactAutoActivateSlotReadyAt[slotIndex] = 0;
    renderArtifactHotbarSlots();
    persistGameProgress();
    showToast("notice", itemId.replaceAll("_", " ") + " automatic activation " + (autoUseSlots[slotIndex] ? "enabled." : "disabled."));
    return;
  }
  const button = event.target.closest("[data-artifact-use]");
  if (!button || button.disabled) return;
  handleArtifactHotbarUse(Number(button.dataset.slotIndex), button.dataset.artifactUse);
});

function finishArtifactDrag(event, cancelled = false, forceUse = false) {
  if (!artifactDrag) return;
  const drag = artifactDrag;
  artifactDrag = null;
  drag.ghost.remove();
  if (cancelled || !event || (!forceUse && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) <= 8)) return;

  const puddle = elements.waterPuddle;
  const sourceStage = puddle.parentElement || document.querySelector(".block-stage");
  const sourceStageRect = sourceStage?.getBoundingClientRect();
  const overLiquidSourceArea = !puddle.hidden && isPointWithinLiquidSourceArea(
    event.clientX,
    event.clientY,
    sourceStageRect,
    gameSettings.liquidSourceHeight,
    gameSettings.liquidSourceOffset,
  );
  const blockStage = document.querySelector(".block-stage");
  const blockRect = blockStage?.getBoundingClientRect();
  const overBlock = Boolean(blockRect && event.clientX >= blockRect.left && event.clientX <= blockRect.right
    && event.clientY >= blockRect.top && event.clientY <= blockRect.bottom);
  const overSpikeTrap = state.block?.id === "spike_trap_block" && overBlock;

  if (drag.itemId === "flint_and_steel") {
    if (!overBlock) {
      showToast("warning", "Drop Flint and Steel onto the block to ignite it.");
      elements.helper.textContent = "Use Flint and Steel on the displayed block.";
      return;
    }
    if (burningBlockId === state.block.id) {
      showToast("notice", "This block has already been ignited. Break it before using Flint and Steel again.");
      elements.helper.textContent = "This block is already burning; using Flint and Steel again has no effect.";
      return;
    }
    const now = Date.now();
    const status = getFlintAndSteelStatus(artifactAbilityState, now);
    if (status.onCooldown) {
      showToast("warning", "Flint and Steel recharges in " + status.cooldownSeconds + " seconds.");
      renderArtifactHotbarSlots();
      return;
    }
    const targetBlock = state.block;
    const isPlant = getBlockTags(targetBlock).includes(BLOCK_TAGS.PLANT);
    const damage = isPlant ? Math.max(1, state.hp) : Math.max(0.1, targetBlock.maxHp * 0.35);
    const result = mineBlock(state, damage, Math.random, currentBiomeId, equippedToolId, {
      protectLiquidSources: gameSettings.protectLiquidSources,
      subBiomeId: currentSubbiomeId,
      equippedPickIds: normalizeEquippedPickIds(equipmentState.tool || []),
      now,
      tungstenReadyAt: nextTungstenPickReadyAt,
    });
    if (result.blockedByLiquid) {
      showToast("warning", "This block contains a protected liquid source. No cooldown was consumed.");
      return;
    }
    const use = consumeFlintAndSteelUse(artifactAbilityState, now, getArtifactCooldownMultiplier());
    if (!use.success) return;
    artifactAbilityState = use.state;
    if (result.broken) {
      recordDestroyedBlock(targetBlock, { countForDailyQuest: true });
      burningBlockId = null;
    } else {
      burningBlockId = targetBlock.id;
    }
    state = result.state;
    for (const drop of applySkillDropBonus(result.drops)) {
      inventoryState = addInventoryItem(inventoryState, drop.itemId, drop.amount);
      if (gameSettings.showDropNotifications) showDropLog(drop);
    }
    elements.helper.textContent = isPlant
      ? "Flint and Steel instantly destroyed " + targetBlock.name + "."
      : "Flint and Steel ignited " + targetBlock.name + ", removing 35% of its maximum HP.";
    render();
    renderArtifactHotbarSlots();
    renderInventoryCounts();
    if (!elements.inventory.hidden) renderInventory();
    persistGameProgress();
    return;
  }

  if (drag.itemId === "picking_gloves") {
    if (!overBlock) {
      showToast("warning", "Drop Picking Gloves onto the block to break it instantly.");
      elements.helper.textContent = "Use Picking Gloves on the displayed block.";
      return;
    }
    const status = getPickingGlovesStatus(artifactAbilityState,Date.now(),getSkillBonuses().artifactUseLimit);
    if (status.onCooldown) {
      showToast("warning", "Picking Gloves recharge in " + status.cooldownSeconds + " seconds.");
      renderArtifactHotbarSlots();
      return;
    }
    const brokenBlockName = state.block.name;
    const result = mineBlock(state, Math.max(1, state.hp, state.block.maxHp || 0), Math.random, currentBiomeId, equippedToolId, {
      protectLiquidSources: gameSettings.protectLiquidSources,
      subBiomeId: currentSubbiomeId,
    });
    if (result.blockedByLiquid) {
      showToast("warning", "This block contains a protected liquid source. No use was consumed.");
      elements.helper.textContent = "Liquid source protected. Picking Gloves were not consumed.";
      return;
    }
    if (!result.broken) {
      showToast("warning", "The block could not be broken. No use was consumed.");
      return;
    }
    const use = consumePickingGlovesUse(artifactAbilityState, Date.now(), getArtifactCooldownMultiplier(), getSkillBonuses().artifactUseLimit);
    if (!use.success) {
      artifactAbilityState = use.state;
      renderArtifactHotbarSlots();
      return;
    }
    artifactAbilityState = use.state;
    recordDestroyedBlock(state.block);
    burningBlockId = null;
    state = result.state;
    for (const drop of applySkillDropBonus(result.drops)) {
      inventoryState = addInventoryItem(inventoryState, drop.itemId, drop.amount);
      if (gameSettings.showDropNotifications) showDropLog(drop);
    }
    elements.helper.textContent = "Picking Gloves instantly broke " + brokenBlockName + ".";
    render();
    renderInventoryCounts();
    if (!elements.inventory.hidden) renderInventory();
    persistGameProgress();
    return;
  }

  if (drag.itemId === "dynamite") {
    const hasLiquidSource = state.waterPuddle === true;
    if (!canDropDynamiteAtTarget({ hasLiquidSource, overLiquidSourceArea, overBlock })) {
      const targetName = hasLiquidSource ? "the active Liquid Sources Area" : "the block area";
      showToast("warning", "Drop Dynamite inside " + targetName + ".");
      elements.helper.textContent = "Dynamite can be used inside " + targetName + (hasLiquidSource ? "." : ", even when no Liquid Source is active.");
      return;
    }
    const status = getDynamiteStatus(artifactAbilityState,Date.now(),getSkillBonuses().artifactUseLimit);
    if (status.onCooldown) {
      showToast("warning", "Dynamite is recharging for " + status.cooldownSeconds + " seconds.");
      renderArtifactHotbarSlots();
      return;
    }
    const use = consumeDynamiteUse(artifactAbilityState, Date.now(), getArtifactCooldownMultiplier(), getSkillBonuses().artifactUseLimit);
    if (!use.success) {
      artifactAbilityState = use.state;
      renderArtifactHotbarSlots();
      return;
    }
    artifactAbilityState = use.state;
    const blast = detonateDynamite(state, 10, Math.random, currentBiomeId, equippedToolId, { subBiomeId: currentSubbiomeId });
    for (const block of blast.destroyedBlocks) recordDestroyedBlock(block, { countForDailyQuest: true });
    if (blast.destroyedCount > 0) burningBlockId = null;
    state = blast.state;
    for (const drop of blast.drops) inventoryState = addInventoryItem(inventoryState, drop.itemId, drop.amount);
    const dynamiteStatus = getDynamiteStatus(artifactAbilityState,Date.now(),getSkillBonuses().artifactUseLimit);
    elements.helper.textContent = "Dynamite destroyed " + blast.destroyedCount + " blocks and collected " + blast.drops.length + " item types. "
      + (dynamiteStatus.usesRemaining === 0
        ? "Recharges in " + dynamiteStatus.cooldownSeconds + " seconds."
        : "Next use in " + dynamiteStatus.cooldownSeconds + " seconds. " + dynamiteStatus.usesRemaining + " uses remaining.");
    showGroupedDropToast(blast.drops, "Dynamite");
    render();
    renderArtifactHotbarSlots();
    renderInventoryCounts();
    if (!elements.inventory.hidden) renderInventory();
    persistGameProgress();
    return;
  }

  if (drag.itemId === "wood_bucket") {
    if (!overLiquidSourceArea && !overSpikeTrap) {
      showToast("warning", "Drop Wood Bucket anywhere inside the liquid source area or onto a Jungle Spike Trap Block.");
      elements.helper.textContent = "Use Wood Bucket on an active liquid source or a Jungle Spike Trap.";
      return;
    }
    const status = getWoodBucketStatus(artifactAbilityState,Date.now(),getSkillBonuses().artifactUseLimit);
    if (status.onCooldown) {
      showToast("warning", "Wood Bucket recharges in " + status.cooldownSeconds + " seconds.");
      renderArtifactHotbarSlots();
      return;
    }
    const result = useWoodBucket(state, Math.random, 10 + getSkillBonuses().bucketExtractionBonus);
    if (!result.success) {
      showToast("warning", "There is no active liquid source to collect.");
      elements.helper.textContent = "No extractable liquid source. Wood Bucket remains available.";
      return;
    }
    const cooldown = consumeWoodBucketUse(artifactAbilityState, Date.now(), getArtifactCooldownMultiplier(), getSkillBonuses().artifactUseLimit);
    if (!cooldown.success) {
      artifactAbilityState = cooldown.state;
      renderArtifactHotbarSlots();
      return;
    }
    artifactAbilityState = cooldown.state;
    if (result.blockConsumed) {
      recordDestroyedBlock(state.block);
      burningBlockId = null;
      state = createInitialState(Math.random, currentBiomeId, currentSubbiomeId, normalizeEquippedPickIds(equipmentState.tool || []));
      const collectedDrops = result.drops.map(drop => drop.itemId === "liquid_poison"
        ? { ...drop, amount: applyLiquidYieldMultiplier(drop.amount, getSkillBonuses().liquidYieldMultiplier) }
        : drop);
      for (const drop of collectedDrops) {
        inventoryState = addInventoryItem(inventoryState, drop.itemId, drop.amount);
        if (gameSettings.showDropNotifications) showDropLog(drop);
      }
      const poisonAmount = collectedDrops.find(drop => drop.itemId === "liquid_poison")?.amount || 0;
      const ironAmount = collectedDrops.find(drop => drop.itemId === "raw_iron")?.amount || 0;
      elements.helper.textContent = "Wood Bucket dismantled the Spike Trap Block and collected " +
        poisonAmount + " Liquid Poison and " + ironAmount + " Raw Iron.";
    } else {
      state = result.state;
      const collectedAmount = applyLiquidYieldMultiplier(result.amount, getSkillBonuses().liquidYieldMultiplier);
      inventoryState = addInventoryItem(inventoryState, result.itemId, collectedAmount);
      const liquidName = getLiquidDisplayName(result.itemId);
      elements.helper.textContent = "Wood Bucket collected " + collectedAmount + " " + liquidName
        + " (" + result.percentTaken + "% taken; " + result.remainingPercent + "% remaining).";
      if (gameSettings.showDropNotifications) showDropLog({ itemId: result.itemId, amount: collectedAmount });
    }
    render();
    renderArtifactHotbarSlots();
    renderInventoryCounts();
    if (!elements.inventory.hidden) renderInventory();
    persistGameProgress();
    return;
  }

  if (!overLiquidSourceArea && !overSpikeTrap) {
    showToast("warning", "Drop Omnidraw Syringe anywhere inside the liquid source area or onto a Spike Trap Block.");
    elements.helper.textContent = "Use Omnidraw Syringe on a liquid source or a Jungle Spike Trap Block.";
    return;
  }

  const result = useOmnidrawSyringe(state, drag.itemId, Math.random, 30);
  if (result.success && result.blockConsumed) {
    recordDestroyedBlock(state.block);
    burningBlockId = null;
    state = createInitialState(Math.random, currentBiomeId, null, normalizeEquippedPickIds(equipmentState.tool || []));
    const collectedDrops = result.drops.map(drop => drop.itemId === "liquid_poison"
      ? { ...drop, amount: applyLiquidYieldMultiplier(drop.amount, getSkillBonuses().liquidYieldMultiplier) }
      : drop);
    for (const drop of collectedDrops) {
      inventoryState = addInventoryItem(inventoryState, drop.itemId, drop.amount);
      showDropLog(drop);
    }
    const poisonAmount = collectedDrops.find(drop => drop.itemId === "liquid_poison")?.amount || 0;
    const ironAmount = collectedDrops.find(drop => drop.itemId === "raw_iron")?.amount || 0;
    elements.helper.textContent = "Spike Trap Block dismantled. Collected " + poisonAmount + " Liquid Poison and " + ironAmount + " Raw Iron.";
  } else if (result.success) {
    state = result.state;
    const collectedAmount = applyLiquidYieldMultiplier(result.amount, getSkillBonuses().liquidYieldMultiplier);
    inventoryState = addInventoryItem(inventoryState, result.itemId, collectedAmount);
    const liquidName = getLiquidDisplayName(result.itemId);
    elements.helper.textContent = "Omnidraw Syringe collected " + collectedAmount + " " + liquidName
      + " (" + result.percentTaken + "% taken; " + result.remainingPercent + "% remaining).";
    if (gameSettings.showDropNotifications) showDropLog({ itemId: result.itemId, amount: collectedAmount });
  } else {
    showToast("warning", "There is no active liquid source or usable Spike Trap Block here.");
    elements.helper.textContent = "No extractable liquid source. Omnidraw Syringe remains available.";
  }
  render();
  renderInventoryCounts();
  renderGear();
  if (!elements.inventory.hidden) renderInventory();
  persistGameProgress();
}

elements.artifactHotbarSlots.addEventListener("pointerdown", event => {
  if (!HOTBAR_DRAG_ENABLED || artifactDrag || artifactSlotDrag || equipmentDrag || activeWorldDrag || itemHotbarDrag) return;
  const button = event.target.closest("[data-artifact-use]");
  if (!button || button.disabled) return;
  const itemId = button.dataset.artifactUse;
  if (!["omnidraw_syringe", "picking_gloves", "wood_bucket", "dynamite", "flint_and_steel"].includes(itemId)) return;
  if (getInventoryCount(inventoryState, itemId) < 1) return;
  if (itemId === "picking_gloves" && getPickingGlovesStatus(artifactAbilityState,Date.now(),getSkillBonuses().artifactUseLimit).onCooldown) return;
   if (itemId === "flint_and_steel" && getFlintAndSteelStatus(artifactAbilityState,Date.now()).onCooldown) return;
  if (itemId === "wood_bucket" && getWoodBucketStatus(artifactAbilityState,Date.now(),getSkillBonuses().artifactUseLimit).onCooldown) return;
  if (itemId === "dynamite" && getDynamiteStatus(artifactAbilityState,Date.now(),getSkillBonuses().artifactUseLimit).onCooldown) return;
  event.preventDefault();
  const item = inventoryItems.find(entry => entry.id === itemId);
  const ghost = document.createElement("div");
  ghost.className = "equipment-drag-ghost artifact-drag-ghost";
  ghost.innerHTML = '<img src="' + item.image + '" alt="">';
  ghost.style.left = event.clientX + "px";
  ghost.style.top = event.clientY + "px";
  document.body.append(ghost);
  artifactDrag = { itemId, pointerId: event.pointerId, ghost, startX: event.clientX, startY: event.clientY };
});

function mineCurrentBlock() {
  const now = Date.now();
  if (now < nextMiningAllowedAt) return;
  const equippedPickIds = normalizeEquippedPickIds(equipmentState.tool || []);
  const equippedDamageIds = [...(equipmentState.tool || []), ...(equipmentState.sword || [])].filter(Boolean);
  const baseDamage = getPickAbilityDamage(getBlockDamage(equippedDamageIds, state.block, getEquipmentBlockDamageBonuses(state.block)), state.block, equippedPickIds);
  const hit = applyCriticalDamage(baseDamage, getSkillBonuses());
  let damage = applyMultiPrestigeBlockDamagePenalty(hit.damage, Boolean(getActiveCurseOfRegressions()));
  const hotPenaltyPercent = getHotPenaltyPercent(buffState, furnaceState, currentBiomeId);
  damage *= getPickHotDamageMultiplier(hotPenaltyPercent, equippedPickIds);
  const result = mineBlock(state, damage, Math.random, currentBiomeId, equippedToolId, {
    protectLiquidSources: gameSettings.protectLiquidSources,
    subBiomeId: currentSubbiomeId,
    equippedPickIds,
    now,
    tungstenReadyAt: nextTungstenPickReadyAt,
  });
  if (result.blockedByLiquid) {
    showToast("warning", "Liquid source protected. Disable Preserve Liquid Sources in More to mine this block.");
    return;
  }
  if (result.tungstenTriggered) nextTungstenPickReadyAt = result.tungstenReadyAt;
  nextMiningAllowedAt = now + getMiningCooldownMs(buffState, furnaceState, equippedPickIds, getActiveEquippedArtifactIds(equipmentState, inventoryState.counts));
  if (result.broken) { recordDestroyedBlock(state.block, { countForDailyQuest: true }); burningBlockId = null; }
  state = result.state;
  for (const drop of applySkillDropBonus(result.drops)) {
    inventoryState = addInventoryItem(inventoryState, drop.itemId, drop.amount);
    if (result.broken && gameSettings.showDropNotifications) showDropLog(drop);
  }
  if (result.drops.length > 0) {
    renderInventoryCounts();
    // Mining can complete a recipe while the Crafting Table stays open.
    // Refresh its material availability immediately after inventory changes.
    if (activeWorkbenchPage === "crafting_table" && activePanels.has("craft")) {
      renderWorkbench();
    }
  }
  const dropMessage = result.drops.map((drop) => {
    const item = inventoryItems.find((entry) => entry.id === drop.itemId);
    return (item?.name || drop.itemId) + " +" + drop.amount;
  }).join(", ");
  if (gameSettings.showMiningFeedback) {
    elements.helper.textContent = result.broken
      ? (dropMessage ? dropMessage + " · " : "") + result.state.block.name + " appeared. Keep mining!"
      : "-" + formatDamage(damage) + " HP · " + formatDamage(result.state.hp) + " HP remaining";
  }
  render();
  persistGameProgress();
}

const miningStage = elements.button.closest(".block-stage");
miningStage.addEventListener("click", event => {
  const clickedBlockButton = event.target instanceof Element && event.target.closest("#mine-button");
  const stageRect = miningStage.getBoundingClientRect();
  // Use the full 100%-filled Liquid Source footprint as the mining hit area.
  // The area stays at its maximum size even when a source is depleted or absent.
  const insideLiquidCoverage = isPointWithinLiquidSourceArea(
    event.clientX,
    event.clientY,
    stageRect,
    gameSettings.liquidSourceHeight,
    gameSettings.liquidSourceOffset,
  );
  if (!clickedBlockButton && !insideLiquidCoverage) return;
  mineCurrentBlock();
});

document.addEventListener("click",event=>{const button=event.target.closest("[data-workbench-unlock]");if(button&&!button.disabled)handleWorkbenchStation(button.dataset.workbenchUnlock);});
elements.furnaceQueue.addEventListener("click",event=>{const button=event.target.closest("[data-furnace-queue-cancel]");if(button&&!button.disabled)handleFurnaceQueueCancel(Number(button.dataset.furnaceQueueCancel));});
elements.furnaceRecipes.addEventListener("click",event=>{const recipe=event.target.closest("[data-furnace-recipe]"),fuel=event.target.closest("[data-furnace-fuel]");if(recipe&&!recipe.disabled)handleFurnaceRecipe(recipe.dataset.furnaceRecipe);else if(fuel&&!fuel.disabled)handleFurnaceFuel(fuel.dataset.furnaceFuel);});
elements.furnaceCancelAll.addEventListener("click",handleFurnaceCancelAll);
elements.furnaceCancelFuel.addEventListener("click",handleFurnaceCancelFuel);
elements.furnaceFuels.addEventListener("click",event=>{
  const slot=event.target.closest("[data-furnace-fuel-slot]");
  if(slot&&!slot.disabled)handleFurnaceFuelCancel(Number(slot.dataset.furnaceFuelSlot));
});
elements.furnaceTabs.forEach(tab=>tab.addEventListener("click",()=>{activeFurnaceCategory=tab.dataset.furnaceCategory;renderFurnace();}));
elements.workbenchTabs.forEach(t=>t.addEventListener("click",()=>{
  const nextCategory=t.dataset.craftCategory;
  if(nextCategory!==activeCraftCategory)isCraftQuantityMenuOpen=false;
  activeCraftCategory=nextCategory;
  renderWorkbench();
}));
elements.craftQuantityMenuToggle?.addEventListener("click",()=>{if(activeCraftCategory!=="item")return;isCraftQuantityMenuOpen=!isCraftQuantityMenuOpen;renderWorkbench();});
elements.craftQuantityControls?.addEventListener("click",event=>{
  const button=event.target.closest("[data-craft-quantity]");
  if(!button)return;
  selectedCraftQuantity=button.dataset.craftQuantity;
  renderWorkbench();
});
elements.workbenchRecipes.addEventListener("click",e=>{const info=e.target.closest("[data-recipe-info]");if(info){e.preventDefault();e.stopPropagation();openRecipeDetails(info.dataset.recipeInfo);return;}const b=e.target.closest("[data-recipe-craft]");if(b){if(!b.disabled)handleCraftRecipe(b.dataset.recipeCraft,Number(b.dataset.craftAmount));return;}const card=e.target.closest(".recipe-card[data-recipe]");const craftButton=card?.querySelector("[data-recipe-craft]");if(craftButton&&!craftButton.disabled)handleCraftRecipe(craftButton.dataset.recipeCraft,Number(craftButton.dataset.craftAmount));});
elements.recipeDetailClose.addEventListener("click",closeRecipeDetails);
elements.recipeDetailOverlay.addEventListener("click",event=>{if(event.target===elements.recipeDetailOverlay)closeRecipeDetails();});
elements.recipeDetailCard.addEventListener("click",event=>event.stopPropagation());
elements.recipeDetailCraft.addEventListener("click",()=>{if(!activeRecipeDetailId||elements.recipeDetailCraft.disabled)return;const recipeId=activeRecipeDetailId;const quantity=Number(elements.recipeDetailCraft.dataset.craftAmount||1);if(handleCraftRecipe(recipeId,quantity))renderRecipeDetails(recipeId);});
elements.workbenchPageMenuToggles.forEach(toggle=>toggle.addEventListener("click",()=>setWorkbenchPageMenuOpen(elements.workbenchPageMenu.hidden)));
elements.workbenchPageMenuClose.addEventListener("click",()=>setWorkbenchPageMenuOpen(false,true));
elements.workbenchPageMenu.addEventListener("click",event=>{if(event.target===elements.workbenchPageMenu)setWorkbenchPageMenuOpen(false,true);});
elements.workbenchPageMenuButtons.forEach(button=>button.addEventListener("click",()=>{
  if(button.disabled)return;
  const page=button.dataset.workbenchPage;
  setWorkbenchPageMenuOpen(false,true);
  showWorkbenchPage(page);
}));
elements.workbenchPagePreviousButtons.forEach(button=>button.addEventListener("click",()=>navigateWorkbenchPage(-1)));
elements.workbenchPageNextButtons.forEach(button=>button.addEventListener("click",()=>navigateWorkbenchPage(1)));
document.addEventListener("keydown",event=>{if(event.key==="Escape"&&!elements.workbenchPageMenu.hidden){event.preventDefault();setWorkbenchPageMenuOpen(false,true);}});
function toggleWorkbenchNavigation() {
  const activeWorkbenchPanel = WORKBENCH_PANEL_NAMES.find(panelName => activePanels.has(panelName));
  if (activeWorkbenchPanel) {
    setActivePanel(activeWorkbenchPanel);
    return;
  }
  restoreLastWorkbenchPage();
}

document.querySelector("#gear-auto-equip")?.addEventListener("click", event => {
  const settingsButton = event.target.closest("[data-auto-equip-settings]");
  if (settingsButton) {
    const panel = document.querySelector('[data-auto-equip-panel="' + settingsButton.dataset.autoEquipSettings + '"]');
    if (!panel) return;
    panel.hidden = !panel.hidden;
    settingsButton.setAttribute("aria-expanded",String(!panel.hidden));
    return;
  }
  const slotInput = event.target.closest("[data-auto-equip-slot]");
  if (slotInput) {
    const key = slotInput.dataset.autoEquipSlot;
    const slots = [...(gameSettings[key] || [true,true,true])];
    slots[Number(slotInput.dataset.slotIndex)] = slotInput.checked;
    gameSettings = saveSettings(localStorage,{...gameSettings,[key]:slots});
    if (gameSettings.autoToolEquip || gameSettings.autoSwordEquip) applyAutoEquipment();
    renderDamageStats();
    renderGear();
    persistGameProgress();
    return;
  }
  const button = event.target.closest("[data-auto-equip-toggle]");
  if (!button || button.disabled) return;
  const key = button.dataset.autoEquipToggle;
  if (!["autoToolEquip","autoSwordEquip"].includes(key)) return;
  gameSettings = saveSettings(localStorage, { ...gameSettings, [key]: !gameSettings[key] });
  if (gameSettings[key]) applyAutoEquipment();
  renderDamageStats();
  renderGear();
  persistGameProgress();
});
document.querySelector("#auto-crafting-artifact-toggle")?.addEventListener("click",event=>{
  if(!getSkillBonuses().autoCraftingArtifact)return;
  gameSettings=saveSettings(localStorage,{...gameSettings,autoCraftingArtifact:!gameSettings.autoCraftingArtifact});
  renderWorkbench();
  persistGameProgress();
  if(gameSettings.autoCraftingArtifact)runAutoCraftingArtifacts();
});
const gameDrawerOverlay = document.querySelector("#game-drawer-overlay");
const gameDrawer = document.querySelector("#game-drawer");
const gameDrawerToggle = elements.menuDrawerToggle;
let gameDrawerCloseTimer = null;

function openGameDrawer() {
  if (!gameDrawerOverlay || !gameDrawer) return;
  if (gameDrawerCloseTimer !== null) window.clearTimeout(gameDrawerCloseTimer);
  gameDrawerCloseTimer = null;
  gameDrawerOverlay.hidden = false;
  gameDrawerOverlay.setAttribute("aria-hidden", "false");
  gameDrawerToggle?.setAttribute("aria-expanded", "true");
  gameDrawerToggle?.setAttribute("aria-label", "Close game menu");
  gameDrawerToggle?.setAttribute("title", "Close game menu");
  document.body.classList.add("game-drawer-open");
  window.requestAnimationFrame(() => {
    // The Drawer may have been closed before this animation frame runs.
    // Never let a stale opening frame restore the visible backdrop.
    if (!gameDrawerOverlay.hidden && gameDrawerOverlay.getAttribute("aria-hidden") === "false") {
      gameDrawerOverlay.classList.add("is-open");
    }
  });
  gameDrawer.focus({ preventScroll: true });
}

function closeGameDrawer(restoreFocus = true) {
  if (!gameDrawerOverlay || gameDrawerOverlay.hidden) return;
  gameDrawerOverlay.classList.remove("is-open");
  gameDrawerOverlay.setAttribute("aria-hidden", "true");
  gameDrawerToggle?.setAttribute("aria-expanded", "false");
  gameDrawerToggle?.setAttribute("aria-label", "Open game menu");
  gameDrawerToggle?.setAttribute("title", "Open game menu");
  document.body.classList.remove("game-drawer-open");
  if (gameDrawerCloseTimer !== null) window.clearTimeout(gameDrawerCloseTimer);
  gameDrawerCloseTimer = window.setTimeout(() => {
    if (!gameDrawerOverlay.classList.contains("is-open")) gameDrawerOverlay.hidden = true;
    gameDrawerCloseTimer = null;
  }, 240);
  if (restoreFocus) gameDrawerToggle?.focus({ preventScroll: true });
}

gameDrawerToggle?.addEventListener("click", () => {
  if (gameDrawerOverlay?.hidden) openGameDrawer();
  else closeGameDrawer();
});
document.querySelector("#game-drawer-close")?.addEventListener("click", () => closeGameDrawer());
gameDrawerOverlay?.addEventListener("click", event => {
  if (event.target === gameDrawerOverlay) closeGameDrawer();
});
document.querySelector("#drawer-quest")?.addEventListener("toggle", event => {
  if (event.currentTarget.open) renderDailyQuests();
});
document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || !gameDrawerOverlay || gameDrawerOverlay.hidden) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  closeGameDrawer();
}, true);

function updateFullscreenToggle() {
  const button = elements.fullscreenToggle;
  if (!button) return;
  const isFullscreen = document.fullscreenElement === document.documentElement;
  button.setAttribute("aria-pressed", String(isFullscreen));
  button.setAttribute("aria-label", isFullscreen ? "Exit full screen" : "Enter full screen");
  button.title = isFullscreen ? "Exit full screen" : "Enter full screen";
  button.innerHTML = isFullscreen
    ? '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 3v5H3M16 3v5h5M3 16h5v5M21 16h-5v5"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 3H5a2 2 0 0 0-2 2v3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M3 16v3a2 2 0 0 0 2 2h3"/></svg>';
}

const fullscreenIsSupported = typeof document.documentElement.requestFullscreen === "function"
  && typeof document.exitFullscreen === "function"
  && document.fullscreenEnabled !== false;
if (elements.fullscreenToggle && !fullscreenIsSupported) {
  elements.fullscreenToggle.disabled = true;
  elements.fullscreenToggle.title = "Full Screen is not supported by this browser";
}
document.addEventListener("fullscreenchange", updateFullscreenToggle);
const buffBarPositionObserver = typeof ResizeObserver === "function" && elements.buffBar
  ? new ResizeObserver(updateBuffHudLayout)
  : null;
buffBarPositionObserver?.observe(elements.buffBar);
window.addEventListener("resize", updateBuffHudLayout);
elements.fullscreenToggle?.addEventListener("click", async () => {
  if (!fullscreenIsSupported) return;
  try {
    if (document.fullscreenElement) {
      await document.exitFullscreen();
    } else {
      await document.documentElement.requestFullscreen({ navigationUI: "hide" });
    }
  } catch {
    showToast("warning", "Full Screen could not be started. Check whether this browser supports Full Screen mode.");
  } finally {
    updateFullscreenToggle();
  }
});
updateFullscreenToggle();

elements.navButtons.forEach((button) => {
  button.addEventListener("click", () => {
    if (button.dataset.navTarget === "craft") {
      toggleWorkbenchNavigation();
      return;
    }
    setActivePanel(button.dataset.navTarget);
  });
});
elements.moreMenu.addEventListener("click", event => {
  const option = event.target.closest("[data-more-page]");
  if (!option || option.disabled) return;
  setMorePage(option.dataset.morePage);
});
document.querySelector("#daily-quest-list")?.addEventListener("click", handleDailyQuestReroll);
document.querySelector("#daily-quest-claim")?.addEventListener("click", handleDailyQuestClaim);
document.querySelector("#encyclopedia-options")?.addEventListener("click", event => {
  const option = event.target.closest("[data-encyclopedia-view]");
  if (!option || option.disabled) return;
  setEncyclopediaView(option.dataset.encyclopediaView);
});
document.querySelector("#block-encyclopedia-list")?.addEventListener("click", event => {
  const blockButton = event.target.closest("[data-encyclopedia-block]");
  if (!blockButton || blockButton.disabled) return;
  const block = ALL_KNOWN_BLOCKS.find(entry => entry.id === blockButton.dataset.encyclopediaBlock);
  if (!block || !discoveredBlockIds.has(block.id)) return;
  openBlockEncyclopediaDetails(block);
});
elements.moreBack.addEventListener("click", () => {
  if (activeMorePage === "encyclopedia") {
    if (encyclopediaView !== "menu") setEncyclopediaView("menu");
    else setMorePage("menu");
    return;
  }
  setMorePage("menu");
});
elements.inventoryClose.addEventListener("click", closeActivePanel);
document.querySelectorAll("[data-panel-close]").forEach(button => button.addEventListener("click", closeActivePanel));
document.querySelectorAll("[data-game-setting]").forEach(input => {
  input.addEventListener("change", () => {
    gameSettings = saveSettings(localStorage, { ...gameSettings, [input.dataset.gameSetting]: input.checked });
    if (input.dataset.gameSetting === "showDiscoveryToast" && !gameSettings.showDiscoveryToast) {
      clearEncyclopediaDiscoveryToasts();
    }
    if (input.dataset.gameSetting === "sampleBuffs") renderBuffUI();
    renderGameSettings();
    render();
    renderMap();
    if (!elements.inventory.hidden) renderInventory();
  });
});
document.querySelectorAll("[data-game-setting-select]").forEach(input => {
  input.addEventListener("change", () => {
    const settingName = input.dataset.gameSettingSelect;
    const settingValue = settingName === "cloudSaveIntervalMinutes" ? Number(input.value) : input.value;
    gameSettings = saveSettings(localStorage, { ...gameSettings, [settingName]: settingValue });
    if (settingName === "cloudSaveIntervalMinutes") {
      setCloudSaveIntervalMinutes(gameSettings.cloudSaveIntervalMinutes);
    }
    if (settingName === "cloudSaveConflictMode") applyCloudSaveConflictPreference();
    renderGameSettings();
  });
});
document.querySelectorAll("[data-game-setting-range]").forEach(input => {
  const settingName = input.dataset.gameSettingRange;
  const output = document.querySelector('[data-setting-output="' + settingName + '"]');
  const preview = () => {
    const value = Number(input.value);
    if (output) output.textContent = (value > 0 && settingName === "liquidSourceOffset" ? "+" : "") + value + "%";
    if (settingName === "liquidSourceHeight") elements.waterPuddle.style.setProperty("--liquid-source-height", getLiquidSourceDisplayHeight(value, Number.isFinite(state.waterSourcePercent) ? state.waterSourcePercent : 0) + "%");
    if (settingName === "liquidSourceOffset") elements.waterPuddle.style.setProperty("--liquid-source-offset", value + "%");
  };
  input.addEventListener("input", preview);
  input.addEventListener("change", () => {
    gameSettings = saveSettings(localStorage, { ...gameSettings, [settingName]: Number(input.value) });
    renderGameSettings();
    render();
  });
});
document.querySelector("#reset-panel-layouts").addEventListener("click", restoreDefaultPanelLayouts);
document.querySelector("#reset-all-game-progress").addEventListener("click", openGameResetWarning);
document.querySelector("#game-reset-warning-cancel").addEventListener("click", cancelGameProgressReset);
document.querySelector("#game-reset-warning-continue").addEventListener("click", openGameResetFinalWarning);
document.querySelector("#game-reset-final-back").addEventListener("click", cancelGameProgressReset);
document.querySelector("#game-reset-final-continue").addEventListener("click", openGameResetPhraseConfirmation);
document.querySelector("#game-reset-type-back").addEventListener("click", cancelGameProgressReset);
document.querySelector("#game-reset-confirmation-word").addEventListener("input", event => {
  document.querySelector("#game-reset-permanent-button").disabled = event.target.value !== "DELETE" || gameProgressResetInProgress;
  if (event.target.value !== "DELETE") setGameResetStatus('Type "DELETE" exactly to enable permanent deletion.');
  else setGameResetStatus("Final confirmation accepted. Continuing will permanently remove this game's progress.");
});
document.querySelector("#game-reset-permanent-button").addEventListener("click", deleteAllGameProgress);
document.querySelector("#skill-tree-reset-cancel").addEventListener("click", closeSkillTreeResetConfirmation);
document.querySelector("#skill-tree-reset-confirm").addEventListener("click", performSkillTreeReset);
document.querySelector("#skill-tree-reset-overlay").addEventListener("click", event => {
  if (event.target === document.querySelector("#skill-tree-reset-overlay")) closeSkillTreeResetConfirmation();
});
elements.prestigeConfirm.addEventListener("click", performPrestige);
elements.prestigeCountSelect.addEventListener("change", () => {
  const nextCount = Number(elements.prestigeCountSelect.value);
  if (Number.isSafeInteger(nextCount)) selectedPrestigeCount = nextCount;
  renderPrestigeConfirmation();
});
elements.prestigeCancel.addEventListener("click", closePrestigeConfirmation);
elements.prestigeOverlay.addEventListener("click", event => { if (event.target === elements.prestigeOverlay) closePrestigeConfirmation(); });
elements.biomeUnlockConfirm.addEventListener("click", confirmBiomeUnlock);
elements.biomeUnlockCancel.addEventListener("click", closeBiomeUnlockConfirmation);
elements.biomeUnlockOverlay.addEventListener("click", event => { if (event.target === elements.biomeUnlockOverlay) closeBiomeUnlockConfirmation(); });
function setInventoryPageMenuOpen(isOpen, restoreFocus = false) {
  elements.inventoryPageMenu.hidden = !isOpen;
  elements.inventoryPageMenu.setAttribute("aria-hidden", String(!isOpen));
  elements.inventoryCategoryMenuToggle.setAttribute("aria-expanded", String(isOpen));
  if (isOpen) {
    const activeButton = elements.inventoryPageMenuButtons.find(button => button.dataset.inventoryCategory === activeCategory);
    (activeButton || elements.inventoryPageMenuDialog).focus();
  } else if (restoreFocus) {
    elements.inventoryCategoryMenuToggle.focus();
  }
}

function selectInventoryCategory(categoryId) {
  if (!INVENTORY_CATEGORIES.some(category => category.id === categoryId)) return;
  if (categoryId !== activeCategory) {
    finishEquipmentDrag(null, true);
    activeCategory = categoryId;
    if (activeCategory === "skill_tree") activeSkillBranchId = null;
    selectedInventoryAction = inventoryActionsByCategory[activeCategory]
      || (activeCategory === "item" ? "drop" : "info");
    persistInventoryUiState();
    renderInventory();
  }
  setInventoryPageMenuOpen(false, true);
}

function navigateInventoryCategory(direction) {
  const categoryCount = INVENTORY_CATEGORIES.length;
  const currentIndex = Math.max(0, INVENTORY_CATEGORIES.findIndex(category => category.id === activeCategory));
  const nextIndex = (currentIndex + direction + categoryCount) % categoryCount;
  const nextCategory = INVENTORY_CATEGORIES[nextIndex]?.id || INVENTORY_CATEGORIES[0].id;
  selectInventoryCategory(nextCategory);
}
elements.inventoryCategoryPrevious.addEventListener("click", () => navigateInventoryCategory(-1));
elements.inventoryCategoryNext.addEventListener("click", () => navigateInventoryCategory(1));
elements.inventoryCategoryMenuToggle.addEventListener("click", () => {
  setInventoryPageMenuOpen(elements.inventoryPageMenu.hidden);
});
elements.inventoryPageMenuClose.addEventListener("click", () => setInventoryPageMenuOpen(false, true));
elements.inventoryPageMenu.addEventListener("click", event => {
  if (event.target === elements.inventoryPageMenu) setInventoryPageMenuOpen(false, true);
});
elements.inventoryPageMenuButtons.forEach(button => {
  button.addEventListener("click", () => selectInventoryCategory(button.dataset.inventoryCategory));
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !elements.inventoryPageMenu.hidden) {
    event.preventDefault();
    setInventoryPageMenuOpen(false, true);
  }
});
elements.inventoryClickModeButton.addEventListener("click", () => {
  const actions = getInventoryActions();
  const currentIndex = actions.indexOf(selectedInventoryAction);
  selectedInventoryAction = actions[(currentIndex + 1 + actions.length) % actions.length];
  persistInventoryUiState();
  renderInventory();
});
elements.detailDuplicate.addEventListener("click", () => openDuplicateConfirmation(elements.detailDuplicate.dataset.itemId));
elements.detailEquip.addEventListener("click",()=>handleEquipItem(elements.detailEquip.dataset.itemId));
elements.duplicateConfirm.addEventListener("click", confirmDuplicate);
elements.duplicateCancel.addEventListener("click", closeDuplicateConfirmation);
elements.duplicateOverlay.addEventListener("click", (event) => {
  if (event.target === elements.duplicateOverlay) closeDuplicateConfirmation();
});
elements.inventoryContent.addEventListener("click", (event) => {
  const resetAllButton = event.target.closest("[data-skill-tree-reset]");
  if (resetAllButton && !resetAllButton.disabled) { openSkillTreeResetConfirmation(); return; }
  const skillBranchButton = event.target.closest("[data-skill-branch]");
  if (skillBranchButton) { activeSkillBranchId = skillBranchButton.dataset.skillBranch; renderSkillTree(); return; }
  const skillBackButton = event.target.closest("[data-skill-back]");
  if (skillBackButton) { activeSkillBranchId = null; renderSkillTree(); return; }
  const skillNodeButton = event.target.closest("[data-skill-node-open]");
  if (skillNodeButton) { openSkillDetails(skillNodeButton.dataset.skillNodeOpen); return; }
  const itemButton = event.target.closest(".inventory-item-button");
  if (!itemButton || itemButton.disabled) return;
  const item = inventoryItems.find(entry => entry.id === itemButton.dataset.itemId);
  if (!item) return;
  if (suppressEquipClickItemId === item.id) { suppressEquipClickItemId = null; return; }
  const itemCategory = activeCategory;
  const belongsToCategory = activeCategory === "item" ? hasAnyItemTag(item,["Item","Liquid"])
    : activeCategory === "tool" ? hasAnyItemTag(item,["Tool","Sword"])
      : hasItemTag(item,getInventoryCategoryTag(activeCategory));
  if (!belongsToCategory || !getInventoryActions(item).includes(selectedInventoryAction)) {
    showToast("danger", "This click mode is not available for the selected Inventory category.");
    return;
  }
  if (selectedInventoryAction === "info") {
    openItemDetails(item.id);
    return;
  }
  if (selectedInventoryAction === "duplicate") {
    if (!hasAnyItemTag(item,["Item","Liquid"])) {
      showToast("danger", "Duplicate mode is only available in the Item category.");
      return;
    }
    performClickDuplicate(item.id);
    return;
  }
  if (selectedInventoryAction === "drop") {
    if (itemCategory !== "item") {
      showToast("danger", "Drop mode is only available in the Item and Liquid categories.");
      return;
    }
    ejectInventoryItem(item.id, itemButton.closest(".inventory-slot"));
    return;
  }
  if (selectedInventoryAction === "equip") {
    handleAutoEquipItem(item.id);
    return;
  }
  if (selectedInventoryAction === "drag") {
    if (hasItemTag(item,"Item")) {
      showToast("danger", "Drag mode is only available for Tool, Sword, and Artifact items.");
      return;
    }
    if (!activePanels.has("inventory") || !activePanels.has("gear")) {
      showToast("warning", "Open Inventory and Gear together, then drag this item into an equipment slot.");
      elements.helper.textContent = "Open Inventory and Gear together to use Drag mode.";
    }
  }
});
document.addEventListener("click", event => {
  const skillPointsButton = event.target.closest("[data-skill-points-open]");
  if (skillPointsButton) {
    openSkillPointsDetails(skillPointsButton);
    return;
  }
  const halfButton = event.target.closest("[data-ui-half]");
  const positionButton = event.target.closest("[data-ui-position]");
  if (halfButton) setPanelHalf(halfButton.dataset.uiHalf);
  if (positionButton) swapPanelHalf(positionButton.dataset.uiPosition);
});
elements.skillPointsClose.addEventListener("click", closeSkillPointsDetails);
elements.skillPointsOverlay.addEventListener("click", event => {
  if (event.target === elements.skillPointsOverlay) closeSkillPointsDetails();
});
function finishEquipmentDrag(event, cancelled = false) {
  if (!equipmentDrag || (event && equipmentDrag.pointerId !== event.pointerId)) return;
  const drag = equipmentDrag;
  equipmentDrag = null;
  drag.ghost.remove();
  if (cancelled || !event) return;
  const target = document.elementFromPoint(event.clientX, event.clientY)?.closest?.("[data-equipment-slot]");
  const item = inventoryItems.find(entry => entry.id === drag.itemId);
  if (
    drag.category !== activeCategory ||
    selectedInventoryAction !== "drag" ||
    !getInventoryActions(drag.category).includes("drag") ||
    !activePanels.has("inventory") ||
    !activePanels.has("gear")
  ) return;
  if (target && !target.classList.contains("is-locked") && target.dataset.equipmentSlot === getEquipmentSlot(item)) {
    const slotIndex = Number(target.dataset.slotIndex);
    if (equipmentState[target.dataset.equipmentSlot]?.[slotIndex] !== drag.itemId) {
      handleEquipItem(drag.itemId, slotIndex);
      suppressEquipClickItemId = drag.itemId;
    }
  }
}

function finishArtifactSlotDrag(event, cancelled = false) {
  if (!artifactSlotDrag || (event && artifactSlotDrag.pointerId !== event.pointerId)) return;
  const drag = artifactSlotDrag;
  artifactSlotDrag = null;
  drag.sourceButton?.classList.remove("is-dragging");
  drag.ghost?.remove();
  if (cancelled || !event || !drag.ghost) return;

  // The browser may synthesize a click after pointerup. Do not let that click
  // unequip the Artifact that was just dragged.
  suppressArtifactSlotClick = true;
  window.setTimeout(() => { suppressArtifactSlotClick = false; }, 0);

  const target = document.elementFromPoint(event.clientX, event.clientY)
    ?.closest?.('[data-equipment-slot="artifact"]');
  if (!target || target.disabled) return;

  const targetIndex = Number(target.dataset.slotIndex);
  const result = reorderArtifactSlots(equipmentState, drag.slotIndex, targetIndex);
  if (!result.success || !result.changed) return;

  equipmentState = result.equipmentState;
  renderDamageStats();
  renderWorkbench();
  renderInventoryCounts();
  if (!elements.inventory.hidden) renderInventory();
  renderGear();
  if (!elements.detailOverlay.hidden) updateDetailEquipButton(drag.itemId);

  const movedItem = inventoryItems.find(entry => entry.id === result.sourceItemId);
  const displacedItem = inventoryItems.find(entry => entry.id === result.targetItemId);
  elements.helper.textContent = result.targetItemId
    ? "Swapped " + (movedItem?.name || "Artifact") + " with " + (displacedItem?.name || "Artifact") + "."
    : "Moved " + (movedItem?.name || "Artifact") + " to Artifact slot " + (targetIndex + 1) + ".";
  persistGameProgress();
}

function installWorldItemIntoHotbar(instanceId, node, slotIndex) {
  const entry = inventoryState.detached.find(item => item.instanceId === instanceId);
  const item = entry ? inventoryItems.find(candidate => candidate.id === entry.itemId) : null;
  if (!entry || !isItemHotbarItem(item)) {
    showToast("warning", "Only ordinary Items and Liquids can be assigned to the Item Hotbar.");
    return false;
  }
  const assignment = setItemHotbarSlot(itemHotbarState, entry.itemId, inventoryItems, slotIndex);
  if (!assignment.success) return false;
  itemHotbarState = assignment.state;
  inventoryState = returnInventoryItem(inventoryState, instanceId);
  node?.remove();
  renderItemHotbarSlots();
  renderInventoryCounts();
  if (!elements.inventory.hidden) renderInventory();
  if (activePanels.has("gear")) renderGear();
  elements.helper.textContent = "Added " + item.name + " to Item Hotbar slot " + (slotIndex + 1) + ".";
  return true;
}

function finishItemHotbarDrag(event, cancelled = false) {
  if (!itemHotbarDrag || (event && itemHotbarDrag.pointerId !== event.pointerId)) return;
  const drag = itemHotbarDrag;
  itemHotbarDrag = null;
  drag.ghost.remove();
  if (cancelled || !event || Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) <= 8) return;

  suppressItemHotbarClick = true;
  window.setTimeout(() => { suppressItemHotbarClick = false; }, 0);
  const dropTarget = document.elementFromPoint(event.clientX, event.clientY);
  if (dropTarget?.closest?.("[data-item-hotbar-slot]")) return;
  const inventorySlot = dropTarget?.closest?.(".inventory-slot");
  const inventoryButton = dropTarget?.closest?.("#inventory-open");
  if (isInventoryDropTarget({
    overSlot: Boolean(inventorySlot),
    inventoryOpen: !elements.inventory.hidden,
    overInventoryButton: Boolean(inventoryButton),
  })) return;

  const worldTarget = dropTarget?.closest?.(".world-item");
  const miningStage = dropTarget?.closest?.(".block-stage");
  const worldTargetEntry = worldTarget
    ? inventoryState.detached.find(entry => entry.instanceId === Number(worldTarget.dataset.worldItemId))
    : null;
  const canMergeWithWorldItem = Boolean(
    worldTargetEntry
    && worldTargetEntry.itemId === drag.itemId
    && !inventoryState.uniqueIds?.includes(drag.itemId)
  );
  const hasActiveSlag = currentBiomeId === "lava_fields"
    && state?.waterPuddle === true
    && state.waterPuddleType === "slag";
  const canUseWaterOnMiningStage = Boolean(
    miningStage
    && (drag.itemId === "water" || (drag.itemId === "cold_water" && hasActiveSlag))
  );

  // An Item Hotbar drag is not a generic drop action. Only create a detached
  // world item when the release target has an actual interaction to perform.
  if (!canMergeWithWorldItem && !canUseWaterOnMiningStage) return;

  const result = takeInventoryItem(inventoryState, drag.itemId);
  if (!result.detachedItem) {
    showToast("warning", "The ground is full. Pick up dropped items before using the Item Hotbar.");
    return;
  }
  inventoryState = result.state;
  const x = Math.min(window.innerWidth - 30, Math.max(30, event.clientX));
  const y = Math.min(window.innerHeight - 100, Math.max(70, event.clientY));
  const node = renderWorldItem(result.detachedItem, x, y);
  if (!node) {
    inventoryState = returnInventoryItem(inventoryState, result.detachedItem.instanceId);
    return;
  }
  renderInventoryCounts();
  if (!elements.inventory.hidden) renderInventory();
  if (activePanels.has("gear")) renderGear();

  // Keep a normal world drop at the release point. Only invoke the world-drag
  // handler when the pointer was released on another item or the mining stage,
  // where stack merging and liquid placement/reactions need their own logic.
  if (worldTarget || miningStage) {
    activeWorldDrag = { instanceId: result.detachedItem.instanceId, node, pointerId: event.pointerId };
    finishWorldDrag(event);
  }
  persistGameProgress();
}

function finishWorldDrag(event, cancelled = false) {
  if (!activeWorldDrag || (event && activeWorldDrag.pointerId !== event.pointerId)) return;
  const drag = activeWorldDrag; activeWorldDrag = null; drag.node.classList.remove("is-dragging");
  drag.node.style.transition = "";
  drag.node.style.willChange = "";
  if (cancelled || !event) return;
  drag.node.style.pointerEvents = "none";
  const dropTarget = document.elementFromPoint(event.clientX, event.clientY);
  const inventorySlot = dropTarget?.closest?.(".inventory-slot");
  const inventoryButton = dropTarget?.closest?.("#inventory-open");
  const itemHotbarTarget = dropTarget?.closest?.("[data-item-hotbar-slot]");
  const worldTarget = dropTarget?.closest?.(".world-item");
  const miningStage = dropTarget?.closest?.(".block-stage");
  drag.node.style.pointerEvents = "auto";
  if (itemHotbarTarget) {
    installWorldItemIntoHotbar(drag.instanceId, drag.node, Number(itemHotbarTarget.dataset.itemHotbarSlot));
    return;
  }
  if (miningStage) {
    const placed = inventoryState.detached.find(entry => entry.instanceId === drag.instanceId);
    const stageRect = miningStage.getBoundingClientRect();
    const droppedInsideLiquidArea = isPointWithinLiquidSourceArea(
      event.clientX,
      event.clientY,
      stageRect,
      gameSettings.liquidSourceHeight,
      gameSettings.liquidSourceOffset,
    );
    if (placed && droppedInsideLiquidArea && ["water", "cold_water"].includes(placed.itemId)) {
      const reaction = reactWaterWithSlag(state, placed.itemId, currentBiomeId);
      if (reaction.reacted) {
        state = reaction.state;
        inventoryState = {
          ...inventoryState,
          detached: inventoryState.detached.filter(entry => entry.instanceId !== drag.instanceId),
        };
        drag.node.remove();
        render();
        renderInventoryCounts();
        elements.helper.textContent = "Water reacted with Slag. The block became Obsidian.";
        persistGameProgress();
        return;
      }
    }
    if (placed?.itemId === "water") {
      inventoryState = { ...inventoryState, detached: inventoryState.detached.map(entry => entry.instanceId === drag.instanceId
        ? { ...entry, placedAt: Date.now(), placedBiomeId: currentBiomeId } : entry) };
      drag.node.classList.add("is-placed-liquid");
      persistGameProgress();
      return;
    }
  }
  if (worldTarget && worldTarget !== drag.node) {
    const targetId = Number(worldTarget.dataset.worldItemId);
    const merged = mergeDetachedItems(inventoryState, targetId, drag.instanceId);
    if (merged.mergedItem) {
      inventoryState = merged.state; drag.node.remove();
      updateWorldItemBadges(worldTarget, merged.mergedItem);
      persistGameProgress();
      return;
    }
  }
  if (isInventoryDropTarget({overSlot:Boolean(inventorySlot),inventoryOpen:!elements.inventory.hidden,overInventoryButton:Boolean(inventoryButton)})) {
    returnWorldItem(drag.instanceId, drag.node);
  }
}

elements.inventoryContent.addEventListener("pointerdown", event => {
  if (
    !activePanels.has("inventory") ||
    !activePanels.has("gear") ||
    equipmentDrag || artifactSlotDrag || itemHotbarDrag ||
    selectedInventoryAction !== "drag" ||
    activeCategory === "item"
  ) return;
  const button = event.target.closest(".inventory-item-button");
  if (!button || button.disabled) return;
  const item = inventoryItems.find(entry => entry.id === button.dataset.itemId);
  if (!isEquippableItem(item) || !(activeCategory === "tool" ? hasAnyItemTag(item,["Tool","Sword"]) : hasItemTag(item,getInventoryCategoryTag(activeCategory))) || !canUseInventoryAction(item, "drag")) return;
  event.preventDefault();
  if (button.setPointerCapture) button.setPointerCapture(event.pointerId);
  const ghost = document.createElement("div");
  ghost.className = "equipment-drag-ghost";
  ghost.innerHTML = '<img src="' + item.image + '" alt="">';
  ghost.style.left = event.clientX + "px";
  ghost.style.top = event.clientY + "px";
  document.body.append(ghost);
  equipmentDrag = { itemId: item.id, pointerId: event.pointerId, ghost, category: activeCategory };
});
document.addEventListener("pointerdown", event => {
  if (
    event.button !== 0 ||
    artifactSlotDrag || equipmentDrag || itemHotbarDrag || artifactDrag || activeWorldDrag ||
    event.target.closest?.(".artifact-pin-toggle, .artifact-hotbar-auto-toggle")
  ) return;

  const button = event.target.closest?.('#player-equipment [data-unequip-slot="artifact"]');
  if (!button || button.disabled) return;
  const slotIndex = Number(button.dataset.slotIndex);
  const itemId = equipmentState.artifact?.[slotIndex] ?? null;
  if (!itemId) return;

  button.setPointerCapture?.(event.pointerId);
  artifactSlotDrag = {
    itemId,
    slotIndex,
    pointerId:event.pointerId,
    startX:event.clientX,
    startY:event.clientY,
    sourceButton:button,
    ghost:null,
  };
}, true);

document.addEventListener("pointermove", event => {
  if (artifactSlotDrag && artifactSlotDrag.pointerId === event.pointerId) {
    const drag = artifactSlotDrag;
    const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
    if (!drag.ghost && distance > 8) {
      const item = inventoryItems.find(entry => entry.id === drag.itemId);
      if (!item) {
        finishArtifactSlotDrag(null, true);
      } else {
        const ghost = document.createElement("div");
        ghost.className = "equipment-drag-ghost artifact-slot-drag-ghost";
        ghost.innerHTML = '<img src="' + item.image + '" alt="">';
        ghost.style.left = event.clientX + "px";
        ghost.style.top = event.clientY + "px";
        document.body.append(ghost);
        drag.ghost = ghost;
        drag.sourceButton?.classList.add("is-dragging");
      }
    }
    if (drag.ghost) {
      drag.ghost.style.left = event.clientX + "px";
      drag.ghost.style.top = event.clientY + "px";
      event.preventDefault();
    }
  }
  if (itemHotbarDrag && itemHotbarDrag.pointerId === event.pointerId) {
    itemHotbarDrag.ghost.style.left = event.clientX + "px";
    itemHotbarDrag.ghost.style.top = event.clientY + "px";
  }
  if (artifactDrag && artifactDrag.pointerId === event.pointerId) {
    artifactDrag.ghost.style.left = event.clientX + "px";
    artifactDrag.ghost.style.top = event.clientY + "px";
  }
  if (equipmentDrag && equipmentDrag.pointerId === event.pointerId) {
    equipmentDrag.ghost.style.left = event.clientX + "px";
    equipmentDrag.ghost.style.top = event.clientY + "px";
  }
  if (activeWorldDrag && activeWorldDrag.pointerId === event.pointerId) {
    activeWorldDrag.node.style.left = event.clientX + "px";
    activeWorldDrag.node.style.top = event.clientY + "px";
  }
}, true);
document.addEventListener("pointerup", event => {
  finishArtifactSlotDrag(event);
  finishArtifactDrag(event);
  finishEquipmentDrag(event);
  finishItemHotbarDrag(event);
  finishWorldDrag(event);
}, true);
document.addEventListener("pointercancel", event => {
  finishArtifactSlotDrag(event, true);
  finishArtifactDrag(event, true);
  finishEquipmentDrag(event, true);
  finishItemHotbarDrag(event, true);
  finishWorldDrag(event, true);
}, true);
window.addEventListener("blur", () => {
  finishArtifactSlotDrag(null, true);
  finishArtifactDrag(null, true);
  finishEquipmentDrag(null, true);
  finishItemHotbarDrag(null, true);
  finishWorldDrag(null, true);
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    finishArtifactSlotDrag(null, true);
    finishArtifactDrag(null, true);
    finishEquipmentDrag(null, true);
    finishItemHotbarDrag(null, true);
    finishWorldDrag(null, true);
  }
});
elements.skillInfoUpgrade.addEventListener("click", upgradeActiveSkill);
elements.skillInfoReset.addEventListener("click", openActiveSkillResetConfirmation);
elements.skillResetCancelButton.addEventListener("click", () => {
  skillResetConfirmationOpen = false;
  renderSkillDetails();
  elements.skillInfoReset.focus();
});
elements.skillResetConfirmButton.addEventListener("click", confirmActiveSkillReset);
elements.skillInfoOverlay.addEventListener("click", event => {
  if (event.target === elements.skillInfoOverlay) closeSkillDetails();
});
elements.skillInfoCard.addEventListener("click", event => event.stopPropagation());
elements.detailOverlay.addEventListener("click", (event) => {
  if (event.target === elements.detailOverlay) closeItemDetails();
});
elements.detailCard.addEventListener("click", (event) => event.stopPropagation());
elements.biomeDetailClose.addEventListener("click", closeBiomeDetails);
elements.biomeDetailOverlay.addEventListener("click", event => {
  if (event.target === elements.biomeDetailOverlay) closeBiomeDetails();
});
elements.biomeDetailCard.addEventListener("click", event => event.stopPropagation());

elements.map.addEventListener("click", (event) => {
  const prestigeButton = event.target.closest("[data-prestige-open]");
  if (prestigeButton && !prestigeButton.disabled) { openPrestigeConfirmation(); return; }
  const modeButton = event.target.closest("[data-map-mode]");
  if (modeButton) { activeMapMode = modeButton.dataset.mapMode; renderMap(); return; }
});

// Bind Act tabs directly so navigation remains reliable on touch and desktop.
document.querySelectorAll("[data-map-act]").forEach(button => {
  button.addEventListener("click", event => {
    event.preventDefault();
    event.stopPropagation();
    activeMapAct = Number(button.dataset.mapAct);
    activeMapMode = "biome";
    renderMap();
  });
});

elements.biomeList.addEventListener("click", (event) => {
  const subbiomeActionButton = event.target.closest("[data-subbiome-action]");
  if (subbiomeActionButton && !subbiomeActionButton.disabled) {
    const subbiome = getSubbiomeById(subbiomeActionButton.dataset.subbiomeAction);
    if (!subbiome || subbiome.planned) return;
    if (unlockedSubbiomeIds.has(subbiome.id)) {
      currentBiomeId = subbiome.biomeId;
      currentSubbiomeId = subbiome.id;
      burningBlockId = null;
      state = createInitialState(Math.random, currentBiomeId, currentSubbiomeId, normalizeEquippedPickIds(equipmentState.tool || []));
      elements.helper.textContent = "Entered " + subbiome.name + " sub-biome.";
      closeActivePanel();
      render();
      renderMap();
    } else {
      openSubbiomeUnlockConfirmation(subbiome.id);
    }
    return;
  }
  const subbiomeInfoButton = event.target.closest("[data-subbiome-info]");
  if (subbiomeInfoButton) {
    openBiomeDetails(null, subbiomeInfoButton.dataset.subbiomeInfo);
    return;
  }
  const infoButton = event.target.closest("[data-biome-info]");
  if (infoButton) {
    openBiomeDetails(infoButton.dataset.biomeInfo);
    return;
  }
  const drawerButton = event.target.closest("[data-biome-drawer-toggle]");
  if (drawerButton) {
    const biomeId = drawerButton.dataset.biomeDrawerToggle;
    if (expandedBiomeDrawers.has(biomeId)) expandedBiomeDrawers.delete(biomeId);
    else expandedBiomeDrawers.add(biomeId);
    renderMap();
    elements.biomeList.querySelector('[data-biome-drawer-toggle="' + biomeId + '"]')?.focus();
    return;
  }
  const visitButton = event.target.closest("[data-biome-visit]");
  if (visitButton && !visitButton.disabled) {
    const biome = getBiomeById(visitButton.dataset.biomeVisit);
    if (!biome) return;
    const action = currentSubbiomeId && currentBiomeId === biome.id
      ? "Visit"
      : getBiomeAction({ ...biome, unlocked: unlockedBiomeIds.has(biome.id) }, currentBiomeId);
    if (action === "Unlock") {
      const costs = getBiomeUnlockCosts(biome);
      if (costs.length === 0) {
        if (!canUnlockBiome(biome, prestigeLevel)) {
          renderMap();
          showToast("warning", biome.name + " requires Prestige " + biome.requiredPrestige + ".");
          return;
        }
        unlockedBiomeIds.add(biome.id);
        awardBiomeUnlockPoints();
        currentBiomeId = biome.id;
        currentSubbiomeId = null;
        burningBlockId = null;
        state = createInitialState(Math.random, currentBiomeId, null, normalizeEquippedPickIds(equipmentState.tool || []));
        elements.helper.textContent = "Entered " + biome.name + ". The biome was unlocked for free.";
        closeActivePanel();
        render();
        renderMap();
        persistGameProgress();
        return;
      }
      openBiomeUnlockConfirmation(biome.id);
      return;
    }
    if (action === "Visit") {
      currentBiomeId = biome.id;
      currentSubbiomeId = null;
      burningBlockId = null;
      state = createInitialState(Math.random, currentBiomeId, currentSubbiomeId, normalizeEquippedPickIds(equipmentState.tool || []));
      elements.helper.textContent = "Entered " + biome.name + ". A new block appeared!";
      closeActivePanel();
      render();
      renderMap();
    }
  }
});

document.addEventListener("keydown", (event) => {
  if (event.defaultPrevented) return; // a menu or popup already handled this key
  if (event.key === "Escape" && !document.querySelector("#game-reset-warning-overlay").hidden) cancelGameProgressReset();
  else if (event.key === "Escape" && !document.querySelector("#game-reset-final-overlay").hidden) cancelGameProgressReset();
  else if (event.key === "Escape" && !document.querySelector("#game-reset-type-overlay").hidden) cancelGameProgressReset();
  else if (event.key === "Escape" && !document.querySelector("#skill-tree-reset-overlay").hidden) closeSkillTreeResetConfirmation();
  else if (event.key === "Escape" && !elements.skillPointsOverlay.hidden) closeSkillPointsDetails();
  else if (event.key === "Escape" && !elements.prestigeOverlay.hidden) closePrestigeConfirmation();
  else if (event.key === "Escape" && !elements.biomeUnlockOverlay.hidden) closeBiomeUnlockConfirmation();
  else if (event.key === "Escape" && !elements.duplicateOverlay.hidden) closeDuplicateConfirmation();
  else if (event.key === "Escape" && !elements.recipeDetailOverlay.hidden) closeRecipeDetails();
  else if (event.key === "Escape" && !elements.biomeDetailOverlay.hidden) closeBiomeDetails();
  else if (event.key === "Escape" && !elements.skillInfoOverlay.hidden) {
    if (skillResetConfirmationOpen) {
      skillResetConfirmationOpen = false;
      renderSkillDetails();
    } else {
      closeSkillDetails();
    }
  }
  else if (event.key === "Escape" && !elements.detailOverlay.hidden) closeItemDetails();
  else if (event.key === "Escape" && activePanels.size > 0) closeActivePanel();
});

for (const [index, entry] of inventoryState.detached.entries()) {
  renderWorldItem(entry, 72 + (index % 6) * 54, 120 + Math.floor(index / 6) * 54);
}
window.addEventListener("pagehide", () => {
  persistGameProgress({ flush: true });
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) persistGameProgress({ flush: true });
});
window.addEventListener("online", () => {
  if (isCloudSyncReady()) {
    persistGameProgress({ flush: true });
    refreshManualSaveSlots();
  } else {
    retryCloudConnection().catch(error => setCloudStatus(error instanceof Error ? error.message : "Could not reconnect to Cloud Save.", "error"));
  }
});

setGameLoadingStage("Finishing setup...", "Preparing the world view and game controls.");
if (window.__TB_E2E_CLOUD__ === true) {
  window.__TB_E2E_BUFFS__ = {
    setState(nextState) { buffState = createBuffState(nextState); renderBuffUI(); },
    setBiome(biomeId) { currentBiomeId = biomeId; currentSubbiomeId = null; burningBlockId = null; lastBuffTickAt = Date.now(); updateBuffs(lastBuffTickAt); render(); },
    setFurnace(nextState) { furnaceState = nextState; lastBuffTickAt = Date.now(); updateBuffs(lastBuffTickAt); },
    getState() { return { ...buffState, active: getActiveBuffs(buffState, furnaceState, currentBiomeId, getActiveCurseOfRegressions(), normalizeEquippedPickIds(equipmentState.tool || [])).map(buff => buff.id) }; },
    tick(elapsedMs) { const now = lastBuffTickAt + elapsedMs; updateBuffs(now); },
  };
}
applyAllPanelLayouts();
renderGameSettings();
renderCurrency();
renderEquipmentHotbarSlots();
renderArtifactHotbarSlots();
renderItemHotbarSlots();
render();

function restoreLastWorkbenchPage(){
  const pageConfig=WORKBENCH_PAGE_BY_ID.get(activeWorkbenchPage)||WORKBENCH_PAGE_BY_ID.get("crafting_table");
  activeWorkbenchPage=pageConfig.id;
  localStorage.setItem(WORKBENCH_PAGE_KEY,activeWorkbenchPage);
  setActivePanel(pageConfig.panel);
  renderWorkbench();
}
if(localStorage.getItem(WORKBENCH_OPEN_KEY)==="true")restoreLastWorkbenchPage();

// The interface is ready, but the browser may still be decoding and drawing
// biome images and textures. Keep gameplay blocked for an additional 1.5 seconds
// so those visual assets have time to settle before revealing the world.
const shouldWaitForTextureSettle = window.__TB_E2E_CLOUD__ !== true
  || new URLSearchParams(window.location.search).get("__tb_test_loading_delay") === "true";
if (shouldWaitForTextureSettle) {
  await new Promise(resolve => window.setTimeout(resolve, 1500));
}
finishGameLoading();