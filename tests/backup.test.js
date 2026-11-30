import test from "node:test";
import assert from "node:assert/strict";
import { INVENTORY_ITEMS } from "../src/inventory.js";
import { createInitialState } from "../src/game.js";
import { createInventoryState } from "../src/inventory-state.js";
import { createEquipmentState } from "../src/equipment.js";
import { createWorkbenchState } from "../src/workbench.js";
import { createFurnaceState } from "../src/furnace.js";
import { GAME_SAVE_STORAGE_KEY, loadGameProgress, saveGameProgress } from "../src/save.js";
import { DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY, loadSettings } from "../src/settings.js";
import { PANEL_LAYOUT_STORAGE_KEY, createDefaultPanelLayouts, loadPanelLayouts } from "../src/panel-layout.js";
import { restoreGameBackup } from "../src/backup.js";

function createStorage(initial = {}, failOnceOn = null) {
  const values = new Map(Object.entries(initial));
  let shouldFail = Boolean(failOnceOn);
  return {
    getItem(key) {
      return values.has(key) ? values.get(key) : null;
    },
    setItem(key, value) {
      if (shouldFail && key === failOnceOn) {
        shouldFail = false;
        throw new Error("Storage quota exceeded");
      }
      values.set(key, String(value));
    },
    removeItem(key) {
      values.delete(key);
    },
  };
}

function createBackup() {
  const source = createStorage();
  const inventoryState = createInventoryState(INVENTORY_ITEMS);
  inventoryState.counts.emerald = 85;
  const workbenchState = createWorkbenchState();
  const equipmentState = createEquipmentState();
  const progress = {
    state: { ...createInitialState(() => 0, "tundra"), hp: 12 },
    currentBiomeId: "tundra",
    unlockedBiomeIds: new Set(["plains", "tundra"]),
    inventoryState,
    catalystBalance: 9876,
    workbenchState,
    equipmentState,
    furnaceState: createFurnaceState(),
    savedAt: 1234,
  };
  assert.equal(saveGameProgress(source, progress), true);
  const panelLayouts = createDefaultPanelLayouts();
  panelLayouts.more.position = "top";
  panelLayouts.more.positionCustomized = true;
  return {
    format: "terra-beyond-backup",
    version: 1,
    createdAt: "2026-11-30T00:00:00.000Z",
    gameProgress: JSON.parse(source.getItem(GAME_SAVE_STORAGE_KEY)),
    settings: { ...DEFAULT_SETTINGS, protectLiquidSources: false, showDropNotifications: false },
    panelLayouts,
  };
}

test("restoreGameBackup replaces progress, settings and panel layouts from a valid backup", () => {
  const backup = createBackup();
  const storage = createStorage();
  storage.setItem(GAME_SAVE_STORAGE_KEY, JSON.stringify({ old: true }));
  storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ showMiningFeedback: false }));
  storage.setItem(PANEL_LAYOUT_STORAGE_KEY, JSON.stringify(createDefaultPanelLayouts()));

  assert.equal(restoreGameBackup(storage, JSON.stringify(backup), INVENTORY_ITEMS, 2000), true);
  const restored = loadGameProgress(storage, INVENTORY_ITEMS, 2000);
  assert.equal(restored.currentBiomeId, "tundra");
  assert.equal(restored.state.block.id, "ice_block");
  assert.equal(restored.state.hp, 12);
  assert.equal(restored.inventoryState.counts.emerald, 85);
  assert.equal(restored.catalystBalance, 9876);
  assert.equal(loadSettings(storage).protectLiquidSources, false);
  assert.equal(loadSettings(storage).showDropNotifications, false);
  assert.equal(loadPanelLayouts(storage).more.position, "top");
});

test("invalid JSON, unsupported formats and incomplete saves are rejected without changing current data", () => {
  const original = {
    [GAME_SAVE_STORAGE_KEY]: JSON.stringify({ keep: "progress" }),
    [SETTINGS_STORAGE_KEY]: JSON.stringify({ keep: "settings" }),
    [PANEL_LAYOUT_STORAGE_KEY]: JSON.stringify({ keep: "layouts" }),
  };
  const storage = createStorage(original);
  assert.throws(() => restoreGameBackup(storage, "{broken", INVENTORY_ITEMS), /valid JSON/);
  assert.throws(() => restoreGameBackup(storage, { format: "other", version: 1 }, INVENTORY_ITEMS), /supported/);
  assert.throws(() => restoreGameBackup(storage, {
    format: "terra-beyond-backup",
    version: 1,
    settings: {},
    panelLayouts: createDefaultPanelLayouts(),
    gameProgress: { version: 1 },
  }, INVENTORY_ITEMS), /complete/);
  for (const [key, value] of Object.entries(original)) assert.equal(storage.getItem(key), value);
});

test("failed browser storage writes roll back the previous save and preferences", () => {
  const backup = createBackup();
  const original = {
    [GAME_SAVE_STORAGE_KEY]: JSON.stringify({ previous: "progress" }),
    [SETTINGS_STORAGE_KEY]: JSON.stringify({ previous: "settings" }),
    [PANEL_LAYOUT_STORAGE_KEY]: JSON.stringify({ previous: "layouts" }),
  };
  const storage = createStorage(original, SETTINGS_STORAGE_KEY);
  assert.throws(() => restoreGameBackup(storage, backup, INVENTORY_ITEMS), /could not be saved/);
  for (const [key, value] of Object.entries(original)) assert.equal(storage.getItem(key), value);
});
