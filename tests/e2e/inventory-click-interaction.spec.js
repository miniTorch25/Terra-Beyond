import { test, expect } from "./fixtures.js";

const INVENTORY_CATEGORY_ORDER = ["item", "tool", "artifact", "skill_tree"];
const INVENTORY_CATEGORY_LABELS = {
  item: "Item",
  tool: "Tool",
  artifact: "Artifact",
  skill_tree: "Skill Tree",
};

async function navigateToCategory(page, category) {
  const targetIndex = INVENTORY_CATEGORY_ORDER.indexOf(category);
  if (targetIndex < 0) throw new Error("Unknown Inventory category: " + category);
  const label = page.locator("#inventory-category-label");
  const currentText = await label.textContent();
  const match = currentText?.match(/\[(\d+)\/\d+\]/);
  if (!match) throw new Error("Inventory category position is missing");
  const currentIndex = Number(match[1]) - 1;
  const forwardSteps = (targetIndex - currentIndex + INVENTORY_CATEGORY_ORDER.length) % INVENTORY_CATEGORY_ORDER.length;
  for (let step = 0; step < forwardSteps; step += 1) {
    await page.locator("#inventory-category-next").click();
  }
  await expect(label).toHaveText(INVENTORY_CATEGORY_LABELS[category] + " [" + (targetIndex + 1) + "/" + INVENTORY_CATEGORY_ORDER.length + "]");
}

async function expectCategory(page, category) {
  const index = INVENTORY_CATEGORY_ORDER.indexOf(category);
  await expect(page.locator("#inventory-category-label")).toHaveText(
    INVENTORY_CATEGORY_LABELS[category] + " [" + (index + 1) + "/" + INVENTORY_CATEGORY_ORDER.length + "]"
  );
}

async function grantGrass(page) {
  await page.addInitScript(() => { Math.random = () => 0.3; });
  await page.goto("/");
  for (let hit = 0; hit < 5; hit += 1) await page.locator("#mine-button").click();
  await page.locator("#inventory-open").click();
  await expect(page.locator('.inventory-slot[data-item-id="item_grass"] .item-count')).toHaveText("1");
}

test("Info mode opens item details from an item click without question-mark buttons", async ({ page }) => {
  await grantGrass(page);
  const modeButton = page.locator("#inventory-click-mode");
  await expect(page.locator(".item-info-button")).toHaveCount(0);
  await expect(modeButton).toHaveCount(1);
  await expect(modeButton).toHaveText("Click Mode: Drop");
  await modeButton.click();
  await expect(modeButton).toHaveText("Click Mode: Info");
  await expect(modeButton).toHaveAttribute("aria-pressed", "true");
  await page.locator('.inventory-slot[data-item-id="item_grass"] .inventory-item-button').click();
  await expect(page.locator("#item-detail-overlay")).toBeVisible();
  await expect(page.locator("#detail-item-name")).toHaveText("Grass");
  await expect(page.locator(".world-item")).toHaveCount(0);
});

test("one click ejects an item and the ejected item can be dragged back", async ({ page }) => {
  await grantGrass(page);
  const grassSlot = page.locator('.inventory-slot[data-item-id="item_grass"]');
  await expect(page.locator('#inventory-click-mode')).toHaveText("Click Mode: Drop");
  await expect(page.locator('#inventory-click-mode')).toHaveAttribute("aria-pressed", "false");
  await grassSlot.locator(".inventory-item-button").click();

  await expect(grassSlot.locator(".item-count")).toHaveText("0");
  const worldItem = page.locator('.world-item[aria-label*="Grass"]');
  await expect(worldItem).toHaveCount(1);

  const target = await grassSlot.boundingBox();
  const source = await worldItem.boundingBox();
  if (!target || !source) throw new Error("Could not measure item positions");
  await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2);
  await page.mouse.down();
  await page.mouse.move(target.x + target.width / 2, target.y + target.height / 2, { steps: 5 });
  await page.mouse.up();

  await expect(grassSlot.locator(".item-count")).toHaveText("1");
  await expect(page.locator(".world-item")).toHaveCount(0);
});

test("Info mode can inspect an item the player does not own", async ({ page }) => {
  await page.goto("/");
  await page.locator("#inventory-open").click();
  const woodScrap = page.locator('.inventory-slot[data-item-id="wood_scrap"] .inventory-item-button');
  await expect(woodScrap).toBeDisabled();
  await page.locator('#inventory-click-mode').click();
  await expect(page.locator('#inventory-click-mode')).toHaveText("Click Mode: Info");
  await expect(woodScrap).toBeEnabled();
  await woodScrap.click();
  await expect(page.locator("#item-detail-overlay")).toBeVisible();
  await expect(page.locator("#detail-item-name")).toHaveText("Wood Scrap");
  await expect(page.locator("#detail-item-count").locator("..")).toContainText("0");
  await page.keyboard.press("Escape");
  await expect(page.locator("#item-detail-overlay")).toBeHidden();
  await page.locator('#inventory-click-mode').click();
  await expect(page.locator('#inventory-click-mode')).toHaveText("Click Mode: Drop");
  await expect(page.locator('#inventory-click-mode')).toHaveAttribute("aria-pressed", "false");
  await expect(woodScrap).toBeDisabled();
});


async function loadEquipmentInventory(page, inventoryCounts, equipment = {}, saveOverrides = {}) {
  await page.addInitScript((save) => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(save));
  }, {
    version: 1,
    savedAt: Date.now(),
    currentBiomeId: "tundra",
    unlockedBiomeIds: ["plains", "tundra"],
    blockId: "berry_bush",
    blockHp: 15,
    waterPuddle: false,
    inventoryCounts,
    detachedItems: [],
    nextWorldItemId: 1,
    catalystBalance: 100000000,
    unlockedStations: [],
    craftedRecipes: [],
    equipment: {
      tool: [null, null, null],
      sword: [null, null, null],
      artifact: [null, null, null, null, null, null],
      ...equipment,
    },
    ...saveOverrides,
  });
  await page.goto("/");
}

test("Tool Equip mode installs an owned tool in the first empty unlocked slot", async ({ page }) => {
  await loadEquipmentInventory(page, { ice_pick: 1 });
  await page.locator("#inventory-open").click();
  await navigateToCategory(page, "tool");

  const mode = page.locator("#inventory-click-mode");
  await expect(mode).toHaveText("Click Mode: Info");
  await mode.click();
  await expect(mode).toHaveText("Click Mode: Equip");
  await page.locator('.inventory-slot[data-item-id="ice_pick"] .inventory-item-button').click();

  const toolSlot = page.locator('#player-equipment [data-equipment-slot="tool"][data-slot-index="0"]');
  await expect(toolSlot.locator("img")).toHaveAttribute("alt", "Ice Pick");
  await expect(page.locator(".world-item")).toHaveCount(0);
  await expect(page.locator("#item-detail-overlay")).toBeHidden();
});

test("Equip mode replaces the first occupied Tool slot when all other slots are locked", async ({ page }) => {
  await loadEquipmentInventory(page, { ice_pick: 1, sapphire_pick: 1 }, { tool: ["ice_pick", null, null] });
  await page.locator("#inventory-open").click();
  await page.locator("#gear-open").click();
  await navigateToCategory(page, "tool");
  await page.locator("#inventory-click-mode").click();

  const sapphirePick = page.locator('.inventory-slot[data-item-id="sapphire_pick"] .inventory-item-button');
  await expect(sapphirePick).toBeEnabled();
  await sapphirePick.click();

  const toolSlot = page.locator('#player-equipment [data-equipment-slot="tool"][data-slot-index="0"]');
  await expect(toolSlot.locator("img")).toHaveAttribute("alt", "Sapphire Pick");
  await expect(page.locator("#helper-text")).toContainText("Equipped Sapphire Pick in tool slot 1");
});

test("Drag mode requires Gear and installs an item only in its matching chosen slot", async ({ page }) => {
  await loadEquipmentInventory(page, { sapphire_dagger: 1 });
  await page.locator("#inventory-open").click();
  await navigateToCategory(page, "tool");

  const mode = page.locator("#inventory-click-mode");
  await expect(mode).toHaveText("Click Mode: Info");
  await mode.click();
  await expect(mode).toHaveText("Click Mode: Equip");
  await mode.click();
  await expect(mode).toHaveText("Click Mode: Drag");

  const daggerButton = page.locator('.inventory-slot[data-item-id="sapphire_dagger"] .inventory-item-button');
  await daggerButton.click();
  await expect(page.locator("#item-detail-overlay")).toBeHidden();
  await expect(page.locator(".world-item")).toHaveCount(0);

  await page.locator("#gear-open").click();
  const source = await daggerButton.boundingBox();
  await expect(page.locator("#inventory-panel")).toBeVisible();
  await expect(page.locator("#gear-panel")).toBeVisible();
  await expect(mode).toHaveText("Click Mode: Drag");
  await expect(daggerButton).toBeEnabled();
  await daggerButton.scrollIntoViewIfNeeded();
  const visibleSource = await daggerButton.boundingBox();
  const target = page.locator('#player-equipment [data-equipment-slot="sword"][data-slot-index="0"]');
  const destination = await target.boundingBox();
  if (!visibleSource || !destination) throw new Error("Could not measure visible Inventory and Gear equipment slots");
  await page.mouse.move(visibleSource.x + visibleSource.width / 2, visibleSource.y + visibleSource.height / 2);
  await page.mouse.down();
  await expect(page.locator(".equipment-drag-ghost")).toHaveCount(1);
  await page.mouse.move(destination.x + destination.width / 2, destination.y + destination.height / 2, { steps: 8 });
  await page.mouse.up();

  await expect(target.locator("img")).toHaveAttribute("alt", "Sapphire Dagger");
  await expect(page.locator(".world-item")).toHaveCount(0);
});


async function dragArtifactSlot(page, fromIndex, toIndex) {
  const source = page.locator('#player-equipment [data-equipment-slot="artifact"][data-slot-index="' + fromIndex + '"]');
  const target = page.locator('#player-equipment [data-equipment-slot="artifact"][data-slot-index="' + toIndex + '"]');
  const sourceBox = await source.boundingBox();
  const targetBox = await target.boundingBox();
  if (!sourceBox || !targetBox) throw new Error("Could not measure Artifact Gear slots");
  const sourceX = sourceBox.x + sourceBox.width / 2;
  const sourceY = sourceBox.y + sourceBox.height / 2;
  await page.evaluate(() => {
    window.__artifactPointerDebug = [];
    document.addEventListener("pointerdown", event => window.__artifactPointerDebug.push({
      type:"pointerdown", button:event.button, pointerType:event.pointerType,
      target:event.target?.outerHTML?.slice(0,180) || String(event.target),
      slot:Boolean(event.target?.closest?.('#player-equipment [data-unequip-slot="artifact"]')),
      gearHidden:document.querySelector("#gear-panel")?.hidden,
    }), true);
    document.addEventListener("pointermove", event => window.__artifactPointerDebug.push({
      type:"pointermove", button:event.button, pointerType:event.pointerType,
      x:event.clientX,y:event.clientY
    }), true);
  });
  await page.mouse.move(sourceX, sourceY);
  const hit = await page.evaluate(({x,y}) => {
    const target = document.elementFromPoint(x,y);
    return {target:target?.outerHTML?.slice(0,200),bounds:target?.getBoundingClientRect().toJSON()};
  },{x:sourceX,y:sourceY});
  console.log("ARTIFACT_SLOT_HIT",JSON.stringify(hit));
  await page.mouse.down();
  await page.mouse.move(sourceX + 12, sourceY + 8);
  const debug = await page.evaluate(() => window.__artifactPointerDebug);
  console.log("ARTIFACT_POINTER_EVENTS",JSON.stringify(debug));
  await expect(page.locator(".artifact-slot-drag-ghost")).toHaveCount(1);
  await page.mouse.move(targetBox.x + targetBox.width / 2, targetBox.y + targetBox.height / 2, { steps: 8 });
  await page.mouse.up();
}

test("Artifact Equip mode selects the first empty slot after occupied slots", async ({ page }) => {
  await loadEquipmentInventory(
    page,
    { omnidraw_syringe: 1, wood_bucket: 1, rock_hopper: 1 },
    { artifact: ["wood_bucket", "rock_hopper", null, null, null, null] },
    { currentBiomeId: "deep_caverns", unlockedBiomeIds: ["plains", "tundra", "cave", "deep_caverns"], blockId: "deepslate_block", blockHp: 135 }
  );
  await page.locator("#inventory-open").click();
  await navigateToCategory(page, "artifact");

  const mode = page.locator("#inventory-click-mode");
  await expect(mode).toHaveText("Click Mode: Info");
  await mode.click();
  await expect(mode).toHaveText("Click Mode: Equip");
  await page.locator('.inventory-slot[data-item-id="omnidraw_syringe"] .inventory-item-button').click();

  const firstSlot = page.locator('#player-equipment [data-equipment-slot="artifact"][data-slot-index="0"]');
  const secondSlot = page.locator('#player-equipment [data-equipment-slot="artifact"][data-slot-index="1"]');
  const thirdSlot = page.locator('#player-equipment [data-equipment-slot="artifact"][data-slot-index="2"]');
  await expect(firstSlot.locator("img")).toHaveAttribute("alt", "Wood Bucket");
  await expect(secondSlot.locator("img")).toHaveAttribute("alt", "Rock Hopper");
  await expect(thirdSlot.locator("img")).toHaveAttribute("alt", "Omnidraw Syringe");
  await expect(page.locator(".world-item")).toHaveCount(0);
});


test("Gear Artifacts can move to empty slots and swap with occupied slots", async ({ page }) => {
  await loadEquipmentInventory(
    page,
    { wood_bucket: 1, rock_hopper: 1 },
    {
      artifact:["wood_bucket", "rock_hopper", null, null, null, null],
      artifactPinnedSlots:[true, false, false, false, false, false],
    }
  );
  await page.locator("#gear-open").click();

  const slot = index => page.locator('#player-equipment [data-equipment-slot="artifact"][data-slot-index="' + index + '"]');
  await dragArtifactSlot(page, 0, 3);
  await expect(slot(0).locator("img")).toHaveCount(0);
  await expect(slot(1).locator("img")).toHaveAttribute("alt", "Rock Hopper");
  await expect(slot(3).locator("img")).toHaveAttribute("alt", "Wood Bucket");
  await expect(page.locator('#player-equipment [data-artifact-pin-toggle="3"]')).toHaveAttribute("aria-pressed", "true");

  await dragArtifactSlot(page, 3, 1);
  await expect(slot(1).locator("img")).toHaveAttribute("alt", "Wood Bucket");
  await expect(slot(3).locator("img")).toHaveAttribute("alt", "Rock Hopper");
  await expect(page.locator('#player-equipment [data-artifact-pin-toggle="1"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('#player-equipment [data-artifact-pin-toggle="3"]')).toHaveAttribute("aria-pressed", "false");
});

test("A single click on an equipped Artifact still unequips it", async ({ page }) => {
  await loadEquipmentInventory(
    page,
    { wood_bucket: 1, rock_hopper: 1 },
    { artifact:["wood_bucket", "rock_hopper", null, null, null, null] }
  );
  await page.locator("#gear-open").click();

  const firstSlot = page.locator('#player-equipment [data-equipment-slot="artifact"][data-slot-index="0"]');
  const secondSlot = page.locator('#player-equipment [data-equipment-slot="artifact"][data-slot-index="1"]');
  await firstSlot.click();
  await expect(firstSlot.locator("img")).toHaveCount(0);
  await expect(secondSlot.locator("img")).toHaveAttribute("alt", "Rock Hopper");
  await expect(page.locator("#helper-text")).toContainText("Unequipped Wood Bucket");
});


test("Liquid is grouped in the Item page by biome and Natural/Crafted type", async ({page}) => {
  await page.addInitScript(() => localStorage.setItem("terra-beyond-game-save", JSON.stringify({
    version: 1, savedAt: Date.now(), currentBiomeId: "jungle",
    unlockedBiomeIds: ["plains", "tundra", "cave", "deep_caverns", "desert", "jungle"],
    blockId: "jungle_log", blockHp: 20,
    inventoryCounts: { water: 2, cold_water: 1, petrol_can: 1, liquid_poison: 1 },
    detachedItems: [], nextWorldItemId: 1, catalystBalance: 100,
    unlockedStations: [], craftedRecipes: [], equipment: {},
    furnaceState: { inputs: [], fuels: [], progressSeconds: 0, fuelRemainingSeconds: 0 }
  })));
  await page.goto("/");
  await page.locator("#inventory-open").click();
  await expect(page.locator("#inventory-category-label")).toHaveText("Item [1/4]");
  const plainsDrawer = page.locator('#inventory-content [data-biome-drawer="plains"]');
  await expect(plainsDrawer.locator('.inventory-slot[data-item-id="water"]')).toBeVisible();
  await expect(plainsDrawer.locator('.inventory-slot[data-item-id="sugar_cane"]')).toBeVisible();
  await expect(page.locator('#inventory-content [data-biome-drawer="plains_river"]')).toHaveCount(0);
  const jungleSections = page.locator('#inventory-content [data-biome-drawer="jungle"] .inventory-section h3');
  await expect(jungleSections.nth(0)).toHaveText("Natural");
  await expect(jungleSections.nth(1)).toHaveText("Crafted");

  const mode = page.locator("#inventory-click-mode");
  await expect(mode).toHaveText("Click Mode: Drop");
  await mode.click();
  await expect(mode).toHaveText("Click Mode: Info");
  await page.locator('.inventory-slot[data-item-id="water"] .inventory-item-button').click();
  await expect(page.locator("#item-detail-overlay")).toBeVisible();
  await expect(page.locator("#detail-item-name")).toHaveText("Water");
  await expect(page.locator("#detail-item-tag")).toHaveText("Item, Liquid, Natural");
  await expect(page.locator("#detail-item-biome-tag-value")).toHaveText("Plains");
  await page.keyboard.press("Escape");
  await mode.click();
  await expect(mode).toHaveText("Click Mode: Drop");
  await page.locator('.inventory-slot[data-item-id="water"] .inventory-item-button').click();
  await expect(page.locator('.inventory-slot[data-item-id="water"] .item-count')).toHaveText("1");
  await expect(page.locator('.world-item[aria-label*="Water"]')).toHaveCount(1);
});


test("Inventory remembers the last Click Mode and category after closing and reloading", async ({ page }) => {
  await loadEquipmentInventory(page, { ice_pick: 1 });
  await page.locator("#inventory-open").click();
  await navigateToCategory(page, "tool");

  const mode = page.locator("#inventory-click-mode");
  await expect(mode).toHaveText("Click Mode: Info");
  await mode.click();
  await expect(mode).toHaveText("Click Mode: Equip");

  await page.locator("#inventory-close").click();
  await expect(page.locator("#inventory-panel")).toBeHidden();
  await page.locator("#inventory-open").click();
  await expectCategory(page, "tool");
  await expect(mode).toHaveText("Click Mode: Equip");

  await page.locator("#inventory-close").click();
  await page.reload();
  await page.locator("#inventory-open").click();
  await expectCategory(page, "tool");
  await expect(mode).toHaveText("Click Mode: Equip");
  await expect(page.locator('.inventory-slot[data-item-id="ice_pick"] .inventory-item-button')).toBeEnabled();
});


test("Tool combines Picks and Swords under one equipment Click Mode", async ({ page }) => {
  await loadEquipmentInventory(page, { ice_pick: 1, sapphire_dagger: 1 });
  await page.locator("#inventory-open").click();
  await navigateToCategory(page, "tool");
  await expect(page.locator("#inventory-category-label")).toHaveText("Tool [2/4]");
  await expect(page.locator('.inventory-slot[data-item-id="ice_pick"]')).toBeVisible();
  await expect(page.locator('.inventory-slot[data-item-id="sapphire_dagger"]')).toBeVisible();
  const tundraDrawer = page.locator('[data-biome-drawer="tundra"]');
  await expect(tundraDrawer.locator(".tool-inventory-side")).toHaveCount(2);
  await expect(tundraDrawer.locator(".tool-inventory-side").nth(0).locator(".inventory-slot")).toHaveCount(4);
  await expect(tundraDrawer.locator(".tool-inventory-side").nth(1).locator(".inventory-slot")).toHaveCount(1);
  await expect(tundraDrawer.locator(".tool-inventory-center-gap")).toHaveCount(1);
  const mode = page.locator("#inventory-click-mode");
  await expect(mode).toHaveText("Click Mode: Info");
  await mode.click();
  await expect(mode).toHaveText("Click Mode: Equip");
  await mode.click();
  await expect(mode).toHaveText("Click Mode: Drag");
  const savedUi = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-inventory-ui")));
  expect(savedUi.actionsByCategory).toMatchObject({ tool:"drag" });
});


test("Inventory Previous and Next navigation wraps around both ends", async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem("terra-beyond-inventory-ui"));
  await page.goto("/");
  await page.locator("#inventory-open").click();

  await expectCategory(page, "item");
  await page.locator("#inventory-category-previous").click();
  await expectCategory(page, "skill_tree");
  await expect(page.locator("#inventory-click-mode")).toBeHidden();

  await page.locator("#inventory-category-next").click();
  await expectCategory(page, "item");
  for (let step = 0; step < INVENTORY_CATEGORY_ORDER.length - 1; step += 1) {
    await page.locator("#inventory-category-next").click();
  }
  await expectCategory(page, "skill_tree");
  await page.locator("#inventory-category-next").click();
  await expectCategory(page, "item");
});

test("Click Mode chevrons reflect the active available mode", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("terra-beyond-settings", JSON.stringify({ hideDuplicateMode: false }));
  });
  await page.goto("/");
  await page.locator("#inventory-open").click();

  const mode = page.locator("#inventory-click-mode");
  const indicators = page.locator("#inventory-mode-indicators .inventory-mode-indicator");
  await expect(mode).toHaveText("Click Mode: Drop");
  await expect(indicators).toHaveCount(3);
  await expect(indicators.nth(0)).toHaveClass(/is-active/);
  await mode.click();
  await expect(mode).toHaveText("Click Mode: Info");
  await expect(indicators.nth(0)).not.toHaveClass(/is-active/);
  await expect(indicators.nth(1)).toHaveClass(/is-active/);
  await mode.click();
  await expect(mode).toHaveText("Click Mode: Duplicate");
  await expect(indicators.nth(2)).toHaveClass(/is-active/);

  await navigateToCategory(page, "tool");
  await expect(indicators).toHaveCount(3);
  await expect(mode).toHaveText("Click Mode: Info");
  await navigateToCategory(page, "skill_tree");
  await expect(page.locator("#inventory-mode-control")).toBeHidden();
  await expect(indicators).toHaveCount(0);
});

