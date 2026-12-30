export const SETTINGS_STORAGE_KEY = "terra-beyond-settings";

export const DEFAULT_SETTINGS = Object.freeze({
  showMiningFeedback: true,
  showDropNotifications: true,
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
  autoToolEquipSlots: [true, true, true],
  autoSwordEquipSlots: [true, true, true],
  autoCraftingArtifact: false,
  cloudSaveIntervalMinutes: 1,
  cloudSaveConflictMode: "disable",
});

function normalizePercentage(value, fallback, minimum, maximum) {
  if (typeof value !== "number" || !Number.isFinite(value)) return fallback;
  return Math.round(Math.min(maximum, Math.max(minimum, value)));
}

export function normalizeSettings(value) {
  const source = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  return {
    showMiningFeedback: source.showMiningFeedback !== false,
    showDropNotifications: source.showDropNotifications !== false,
    showDiscoveryToast: source.showDiscoveryToast !== false,
    showDamageOverlay: source.showDamageOverlay !== false,
    protectLiquidSources: source.protectLiquidSources === true,
    liquidSourceHeight: normalizePercentage(source.liquidSourceHeight, 48, 5, 100),
    liquidSourceOffset: normalizePercentage(source.liquidSourceOffset, 0, -50, 50),
    magnetizeWorldItems: source.magnetizeWorldItems === true,
    alwaysShowArtifacts: source.alwaysShowArtifacts !== false,
    hideLockedBiomeItems: source.hideLockedBiomeItems !== false,
    hideLockedBiomeRecipe: source.hideLockedBiomeRecipe !== false,
    hideUpcomingBiomes: source.hideUpcomingBiomes !== false,
    showCraftedRecipe: source.showCraftedRecipe === true,
    hideDuplicateMode: source.hideDuplicateMode !== false,
    sampleBuffs: source.sampleBuffs === true,
    autoToolEquip: source.autoToolEquip === true,
    autoSwordEquip: source.autoSwordEquip === true,
    autoToolEquipSlots: Array.from({length:3},(_,index)=>Array.isArray(source.autoToolEquipSlots)?source.autoToolEquipSlots[index]!==false:true),
    autoSwordEquipSlots: Array.from({length:3},(_,index)=>Array.isArray(source.autoSwordEquipSlots)?source.autoSwordEquipSlots[index]!==false:true),
    autoCraftingArtifact: source.autoCraftingArtifact === true,
    cloudSaveIntervalMinutes: [1, 3, 5, 15].includes(source.cloudSaveIntervalMinutes)
      ? source.cloudSaveIntervalMinutes
      : 1,
    cloudSaveConflictMode: ["disable", "cloud-save", "previous-device-save"].includes(source.cloudSaveConflictMode)
      ? source.cloudSaveConflictMode
      : "disable",
  };
}

export function loadSettings(storage) {
  try {
    return normalizeSettings(JSON.parse(storage.getItem(SETTINGS_STORAGE_KEY) || "{}"));
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(storage, settings) {
  const normalized = normalizeSettings(settings);
  storage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
  return normalized;
}
