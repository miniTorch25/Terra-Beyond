import { test, expect } from "./fixtures.js";

test("Inventory and Gear can remain open together in split view", async ({ page }) => {
  await page.goto("/");
  await page.locator("#inventory-open").click();
  await page.locator("#gear-open").click();
  await expect(page.locator("#inventory-panel")).toBeVisible();
  await expect(page.locator("#gear-panel")).toBeVisible();
  await expect(page.locator("#inventory-panel")).toHaveClass(/is-half/);
  await expect(page.locator("#inventory-panel")).toHaveClass(/is-top/);
  await expect(page.locator("#gear-panel")).toHaveClass(/is-half/);
  await expect(page.locator("#gear-panel")).toHaveClass(/is-bottom/);
});

test("Inventory half-screen panel can move between top and bottom", async ({ page }) => {
  await page.goto("/");
  await page.locator("#inventory-open").click();
  await expect(page.locator("#inventory-panel")).toHaveClass(/is-half/);
  await expect(page.locator("#inventory-panel")).toHaveClass(/is-bottom/);
  await page.locator('[data-ui-half="inventory"]').click();
  await expect(page.locator("#inventory-panel")).not.toHaveClass(/is-half/);
  await page.locator('[data-ui-half="inventory"]').click();
  await expect(page.locator("#inventory-panel")).toHaveClass(/is-half/);
  await page.locator('[data-ui-position="inventory"]').click();
  await expect(page.locator("#inventory-panel")).toHaveClass(/is-top/);
});

test("Workbench and More support split and position controls; Map remains unchanged", async ({ page }) => {
  await page.goto("/");
  await page.locator("#craft-open").click();
  await expect(page.locator('[data-ui-half="craft"]')).toBeVisible();
  await expect(page.locator("#craft-panel")).toHaveClass(/is-half/);
  await expect(page.locator("#craft-panel")).toHaveClass(/is-top/);
  await page.locator('[data-ui-half="craft"]').click();
  await expect(page.locator("#craft-panel")).not.toHaveClass(/is-half/);
  await page.locator("#more-open").click();
  await expect(page.locator("#more-panel")).toHaveClass(/is-half/);
  await expect(page.locator("#more-panel")).toHaveClass(/is-bottom/);
  await page.locator('[data-ui-position="more"]').click();
  await expect(page.locator("#more-panel")).toHaveClass(/is-top/);
  await page.locator("#map-open").click();
  await expect(page.locator("#map-panel")).toBeVisible();
  await expect(page.locator("#map-panel")).not.toHaveClass(/is-half/);
  await expect(page.locator("#map-panel [data-ui-half]")).toHaveCount(0);
});


test("Furnace opens in the lower half and pairs below Inventory", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("terra-beyond-game-save", JSON.stringify({
    version: 1, savedAt: Date.now(), currentBiomeId: "cave", unlockedBiomeIds: ["plains", "tundra", "cave"],
    blockId: "stone_block", blockHp: 15, inventoryCounts: {}, detachedItems: [], nextWorldItemId: 1,
    catalystBalance: 100, workbenchUnlockPolicyVersion: 2, unlockedStations: ["furnace"], craftedRecipes: [], equipment: {},
    furnaceState: { inputs: [], fuels: [], progressSeconds: 0, fuelRemainingSeconds: 0 }
  })));
  await page.goto("/");
  await page.locator("#craft-open").click();
  await page.locator("#craft-panel [data-workbench-menu-toggle]").click();
  await page.locator('#workbench-page-menu [data-workbench-page="furnace"]').click();
  const furnace = page.locator("#furnace-panel");
  await expect(furnace).toHaveClass(/is-half/);
  await expect(furnace).toHaveClass(/is-bottom/);

  await page.locator("#inventory-open").click();
  await expect(page.locator("#inventory-panel")).toHaveClass(/is-top/);
  await expect(furnace).toHaveClass(/is-bottom/);
  await expect(furnace).toBeVisible();

  await page.locator('[data-ui-position="furnace"]').click();
  await expect(furnace).toHaveClass(/is-top/);
  await expect(page.locator("#inventory-panel")).toHaveClass(/is-bottom/);
});

test("Inventory is lower when alone, but defaults to the upper half when paired", async ({ page }) => {
  await page.goto("/");
  const inventory = page.locator("#inventory-panel");
  await page.locator("#inventory-open").click();
  await expect(inventory).toHaveClass(/is-bottom/);

  await page.locator("#gear-open").click();
  await expect(inventory).toHaveClass(/is-top/);
  await expect(page.locator("#gear-panel")).toHaveClass(/is-bottom/);
});

test("Manually selected panel positions persist and remain complementary when paired", async ({ page }) => {
  await page.goto("/");
  await page.locator("#inventory-open").click();
  await page.locator('[data-ui-position="inventory"]').click();
  await expect(page.locator("#inventory-panel")).toHaveClass(/is-top/);

  await page.reload();
  await page.locator("#inventory-open").click();
  await expect(page.locator("#inventory-panel")).toHaveClass(/is-top/);
  await page.locator("#gear-open").click();
  await expect(page.locator("#inventory-panel")).toHaveClass(/is-top/);
  await expect(page.locator("#gear-panel")).toHaveClass(/is-bottom/);

  await page.locator('[data-ui-position="gear"]').click();
  await expect(page.locator("#gear-panel")).toHaveClass(/is-top/);
  await expect(page.locator("#inventory-panel")).toHaveClass(/is-bottom/);

  await page.reload();
  await page.locator("#inventory-open").click();
  await page.locator("#gear-open").click();
  await expect(page.locator("#gear-panel")).toHaveClass(/is-top/);
  await expect(page.locator("#inventory-panel")).toHaveClass(/is-bottom/);
});

test("Top and bottom panels receive equal space above the bottom navigation", async ({ page }) => {
  await page.goto("/");
  await page.locator("#inventory-open").click();
  await page.locator("#gear-open").click();

  await expect.poll(async () => page.evaluate(() => {
    const top = document.querySelector("#inventory-panel").getBoundingClientRect();
    const bottom = document.querySelector("#gear-panel").getBoundingClientRect();
    return Math.abs(top.height - bottom.height);
  })).toBeLessThan(1);

  const measurements = await page.evaluate(() => {
    const top = document.querySelector("#inventory-panel").getBoundingClientRect();
    const bottom = document.querySelector("#gear-panel").getBoundingClientRect();
    const menu = document.querySelector(".bottom-menu").getBoundingClientRect();
    return {
      topHeight: top.height,
      bottomHeight: bottom.height,
      splitPoint: bottom.top,
      menuTop: menu.top,
    };
  });
  expect(measurements.topHeight).toBeCloseTo(measurements.bottomHeight, 0);
  expect(measurements.splitPoint).toBeCloseTo(measurements.menuTop / 2, 0);
  expect(measurements.bottomHeight).toBeCloseTo(measurements.menuTop / 2, 0);
});


test("Inventory pairs above Workbench and More by default", async ({ page }) => {
  await page.goto("/");
  await page.locator("#inventory-open").click();
  await page.locator("#craft-open").click();
  await expect(page.locator("#inventory-panel")).toHaveClass(/is-top/);
  await expect(page.locator("#craft-panel")).toHaveClass(/is-bottom/);

  await page.locator("#craft-open").click();
  await page.locator("#more-open").click();
  await expect(page.locator("#inventory-panel")).toHaveClass(/is-top/);
  await expect(page.locator("#more-panel")).toHaveClass(/is-bottom/);
});


test("Opening another page while Inventory is paired replaces the old companion", async ({ page }) => {
  await page.goto("/");
  await page.locator("#inventory-open").click();
  await page.locator("#gear-open").click();
  await expect(page.locator("#inventory-panel")).toBeVisible();
  await expect(page.locator("#gear-panel")).toBeVisible();

  await page.locator("#more-open").click();
  await expect(page.locator("#inventory-panel")).toBeVisible();
  await expect(page.locator("#more-panel")).toBeVisible();
  await expect(page.locator("#gear-panel")).toBeHidden();
  await expect(page.locator("#inventory-panel")).toHaveClass(/is-top/);
  await expect(page.locator("#more-panel")).toHaveClass(/is-bottom/);
});

test("Enchanting Table can pair with Inventory using the shared split layout",async({page})=>{
  await page.goto("/");
  await page.locator("#inventory-open").click();
  await page.locator("#craft-open").click();
  await page.locator("#craft-panel [data-workbench-next]").click();
  await page.locator("#furnace-panel [data-workbench-next]").click();
  const enchanting=page.locator("#enchanting-panel");
  await expect(page.locator("#inventory-panel")).toBeVisible();
  await expect(enchanting).toBeVisible();
  await expect(page.locator("#inventory-panel")).toHaveClass(/is-half/);
  await expect(page.locator("#inventory-panel")).toHaveClass(/is-top/);
  await expect(enchanting).toHaveClass(/is-half/);
  await expect(enchanting).toHaveClass(/is-bottom/);
});
