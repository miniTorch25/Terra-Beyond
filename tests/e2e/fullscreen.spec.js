import { test, expect } from "./fixtures.js";

test("Full Screen toggle enters and exits fullscreen using one control", async ({ page }) => {
  await page.goto("/");
  const button = page.locator("#fullscreen-toggle");
  await expect(button).toBeVisible();
  await expect(button).toHaveAttribute("aria-pressed", "false");

  await page.evaluate(() => {
    let fullscreenElement = null;
    Object.defineProperty(document, "fullscreenElement", {
      configurable: true,
      get: () => fullscreenElement,
    });
    document.documentElement.requestFullscreen = async function (options) {
      window.__TB_FULLSCREEN_OPTIONS__ = options;
      fullscreenElement = this;
      document.dispatchEvent(new Event("fullscreenchange"));
    };
    document.exitFullscreen = async () => {
      fullscreenElement = null;
      document.dispatchEvent(new Event("fullscreenchange"));
    };
  });

  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
  await expect(button).toHaveAttribute("aria-label", "Exit full screen");
  expect(await page.evaluate(() => window.__TB_FULLSCREEN_OPTIONS__?.navigationUI)).toBe("hide");

  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "false");
  await expect(button).toHaveAttribute("aria-label", "Enter full screen");
});

test("Full Screen toggle is hidden while any main navigation panel is open", async ({ page }) => {
  await page.goto("/");
  const button = page.locator("#fullscreen-toggle");
  await expect(button).toBeVisible();

  for (const selector of ["#inventory-open", "#craft-open", "#gear-open", "#more-open", "#map-open"]) {
    const navigationButton = page.locator(selector);
    await navigationButton.click();
    await expect(page.locator(".navigation-panel:not([hidden])").first()).toBeVisible();
    await expect(button).toBeHidden();
    await navigationButton.click();
    await expect(button).toBeVisible();
  }
});

test("Full Screen control sits below the compact Buff Display while the menu stays top-right", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.addInitScript(() => {
    localStorage.setItem("terra-beyond-settings", JSON.stringify({ sampleBuffs: true }));
  });
  await page.goto("/");
  await expect(page.locator("#buff-bar")).toBeVisible();
  const position = await page.evaluate(() => {
    const full = document.querySelector("#fullscreen-toggle").getBoundingClientRect();
    const buff = document.querySelector("#buff-bar").getBoundingClientRect();
    const menu = document.querySelector("#menu-drawer-toggle").getBoundingClientRect();
    return {
      fullPosition: getComputedStyle(document.querySelector("#fullscreen-toggle")).position,
      fullLeft: Math.round(full.left),
      fullTop: Math.round(full.top),
      buffBottom: Math.round(buff.bottom),
      buffHeight: Math.round(buff.height),
      menuRight: Math.round(window.innerWidth - menu.right),
    };
  });
  expect(position.fullPosition).toBe("fixed");
  expect(position.fullLeft).toBe(8);
  expect(position.fullTop).toBeGreaterThanOrEqual(position.buffBottom + 7);
  expect(position.buffHeight).toBeLessThanOrEqual(52);
  expect(position.menuRight).toBe(8);
});

test("Player Menu toggle is hidden while any main navigation panel is open", async ({ page }) => {
  await page.goto("/");
  const button = page.locator("#menu-drawer-toggle");
  await expect(button).toBeVisible();

  for (const selector of ["#inventory-open", "#craft-open", "#gear-open", "#more-open", "#map-open"]) {
    const navigationButton = page.locator(selector);
    await navigationButton.click();
    await expect(page.locator(".navigation-panel:not([hidden])").first()).toBeVisible();
    await expect(button).toBeHidden();
    await navigationButton.click();
    await expect(button).toBeVisible();
  }
});

