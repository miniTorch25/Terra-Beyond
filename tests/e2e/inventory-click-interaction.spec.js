import { test, expect } from "./fixtures.js";

const INVENTORY_CATEGORY_ORDER = ["item", "liquid", "tool", "sword", "artifact", "skill_tree"];
const INVENTORY_CATEGORY_LABELS = {
  item: "Item",
  liquid: "Liquid",
  tool: "Tool",
  sword: "Sword",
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
  await navigateToCategory(page, "sword");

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


test("Liquid has one shared category with Drop and Info click modes", async ({page}) => {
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
  await navigateToCategory(page, "liquid");

  await expect(page.locator("#inventory-content [data-biome-drawer]")).toHaveCount(0);
  await expect(page.locator("#inventory-content .liquid-inventory")).toBeVisible();
  await expect(page.locator("#inventory-content .inventory-slot")).toHaveCount(4);
  const mode = page.locator("#inventory-click-mode");
  await expect(mode).toHaveText("Click Mode: Drop");
  await mode.click();
  await expect(mode).toHaveText("Click Mode: Info");
  await page.locator('.inventory-slot[data-item-id="water"] .inventory-item-button').click();
  await expect(page.locator("#item-detail-overlay")).toBeVisible();
  await expect(page.locator("#detail-item-name")).toHaveText("Water");
  await expect(page.locator("#detail-item-tag")).toHaveText("Liquid");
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


test("each Inventory category remembers its own Click Mode when switching between categories", async ({ page }) => {
  await loadEquipmentInventory(page, {
    item_grass: 1,
    water: 1,
    ice_pick: 1,
    sapphire_dagger: 1,
    wood_bucket: 1,
  });
  await page.locator("#inventory-open").click();
  const mode = page.locator("#inventory-click-mode");
  const choose = (category) => navigateToCategory(page, category);

  await choose("tool").click();
  await expect(mode).toHaveText("Click Mode: Info");
  await mode.click();
  await expect(mode).toHaveText("Click Mode: Equip");

  await choose("sword").click();
  await expect(mode).toHaveText("Click Mode: Info");
  await mode.click();
  await mode.click();
  await expect(mode).toHaveText("Click Mode: Drag");

  await choose("artifact").click();
  await expect(mode).toHaveText("Click Mode: Info");
  await mode.click();
  await expect(mode).toHaveText("Click Mode: Equip");

  await choose("liquid").click();
  await expect(mode).toHaveText("Click Mode: Drop");
  await mode.click();
  await expect(mode).toHaveText("Click Mode: Info");

  await choose("item").click();
  await expect(mode).toHaveText("Click Mode: Drop");
  await mode.click();
  await expect(mode).toHaveText("Click Mode: Info");

  await choose("skill_tree").click();
  await expect(mode).toBeHidden();

  await choose("item").click();
  await expect(mode).toHaveText("Click Mode: Info");
  await choose("liquid").click();
  await expect(mode).toHaveText("Click Mode: Info");
  await choose("tool").click();
  await expect(mode).toHaveText("Click Mode: Equip");
  await choose("sword").click();
  await expect(mode).toHaveText("Click Mode: Drag");
  await choose("artifact").click();
  await expect(mode).toHaveText("Click Mode: Equip");

  const savedUi = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-inventory-ui")));
  expect(savedUi.actionsByCategory).toMatchObject({
    item: "info",
    liquid: "info",
    tool: "equip",
    sword: "drag",
    artifact: "equip",
    skill_tree: "info",
  });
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

