import { test, expect } from "@playwright/test";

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


test("Alloy Smelter opens in the lower half and pairs below Inventory", async ({ page }) => {
  await page.goto("/");
  await page.locator("#craft-open").click();
  await page.locator('#craft-panel [data-station="alloy_smelter"]').click();
  const alloy = page.locator("#alloy_smelter-panel");
  await expect(alloy).toHaveClass(/is-half/);
  await expect(alloy).toHaveClass(/is-bottom/);

  await page.locator("#inventory-open").click();
  await expect(page.locator("#inventory-panel")).toHaveClass(/is-top/);
  await expect(alloy).toHaveClass(/is-bottom/);
  await expect(alloy).toBeVisible();

  await page.locator('[data-ui-position="alloy_smelter"]').click();
  await expect(alloy).toHaveClass(/is-top/);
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
