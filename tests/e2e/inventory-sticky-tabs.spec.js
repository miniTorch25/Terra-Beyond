import { test, expect } from "@playwright/test";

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
  await expect(tabs.locator('[data-category="item"]')).toBeVisible();
  await expect(tabs.locator('[data-category="tool"]')).toBeVisible();
  await expect(tabs.locator('[data-category="sword"]')).toBeVisible();
  await expect(tabs.locator('[data-category="artifact"]')).toBeVisible();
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

  await tabs.locator('[data-category="item"]').click();
  await expect(modeButton).toHaveText("[Click Mode: Drop]");
  await modeButton.click();
  await expect(modeButton).toHaveText("[Click Mode: Info]");
  await modeButton.click();
  await expect(modeButton).toHaveText("[Click Mode: Drop]");
});
