import { test, expect } from "./fixtures.js";

test("Item Hotbar renders six Item/Liquid slots and six Gear assignment targets", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#game-loading-screen")).toBeHidden();
  await expect(page.locator("#item-hotbar-slots .item-hotbar-slot")).toHaveCount(6);
  await expect(page.locator("#item-hotbar-slots .item-hotbar-slot.is-empty")).toHaveCount(6);
  await page.locator("#gear-open").click();
  await expect(page.locator("#gear-panel")).toBeVisible();
  await expect(page.locator("#gear-item-hotbar-slots .item-hotbar-slot")).toHaveCount(6);
});
