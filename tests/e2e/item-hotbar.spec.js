import { test, expect } from "./fixtures.js";

async function loadAssignedItemHotbar(page, inventoryCounts = { item_grass: 3 }) {
  await page.addInitScript((save) => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify(save));
  }, {
    version: 1,
    savedAt: Date.now(),
    currentBiomeId: "plains",
    unlockedBiomeIds: ["plains"],
    blockId: "grass",
    blockHp: 5,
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
    },
    itemHotbar: ["item_grass", null, null, null, null, null],
  });
  await page.goto("/");
  await expect(page.locator("#game-loading-screen")).toBeHidden();
}

test("Item Hotbar renders six Item/Liquid slots and six Gear assignment targets", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#game-loading-screen")).toBeHidden();
  await expect(page.locator("#item-hotbar-slots .item-hotbar-slot")).toHaveCount(6);
  await expect(page.locator("#item-hotbar-slots .item-hotbar-slot.is-empty")).toHaveCount(6);
  await page.locator("#gear-open").click();
  await expect(page.locator("#gear-panel")).toBeVisible();
  await expect(page.locator("#gear-item-hotbar-slots .item-hotbar-slot")).toHaveCount(6);
});

test("one click on an assigned Gear Item Hotbar slot unequips it without consuming inventory", async ({ page }) => {
  await loadAssignedItemHotbar(page);
  await page.locator("#gear-open").click();
  await expect(page.locator('#item-hotbar-slots [data-item-hotbar-unequip]')).toHaveCount(0);
  const gearSlot = page.locator('#gear-item-hotbar-slots [data-item-hotbar-unequip="item_grass"]');
  await expect(gearSlot).toBeVisible();
  await gearSlot.click();

  await expect(page.locator("#gear-item-hotbar-slots .item-hotbar-slot").first()).toHaveClass(/is-empty/);
  await expect(page.locator("#item-hotbar-slots .item-hotbar-slot").first()).toHaveClass(/is-empty/);
  await page.locator("#inventory-open").click();
  await expect(page.locator('.inventory-slot[data-item-id="item_grass"] .item-count')).toHaveText("3");
});

test("Gear can unequip an assigned Item Hotbar slot when its inventory count is zero", async ({ page }) => {
  await loadAssignedItemHotbar(page, { item_grass: 0 });
  await page.locator("#gear-open").click();
  const gearSlot = page.locator('#gear-item-hotbar-slots [data-item-hotbar-unequip="item_grass"]');
  await expect(gearSlot).toBeVisible();
  await gearSlot.click();
  await expect(page.locator("#gear-item-hotbar-slots .item-hotbar-slot").first()).toHaveClass(/is-empty/);
  await expect(page.locator("#item-hotbar-slots .item-hotbar-slot").first()).toHaveClass(/is-empty/);
});

test("Item Detail toggles between Equip and Unequip for Item Hotbar assignments", async ({ page }) => {
  await loadAssignedItemHotbar(page);
  await page.locator("#inventory-open").click();
  const mode = page.locator("#inventory-click-mode");
  await expect(mode).toHaveText("[Click Mode: Drop]");
  await mode.click();
  await expect(mode).toHaveText("[Click Mode: Info]");
  await page.locator('.inventory-slot[data-item-id="item_grass"] .inventory-item-button').click();

  const detailEquip = page.locator("#detail-equip-button");
  await expect(detailEquip).toBeVisible();
  await expect(detailEquip).toBeEnabled();
  await expect(detailEquip).toHaveText("Unequip Item Hotbar");
  await detailEquip.click();

  await expect(page.locator("#item-hotbar-slots .item-hotbar-slot").first()).toHaveClass(/is-empty/);
  await expect(page.locator('.inventory-slot[data-item-id="item_grass"] .item-count')).toHaveText("3");
  await expect(detailEquip).toHaveText("Equip Item Hotbar");
});

test("Item Detail can unequip an assigned Item Hotbar slot when inventory count is zero", async ({ page }) => {
  await loadAssignedItemHotbar(page, { item_grass: 0 });
  await page.locator("#inventory-open").click();
  const mode = page.locator("#inventory-click-mode");
  await mode.click();
  await expect(mode).toHaveText("[Click Mode: Info]");
  await page.locator('.inventory-slot[data-item-id="item_grass"] .inventory-item-button').click();

  const detailEquip = page.locator("#detail-equip-button");
  await expect(detailEquip).toBeVisible();
  await expect(detailEquip).toBeEnabled();
  await expect(detailEquip).toHaveText("Unequip Item Hotbar");
  await detailEquip.click();
  await expect(page.locator("#item-hotbar-slots .item-hotbar-slot").first()).toHaveClass(/is-empty/);
});

test("Item Hotbar keeps the Cave gray palette across every biome in game and Gear", async ({ page }) => {
  await loadAssignedItemHotbar(page);
  await page.locator("#gear-open").click();
  const palette = await page.evaluate(() => {
    document.body.dataset.biome = "lava_fields";
    const read = selector => {
      const style = getComputedStyle(document.querySelector(selector));
      return {
        border: style.getPropertyValue("--item-hotbar-border").trim(),
        slotBorder: style.getPropertyValue("--item-hotbar-slot-border").trim(),
      };
    };
    return { game: read("#item-hotbar"), gear: read(".item-hotbar-gear") };
  });
  expect(palette.game.border).toBe("#737373");
  expect(palette.game.slotBorder).toBe("#777");
  expect(palette.gear.border).toBe("#737373");
  expect(palette.gear.slotBorder).toBe("#777");
});


test("a single tap attempts Use without dropping or consuming an unsupported item", async ({ page }) => {
  await loadAssignedItemHotbar(page);
  const slot = page.locator('#item-hotbar-slots [data-item-hotbar-use="item_grass"]');
  await slot.click();
  await page.waitForTimeout(450);
  await expect(page.locator("#item-hotbar-slots .item-hotbar-count").first()).toHaveText("3");
  await expect(page.locator(".world-item")).toHaveCount(0);
});

test("double-tapping an Item Hotbar slot drops exactly one matching world item", async ({ page }) => {
  await loadAssignedItemHotbar(page);
  const slot = page.locator('#item-hotbar-slots [data-item-hotbar-use="item_grass"]');
  await slot.dblclick({ delay: 100 });
  await expect(page.locator("#item-hotbar-slots .item-hotbar-count").first()).toHaveText("2");
  await expect(page.locator(".world-item")).toHaveCount(1);
  await expect(page.locator(".world-item img")).toHaveAttribute("src", "./sprites/item/plains/item_grass.png");
  await expect(page.locator(".world-item-timer")).toHaveText(/^(29|30)s$/);
});


test("dragging an Item Hotbar item to unsupported targets does nothing", async ({ page }) => {
  await loadAssignedItemHotbar(page);

  const slot = page.locator('#item-hotbar-slots [data-item-hotbar-use="item_grass"]');
  await slot.scrollIntoViewIfNeeded();
  await expect(slot).toBeInViewport();
  const source = await slot.boundingBox();
  const stage = await page.locator(".block-stage").boundingBox();
  expect(source).not.toBeNull();
  expect(stage).not.toBeNull();

  // Drag to the block stage: ordinary Grass has no stage interaction.
  await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2);
  await page.mouse.down();
  await expect(page.locator(".item-hotbar-drag-ghost")).toBeVisible();
  await page.mouse.move(stage.x + stage.width / 2, stage.y + stage.height / 2, { steps: 12 });
  await page.mouse.up();

  await expect(page.locator(".item-hotbar-drag-ghost")).toHaveCount(0);
  await expect(page.locator(".world-item")).toHaveCount(0);
  await expect(page.locator("#item-hotbar-slots .item-hotbar-count").first()).toHaveText("3");

  const savedAfterStageDrag = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(savedAfterStageDrag.inventoryCounts.item_grass).toBe(3);
  expect(savedAfterStageDrag.detachedItems).toHaveLength(0);

  // Dragging the same item to empty space is also a no-op.
  await slot.scrollIntoViewIfNeeded();
  const refreshedSource = await slot.boundingBox();
  await page.mouse.move(refreshedSource.x + refreshedSource.width / 2, refreshedSource.y + refreshedSource.height / 2);
  await page.mouse.down();
  await expect(page.locator(".item-hotbar-drag-ghost")).toBeVisible();
  await page.mouse.move(12, 12, { steps: 12 });
  await page.mouse.up();

  await expect(page.locator(".world-item")).toHaveCount(0);
  await expect(page.locator("#item-hotbar-slots .item-hotbar-count").first()).toHaveText("3");
  const savedAfterEmptyDrag = await page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-game-save")));
  expect(savedAfterEmptyDrag.inventoryCounts.item_grass).toBe(3);
  expect(savedAfterEmptyDrag.detachedItems).toHaveLength(0);
});
