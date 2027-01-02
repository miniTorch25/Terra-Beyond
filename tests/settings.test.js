import { test } from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY, loadSettings, normalizeSettings, saveSettings } from "../src/settings.js";

function createStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
  };
}

test("settings use documented defaults when no saved preferences exist", () => {
  assert.deepEqual(loadSettings(createStorage()), { ...DEFAULT_SETTINGS });
});

test("settings load valid saved values and safely default missing options", () => {
  const storage = createStorage({ [SETTINGS_STORAGE_KEY]: JSON.stringify({ showDropNotifications: false }) });
  assert.deepEqual(loadSettings(storage), {
    showMiningFeedback: true,
    showDropNotifications: false,
    showDiscoveryToast: true,
    showDamageOverlay: true,
    protectLiquidSources: false,
    liquidSourceHeight: 48,
    liquidSourceOffset: 0,
    magnetizeWorldItems: false,
    alwaysShowArtifacts: true,
    hideLockedBiomeItems: true,
    hideLockedBiomeRecipe: true,
    hideUpcomingBiomes: true,
    showCraftedRecipe: false,
    hideDuplicateMode: true,
    sampleBuffs: false,
    autoToolEquip: false,
    autoSwordEquip: false,
    autoToolEquipSlots: [true,true,true],
    autoSwordEquipSlots: [true,true,true],
    autoCraftingArtifact: false,
    cloudSaveIntervalMinutes: 1,
    cloudSaveConflictMode: "disable",
  });
});

test("invalid stored settings fall back to defaults", () => {
  assert.deepEqual(loadSettings(createStorage({ [SETTINGS_STORAGE_KEY]: "not-json" })), { ...DEFAULT_SETTINGS });
});

test("saveSettings persists only supported boolean settings", () => {
  const storage = createStorage();
  const saved = saveSettings(storage, { showMiningFeedback: false, unknownOption: true });
  assert.deepEqual(saved, { showMiningFeedback: false, showDropNotifications: true, showDiscoveryToast: true, showDamageOverlay: true, protectLiquidSources: false, liquidSourceHeight: 48, liquidSourceOffset: 0, magnetizeWorldItems: false, alwaysShowArtifacts: true, hideLockedBiomeItems: true, hideLockedBiomeRecipe: true, hideUpcomingBiomes: true, showCraftedRecipe: false, hideDuplicateMode: true, sampleBuffs: false, autoToolEquip: false, autoSwordEquip: false, autoToolEquipSlots: [true,true,true], autoSwordEquipSlots: [true,true,true], autoCraftingArtifact: false, cloudSaveIntervalMinutes: 1, cloudSaveConflictMode: "disable" });
  assert.deepEqual(loadSettings(storage), saved);
});

test("normalizeSettings rejects non-object input", () => {
  assert.deepEqual(normalizeSettings(null), { ...DEFAULT_SETTINGS });
});


test("liquid source protection is disabled by default and can be enabled across reloads", () => {
  const storage = createStorage();
  const defaults = loadSettings(storage);
  assert.equal(defaults.protectLiquidSources, false);
  const saved = saveSettings(storage, { protectLiquidSources: true, magnetizeWorldItems: false });
  assert.equal(saved.protectLiquidSources, true);
  assert.equal(loadSettings(storage).protectLiquidSources, true);
  assert.equal(loadSettings(storage).magnetizeWorldItems, false);
});

test("legacy settings without a liquid protection choice default to disabled", () => {
  const storage = createStorage({ [SETTINGS_STORAGE_KEY]: JSON.stringify({ showMiningFeedback: false }) });
  assert.equal(loadSettings(storage).protectLiquidSources, false);
  assert.equal(loadSettings(storage).magnetizeWorldItems, false);
});

test("explicitly enabled liquid source protection remains enabled in saved preferences", () => {
  const storage = createStorage({ [SETTINGS_STORAGE_KEY]: JSON.stringify({ protectLiquidSources: true }) });
  assert.equal(loadSettings(storage).protectLiquidSources, true);
});

test("artifacts are shown by default and the preference persists when disabled", () => {
  const storage = createStorage();
  assert.equal(loadSettings(storage).alwaysShowArtifacts, true);
  const saved = saveSettings(storage, { alwaysShowArtifacts: false });
  assert.equal(saved.alwaysShowArtifacts, false);
  assert.equal(loadSettings(storage).alwaysShowArtifacts, false);
});

test("legacy settings keep always-show-artifacts enabled by default", () => {
  const storage = createStorage({ [SETTINGS_STORAGE_KEY]: JSON.stringify({ magnetizeWorldItems: true }) });
  assert.equal(loadSettings(storage).alwaysShowArtifacts, true);
});

test("item magnet is disabled by default and persists when explicitly enabled", () => {
  const storage = createStorage();
  assert.equal(loadSettings(storage).magnetizeWorldItems, false);
  const saved = saveSettings(storage, { magnetizeWorldItems: true });
  assert.equal(saved.magnetizeWorldItems, true);
  assert.equal(loadSettings(storage).magnetizeWorldItems, true);
});

test("Show Crafted Recipe is disabled by default and persists when enabled", () => {
  const storage = createStorage();
  assert.equal(loadSettings(storage).showCraftedRecipe, false);
  const saved = saveSettings(storage, { showCraftedRecipe: true });
  assert.equal(saved.showCraftedRecipe, true);
  assert.equal(loadSettings(storage).showCraftedRecipe, true);
});

test("upcoming biomes are hidden by default and the preference persists when disabled", () => {
  const storage = createStorage();
  assert.equal(loadSettings(storage).hideUpcomingBiomes, true);
  const saved = saveSettings(storage, { hideUpcomingBiomes: false });
  assert.equal(saved.hideUpcomingBiomes, false);
  assert.equal(loadSettings(storage).hideUpcomingBiomes, false);
});


test("locked biome items and recipes are hidden by default and persist independently", () => {
  const storage = createStorage();
  const defaults = loadSettings(storage);
  assert.equal(defaults.hideLockedBiomeItems, true);
  assert.equal(defaults.hideLockedBiomeRecipe, true);

  const saved = saveSettings(storage, { hideLockedBiomeItems: false, hideLockedBiomeRecipe: false });
  assert.equal(saved.hideLockedBiomeItems, false);
  assert.equal(saved.hideLockedBiomeRecipe, false);
  assert.equal(loadSettings(storage).hideLockedBiomeItems, false);
  assert.equal(loadSettings(storage).hideLockedBiomeRecipe, false);

  const changedOne = saveSettings(storage, { ...saved, hideLockedBiomeItems: true });
  assert.equal(changedOne.hideLockedBiomeItems, true);
  assert.equal(changedOne.hideLockedBiomeRecipe, false);
});

test("legacy settings default locked biome filters to hidden", () => {
  const storage = createStorage({ [SETTINGS_STORAGE_KEY]: JSON.stringify({ showMiningFeedback: false }) });
  assert.equal(loadSettings(storage).hideLockedBiomeItems, true);
  assert.equal(loadSettings(storage).hideLockedBiomeRecipe, true);
});


test("Liquid Source appearance settings use bounded percentage values and persist", () => {
  const storage = createStorage();
  const defaults = loadSettings(storage);
  assert.equal(defaults.liquidSourceHeight, 48);
  assert.equal(defaults.liquidSourceOffset, 0);

  const saved = saveSettings(storage, { ...defaults, liquidSourceHeight: 72, liquidSourceOffset: -18 });
  assert.equal(saved.liquidSourceHeight, 72);
  assert.equal(saved.liquidSourceOffset, -18);
  assert.equal(loadSettings(storage).liquidSourceHeight, 72);
  assert.equal(loadSettings(storage).liquidSourceOffset, -18);

  const normalized = normalizeSettings({ liquidSourceHeight: 140, liquidSourceOffset: -90 });
  assert.equal(normalized.liquidSourceHeight, 100);
  assert.equal(normalized.liquidSourceOffset, -50);
  assert.equal(normalizeSettings({ liquidSourceHeight: "70", liquidSourceOffset: Infinity }).liquidSourceHeight, 48);
  assert.equal(normalizeSettings({ liquidSourceHeight: "70", liquidSourceOffset: Infinity }).liquidSourceOffset, 0);
});

test("Discovery Toast is enabled by default and can be disabled persistently", () => {
  const storage = createStorage();
  assert.equal(loadSettings(storage).showDiscoveryToast, true);

  const saved = saveSettings(storage, { showDiscoveryToast: false });
  assert.equal(saved.showDiscoveryToast, false);
  assert.equal(loadSettings(storage).showDiscoveryToast, false);
});

test("legacy settings without a Discovery Toast choice keep discovery notifications enabled", () => {
  const storage = createStorage({ [SETTINGS_STORAGE_KEY]: JSON.stringify({ showDropNotifications: false }) });
  assert.equal(loadSettings(storage).showDiscoveryToast, true);
});


test("Duplicate Click Mode is hidden by default and can be revealed persistently", () => {
  const storage = createStorage();
  assert.equal(loadSettings(storage).hideDuplicateMode, true);
  const saved = saveSettings(storage, { hideDuplicateMode: false });
  assert.equal(saved.hideDuplicateMode, false);
  assert.equal(loadSettings(storage).hideDuplicateMode, false);
});

test("legacy settings without a Duplicate Mode choice keep it hidden", () => {
  const storage = createStorage({ [SETTINGS_STORAGE_KEY]: JSON.stringify({ showDropNotifications: false }) });
  assert.equal(loadSettings(storage).hideDuplicateMode, true);
});


test("Cloud Save interval defaults to one minute and accepts only supported choices", () => {
  const storage = createStorage();
  assert.equal(loadSettings(storage).cloudSaveIntervalMinutes, 1);

  for (const minutes of [1, 3, 5, 15]) {
    const saved = saveSettings(storage, { cloudSaveIntervalMinutes: minutes });
    assert.equal(saved.cloudSaveIntervalMinutes, minutes);
    assert.equal(loadSettings(storage).cloudSaveIntervalMinutes, minutes);
  }

  for (const invalid of [0, 2, 10, "3", null]) {
    assert.equal(normalizeSettings({ cloudSaveIntervalMinutes: invalid }).cloudSaveIntervalMinutes, 1);
  }
});


test("Auto Equip toggles default to OFF and persist independently",()=>{
  const storage=createStorage();
  const defaults=loadSettings(storage);
  assert.equal(defaults.autoToolEquip,false);
  assert.equal(defaults.autoSwordEquip,false);
  const saved=saveSettings(storage,{...defaults,autoToolEquip:true});
  assert.equal(saved.autoToolEquip,true);
  assert.equal(saved.autoSwordEquip,false);
  assert.equal(loadSettings(storage).autoToolEquip,true);
  assert.equal(loadSettings(storage).autoSwordEquip,false);
});

test("Auto Equip slot selections and Auto Crafting state persist independently",()=>{
 const storage=createStorage();
 const saved=saveSettings(storage,{autoToolEquip:true,autoToolEquipSlots:[true,false,true],autoSwordEquipSlots:[false,true,false],autoCraftingArtifact:true});
 assert.deepEqual(saved.autoToolEquipSlots,[true,false,true]);
 assert.deepEqual(saved.autoSwordEquipSlots,[false,true,false]);
 assert.equal(saved.autoCraftingArtifact,true);
 const restored=loadSettings(storage);
 assert.deepEqual(restored.autoToolEquipSlots,[true,false,true]);
 assert.deepEqual(restored.autoSwordEquipSlots,[false,true,false]);
 assert.equal(restored.autoCraftingArtifact,true);
});

test("Auto Equip slot selections and Auto Crafting state persist independently",()=>{
 const storage=createStorage();
 const saved=saveSettings(storage,{autoToolEquip:true,autoToolEquipSlots:[true,false,true],autoSwordEquipSlots:[false,true,false],autoCraftingArtifact:true});
 assert.deepEqual(saved.autoToolEquipSlots,[true,false,true]);
 assert.deepEqual(saved.autoSwordEquipSlots,[false,true,false]);
 assert.equal(saved.autoCraftingArtifact,true);
 const restored=loadSettings(storage);
 assert.deepEqual(restored.autoToolEquipSlots,[true,false,true]);
 assert.deepEqual(restored.autoSwordEquipSlots,[false,true,false]);
 assert.equal(restored.autoCraftingArtifact,true);
});


test("game progress conflict selection defaults to Disable and persists supported modes", () => {
  const storage = createStorage();
  assert.equal(loadSettings(storage).cloudSaveConflictMode, "disable");

  for (const mode of ["disable", "cloud-save", "previous-device-save"]) {
    const saved = saveSettings(storage, { cloudSaveConflictMode: mode });
    assert.equal(saved.cloudSaveConflictMode, mode);
    assert.equal(loadSettings(storage).cloudSaveConflictMode, mode);
  }

  for (const invalid of ["", "local", "automatic", null, 1]) {
    assert.equal(normalizeSettings({ cloudSaveConflictMode: invalid }).cloudSaveConflictMode, "disable");
  }
});


test("Sample Buffs is disabled by default and persists as a display-only setting", () => {
  const storage = createStorage();
  assert.equal(loadSettings(storage).sampleBuffs, false);
  const saved = saveSettings(storage, { sampleBuffs: true });
  assert.equal(saved.sampleBuffs, true);
  assert.equal(loadSettings(storage).sampleBuffs, true);
  assert.equal(normalizeSettings({ sampleBuffs: "true" }).sampleBuffs, false);
});
