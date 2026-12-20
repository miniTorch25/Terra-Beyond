import { test, expect } from "./fixtures.js";

test("Inventory category tabs stay visible while the inventory panel scrolls", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 640 });
  await page.goto("/");
  await page.locator("#inventory-open").click();

  const panel = page.locator("#inventory-panel");
  const controls = page.locator(".inventory-controls");
  const tabs = page.locator(".inventory-tabs");
  const modeButton = page.locator("#inventory-click-mode");
  const heading = panel.locator(".inventory-heading");
  await expect(panel).toBeVisible();
  const categories = ["item", "liquid", "tool", "sword", "artifact", "skill_tree"];

  for (const width of [320, 360, 390, 430]) {
    await page.setViewportSize({ width, height: 640 });
    const geometry = await tabs.evaluate(node => {
      const buttons = [...node.querySelectorAll(".inventory-tab")];
      const rects = buttons.map(button => button.getBoundingClientRect());
      const container = node.getBoundingClientRect();
      return {
        tops: rects.map(rect => rect.top),
        lastRight: rects.at(-1).right,
        containerRight: container.right,
        buttonCount: buttons.length,
        skillTreeWhiteSpace: getComputedStyle(buttons.at(-1)).whiteSpace,
      };
    });
    expect(geometry.buttonCount).toBe(6);
    expect(Math.max(...geometry.tops) - Math.min(...geometry.tops)).toBeLessThanOrEqual(1);
    expect(geometry.lastRight).toBeLessThanOrEqual(geometry.containerRight + 1);
    expect(geometry.skillTreeWhiteSpace).toBe("nowrap");
  }
  await page.setViewportSize({ width: 390, height: 640 });
  for (const category of categories) await expect(tabs.locator('[data-category="' + category + '"]')).toBeVisible();
  await expect(await tabs.locator(".inventory-tab").allTextContents()).toEqual(["Item ✓", "Liquid", "Tool", "Sword", "Artifact", "Upgrade Center"]);
  await expect(modeButton).toBeVisible();
  await expect(modeButton).toHaveText("[Click Mode: Drop]");

  // Add scrollable content so the test does not depend on which biomes are unlocked.
  await page.locator("#inventory-content").evaluate((content) => {
    const filler = document.createElement("div");
    filler.dataset.testScrollableContent = "true";
    filler.style.height = "1200px";
    content.append(filler);
  });

  await panel.evaluate((element) => { element.scrollTop = 260; });
  await expect.poll(() => panel.evaluate((element) => element.scrollTop)).toBe(260);
  const firstControlsBox = await controls.boundingBox();
  const firstHeadingBox = await heading.boundingBox();
  expect(firstControlsBox).not.toBeNull();
  expect(firstHeadingBox).not.toBeNull();
  expect(firstControlsBox.y).toBeGreaterThanOrEqual(47);

  await panel.evaluate((element) => { element.scrollTop = 620; });
  await expect.poll(() => panel.evaluate((element) => element.scrollTop)).toBe(620);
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

  await tabs.locator('[data-category="tool"]').click();
  await expect(tabs.locator('[data-category="tool"]')).toHaveAttribute("aria-selected", "true");
  await expect(modeButton).toBeVisible();
  await expect(modeButton).toHaveText("[Click Mode: Info]");
  await expect(modeButton).toHaveAttribute("data-click-mode", "info");
  await modeButton.click();
  await expect(modeButton).toHaveText("[Click Mode: Equip]");
  await modeButton.click();
  await expect(modeButton).toHaveText("[Click Mode: Drag]");
  await modeButton.click();
  await expect(modeButton).toHaveText("[Click Mode: Info]");

  for (const category of ["sword", "artifact"]) {
    await tabs.locator('[data-category="' + category + '"]').click();
    await expect(modeButton).toHaveText("[Click Mode: Info]");
    await modeButton.click();
    await expect(modeButton).toHaveText("[Click Mode: Equip]");
    await modeButton.click();
    await expect(modeButton).toHaveText("[Click Mode: Drag]");
    await modeButton.click();
    await expect(modeButton).toHaveText("[Click Mode: Info]");
  }

  await tabs.locator('[data-category="liquid"]').click();
  await expect(modeButton).toHaveText("[Click Mode: Drop]");
  await modeButton.click();
  await expect(modeButton).toHaveText("[Click Mode: Info]");
  await modeButton.click();
  await expect(modeButton).toHaveText("[Click Mode: Drop]");

  await tabs.locator('[data-category="skill_tree"]').click();
  await expect(panel.locator(".upgrade-center")).toBeVisible();
  await expect(panel.locator(".upgrade-category-tab")).toHaveCount(4);
  await expect(panel.locator(".upgrade-category-tab").nth(0)).toContainText("Combat & Damage");
  await expect(modeButton).toBeHidden();

  await tabs.locator('[data-category="item"]').click();
  await expect(modeButton).toHaveText("[Click Mode: Drop]");
  await modeButton.click();
  await expect(modeButton).toHaveText("[Click Mode: Info]");
  await modeButton.click();
  await expect(modeButton).toHaveText("[Click Mode: Drop]");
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

  await page.locator('[data-category="tool"]').click();
  await expect(page.locator('#inventory-content [data-inventory-drawer="plains"]')).toHaveAttribute("open", "");
  await page.locator('#inventory-content [data-inventory-drawer="cave"] > summary').click();
  await page.locator('[data-category="item"]').click();
  await expect(page.locator('#inventory-content [data-inventory-drawer="plains"]')).not.toHaveAttribute("open", "");
  await expect(page.locator('#inventory-content [data-inventory-drawer="tundra"]')).not.toHaveAttribute("open", "");
  await expect(page.locator('#inventory-content [data-inventory-drawer="cave"]')).toHaveAttribute("open", "");

  await page.reload();
  await page.locator("#inventory-open").click();
  await expect(page.locator('#inventory-content [data-inventory-drawer="plains"]')).not.toHaveAttribute("open", "");
  await expect(page.locator('#inventory-content [data-inventory-drawer="tundra"]')).not.toHaveAttribute("open", "");
  await expect(page.locator('#inventory-content [data-inventory-drawer="cave"]')).toHaveAttribute("open", "");
});
