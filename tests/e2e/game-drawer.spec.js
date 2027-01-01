import { test, expect } from "./fixtures.js";

test("Menu button opens a right-side Drawer and the left-side backdrop closes it", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");

  const toggle = page.locator("#menu-drawer-toggle");
  const overlay = page.locator("#game-drawer-overlay");
  const drawer = page.locator("#game-drawer");
  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");

  await toggle.click();
  await expect(drawer).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(drawer).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");

  const leftGap = await drawer.evaluate(element => Math.round(element.getBoundingClientRect().left));
  expect(leftGap).toBeGreaterThan(0);
  expect(leftGap).toBeLessThanOrEqual(32);

  await overlay.click({ position: { x: 5, y: 420 } });
  await expect(overlay).toBeHidden();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});

test("Drawer Quest and Achievement use independent expandable sections", async ({ page }) => {
  await page.goto("/");
  await page.locator("#menu-drawer-toggle").click();

  const quest = page.locator("#drawer-quest");
  const achievement = page.locator("#drawer-achievement");
  await expect(quest).not.toHaveAttribute("open", "");
  await quest.locator("summary").click();
  await expect(quest).toHaveAttribute("open", "");
  await expect(page.locator("#daily-quest-list .daily-quest-card")).toHaveCount(8);
  await expect(page.locator("#main-quest-coming-soon")).toBeVisible();

  await quest.locator("summary").click();
  await expect(page.locator("#daily-quest-list")).toBeHidden();
  await achievement.locator("summary").click();
  await expect(achievement.locator(".inventory-coming-soon")).toContainText("Coming Soon");
  await expect(quest).not.toHaveAttribute("open", "");
});

test("Escape closes the Drawer and restores the menu button focus", async ({ page }) => {
  await page.goto("/");
  const toggle = page.locator("#menu-drawer-toggle");
  await toggle.click();
  await expect(page.locator("#game-drawer")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#game-drawer-overlay")).toBeHidden();
  await expect(toggle).toBeFocused();
});
