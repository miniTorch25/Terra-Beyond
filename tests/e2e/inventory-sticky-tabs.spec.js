import { test, expect, navigateToCategory } from "./fixtures.js";

test("Inventory Previous/Next controls stay visible while the inventory panel scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 640 });
  await page.goto("/");
  await page.locator("#inventory-open").click();

  const panel = page.locator("#inventory-panel");
  const controls = page.locator("#inventory-panel .inventory-controls");
  const navigation = page.locator("#inventory-navigation");
  const label = page.locator("#inventory-category-label");
  const previous = page.locator("#inventory-category-previous");
  const menuToggle = page.locator("#inventory-page-menu-toggle");
  const next = page.locator("#inventory-category-next");
  const modeButton = page.locator("#inventory-click-mode");
  const heading = panel.locator(".inventory-heading");
  await expect(panel).toBeVisible();
  await expect(navigation).toBeVisible();
  await expect(previous).toBeVisible();
  await expect(menuToggle).toBeVisible();
  await expect(next).toBeVisible();
  await expect(label).toHaveText("Item [1/6]");
  await expect(modeButton).toHaveText("Click Mode: Drop");

  for (const width of [320, 360, 390, 430]) {
    await page.setViewportSize({ width, height: 640 });
    const geometry = await navigation.evaluate(node => {
      const ids = ["inventory-category-previous", "inventory-page-menu-toggle", "inventory-category-label", "inventory-mode-control", "inventory-category-next"];
      const rects = ids.map(id => document.getElementById(id).getBoundingClientRect());
      const container = node.getBoundingClientRect();
      return {
        left: Math.min(...rects.map(rect => rect.left)),
        right: Math.max(...rects.map(rect => rect.right)),
        containerLeft: container.left,
        containerRight: container.right,
        childWidths: rects.map(rect => rect.width),
      };
    });
    expect(geometry.left).toBeGreaterThanOrEqual(geometry.containerLeft - 1);
    expect(geometry.right).toBeLessThanOrEqual(geometry.containerRight + 1);
    expect(geometry.childWidths.every(width => width > 0)).toBe(true);
  }

  await page.setViewportSize({ width: 390, height: 640 });
  // Add scrollable content so sticky behavior is independent of unlocked biomes.
  await page.locator("#inventory-content").evaluate(content => {
    const filler = document.createElement("div");
    filler.dataset.testScrollableContent = "true";
    filler.style.height = "1200px";
    content.append(filler);
  });

  await panel.evaluate(element => { element.scrollTop = 260; });
  await expect.poll(() => panel.evaluate(element => element.scrollTop)).toBe(260);
  const firstControlsBox = await controls.boundingBox();
  const firstHeadingBox = await heading.boundingBox();
  expect(firstControlsBox).not.toBeNull();
  expect(firstHeadingBox).not.toBeNull();
  expect(firstControlsBox.y).toBeGreaterThanOrEqual(47);

  await panel.evaluate(element => { element.scrollTop = 620; });
  await expect.poll(() => panel.evaluate(element => element.scrollTop)).toBe(620);
  const secondControlsBox = await controls.boundingBox();
  expect(secondControlsBox).not.toBeNull();
  expect(Math.abs(secondControlsBox.y - firstControlsBox.y)).toBeLessThanOrEqual(1);
  const stickyBackground = await controls.evaluate(node => ({
    backgroundImage: getComputedStyle(node).backgroundImage,
    backgroundColor: getComputedStyle(node).backgroundColor,
    borderBottomWidth: getComputedStyle(node).borderBottomWidth,
  }));
  expect(stickyBackground.backgroundImage).toBe("none");
  expect(stickyBackground.backgroundColor).toBe("rgba(0, 0, 0, 0)");
  expect(stickyBackground.borderBottomWidth).toBe("0px");

  await navigateToCategory(page, "tool");
  await expect(label).toHaveText("Tool [3/6]");
  await expect(modeButton).toHaveText("Click Mode: Info");
  await expect(modeButton).toHaveAttribute("data-click-mode", "info");
  await modeButton.click();
  await expect(modeButton).toHaveText("Click Mode: Equip");
  await modeButton.click();
  await expect(modeButton).toHaveText("Click Mode: Drag");
  await modeButton.click();
  await expect(modeButton).toHaveText("Click Mode: Info");

  await navigateToCategory(page, "sword");
  await expect(modeButton).toHaveText("Click Mode: Info");
  await modeButton.click();
  await expect(modeButton).toHaveText("Click Mode: Equip");
  await modeButton.click();
  await expect(modeButton).toHaveText("Click Mode: Drag");
  await modeButton.click();
  await expect(modeButton).toHaveText("Click Mode: Info");

  await navigateToCategory(page, "artifact");
  await expect(modeButton).toHaveText("Click Mode: Info");
  await navigateToCategory(page, "liquid");
  await expect(modeButton).toHaveText("Click Mode: Drop");
  await modeButton.click();
  await expect(modeButton).toHaveText("Click Mode: Info");
  await modeButton.click();
  await expect(modeButton).toHaveText("Click Mode: Drop");

  await navigateToCategory(page, "skill_tree");
  await expect(panel.locator(".upgrade-center")).toBeVisible();
  await expect(panel.locator(".upgrade-category-tab")).toHaveCount(4);
  await expect(panel.locator(".upgrade-category-tab").nth(0)).toContainText("Combat & Damage");
  await expect(modeButton).toBeHidden();

  await navigateToCategory(page, "item");
  await expect(modeButton).toHaveText("Click Mode: Drop");
  await modeButton.click();
  await expect(modeButton).toHaveText("Click Mode: Info");
});

test("only Item remembers each biome drawer state across visits and reloads", async ({page}) => {
  const allBiomes = ["plains", "tundra", "cave", "deep_caverns", "desert", "jungle", "ocean"];
  await page.addInitScript((biomes) => {
    localStorage.setItem("terra-beyond-game-save", JSON.stringify({
      version: 1, savedAt: Date.now(), currentBiomeId: "plains", unlockedBiomeIds: biomes,
      blockId: "oak_log", blockHp: 10, inventoryCounts: {}, detachedItems: [], nextWorldItemId: 1,
      catalystBalance: 100, unlockedStations: [], craftedRecipes: [], equipment: {},
      furnaceState: { inputs: [], fuels: [], progressSeconds: 0, fuelRemainingSeconds: 0 }
    }));
  }, allBiomes);
  await page.goto("/");
  await page.locator("#inventory-open").click();

  const drawers = page.locator("#inventory-content [data-inventory-drawer]");
  await expect(drawers).toHaveCount(7);
  await expect(page.locator('#inventory-content [data-inventory-drawer="plains"]')).toHaveAttribute("open", "");
  await page.locator('#inventory-content [data-inventory-drawer="plains"] > summary').click();
  await page.locator('#inventory-content [data-inventory-drawer="tundra"] > summary').click();
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem("terra-beyond-inventory-item-drawers"))))
    .toEqual(["cave", "deep_caverns", "desert", "jungle", "ocean", "lava_fields"]);

  await page.locator("#inventory-open").click();
  await page.locator("#inventory-open").click();
  await expect(page.locator('#inventory-content [data-inventory-drawer="plains"]')).not.toHaveAttribute("open", "");
  await expect(page.locator('#inventory-content [data-inventory-drawer="tundra"]')).not.toHaveAttribute("open", "");

  await navigateToCategory(page, "tool");
  await expect(page.locator('#inventory-content [data-inventory-drawer="plains"]')).toHaveAttribute("open", "");
  await page.locator('#inventory-content [data-inventory-drawer="cave"] > summary').click();
  await navigateToCategory(page, "item");
  await expect(page.locator('#inventory-content [data-inventory-drawer="plains"]')).not.toHaveAttribute("open", "");
  await expect(page.locator('#inventory-content [data-inventory-drawer="tundra"]')).not.toHaveAttribute("open", "");
  await expect(page.locator('#inventory-content [data-inventory-drawer="cave"]')).toHaveAttribute("open", "");

  await page.reload();
  await page.locator("#inventory-open").click();
  await expect(page.locator('#inventory-content [data-inventory-drawer="plains"]')).not.toHaveAttribute("open", "");
  await expect(page.locator('#inventory-content [data-inventory-drawer="tundra"]')).not.toHaveAttribute("open", "");
  await expect(page.locator('#inventory-content [data-inventory-drawer="cave"]')).toHaveAttribute("open", "");
});
