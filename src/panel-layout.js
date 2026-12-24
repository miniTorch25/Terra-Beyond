export const PANEL_LAYOUT_STORAGE_KEY = "terra-beyond-panel-layouts";
export const LEGACY_INVENTORY_HALF_KEY = "terra-beyond-inventory-half-screen";

export const PANEL_NAMES = Object.freeze([
  "inventory",
  "craft",
  "furnace",
  "enchanting",
  "gear",
  "more",
]);

export const INVENTORY_SPLIT_PARTNERS = Object.freeze([
  "craft",
  "furnace",
  "enchanting",
  "gear",
  "more",
]);

const DEFAULT_PANEL_LAYOUT = Object.freeze({
  inventory: Object.freeze({ half: true, position: "bottom" }),
  craft: Object.freeze({ half: true, position: "top" }),
  furnace: Object.freeze({ half: true, position: "bottom" }),
  enchanting: Object.freeze({ half: true, position: "bottom" }),
  gear: Object.freeze({ half: true, position: "top" }),
  more: Object.freeze({ half: true, position: "bottom" }),
});

// Layouts written by older versions did not record whether a value came from
// a player action or from an automatic Inventory + Furnace split.
const LEGACY_DEFAULT_PANEL_LAYOUT = Object.freeze({
  inventory: Object.freeze({ half: true, position: "bottom" }),
  craft: Object.freeze({ half: true, position: "top" }),
  furnace: Object.freeze({ half: true, position: "bottom" }),
  enchanting: Object.freeze({ half: true, position: "bottom" }),
  gear: Object.freeze({ half: true, position: "top" }),
  more: Object.freeze({ half: true, position: "bottom" }),
});

const VALID_POSITIONS = new Set(["top", "bottom"]);

function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function createPanelLayout(layout, overrides = {}) {
  return {
    half: layout.half,
    position: layout.position,
    halfCustomized: false,
    positionCustomized: false,
    ...overrides,
  };
}

export function createDefaultPanelLayouts() {
  return Object.fromEntries(
    Object.entries(DEFAULT_PANEL_LAYOUT).map(([name, layout]) => [
      name,
      createPanelLayout(layout),
    ]),
  );
}

export function loadPanelLayouts(storage) {
  const defaults = createDefaultPanelLayouts();
  let saved;
  let legacyInventoryHalf = null;

  try {
    legacyInventoryHalf = storage.getItem(LEGACY_INVENTORY_HALF_KEY);
    const raw = storage.getItem(PANEL_LAYOUT_STORAGE_KEY);
    if (raw === null) {
      if (legacyInventoryHalf === "true" || legacyInventoryHalf === "false") {
        defaults.inventory.half = legacyInventoryHalf === "true";
        defaults.inventory.halfCustomized = defaults.inventory.half !== true;
      }
      return defaults;
    }
    saved = JSON.parse(raw);
  } catch {
    return defaults;
  }

  if (!isRecord(saved)) return defaults;

  const legacyInventoryFurnaceSplit = saved.inventory?.position === "top"
    && saved.furnace?.position === "bottom"
    && saved.inventory?.half !== false
    && saved.furnace?.half !== false;

  return Object.fromEntries(PANEL_NAMES.map((name) => {
    const stored = saved[name];
    if (!isRecord(stored)) return [name, defaults[name]];

    const legacyDefaults = LEGACY_DEFAULT_PANEL_LAYOUT[name];
    const halfCustomized = typeof stored.halfCustomized === "boolean"
      ? stored.halfCustomized
      : typeof stored.half === "boolean" && stored.half !== legacyDefaults.half;
    const isLegacyAutomaticInventorySplit = name === "inventory" && legacyInventoryFurnaceSplit;
    const positionCustomized = typeof stored.positionCustomized === "boolean"
      ? stored.positionCustomized
      : VALID_POSITIONS.has(stored.position)
        && stored.position !== legacyDefaults.position
        && !isLegacyAutomaticInventorySplit;

    return [name, {
      half: halfCustomized && typeof stored.half === "boolean"
        ? stored.half
        : defaults[name].half,
      position: positionCustomized && VALID_POSITIONS.has(stored.position)
        ? stored.position
        : defaults[name].position,
      halfCustomized,
      positionCustomized,
    }];
  }));
}

export function savePanelLayouts(storage, panelLayouts) {
  storage.setItem(PANEL_LAYOUT_STORAGE_KEY, JSON.stringify(panelLayouts));
}

function oppositePosition(position) {
  return position === "top" ? "bottom" : "top";
}

/**
 * Build the actual positions for the currently open panels without changing
 * the player's saved preferences. Inventory pairs are always top/bottom by
 * default; explicit manual position choices take priority.
 */
export function getEffectivePanelLayouts(panelLayouts, activePanelNames) {
  const effective = Object.fromEntries(PANEL_NAMES.map((name) => [
    name,
    { ...panelLayouts[name] },
  ]));
  const active = activePanelNames instanceof Set
    ? activePanelNames
    : new Set(activePanelNames || []);
  const partner = INVENTORY_SPLIT_PARTNERS.find((name) => active.has(name));

  // Keep the Crafting Table usable when it is opened by itself. Its fixed
  // navigation and crafting controls need more room than a short half-screen
  // panel can provide; Inventory + Crafting Table still uses the normal split.
  if (active.size === 1 && active.has("craft") && !panelLayouts.craft.halfCustomized) {
    effective.craft.half = false;
  }

  if (!active.has("inventory") || !partner || active.size !== 2) return effective;

  const inventoryPreference = panelLayouts.inventory;
  const partnerPreference = panelLayouts[partner];

  if (!inventoryPreference.halfCustomized) effective.inventory.half = true;
  if (!partnerPreference.halfCustomized) effective[partner].half = true;

  if (inventoryPreference.positionCustomized) {
    effective[partner].position = oppositePosition(inventoryPreference.position);
  } else if (partnerPreference.positionCustomized) {
    effective.inventory.position = oppositePosition(partnerPreference.position);
  } else {
    effective.inventory.position = "top";
    effective[partner].position = "bottom";
  }

  return effective;
}
