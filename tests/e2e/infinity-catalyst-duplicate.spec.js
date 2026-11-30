import { test, expect } from "@playwright/test";

async function openGrassDetails(page, withPrototype = true) {
  await page.addInitScript(() => { Math.random = () => 0.3; });
  await page.goto("/");
  if (withPrototype) for (let hit = 0; hit < 5; hit += 1) await page.locator("#mine-button").click();
  await page.locator("#inventory-open").click();
  await page.locator('[data-inventory-action="info"]').click();
  await page.locator('[data-item-id="item_grass"] .inventory-item-button').click();
}

test("IC balance stays above the bottom navigation and clear of panel header controls", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("#ic-balance")).toHaveText("100M");
  await expect(page.locator(".ic-balance")).toBeVisible();
  await expect(page.locator(".ic-balance")).toHaveCSS("position", "fixed");
  const balance = await page.locator(".ic-balance").boundingBox();
  const nav = await page.locator(".bottom-menu").boundingBox();
  expect(balance.y + balance.height).toBeLessThanOrEqual(nav.y);
});

test("duplicate confirmation charges 1 IC and grants 20 copies", async ({ page }) => {
  await openGrassDetails(page);
  await expect(page.locator("#detail-duplicate-button")).toBeVisible();
  await page.locator("#detail-duplicate-button").click();
  await expect(page.locator("#duplicate-confirm-overlay")).toBeVisible();
  await expect(page.locator("#duplicate-message")).toContainText("Spend 1 IC");
  await page.locator("#duplicate-confirm-button").click();
  await expect(page.locator("#ic-balance")).toHaveText("99M");
  await expect(page.locator("#duplicate-confirm-overlay")).toBeHidden();
  await expect(page.locator("#item-detail-overlay")).toBeHidden();
  await page.locator('[data-item-id="item_grass"] .inventory-item-button').click();
  await expect(page.locator("#detail-item-count")).toHaveText("21");
});

test("duplicate cannot be confirmed without an item prototype", async ({ page }) => {
  await openGrassDetails(page, false);
  await page.locator("#detail-duplicate-button").click();
  await expect(page.locator("#duplicate-message")).toContainText("must own at least 1");
  await expect(page.locator("#duplicate-confirm-button")).toBeDisabled();
  await expect(page.locator("#ic-balance")).toHaveText("100M");
});

test("Duplicate is hidden for Tool and Sword item details", async ({ page }) => {
  await page.goto("/");
  await page.locator("#inventory-open").click();
  await page.locator('[data-category="tool"]').click();
  await page.locator('[data-inventory-action="info"]').click();
  await page.locator('[data-item-id="sharp_stone"] .inventory-item-button').click();
  await expect(page.locator("#detail-duplicate-button")).toBeHidden();
  await page.locator("#item-detail-overlay").click({ position: { x: 5, y: 5 } });
  await page.locator('[data-category="sword"]').click();
  await page.locator('[data-item-id="stone_dagger"] .inventory-item-button').click();
  await expect(page.locator("#detail-duplicate-button")).toBeHidden();
});

test("IC balance does not overlap full-screen panel close or move controls", async ({ page }) => {
  await page.goto("/");
  await page.locator("#inventory-open").click();
  const balance = await page.locator(".ic-balance").boundingBox();
  const controls = await page.locator("#inventory-panel .inventory-heading-actions").boundingBox();
  const overlaps = balance.x < controls.x + controls.width &&
    balance.x + balance.width > controls.x &&
    balance.y < controls.y + controls.height &&
    balance.y + balance.height > controls.y;
  expect(overlaps).toBe(false);
});
