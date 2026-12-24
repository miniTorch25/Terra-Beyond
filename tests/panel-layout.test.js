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

test("Inventory, Furnace, and Enchanting default to the lower half when opened alone", () => {
  const layouts = createDefaultPanelLayouts();
  assert.deepEqual(
    { half: layouts.inventory.half, position: layouts.inventory.position },
    { half: true, position: "bottom" },
  );
  assert.deepEqual(
    { half: layouts.furnace.half, position: layouts.furnace.position },
    { half: true, position: "bottom" },
  );
  assert.deepEqual(
    { half: layouts.enchanting.half, position: layouts.enchanting.position },
    { half: true, position: "bottom" },
  );
});

test("Crafting Table retains its configured split preference when opened alone or paired", () => {
  const layouts = createDefaultPanelLayouts();
  const solo = getEffectivePanelLayouts(layouts, new Set(["craft"]));
  assert.equal(solo.craft.half, true);
  assert.equal(solo.craft.position, "top");

  const paired = getEffectivePanelLayouts(layouts, new Set(["inventory", "craft"]));
  assert.equal(paired.inventory.half, true);
  assert.equal(paired.craft.half, true);
});

test("a manually selected half-screen Crafting Table layout is respected when opened alone", () => {
  const layouts = createDefaultPanelLayouts();
  layouts.craft.half = true;
  layouts.craft.halfCustomized = true;
  const effective = getEffectivePanelLayouts(layouts, new Set(["craft"]));
  assert.equal(effective.craft.half, true);
});

test("Inventory defaults to the top and each supported companion defaults to the bottom", () => {
  const layouts = createDefaultPanelLayouts();
  for (const partner of ["craft", "furnace", "enchanting", "gear", "more"]) {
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
  const effective = getEffectivePanelLayouts(layouts, new Set(["inventory", "furnace"]));
  assert.equal(effective.inventory.position, "bottom");
  assert.equal(effective.furnace.position, "top");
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
  layouts.furnace.half = false;
  layouts.furnace.halfCustomized = true;
  savePanelLayouts(storage, layouts);

  const restored = loadPanelLayouts(storage);
  assert.equal(restored.inventory.position, "top");
  assert.equal(restored.inventory.positionCustomized, true);
  assert.equal(restored.furnace.half, false);
  assert.equal(restored.furnace.halfCustomized, true);
});

test("legacy default layouts migrate to the new defaults instead of being mistaken for manual choices", () => {
  const legacy = {
    inventory: { half: true, position: "bottom" },
    craft: { half: true, position: "top" },
    furnace: { half: true, position: "bottom" },
    gear: { half: true, position: "top" },
    more: { half: true, position: "bottom" },
  };
  const storage = createStorage({ [PANEL_LAYOUT_STORAGE_KEY]: JSON.stringify(legacy) });
  const restored = loadPanelLayouts(storage);
  assert.equal(restored.inventory.position, "bottom");
  assert.equal(restored.furnace.position, "bottom");
  assert.equal(restored.furnace.positionCustomized, false);
});

test("legacy automatic Inventory and Furnace split migrates to runtime pairing, not a saved custom position", () => {
  const legacy = {
    inventory: { half: true, position: "top" },
    craft: { half: true, position: "top" },
    furnace: { half: true, position: "bottom" },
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
