import { GAME_SAVE_STORAGE_KEY, GAME_SAVE_VERSION, loadGameProgress } from "./save.js";
import { SETTINGS_STORAGE_KEY, normalizeSettings } from "./settings.js";
import { PANEL_LAYOUT_STORAGE_KEY, PANEL_NAMES, loadPanelLayouts } from "./panel-layout.js";

export const GAME_BACKUP_FORMAT = "terra-beyond-backup";
export const GAME_BACKUP_VERSION = 1;

const VALID_POSITIONS = new Set(["top", "bottom"]);
const STORAGE_KEYS = Object.freeze([
  GAME_SAVE_STORAGE_KEY,
  SETTINGS_STORAGE_KEY,
  PANEL_LAYOUT_STORAGE_KEY,
]);

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function createMemoryStorage() {
  const values = new Map();
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    },
  };
}

function parseBackup(input) {
  if (typeof input !== "string") return input;
  try {
    return JSON.parse(input);
  } catch {
    throw new Error("The selected file is not valid JSON.");
  }
}

function validateGameProgress(gameProgress, inventoryItems, now) {
  if (!isRecord(gameProgress)
    || gameProgress.version !== GAME_SAVE_VERSION
    || typeof gameProgress.currentBiomeId !== "string"
    || !Array.isArray(gameProgress.unlockedBiomeIds)
    || typeof gameProgress.blockId !== "string"
    || !Number.isFinite(gameProgress.blockHp)
    || gameProgress.blockHp <= 0
    || !isRecord(gameProgress.inventoryCounts)
    || !Array.isArray(gameProgress.detachedItems)
    || !Number.isSafeInteger(gameProgress.nextWorldItemId)
    || gameProgress.nextWorldItemId < 1
    || !Number.isSafeInteger(gameProgress.catalystBalance)
    || gameProgress.catalystBalance < 0
    || !Array.isArray(gameProgress.unlockedStations)
    || !Array.isArray(gameProgress.craftedRecipes)
    || !isRecord(gameProgress.equipment)
    || !isRecord(gameProgress.furnaceState)
    || !isRecord(gameProgress.alloySmelterState)) {
    throw new Error("The backup does not contain a complete, supported game save.");
  }

  const temporaryStorage = createMemoryStorage();
  temporaryStorage.setItem(GAME_SAVE_STORAGE_KEY, JSON.stringify(gameProgress));
  if (!Array.isArray(inventoryItems) || !loadGameProgress(temporaryStorage, inventoryItems, now)) {
    throw new Error("The game progress in this backup could not be restored.");
  }
}

export function validateGameBackup(input, inventoryItems, now = Date.now()) {
  const backup = parseBackup(input);
  if (!isRecord(backup)
    || backup.format !== GAME_BACKUP_FORMAT
    || backup.version !== GAME_BACKUP_VERSION) {
    throw new Error("This is not a supported Terra Beyond backup file.");
  }
  if (!isRecord(backup.settings)) {
    throw new Error("The backup is missing its settings.");
  }
  if (!isRecord(backup.panelLayouts)) {
    throw new Error("The backup is missing its panel layout preferences.");
  }

  validateGameProgress(backup.gameProgress, inventoryItems, now);

  for (const name of PANEL_NAMES) {
    const layout = backup.panelLayouts[name];
    if (!isRecord(layout)
      || typeof layout.half !== "boolean"
      || !VALID_POSITIONS.has(layout.position)
      || (layout.halfCustomized !== undefined && typeof layout.halfCustomized !== "boolean")
      || (layout.positionCustomized !== undefined && typeof layout.positionCustomized !== "boolean")) {
      throw new Error("The backup contains invalid panel layout settings.");
    }
  }

  const panelStorage = createMemoryStorage();
  panelStorage.setItem(PANEL_LAYOUT_STORAGE_KEY, JSON.stringify(backup.panelLayouts));
  const panelLayouts = loadPanelLayouts(panelStorage);
  const settings = normalizeSettings(backup.settings);

  return {
    gameProgress: backup.gameProgress,
    settings,
    panelLayouts,
  };
}

/**
 * Restore the game save, settings and panel preferences as one operation.
 * Existing values are restored if the browser rejects any part of the write.
 */
export function restoreGameBackup(storage, input, inventoryItems, now = Date.now()) {
  const backup = validateGameBackup(input, inventoryItems, now);
  const nextValues = new Map([
    [GAME_SAVE_STORAGE_KEY, JSON.stringify(backup.gameProgress)],
    [SETTINGS_STORAGE_KEY, JSON.stringify(backup.settings)],
    [PANEL_LAYOUT_STORAGE_KEY, JSON.stringify(backup.panelLayouts)],
  ]);
  const previousValues = new Map(STORAGE_KEYS.map((key) => [key, storage.getItem(key)]));

  try {
    for (const [key, value] of nextValues) storage.setItem(key, value);
  } catch {
    for (const [key, value] of previousValues) {
      try {
        if (value === null) storage.removeItem(key);
        else storage.setItem(key, value);
      } catch {
        // Best-effort rollback if browser storage is no longer writable.
      }
    }
    throw new Error("The backup could not be saved to this browser. Your existing save was kept where possible.");
  }
  return true;
}
