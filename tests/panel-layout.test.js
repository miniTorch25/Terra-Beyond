import test from "node:test";
import assert from "node:assert/strict";
import {
  createDefaultPanelLayouts,
  getEffectivePanelLayouts,
  loadPanelLayouts,
  savePanelLayouts,
  PANEL_LAYOUT_STORAGE_KEY,
  LEGACY_INVENTORY_HALF_KEY,
} from "../src/panel-layout.js";

function createStorage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem(key) { return values.has(key) ? values.get(key) : null; },
    setItem(key, value) { values.set(key, String(value)); },
    removeItem(key) { values.delete(key); },
  };
}

test("Inventory and Alloy Smelter default to the lower half when opened alone", () => {
  const layouts = createDefaultPanelLayouts();
  assert.deepEqual(
    { half: layouts.inventory.half, position: layouts.inventory.position },
    { half: true, position: "bottom" },
  );
  assert.deepEqual(
    { half: layouts.alloy_smelter.half, position: layouts.alloy_smelter.position },
    { half: true, position: "bottom" },
  );
});

test("Inventory defaults to the top and each supported companion defaults to the bottom", () => {
  const layouts = createDefaultPanelLayouts();
  for (const partner of ["craft", "furnace", "alloy_smelter", "gear", "more"]) {
    const effective = getEffectivePanelLayouts(layouts, new Set(["inventory", partner]));
    assert.equal(effective.inventory.half, true);
    assert.equal(effective.inventory.position, "top");
    assert.equal(effective[partner].half, true);
    assert.equal(effective[partner].position, "bottom");
  }
});

test("a manually customized Inventory position takes precedence over the default pair", () => {
  const layouts = createDefaultPanelLayouts();
  layouts.inventory.position = "bottom";
  layouts.inventory.positionCustomized = true;
  const effective = getEffectivePanelLayouts(layouts, new Set(["inventory", "alloy_smelter"]));
  assert.equal(effective.inventory.position, "bottom");
  assert.equal(effective.alloy_smelter.position, "top");
});

test("a manually customized companion position places Inventory on the opposite half", () => {
  const layouts = createDefaultPanelLayouts();
  layouts.gear.position = "top";
  layouts.gear.positionCustomized = true;
  const effective = getEffectivePanelLayouts(layouts, new Set(["inventory", "gear"]));
  assert.equal(effective.inventory.position, "bottom");
  assert.equal(effective.gear.position, "top");
});

test("a manually expanded panel keeps its full-height preference when paired", () => {
  const layouts = createDefaultPanelLayouts();
  layouts.inventory.half = false;
  layouts.inventory.halfCustomized = true;
  const effective = getEffectivePanelLayouts(layouts, new Set(["inventory", "gear"]));
  assert.equal(effective.inventory.half, false);
  assert.equal(effective.gear.half, true);
});

test("manual panel preferences persist through local storage", () => {
  const storage = createStorage();
  const layouts = createDefaultPanelLayouts();
  layouts.inventory.position = "top";
  layouts.inventory.positionCustomized = true;
  layouts.alloy_smelter.half = false;
  layouts.alloy_smelter.halfCustomized = true;
  savePanelLayouts(storage, layouts);

  const restored = loadPanelLayouts(storage);
  assert.equal(restored.inventory.position, "top");
  assert.equal(restored.inventory.positionCustomized, true);
  assert.equal(restored.alloy_smelter.half, false);
  assert.equal(restored.alloy_smelter.halfCustomized, true);
});

test("legacy default layouts migrate to the new defaults instead of being mistaken for manual choices", () => {
  const legacy = {
    inventory: { half: true, position: "bottom" },
    craft: { half: true, position: "top" },
    furnace: { half: true, position: "bottom" },
    alloy_smelter: { half: true, position: "top" },
    gear: { half: true, position: "top" },
    more: { half: true, position: "bottom" },
  };
  const storage = createStorage({ [PANEL_LAYOUT_STORAGE_KEY]: JSON.stringify(legacy) });
  const restored = loadPanelLayouts(storage);
  assert.equal(restored.inventory.position, "bottom");
  assert.equal(restored.alloy_smelter.position, "bottom");
  assert.equal(restored.alloy_smelter.positionCustomized, false);
});

test("legacy automatic Inventory and Furnace split migrates to runtime pairing, not a saved custom position", () => {
  const legacy = {
    inventory: { half: true, position: "top" },
    craft: { half: true, position: "top" },
    furnace: { half: true, position: "bottom" },
    alloy_smelter: { half: true, position: "top" },
    gear: { half: true, position: "top" },
    more: { half: true, position: "bottom" },
  };
  const storage = createStorage({ [PANEL_LAYOUT_STORAGE_KEY]: JSON.stringify(legacy) });
  const restored = loadPanelLayouts(storage);
  assert.equal(restored.inventory.position, "bottom");
  assert.equal(restored.inventory.positionCustomized, false);
  const paired = getEffectivePanelLayouts(restored, new Set(["inventory", "furnace"]));
  assert.equal(paired.inventory.position, "top");
  assert.equal(paired.furnace.position, "bottom");
});

test("legacy Inventory half-screen preference is preserved when no panel layout has been saved", () => {
  const storage = createStorage({ [LEGACY_INVENTORY_HALF_KEY]: "false" });
  const restored = loadPanelLayouts(storage);
  assert.equal(restored.inventory.half, false);
  assert.equal(restored.inventory.halfCustomized, true);
});
