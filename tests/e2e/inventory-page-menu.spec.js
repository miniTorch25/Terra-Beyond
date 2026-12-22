import { test, expect } from "./fixtures.js";

const pages = [
  ["item", "Item [1/6]"],
  ["liquid", "Liquid [2/6]"],
  ["tool", "Tool [3/6]"],
  ["sword", "Sword [4/6]"],
  ["artifact", "Artifact [5/6]"],
  ["skill_tree", "Skill Tree [6/6]"],
];

test("Inventory page menu opens and jumps directly to every category", async ({ page }) => {
  await page.goto("/");
  await page.locator("#inventory-open").click();

  const toggle = page.locator("#inventory-page-menu-toggle");
  const menu = page.locator("#inventory-page-menu");
  const options = menu.locator("[data-inventory-category]");

  await expect(toggle).toBeVisible();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(menu).toBeVisible();
  await expect(menu).toHaveAttribute("aria-hidden", "false");
  await expect(options).toHaveCount(6);

  for (const [category, label] of pages.slice(1)) {
    await menu.locator('[data-inventory-category="' + category + '"]').click();
    await expect(page.locator("#inventory-category-label")).toHaveText(label);
    await expect(menu).toBeHidden();
    await expect(toggle).toHaveAttribute("aria-expanded", "false");

    await toggle.click();
    await expect(menu.locator('[data-inventory-category="' + category + '"]')).toHaveAttribute("aria-current", "page");
  }
});

test("Inventory page menu closes with its close button, backdrop, or Escape", async ({ page }) => {
  await page.goto("/");
  await page.locator("#inventory-open").click();

  const toggle = page.locator("#inventory-page-menu-toggle");
  const menu = page.locator("#inventory-page-menu");

  await toggle.click();
  await page.locator("#inventory-page-menu-close").click();
  await expect(menu).toBeHidden();

  await toggle.click();
  await menu.click({ position: { x: 4, y: 4 } });
  await expect(menu).toBeHidden();

  await toggle.click();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(toggle).toBeFocused();
});
