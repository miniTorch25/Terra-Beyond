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

test("Full Screen control is positioned at the top-right opposite Buff Display", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const position = await page.locator("#fullscreen-toggle").evaluate(button => {
    const style = getComputedStyle(button);
    const rect = button.getBoundingClientRect();
    return { position: style.position, right: Math.round(window.innerWidth - rect.right), top: Math.round(rect.top) };
  });
  expect(position.position).toBe("fixed");
  expect(position.right).toBe(8);
  expect(position.top).toBeGreaterThanOrEqual(0);
});
